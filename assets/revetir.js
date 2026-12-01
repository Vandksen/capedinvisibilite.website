// Menu « Revêtir la cape » : se ferme d'un clic ailleurs ou avec Échap
document.addEventListener("click", (e) => {
  document.querySelectorAll("details.revetir[open]").forEach((menu) => {
    if (!menu.contains(e.target)) menu.open = false;
  });
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  document.querySelectorAll("details.revetir[open]").forEach((menu) => {
    menu.open = false;
    menu.querySelector("summary").focus();
  });
});
