// Effet de parallaxe discret sur la page d'accueil (grand écran seulement, et jamais si le
// visiteur a demandé moins d'animations) :
// - la carte « Avant / Après » de l'accueil défile un peu moins vite que le texte ;
// - la photo de fond de « Contact » défile plus lentement que la section ;
// - la section Sécurité est une fenêtre sur la tempête : son image glisse nettement moins vite.
// Rien n'est chargé : le script ne fait que déplacer des éléments déjà présents.
(() => {
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  const large = matchMedia("(min-width: 761px)");
  const carte = document.querySelector("#accueil .compare");
  const contact = document.querySelector("#contact");
  const bande = document.querySelector("#securite");
  if (!carte && !contact && !bande) return;

  let attente = false;

  function appliquer() {
    attente = false;
    const actif = large.matches && !calme.matches;
    const h = innerHeight;

    if (carte) {
      // Tant que l'accueil est visible : la carte remonte nettement moins vite que le texte
      const y = actif ? Math.min(scrollY, h) * 0.25 : 0;
      carte.style.transform = y ? `translate3d(0, ${y.toFixed(1)}px, 0)` : "";
    }

    if (contact) {
      // La photo glisse de -25 % à +25 % de la hauteur de la section pendant sa traversée de l'écran
      const r = contact.getBoundingClientRect();
      if (actif && r.bottom > 0 && r.top < h) {
        const avance = (h - r.top) / (h + r.height);          // 0 à l'entrée, 1 à la sortie
        const decalage = (avance - 0.5) * r.height * 0.5;
        contact.style.setProperty("--parallaxe", `${decalage.toFixed(1)}px`);
      } else if (!actif) {
        contact.style.removeProperty("--parallaxe");
      }
    }

    if (bande) {
      // Fenêtre : l'image suit 35 % du défilement pendant la traversée de l'écran
      const r = bande.getBoundingClientRect();
      if (actif && r.bottom > 0 && r.top < h) {
        const avance = (h - r.top) / (h + r.height);
        const decalage = (avance - 0.5) * (h + r.height) * 0.35;
        bande.style.setProperty("--parallaxe", `${decalage.toFixed(1)}px`);
      } else if (!actif) {
        bande.style.removeProperty("--parallaxe");
      }
    }
  }

  function demander() {
    if (!attente) { attente = true; requestAnimationFrame(appliquer); }
  }

  addEventListener("scroll", demander, { passive: true });
  addEventListener("resize", demander);
  calme.addEventListener?.("change", demander);
  large.addEventListener?.("change", demander);
  appliquer();
})();
