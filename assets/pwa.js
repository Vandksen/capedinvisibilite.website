// Site installable (PWA) et lisible hors ligne : enregistre le service worker du site.
// Aucune donnée n'est envoyée : il ne garde que les pages et les fichiers du site.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
