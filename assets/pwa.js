// Pages du site : elles n'enregistrent aucun service worker. Seule l'ouverture de l'outil en
// ligne (en-ligne/) le fait : le navigateur ne garde de copie du site et de l'outil que pour la
// personne qui s'en sert.
//
// Nettoyage : jusqu'au 1er décembre 2026, chaque page l'enregistrait. Si ce navigateur en a un
// alors que l'outil n'y a jamais été ouvert (il n'en garde aucun fichier), il est désinscrit et
// sa copie effacée. Rien n'est envoyé : tout se passe dans le navigateur.
(async () => {
  if (!("serviceWorker" in navigator) || !("caches" in window)) return;
  try {
    const inscriptions = await navigator.serviceWorker.getRegistrations();
    if (!inscriptions.length) return;
    const noms = (await caches.keys()).filter((nom) => nom.startsWith("cape-"));
    for (const nom of noms) {
      const cache = await caches.open(nom);
      const cles = await cache.keys();
      if (cles.some((requete) => new URL(requete.url).pathname.endsWith("/en-ligne/cape.json"))) return;
    }
    await Promise.all(inscriptions.map((inscription) => inscription.unregister()));
    await Promise.all(noms.map((nom) => caches.delete(nom)));
  } catch (erreur) {
    // Stockage bloqué (navigation privée, réglages) : rien à nettoyer
  }
})();
