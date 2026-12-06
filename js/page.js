// Mariage civil de Claude Ophélie NGUEBA et Ludovic MEWONO : orchestration de la page.
import { ouvrirEnveloppe } from '../commun/enveloppe.js';
import { creerLecteur } from '../commun/lecteur.js';
import { rangee, visionneuse } from '../commun/galerie.js';
import { objets } from '../commun/objets.js';

// Réglages propres au couple (à confirmer par les mariés, voir textes.md)
const COUPLE = {
  noms: 'Claude Ophélie et Ludovic',
  whatsapp: '24104296764',            // numéro de la cliente (+241 04 29 67 64) : reçoit les réponses, à confirmer
  date: '26 décembre 2026',
  // 26/12/2026, heures de Libreville (UTC+1)
  mairie: { debut: '20261226T141500Z', fin: '20261226T160000Z', lieu: "Mairie d'Akanda, Gabon" },
  soiree: { debut: '20261226T181900Z', fin: '20261226T225900Z', lieu: 'Salle Kaky Disco, Libreville, Gabon' },
};
const parametres = new URLSearchParams(location.search);
const invite = (parametres.get('invite') || '').trim().slice(0, 60);

// ---------- Destinataire nominatif : ?invite=Famille%20Ondo ----------
if (invite) {
  document.querySelector('[data-destinataire]').textContent = `À l'attention de ${invite}`;
  const champ = document.querySelector('[data-reponse] [name="nom"]');
  if (champ) champ.value = invite;
}

// ---------- Musique et enveloppe ----------
const lecteurRacine = document.querySelector('[data-lecteur]');
const lecteur = creerLecteur(lecteurRacine);
const etatLecteur = document.querySelector('[data-lecteur-etat]');
new MutationObserver(() => {
  etatLecteur.textContent = lecteurRacine.classList.contains('joue') ? 'En lecture' : 'Musique';
}).observe(lecteurRacine, { attributes: true, attributeFilter: ['class'] });

ouvrirEnveloppe({
  racine: '#enveloppe',
  surOuverture: () => lecteur.lancer(),
  surFin: () => document.querySelector('#accueil .noms')?.focus?.(),
});
if (parametres.has('ouvert')) { // pour les tests et les captures
  document.querySelector('#enveloppe').hidden = true;
  document.documentElement.classList.replace('pli-ferme', 'pli-ouvert');
}

objets();

// ---------- Compte à rebours ----------
const compte = document.querySelector('[data-compte]');
if (compte) {
  const cible = new Date(compte.dataset.compte).getTime();
  const [j, h, m] = ['[data-j]', '[data-h]', '[data-m]'].map(s => compte.querySelector(s));
  const maj = () => {
    const reste = Math.max(0, cible - Date.now());
    j.textContent = String(Math.floor(reste / 864e5));
    h.textContent = String(Math.floor(reste % 864e5 / 36e5)).padStart(2, '0');
    m.textContent = String(Math.floor(reste % 36e5 / 6e4)).padStart(2, '0');
    if (!reste) compte.querySelector('.compte-titre').textContent = 'Le registre est signé';
  };
  maj();
  setInterval(maj, 30000);
}

// ---------- Sommaire (le signet) ----------
const signet = document.querySelector('.signet');
const sommaire = document.querySelector('#sommaire');
function sommaireOuvert(ouvert) {
  sommaire.hidden = !ouvert;
  signet.setAttribute('aria-expanded', String(ouvert));
  document.documentElement.style.overflow = ouvert ? 'hidden' : '';
  if (ouvert) sommaire.querySelector('a')?.focus();
}
signet.addEventListener('click', () => sommaireOuvert(sommaire.hidden));
sommaire.addEventListener('click', e => { if (e.target.closest('a')) sommaireOuvert(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !sommaire.hidden) { sommaireOuvert(false); signet.focus(); } });

// ---------- Apparitions au défilement ----------
const vus = new IntersectionObserver(entrees => entrees.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('vu'); vus.unobserve(e.target); }
}), { rootMargin: '0px 0px -8% 0px', threshold: .12 });
document.querySelectorAll('.revele').forEach(el => vus.observe(el));

// ---------- Plans : chargés seulement à l'approche ----------
const plans = new IntersectionObserver(entrees => entrees.forEach(e => {
  if (!e.isIntersecting) return;
  const div = e.target;
  const f = document.createElement('iframe');
  f.title = `Plan : ${div.dataset.plan}`;
  f.loading = 'lazy';
  f.referrerPolicy = 'no-referrer-when-downgrade';
  f.src = `https://maps.google.com/maps?q=${encodeURIComponent(div.dataset.plan)}&z=15&output=embed`;
  div.appendChild(f);
  plans.unobserve(div);
}), { rootMargin: '400px 0px' });
document.querySelectorAll('[data-plan]').forEach(el => plans.observe(el));

