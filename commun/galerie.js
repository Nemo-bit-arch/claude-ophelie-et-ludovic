// Galerie : une rangée de tirages qui se balaie de gauche à droite (doigt, souris, pavé, clavier),
// et une visionneuse plein écran (balayage, flèches du clavier, Échap). Logique de rangée reprise de
// rangee() (Le Douze, builds/douze/douze.js), éprouvée au doigt et à la souris.
//
//   <div class="rangee" data-rangee> <button class="tirage" data-plein="media/photos/x-1600.jpg">…</button> … </div>
//   <dialog class="visionneuse" data-visionneuse> … </dialog>
const borne = (v, a, b) => Math.min(b, Math.max(a, v));
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function rangee(rail, quandAvance) {
  const elements = [...rail.children];
  const doux = reduit ? 'auto' : 'smooth';
  const max = () => Math.max(0, rail.scrollWidth - rail.clientWidth);
  const marge = () => parseFloat(getComputedStyle(rail).scrollPaddingLeft) || 0;
  const positions = () => elements.map(el => borne(el.offsetLeft - marge(), 0, max()));
  const poser = x => rail.scrollTo({ left: x, behavior: doux });
  function aller(sens) {
    const p = positions(), x = rail.scrollLeft;
    if (sens > 0) { for (const v of p) if (v > x + 4) return poser(v); return poser(max()); }
    for (let i = p.length - 1; i >= 0; i--) if (p[i] < x - 4) return poser(p[i]);
    poser(0);
  }

  let prevu = false;
  function suivre() {
    prevu = false;
    const m = max(), avance = m > 1 ? borne(rail.scrollLeft / m, 0, 1) : 0;
    rail.classList.toggle('au-debut', avance < 0.01);
    rail.classList.toggle('au-bout', avance > 0.99);
    quandAvance?.(avance);
  }
  rail.addEventListener('scroll', () => { if (!prevu) { prevu = true; requestAnimationFrame(suivre); } }, { passive: true });
  addEventListener('resize', suivre);

  // La souris attrape la rangée ; au relâcher, elle se pose sur le tirage suivant dans le sens du geste.
  let prise = null, jeton = 0;
  rail.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    prise = { x: e.clientX, depart: rail.scrollLeft, bouge: false };
  });
  addEventListener('pointermove', e => {
    if (!prise) return;
    const dx = e.clientX - prise.x;
    if (!prise.bouge && Math.abs(dx) > 6) { prise.bouge = true; jeton++; rail.classList.add('tire'); }
    if (prise.bouge) rail.scrollLeft = prise.depart - dx;
  });
  addEventListener('pointerup', () => {
    if (!prise) return;
    const geste = prise; prise = null;
    if (!geste.bouge) return;
    // Le clic qui suit un glisser ne doit pas ouvrir le tirage resté sous la souris.
    const bloque = ev => { ev.preventDefault(); ev.stopPropagation(); };
    rail.addEventListener('click', bloque, true);
    setTimeout(() => rail.removeEventListener('click', bloque, true), 0);
    const p = positions(), x = rail.scrollLeft, sens = x - geste.depart;
    let cible = p[0];
    if (sens > 30) { cible = max(); for (const v of p) if (v >= x - 2) { cible = v; break; } }
    else if (sens < -30) { cible = 0; for (let i = p.length - 1; i >= 0; i--) if (p[i] <= x + 2) { cible = p[i]; break; } }
    else p.forEach(v => { if (Math.abs(v - x) < Math.abs(cible - x)) cible = v; });
    // L'aimant reste coupé jusqu'à l'arrivée ; le jeton empêche une fin en retard de le rallumer.
    const mien = jeton;
    const finir = () => { rail.removeEventListener('scrollend', finir); if (mien === jeton) rail.classList.remove('tire'); };
    rail.addEventListener('scrollend', finir);
    setTimeout(finir, 900);
    poser(cible);
  });

  rail.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); aller(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); aller(-1); }
  });
  suivre();
  return { aller };
}

// Visionneuse plein écran : un <dialog> natif (focus piégé, Échap, retour du focus) avec balayage.
export function visionneuse(dialog, tirages) {
  const img = dialog.querySelector('[data-vue-image]');
  const legende = dialog.querySelector('[data-vue-legende]');
  const compteur = dialog.querySelector('[data-vue-compteur]');
  let i = 0;

  function montrer(n, sens = 0) {
    i = (n + tirages.length) % tirages.length;
    const t = tirages[i];
    const vignette = t.querySelector('img');
    img.classList.remove('entre-g', 'entre-d');
    void img.offsetWidth; // relance l'animation d'entrée
    img.src = t.dataset.plein;
    img.alt = vignette?.alt || '';
    if (sens && !reduit) img.classList.add(sens > 0 ? 'entre-d' : 'entre-g');
    if (legende) legende.textContent = t.dataset.legende || vignette?.alt || '';
    if (compteur) compteur.textContent = `${i + 1} / ${tirages.length}`;
    // Le suivant est préchargé pour que le balayage ne montre jamais une image vide.
    new Image().src = tirages[(i + 1) % tirages.length].dataset.plein;
  }
  tirages.forEach((t, n) => t.addEventListener('click', () => { montrer(n); dialog.showModal(); }));
  dialog.querySelector('[data-vue-suivant]')?.addEventListener('click', () => montrer(i + 1, 1));
  dialog.querySelector('[data-vue-precedent]')?.addEventListener('click', () => montrer(i - 1, -1));
  dialog.querySelector('[data-vue-fermer]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') montrer(i + 1, 1);
    if (e.key === 'ArrowLeft') montrer(i - 1, -1);
  });

  // Balayage au doigt : un geste horizontal net de plus de 50 px change de tirage.
  let x0 = null, y0 = null;
  dialog.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  dialog.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) montrer(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    x0 = y0 = null;
  });
  return { montrer };
}
