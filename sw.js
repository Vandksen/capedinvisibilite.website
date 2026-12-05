// Service worker de Cape d'invisibilité : le site et l'outil restent disponibles hors ligne, et
// le site s'installe comme une application (PWA). Il ne garde que les fichiers publiés : les
// documents traités ne passent jamais par le réseau, donc jamais par ce cache.
//
// Écrit à la construction (packaging/construire_navigateur.py) :
// - FICHIERS : chemin (relatif à ce fichier) → [empreinte, groupe] ;
// - PRECHARGES : groupes gardés dès l'installation. Sur le site, les pages (« site », moins d'un
//   Mo) ; l'outil (« outil », 19 Mo) est gardé quand il a fini de démarrer.
// Seule la page de l'outil enregistre ce service worker (les pages du site n'en enregistrent
// aucun) : rien n'est gardé pour un visiteur qui ne l'ouvre pas.
const CACHE = "cape-0.8.2-bbe42fde5313";
const FICHIERS = {"assets/apple-touch-icon.png": ["2df03b973583", "site"], "assets/cape.png": ["edd39ad91df0", "site"], "assets/consentement.css": ["08059df1910d", "site"], "assets/consentement.js": ["e575c9edc03c", "site"], "assets/favicon-32.png": ["3fe7f1f7d348", "site"], "assets/fond-contact.jpg": ["a6e917e07074", "site"], "assets/fond-tempete.jpg": ["2ee9e36528b6", "site"], "assets/goodies/planche-stickers-a4.pdf": ["933643195a17", "site"], "assets/goodies/sticker-bleu-impression.png": ["db2c0919b855", "site"], "assets/goodies/sticker-bleu.svg": ["6908e74aee30", "site"], "assets/goodies/sticker-creme-impression.png": ["7ffeff6dc2af", "site"], "assets/goodies/sticker-creme.svg": ["7ecdbb112b31", "site"], "assets/icone-192.png": ["39427ad8671f", "site"], "assets/icone-512.png": ["3b76e22e3885", "site"], "assets/icone-masquable-512.png": ["d9aea43377ec", "site"], "assets/og-image.jpg": ["6a147deaa586", "site"], "assets/parallaxe.js": ["d5dce14bf933", "site"], "assets/pwa.js": ["bfbd4b915bbd", "site"], "assets/revetir.css": ["88fbdbc964f2", "site"], "assets/revetir.js": ["6c1b04c6ff56", "site"], "assets/structurre.svg": ["5f3710e16e2a", "site"], "documentation.html": ["22e2811c69f9", "site"], "en-ligne/LICENSE": ["8f4748f09b7d", "outil"], "en-ligne/NOTICE.md": ["418313b10826", "outil"], "en-ligne/app.js": ["24a20644e4ed", "outil"], "en-ligne/apple-touch-icon.png": ["d8a14e2c4786", "outil"], "en-ligne/cape-0.8.2.zip": ["54680c5a9861", "outil"], "en-ligne/cape.json": ["6e224350a4b1", "outil"], "en-ligne/cape.png": ["edd39ad91df0", "outil"], "en-ligne/favicon.png": ["0168e5ab8408", "outil"], "en-ligne/icone-192.png": ["39427ad8671f", "outil"], "en-ligne/icone-512.png": ["3b76e22e3885", "outil"], "en-ligne/icone-masquable-512.png": ["d9aea43377ec", "outil"], "en-ligne/index.html": ["6cf0aecea8d5", "outil"], "en-ligne/navigateur.css": ["bfc3077eb77f", "outil"], "en-ligne/pyodide/LICENSE-pyodide.txt": ["1f256ecad192", "outil"], "en-ligne/pyodide/LICENSE-python.txt": ["b0e25a78cffb", "outil"], "en-ligne/pyodide/cffi-2.0.0-cp314-cp314-pyemscripten_2026_0_wasm32.whl": ["9ae1a6109632", "outil"], "en-ligne/pyodide/cryptography-47.0.0-cp314-abi3-pyemscripten_2026_0_wasm32.whl": ["0b41491ced2c", "outil"], "en-ligne/pyodide/et_xmlfile-2.0.0-py3-none-any.whl": ["7a91720bc756", "outil"], "en-ligne/pyodide/lxml-6.1.3-cp314-cp314-pyemscripten_2026_0_wasm32.whl": ["6a0b98f57a53", "outil"], "en-ligne/pyodide/openpyxl-3.1.5-py2.py3-none-any.whl": ["5282c12b107b", "outil"], "en-ligne/pyodide/pycparser-3.0-py3-none-any.whl": ["0b4cbc12c42e", "outil"], "en-ligne/pyodide/pyodide-lock.json": ["5dc2fc119108", "outil"], "en-ligne/pyodide/pyodide.asm.mjs": ["22514b8be698", "outil"], "en-ligne/pyodide/pyodide.asm.wasm": ["e14d49ceca9b", "outil"], "en-ligne/pyodide/pyodide.mjs": ["1bb8cc14f940", "outil"], "en-ligne/pyodide/python_docx-1.2.0-py3-none-any.whl": ["3fd478f3250f", "outil"], "en-ligne/pyodide/python_stdlib.zip": ["2bd3394a145b", "outil"], "en-ligne/pyodide/six-1.17.0-py2.py3-none-any.whl": ["228c50f73aa7", "outil"], "en-ligne/pyodide/typing_extensions-4.15.0-py3-none-any.whl": ["4fec68770a05", "outil"], "en-ligne/style.css": ["25db52f82ad6", "outil"], "en-ligne/worker.mjs": ["ef0027b9f37b", "outil"], "favicon.ico": ["721d4c53e63f", "site"], "index.html": ["641432e644b1", "site"], "installation.html": ["0367547a2050", "site"], "lexique.html": ["5672ba11ece7", "site"], "manifest.webmanifest": ["b30859b93a1a", "site"], "mentions-legales.html": ["d3ca7ae6fd37", "site"], "rgpd-secret-professionnel.html": ["0b5dd6a3b296", "site"]};
const PRECHARGES = ["site"];

