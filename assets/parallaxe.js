// Effet de parallaxe discret sur la page d'accueil (grand écran seulement, et jamais si le
// visiteur a demandé moins d'animations) :
// - la carte « Avant / Après » de l'accueil défile un peu moins vite que le texte ;
// - la photo de fond de « Contact » et celle de « Sécurité » (tempête) défilent plus lentement que
//   leur section, avec le même réglage.
// Rien n'est chargé : le script ne fait que déplacer des éléments déjà présents.
(() => {
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  const large = matchMedia("(min-width: 761px)");
  const carte = document.querySelector("#accueil .compare");
  const fonds = [...document.querySelectorAll("#contact, #securite")];
  if (!carte && !fonds.length) return;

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

    // Photo de fond : elle glisse de -25 % à +25 % de la hauteur de sa section pendant que celle-ci
    // traverse l'écran (calque plus haut de 30 %, réglé dans index.html)
    for (const section of fonds) {
      const r = section.getBoundingClientRect();
      if (actif && r.bottom > 0 && r.top < h) {
        const avance = (h - r.top) / (h + r.height);          // 0 à l'entrée, 1 à la sortie
        const decalage = (avance - 0.5) * r.height * 0.5;
        section.style.setProperty("--parallaxe", `${decalage.toFixed(1)}px`);
      } else if (!actif) {
        section.style.removeProperty("--parallaxe");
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
