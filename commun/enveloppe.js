// Enveloppe d'ouverture : le visiteur presse le cachet, la cire se fend en deux, le rabat bascule,
// la carte sort puis grandit jusqu'à devenir la page. Le même geste lance la musique (les navigateurs
// mobiles n'autorisent le son qu'après un geste). Commun aux versions État civil et Coutume.
//
//   ouvrirEnveloppe({ racine: '#enveloppe', surOuverture: () => lecteur.lancer() })
//
// Repères (secondes depuis la pression) :
//   0,00  la fissure court sur la cire (0,42 s)
//   0,42  les deux moitiés se séparent et tombent, éclats (0,7 s)
//   0,55  le rabat bascule de 180° (0,95 s, power3.inOut)
//   1,35  la carte sort de la poche (0,85 s, power2.out)
//   2,15  l'enveloppe tombe, la carte grandit jusqu'à remplir l'écran (1,05 s, power3.inOut)
//   3,05  le voile s'efface, l'événement « enveloppe-ouverte » part
import { gsap } from 'gsap';

export function ouvrirEnveloppe({ racine = '#enveloppe', surOuverture = () => {}, surFin = () => {} } = {}) {
  const pli = typeof racine === 'string' ? document.querySelector(racine) : racine;
  if (!pli) return;
  const cachet = pli.querySelector('.pli-cachet');
  const env = pli.querySelector('.pli-env');
  const rabat = pli.querySelector('.pli-rabat');
  const carte = pli.querySelector('.pli-carte');
  const poche = pli.querySelector('.pli-poche');
  const dos = pli.querySelector('.pli-dos');
  const fissure = pli.querySelector('.cachet-fissure path');
  const [moitieG, moitieD] = pli.querySelectorAll('.cachet-moitie');
  const textes = pli.querySelectorAll('.pli-consigne, .pli-adresse');
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.documentElement.classList.add('pli-ferme');
  let parti = false;

  const finir = () => {
    pli.hidden = true;
    document.documentElement.classList.remove('pli-ferme');
    document.documentElement.classList.add('pli-ouvert');
    document.dispatchEvent(new CustomEvent('enveloppe-ouverte'));
    surFin();
  };

  function partir() {
    if (parti) return;
    parti = true;
    cachet.disabled = true;
    surOuverture();

    if (reduit) {
      gsap.to(pli, { opacity: 0, duration: .5, onComplete: finir });
      return;
    }

    const tl = gsap.timeline({ onComplete: finir });
    pli.chronologie = tl; // accessible aux tests (pause et lecture image par image)

    // 1. La fissure court sur la cire, le cachet s'enfonce sous le doigt
    tl.to(fissure, { strokeDashoffset: 0, duration: .42, ease: 'power1.in' }, 0)
      .to([moitieG, moitieD], { scale: .94, duration: .18, ease: 'power2.out' }, 0)
      .to(env, { x: 2, duration: .05, repeat: 3, yoyo: true, ease: 'none' }, .36)
      .to(textes, { opacity: 0, y: 8, duration: .4, ease: 'power2.in' }, .1);

    // 2. La cire se brise : chaque moitié pivote vers l'extérieur et tombe
    tl.to(moitieG, { x: -38, y: 120, rotation: -34, opacity: 0, duration: .75, ease: 'power2.in' }, .42)
      .to(moitieD, { x: 42, y: 135, rotation: 41, opacity: 0, duration: .8, ease: 'power2.in' }, .44)
      .to(fissure, { opacity: 0, duration: .1 }, .42)
      .add(() => eclats(cachet), .42);

    // 3. Le rabat bascule et montre sa doublure ; à mi-course il passe derrière la carte
    tl.add(() => pli.classList.add('pli-ouvre'), .6)
      .to(rabat, { rotationX: 180, duration: .95, ease: 'power3.inOut' }, .55)
      .set(rabat, { zIndex: 0 }, 1.02);

    // 4. La carte sort de la poche
    tl.to(carte, { yPercent: -58, duration: .85, ease: 'power2.out' }, 1.35)
      .set(carte, { zIndex: 5 }, 2.12);

    // 5. L'enveloppe tombe, la carte vient au centre et grandit jusqu'à couvrir l'écran
    // Les valeurs sont calculées au moment où ce plan commence, carte déjà sortie.
    // (mesure faite dans la première valeur : un callback serait sauté par seek() pendant les tests)
    let r;
    tl.to(carte, {
        x: () => { r = carte.getBoundingClientRect(); return innerWidth / 2 - (r.left + r.width / 2); },
        y: () => innerHeight / 2 - (r.top + r.height / 2),
        scale: () => Math.max(innerWidth / r.width, innerHeight / r.height) * 1.04,
        duration: 1.05, ease: 'power3.inOut'
      }, 2.15)
      .to(carte.children, { opacity: 0, duration: .45, ease: 'power1.in' }, 2.15)
      .to([dos, poche, rabat], { y: () => innerHeight * .9, rotation: 4, opacity: 0, duration: .95, ease: 'power3.in' }, 2.15)
      .to(env, { filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))', duration: .4 }, 2.15)
      .to(pli, { opacity: 0, duration: .55, ease: 'power1.inOut' }, 2.75);
  }

  // Un simple toucher suffit : la fissure se dessine sous le doigt puis la cire cède.
  cachet.addEventListener('click', partir);
  return { partir };
}

// Petits éclats de cire projetés au moment de la cassure
function eclats(cachet) {
  const parent = cachet.parentElement;
  const r = cachet.getBoundingClientRect(), p = parent.getBoundingClientRect();
  const cx = r.left - p.left + r.width / 2, cy = r.top - p.top + r.height / 2;
  for (let i = 0; i < 7; i++) {
    const e = document.createElement('span');
    e.className = 'eclat';
    e.style.left = `${cx}px`; e.style.top = `${cy}px`;
    parent.appendChild(e);
    const angle = (-90 + (i - 3) * 26 + (Math.random() * 14 - 7)) * Math.PI / 180;
    const dist = 40 + Math.random() * 46;
    gsap.fromTo(e, { scale: .6 + Math.random() * .7, rotation: Math.random() * 180 },
      { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist * .55 + 90, rotation: '+=220', opacity: 0,
        duration: .8 + Math.random() * .3, ease: 'power2.in', onComplete: () => e.remove() });
  }
}