const base = new URL("./", self.location.href);
// Clé de cache : le chemin et son empreinte. Un fichier inchangé d'une version à l'autre est
// repris du cache précédent, sans nouveau téléchargement.
const cle = (chemin) => new URL(chemin + "?v=" + FICHIERS[chemin][0], base).href;

function chemin(url) {
  if (url.origin !== base.origin || !url.href.startsWith(base.href)) return null;
  let relatif = decodeURIComponent(url.pathname.slice(base.pathname.length));
  if (relatif === "" || relatif.endsWith("/")) relatif += "index.html";
  return relatif in FICHIERS ? relatif : null;
}

// Toujours redemander au serveur (sans se fier au cache HTTP du navigateur, que GitHub Pages
// garde 10 minutes) : sinon, juste après une publication, une ancienne page peut demander des
// fichiers de sa version qui n'existent plus
const duServeur = (url) => fetch(url, { cache: "no-cache", credentials: "same-origin" });

async function garder(cache, nom, telecharger) {
  const deja = await caches.match(cle(nom));
  if (deja) return cache.put(cle(nom), deja);
  if (!telecharger) return undefined;
  const reponse = await duServeur(new URL(nom, base));
  if (reponse.ok) await cache.put(cle(nom), reponse);
  return undefined;
}

self.addEventListener("install", (evenement) => {
  evenement.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Les fichiers déjà gardés par la version précédente passent dans le nouveau cache ; ceux des
    // groupes préchargés sont téléchargés s'ils manquent
    await Promise.all(Object.entries(FICHIERS).map(([nom, [, groupe]]) =>
      garder(cache, nom, PRECHARGES.includes(groupe))));
    await self.skipWaiting();
  })());
});

// Nouvelle version active : les caches des précédentes sont supprimés
self.addEventListener("activate", (evenement) => {
  evenement.waitUntil((async () => {
    const noms = await caches.keys();
    await Promise.all(noms.filter((n) => n.startsWith("cape-") && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

// L'outil demande à être gardé en entier (première utilisation, application installée)
self.addEventListener("message", (evenement) => {
  if (evenement.data !== "garder-l-outil") return;
  evenement.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(Object.keys(FICHIERS).map((nom) => garder(cache, nom, true)));
  })());
});

self.addEventListener("fetch", (evenement) => {
  const requete = evenement.request;
  if (requete.method !== "GET") return;
  const nom = chemin(new URL(requete.url));
  if (!nom) return; // autre site, téléchargements, fichier inconnu : le navigateur s'en charge
  evenement.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (requete.mode === "navigate") {
      // Pages : le réseau d'abord, pour voir la dernière version ; le cache hors ligne
      try {
        const reponse = await duServeur(requete.url);
        if (reponse.ok) await cache.put(cle(nom), reponse.clone());
        return reponse;
      } catch (erreur) {
        const garde = await cache.match(cle(nom));
        if (garde) return garde;
        throw erreur;
      }
    }
    // Autres fichiers : versionnés par leur empreinte, le cache d'abord
    const garde = await cache.match(cle(nom));
    if (garde) return garde;
    const reponse = await duServeur(requete.url);
    if (reponse.ok) await cache.put(cle(nom), reponse.clone());
    return reponse;
  })());
});
