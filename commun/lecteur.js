// Lecteur de musique de fond, visible et utilisable au doigt comme à la souris.
// Le son ne part qu'après un geste du visiteur (règle des navigateurs) : ici, la rupture du cachet.
// Le volume passe par Web Audio (GainNode), seul moyen de le régler et de faire des fondus sur iPhone,
// où audio.volume est en lecture seule.
//
//   const lecteur = creerLecteur(document.querySelector('[data-lecteur]'));
//   lecteur.lancer();     // fondu d'entrée, à appeler dans un geste
//
// Balisage attendu (voir index.html) :
//   <div class="lecteur" data-lecteur data-source="media/musique/musique.mp3">
//     <button class="lecteur-disque" data-lecteur-bascule>…</button>
//     <span class="lecteur-titre">…</span>
//     <input class="lecteur-volume" type="range" min="0" max="100" value="70" data-lecteur-volume>
//   </div>
export function creerLecteur(racine, { volume = 0.7, fondu = 1.8 } = {}) {
  if (!racine) return { lancer() {}, basculer() {} };
  const bascule = racine.querySelector('[data-lecteur-bascule]');
  const curseur = racine.querySelector('[data-lecteur-volume]');
  const audio = new Audio();
  audio.src = racine.dataset.source;
  audio.loop = true;
  audio.preload = 'none';
  audio.crossOrigin = 'anonymous';

  let ctx = null, gain = null, niveau = volume, actif = false, voulu = false;
  try { const v = localStorage.getItem('lecteur-volume'); if (v !== null) niveau = +v; } catch {}
  if (curseur) curseur.value = Math.round(niveau * 100);

  function brancher() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    gain = ctx.createGain();
    gain.gain.value = 0;
    ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
  }
  function regler(cible, duree) {
    if (gain) {
      const t = ctx.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(cible, t + duree);
    } else {
      audio.volume = cible; // repli sans Web Audio
    }
  }
  function etat(joue) {
    actif = joue;
    racine.classList.toggle('joue', joue);
    bascule?.setAttribute('aria-pressed', String(joue));
    bascule?.setAttribute('aria-label', joue ? 'Mettre la musique en pause' : 'Lancer la musique');
  }

  async function lancer() {
    voulu = true;
    brancher();
    try {
      if (ctx?.state === 'suspended') await ctx.resume();
      await audio.play();
      regler(niveau, fondu);
      etat(true);
    } catch {
      etat(false); // fichier absent ou lecture refusée : le bouton reste là pour réessayer
      racine.classList.add('muet');
    }
  }
  function pause() {
    voulu = false;
    regler(0, .5);
    setTimeout(() => { if (!voulu) audio.pause(); }, 520);
    etat(false);
  }
  const basculer = () => (actif ? pause() : lancer());

  bascule?.addEventListener('click', basculer);
  curseur?.addEventListener('input', () => {
    niveau = curseur.value / 100;
    regler(niveau, .08);
    try { localStorage.setItem('lecteur-volume', String(niveau)); } catch {}
  });
  audio.addEventListener('error', () => racine.classList.add('muet'));
  // Onglet caché : on suspend, et l'on reprend au retour si la musique jouait.
  document.addEventListener('visibilitychange', () => {
    if (!voulu) return;
    if (document.hidden) audio.pause(); else audio.play().catch(() => {});
  });

  return { lancer, pause, basculer, get actif() { return actif; } };
}
