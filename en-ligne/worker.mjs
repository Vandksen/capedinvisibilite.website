// Cape d'invisibilité dans le navigateur : le code Python de la version installée, exécuté par
// Pyodide (WebAssembly) dans ce worker, pour que la page ne se fige pas pendant le traitement.
// Tout est chargé depuis ce site : aucune requête vers un tiers, aucun fichier envoyé.

const base = new URL("./", import.meta.url);
const { loadPyodide } = await import(new URL("pyodide/pyodide.mjs", base).href);

function avancement(etape, ratio, id) {
  postMessage({ type: "avancement", id, etape, ratio });
}

// Python : les traitements de la page locale (invisibility_cloak.app.batch), sans serveur
const PONT = `
import sys
sys.path.insert(0, "/cape")
from invisibility_cloak import RELEASE_STAGE, __version__, release
from invisibility_cloak.app.batch import anonymize_batch, restore_one
from invisibility_cloak.errors import CloakError
from invisibility_cloak.formats.base import Options


def etat():
    return {
        "version": __version__,
        "etape": RELEASE_STAGE,
        "jours": release.days_left(),
        "miseAJour": release.update_message(),
    }


def anonymiser(fichiers, mot_de_passe, table, figer, retirer, avancement):
    fichiers = [(str(nom), bytes(contenu.to_py())) for nom, contenu in fichiers]
    # Pas de table existante : la page envoie null, que Pyodide ne traduit pas en None
    table = bytes(table.to_py()) if hasattr(table, "to_py") else None
    message = release.update_message()
    if message:
        return {"erreur": message}
    try:
        lot = anonymize_batch(
            fichiers,
            str(mot_de_passe),
            table,
            Options(freeze_values=bool(figer), drop_images=bool(retirer)),
            lambda rang, total, etape, part: avancement(rang, total, etape, part),
        )
    except CloakError as erreur:
        return {"erreur": str(erreur)}
    except Exception:
        # Message générique : le détail pourrait contenir une valeur du fichier
        return {"erreur": "Le fichier n'a pas pu être traité."}
    return {
        "nom": lot.archive_name,
        "archive": lot.archive,
        "ref": lot.ref,
        "fichiers": [nom for nom, _ in lot.files],
    }


def retablir(nom, contenu, table, mot_de_passe):
    try:
        nom, contenu, identique = restore_one(
            str(nom), bytes(contenu.to_py()), bytes(table.to_py()), str(mot_de_passe)
        )
    except CloakError as erreur:
        return {"erreur": str(erreur)}
    except Exception:
        return {"erreur": "Le fichier n'a pas pu être rétabli."}
    return {"nom": nom, "contenu": contenu, "identique": identique}
`;

async function demarrer() {
  const debut = performance.now();
  avancement("Chargement de Python", 0.05);
  // Description de la version : toujours celle du serveur (jamais une copie périmée du cache HTTP)
  const description = await (await fetch(new URL("cape.json", base), { cache: "no-cache" })).json();
  const pyodide = await loadPyodide({
    indexURL: new URL("pyodide/", base).href,
    // Pyodide n'affiche rien dans la console et ne cherche aucun paquet ailleurs
    stdout: () => {},
    stderr: () => {},
  });
  avancement("Chargement des bibliothèques (Word, Excel, chiffrement)", 0.6);
  await pyodide.loadPackage(
    description.roues.map((roue) => new URL(roue, base).href),
    { messageCallback: () => {}, errorCallback: () => {} },
  );
  avancement("Chargement du moteur et des listes de mots", 0.85);
  const code = await (await fetch(new URL(description.code, base))).arrayBuffer();
  pyodide.unpackArchive(code, "zip", { extractDir: "/cape" });
  pyodide.runPython(PONT);
  const etat = pyodide.globals.get("etat")().toJs({ dict_converter: Object.fromEntries });
  postMessage({ type: "pret", etat, duree: Math.round(performance.now() - debut) });
  return pyodide;
}

const pret = demarrer().catch((erreur) => {
  postMessage({ type: "echec", message: String(erreur && erreur.message || erreur) });
  throw erreur;
});

// Résultat Python → objet JS ; les octets deviennent des Uint8Array transférables
function versJs(resultat) {
  const objet = resultat.toJs({ dict_converter: Object.fromEntries });
  resultat.destroy();
  return objet;
}

onmessage = async ({ data }) => {
  const { id, action } = data;
  try {
    const pyodide = await pret;
    const debut = performance.now();
    let reponse;
    if (action === "anonymiser") {
      const fichiers = data.fichiers.map((f) => [f.nom, f.contenu]);
      reponse = versJs(
        pyodide.globals.get("anonymiser")(
          fichiers,
          data.motDePasse,
          data.table || null,
          data.figer,
          data.retirer,
          (rang, total, etape, part) => {
            if (etape === "table") {
              avancement("Écriture de la table de correspondance", 0.97, id);
              return;
            }
            const pourcent = part > 0 ? ` (${Math.round(part * 100)} %)` : "";
            const texte = (total > 1 ? `Fichier ${rang} sur ${total} : pseudonymisation` : "Pseudonymisation") + pourcent;
            // La table prend les 5 derniers pour cent
            avancement(texte, (0.95 * (rang - 1 + part)) / total, id);
          },
        ),
      );
    } else if (action === "retablir") {
      reponse = versJs(
        pyodide.globals.get("retablir")(data.nom, data.contenu, data.table, data.motDePasse),
      );
    } else {
      throw new Error("Action inconnue.");
    }
    reponse.duree = Math.round(performance.now() - debut);
    const transferts = [reponse.archive, reponse.contenu].filter(Boolean).map((o) => o.buffer);
    postMessage({ type: "resultat", id, reponse }, transferts);
  } catch (erreur) {
    // Jamais le détail de l'erreur : il pourrait contenir une valeur du fichier
    postMessage({ type: "resultat", id, reponse: { erreur: "Le traitement a échoué dans le navigateur." } });
  }
};
