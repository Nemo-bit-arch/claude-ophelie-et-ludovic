// Contrôles-objets : aucun bouton n'est un rectangle plat. Chaque contrôle a, dès le repos, la forme
// d'un objet du monde du produit (enveloppe, ligne de signature, flacon, sceau...), dessinée en CSS
// ou en SVG autour d'un vrai <a> ou <button>. Ce module ne pose qu'une classe : .ouverte, au survol
// de la souris, au focus clavier et sous le doigt le temps de l'appui. Le CSS du projet dit ce que
// fait l'objet en s'ouvrant. Exemple complet : assets/exemples/akanda (recette 20).
//
//   <a class="enveloppe" href="#collection" data-objet>…</a>
//   <button class="pli" data-objet data-objet-zone=".carte">…</button>   (toute la carte l'ouvre)
export function objets(racine = document) {
  for (const el of racine.querySelectorAll('[data-objet]')) {
    const zone = (el.dataset.objetZone && el.closest(el.dataset.objetZone)) || el;
    const ouvrir = () => el.classList.add('ouverte'), fermer = () => el.classList.remove('ouverte');
    zone.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') ouvrir(); });
    zone.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') fermer(); });
    el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') ouvrir(); });
    el.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') setTimeout(fermer, 700); });
    el.addEventListener('pointercancel', fermer);
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) ouvrir(); });
    el.addEventListener('blur', fermer);
  }
}