// ---------- Agenda : le tampon (deux rendez-vous : la mairie, puis la soirée) ----------
document.querySelector('[data-agenda]')?.addEventListener('click', e => {
  const b = e.currentTarget;
  b.classList.add('frappe');
  const horodatage = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const evenement = (cle, e, titre, description) => [
    'BEGIN:VEVENT', `UID:mariage-${cle}-${e.debut}@mayi`, `DTSTAMP:${horodatage}`,
    `DTSTART:${e.debut}`, `DTEND:${e.fin}`, `SUMMARY:${titre}`, `LOCATION:${e.lieu}`,
    `DESCRIPTION:${description}`, 'END:VEVENT'];
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mayi Experiences//Invitation//FR',
    ...evenement('mairie', COUPLE.mairie, `Mariage civil de ${COUPLE.noms}`,
      "Accueil des invités de 15 h 15 à 15 h 45\\, arrivée du marié à 16 h\\, de la mariée à 16 h 16."),
    ...evenement('soiree', COUPLE.soiree, `Soirée de mariage de ${COUPLE.noms}`, 'Soirée à partir de 19 h 19.'),
    'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = 'mariage-claude-ophelie-ludovic.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});

// ---------- Galerie ----------
const rail = document.querySelector('[data-rangee]');
const avance = document.querySelector('.rangee-avance');
if (rail) {
  rangee(rail, v => avance?.style.setProperty('--avance', v.toFixed(3)));
  visionneuse(document.querySelector('[data-visionneuse]'), [...rail.querySelectorAll('.tirage')]);
}

// ---------- Réponse : on signe le registre ----------
const form = document.querySelector('[data-reponse]');
const erreur = form?.querySelector('[data-erreur]');
form?.addEventListener('submit', e => {
  e.preventDefault();
  const d = new FormData(form);
  const nom = (d.get('nom') || '').trim();
  const presence = d.get('presence');
  const manque = !nom ? 'Merci d’indiquer vos nom et prénom.' : !presence ? 'Merci de nous dire si vous serez présent.' : '';
  if (manque) {
    erreur.textContent = manque; erreur.hidden = false;
    form.querySelector(!nom ? '[name="nom"]' : '[name="presence"]').focus();
    return;
  }
  erreur.hidden = true;
  const sig = form.querySelector('.signature');
  sig.classList.add('signe');
  const nombre = d.get('nombre'), mot = (d.get('mot') || '').trim();
  const texte = presence === 'present'
    ? `Bonjour ${COUPLE.noms}, ${nom} confirme sa présence à votre mariage civil du ${COUPLE.date} (${nombre} personne${nombre > 1 ? 's' : ''}).`
    : `Bonjour ${COUPLE.noms}, ${nom} ne pourra malheureusement pas être présent le ${COUPLE.date}.`;
  const message = mot ? `${texte}\n\n« ${mot} »` : texte;
  try { localStorage.setItem('reponse-ngueba-mewono', JSON.stringify({ nom, presence, nombre, mot, le: Date.now() })); } catch {}
  setTimeout(() => {
    form.hidden = true;
    const bloc = document.querySelector('[data-enregistre]');
    bloc.querySelector('[data-enregistre-texte]').textContent = presence === 'present'
      ? `Merci, ${nom}. Les mariés se réjouissent de vous accueillir. Pour que votre réponse leur parvienne, remettez-la-leur d’un geste.`
      : `Merci, ${nom}. Votre absence sera regrettée. Pour que votre réponse parvienne aux mariés, remettez-la-leur d’un geste.`;
    bloc.querySelector('[data-whatsapp]').href = `https://wa.me/${COUPLE.whatsapp}?text=${encodeURIComponent(message)}`;
    bloc.hidden = false;
    bloc.focus();
  }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1200);
});

// ---------- Livre d'or ----------
const mots = document.querySelector('[data-mots]');
const motForm = document.querySelector('[data-mot-form]');
const motErreur = motForm?.querySelector('[data-mot-erreur]');
function ajouterMot({ nom, mot }, nouveau) {
  mots.querySelector('.mot-vide')?.remove(); // la page blanche cède la place au premier mot
  const li = document.createElement('li');
  li.className = 'mot' + (nouveau ? ' nouveau' : '');
  const p = document.createElement('p'); p.textContent = mot;
  const c = document.createElement('cite'); c.textContent = nom;
  li.append(p, c);
  mots.prepend(li);
}
let livre = [];
try { livre = JSON.parse(localStorage.getItem('livre-ngueba-mewono') || '[]'); } catch {}
livre.forEach(m => ajouterMot(m, false));
motForm?.addEventListener('submit', e => {
  e.preventDefault();
  const d = new FormData(motForm);
  const nom = (d.get('nom') || '').trim(), mot = (d.get('mot') || '').trim();
  if (!nom || !mot) {
    motErreur.textContent = !nom ? 'Merci d’indiquer votre nom.' : 'Votre mot est encore vide.';
    motErreur.hidden = false;
    return;
  }
  motErreur.hidden = true;
  ajouterMot({ nom, mot }, true);
  livre.push({ nom, mot });
  try { localStorage.setItem('livre-ngueba-mewono', JSON.stringify(livre.slice(-30))); } catch {}
  motForm.reset();
});
