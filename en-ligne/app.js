// Page navigateur : les fichiers restent dans ce navigateur. Ils sont lus ici, traités par le
// worker (Python dans WebAssembly), et le résultat est proposé en téléchargement.
(() => {
  const el = (id) => document.getElementById(id);

  function afficher(statut, message, type) {
    statut.textContent = message;
    statut.className = "statut" + (type ? " " + type : "");
  }

  // --- Worker ---------------------------------------------------------------------
  // Créé depuis une adresse blob : il hérite de la politique de sécurité de la page, qui lui
  // interdit toute requête hors de ce site
  const source = `import ${JSON.stringify(new URL("worker.mjs", location.href).href)};`;
  const worker = new Worker(
    URL.createObjectURL(new Blob([source], { type: "text/javascript" })),
    { type: "module" },
  );
  const attentes = new Map();
  let suivant = 1;
  let etatPret = null;

  const chargement = el("chargement");
  worker.onmessage = ({ data }) => {
    if (data.type === "avancement" && !data.id) {
      el("chargement-texte").textContent = data.etape + "…";
      el("chargement-barre").value = data.ratio;
    } else if (data.type === "avancement") {
      const attente = attentes.get(data.id);
      if (attente) attente.avancement(data.etape, data.ratio);
    } else if (data.type === "pret") {
      etatPret = data.etat;
      // Démarrage réussi après un rechargement automatique : l'adresse redevient propre
      if (new URL(location.href).searchParams.has("recharge")) {
        const propre = new URL(location.href);
        propre.searchParams.delete("recharge");
        history.replaceState(null, "", propre.href);
      }
      chargement.hidden = true;
      document.body.classList.add("pret");
      window.capeChargement = data.duree;
      montrerVersion(data.etat);
      garderOutil();
    } else if (data.type === "echec") {
      // Juste après une publication, la page peut mêler deux versions : un seul rechargement
      // (repéré dans l'adresse, sans rien stocker) remet tout d'aplomb
      const adresse = new URL(location.href);
      if (!adresse.searchParams.has("recharge")) {
        adresse.searchParams.set("recharge", "1");
        location.replace(adresse.href);
        return;
      }
      el("chargement-texte").textContent =
        "L'outil n'a pas pu démarrer dans ce navigateur. Essayez un navigateur récent (Chrome, Edge, Firefox, Safari) ou la version à installer.";
      chargement.classList.add("erreur");
    } else if (data.type === "resultat") {
      const attente = attentes.get(data.id);
      attentes.delete(data.id);
      if (attente) attente.fin(data.reponse);
    }
  };

  // Envoie une demande au worker ; les octets sont transférés, pas copiés
  function demander(message, transferts, avancement) {
    const id = suivant++;
    return new Promise((fin) => {
      attentes.set(id, { fin, avancement: avancement || (() => {}) });
      worker.postMessage({ ...message, id }, transferts);
    });
  }
  window.capeDemander = demander;

  function montrerVersion(etat) {
    let texte = "Version " + etat.version + (etat.etape ? " " + etat.etape : "") + " · dans le navigateur";
    if (etat.jours !== null && etat.jours !== undefined && !etat.miseAJour) {
      texte += " · à jour pendant encore " + etat.jours + " jour" + (etat.jours > 1 ? "s" : "");
    }
    el("version").textContent = texte;
    if (etat.miseAJour) {
      el("mise-a-jour-texte").textContent =
        "Cette copie de l'outil a plus de 30 jours. Connectez-vous à Internet : la dernière version se charge toute seule. Vos tables restent valables et « Rétablir » fonctionne toujours.";
      el("mise-a-jour").hidden = false;
      el("formulaire").inert = true;
      el("formulaire").classList.add("inactif");
      chercherMiseAJour();
    }
  }

  // Copie gardée hors ligne trop ancienne : dès que le réseau revient, le service worker cherche
  // la version publiée ; la page se recharge quand elle a pris la main
  function chercherMiseAJour() {
    if (!("serviceWorker" in navigator)) return;
    let recharge = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!recharge) { recharge = true; location.reload(); }
    });
    const essayer = () => enregistrement.then((r) => r && r.update()).catch(() => {});
    essayer();
    window.addEventListener("online", essayer);
    setInterval(essayer, 60_000);
  }

  const lire = async (fichier) => new Uint8Array(await fichier.arrayBuffer());

  function telecharger(contenu, nom, type) {
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(new Blob([contenu], { type }));
    lien.download = nom;
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
  }

  // Glisser-déposer sur une zone ; `surFichier` reçoit le premier fichier (ou tous : `plusieurs`)
  function brancherZone(zone, champ, surFichier, plusieurs) {
    const choix = () => (plusieurs ? Array.from(champ.files) : champ.files[0]);
    champ.addEventListener("change", () => surFichier(choix()));
    ["dragenter", "dragover"].forEach((evt) =>
      zone.addEventListener(evt, (e) => { e.preventDefault(); zone.classList.add("survol"); }));
    ["dragleave", "drop"].forEach((evt) =>
      zone.addEventListener(evt, (e) => { e.preventDefault(); zone.classList.remove("survol"); }));
    zone.addEventListener("drop", (e) => {
      if (e.dataTransfer.files.length) {
        champ.files = e.dataTransfer.files;
        surFichier(choix());
      }
    });
  }

  function montrerNom(zoneCible, fichier) {
    const aide = zoneCible.querySelector(".zone-aide");
    aide.textContent = fichier ? fichier.name : aide.dataset.defaut;
    zoneCible.classList.toggle("choisie", Boolean(fichier));
  }

  // --- Pseudonymiser ---------------------------------------------------------------
  const zone = el("zone");
  const champ = el("fichier");
  const statut = el("statut");
  const tableExistante = el("table-existante");
  const avancement = el("avancement");

  function suivre(etape, ratio) {
    avancement.hidden = false;
    el("avancement-texte").textContent = etape + "…";
    el("avancement-barre").value = ratio;
  }

  async function pseudonymiser(fichiers) {
    if (!fichiers.length) return;
    zone.classList.add("occupee");
    afficher(statut, etatPret ? "" : "L'outil se prépare, le traitement commencera ensuite…");
    suivre("Lecture des fichiers", 0);
    try {
      const contenus = await Promise.all(fichiers.map(async (f) => ({ nom: f.name, contenu: await lire(f) })));
      const table = tableExistante.files[0] ? await lire(tableExistante.files[0]) : null;
      const reponse = await demander(
        {
          action: "anonymiser",
          fichiers: contenus,
          table,
          motDePasse: el("mot_de_passe").value,
          figer: el("figer_valeurs").checked,
          retirer: el("retirer_images").checked,
        },
        [...contenus.map((c) => c.contenu.buffer), ...(table ? [table.buffer] : [])],
        suivre,
      );
      if (reponse.erreur) throw new Error(reponse.erreur);
      telecharger(reponse.archive, reponse.nom, "application/zip");
      const quoi = fichiers.length > 1 ? fichiers.length + " fichiers pseudonymisés" : "fichier pseudonymisé";
      afficher(statut, "Téléchargé : " + reponse.nom + " (" + quoi + " + table " + reponse.ref + ")", "succes");
      // La table de l'archive remplace l'ancienne : c'est elle qu'il faudra déposer la prochaine fois
      tableExistante.value = "";
      montrerNom(el("zone-existante"), null);
    } catch (erreur) {
      afficher(statut, erreur.message, "erreur");
    } finally {
      avancement.hidden = true;
      zone.classList.remove("occupee");
      champ.value = "";
    }
  }

  brancherZone(zone, champ, pseudonymiser, true);
  brancherZone(el("zone-existante"), tableExistante, (f) => montrerNom(el("zone-existante"), f));
  el("formulaire").addEventListener("submit", (e) => e.preventDefault());

  // --- Rétablir --------------------------------------------------------------------
  const fichierRetablir = el("fichier-retablir");
  const table = el("table");
  const bouton = el("bouton-retablir");
  const statutRetablir = el("statut-retablir");

  brancherZone(el("zone-retablir"), fichierRetablir, (f) => montrerNom(el("zone-retablir"), f));
  brancherZone(el("zone-table"), table, (f) => montrerNom(el("zone-table"), f));

  el("retablir").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fichier = fichierRetablir.files[0];
    if (!fichier) return afficher(statutRetablir, "Ajoutez le fichier à rétablir.", "erreur");
    if (!table.files[0]) return afficher(statutRetablir, "Ajoutez la table de correspondance (.xlsx ou .map).", "erreur");
    bouton.disabled = true;
    afficher(statutRetablir, "Rétablissement en cours…");
    try {
      const contenu = await lire(fichier);
      const octetsTable = await lire(table.files[0]);
      const reponse = await demander(
        {
          action: "retablir",
          nom: fichier.name,
          contenu,
          table: octetsTable,
          motDePasse: el("mot_de_passe_retablir").value,
        },
        [contenu.buffer, octetsTable.buffer],
      );
      if (reponse.erreur) throw new Error(reponse.erreur);
      telecharger(reponse.contenu, reponse.nom, "application/octet-stream");
      afficher(statutRetablir, "Téléchargé : " + reponse.nom + (reponse.identique ? " (identique à l'original)" : ""), "succes");
    } catch (erreur) {
      afficher(statutRetablir, erreur.message, "erreur");
    } finally {
      bouton.disabled = false;
    }
  });

  // Afficher ou masquer un mot de passe ; le bouton n'apparaît que s'il est renseigné
  document.querySelectorAll(".voir").forEach((voir) => {
    const saisie = el(voir.dataset.champ);
    function montrer(visible) {
      saisie.type = visible ? "text" : "password";
      voir.textContent = visible ? "Masquer" : "Afficher";
      voir.setAttribute("aria-pressed", String(visible));
    }
    saisie.addEventListener("input", () => {
      voir.hidden = !saisie.value;
      if (!saisie.value) montrer(false);
    });
    voir.addEventListener("click", () => montrer(saisie.type === "password"));
  });

  // Un fichier lâché à côté d'une zone ne doit pas être ouvert par le navigateur
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("drop", (e) => e.preventDefault());

  // --- Application installable (PWA) -----------------------------------------------
  // Le service worker garde l'outil sur ce poste : il fonctionne hors connexion
  // Sur le site, c'est celui du site (data-sw), qui couvre aussi les pages ; seul, celui de l'outil
  const racine = document.documentElement.dataset;
  const enregistrement = "serviceWorker" in navigator
    ? navigator.serviceWorker.register(racine.sw || "sw.js", racine.portee ? { scope: racine.portee } : {})
        .catch(() => null)
    : Promise.resolve(null);

  // Outil prêt : il est gardé en entier pour un usage hors ligne (le site ne le précharge pas)
  function garderOutil() {
    navigator.serviceWorker?.ready.then((sw) => sw.active?.postMessage("garder-l-outil")).catch(() => {});
  }

  // Bouton « Installer l'application » (Chrome, Edge) ; Safari : Partager › Sur l'écran d'accueil
  // ou Fichier › Ajouter au Dock
  const installer = el("installer");
  let invitation = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    invitation = e;
    installer.hidden = false;
  });
  installer.addEventListener("click", async () => {
    if (!invitation) return;
    installer.hidden = true;
    await invitation.prompt();
    invitation = null;
  });
  window.addEventListener("appinstalled", () => { installer.hidden = true; });

  // Application installée : un fichier ouvert avec elle (« Ouvrir avec ») arrive ici. Un fichier
  // pseudonymisé va à « Rétablir » ; les autres sont pseudonymisés, comme s'ils étaient déposés.
  if ("launchQueue" in window) {
    window.launchQueue.setConsumer(async (lancement) => {
      const fichiers = await Promise.all((lancement.files || []).map((poignee) => poignee.getFile()));
      if (!fichiers.length) return;
      const pseudonymises = fichiers.filter((f) => /\.cloak-[0-9a-f]{3,6}\./i.test(f.name));
      if (pseudonymises.length) {
        const transfert = new DataTransfer();
        transfert.items.add(pseudonymises[0]);
        fichierRetablir.files = transfert.files;
        montrerNom(el("zone-retablir"), pseudonymises[0]);
        el("zone-table").scrollIntoView({ behavior: "smooth", block: "center" });
        afficher(statutRetablir, "Ajoutez la table de correspondance, puis cliquez sur « Rétablir ».");
      }
      const autres = fichiers.filter((f) => !pseudonymises.includes(f));
      if (autres.length) pseudonymiser(autres);
    });
  }
})();
