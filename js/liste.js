// Liste de mariage : filtres (onglets de répertoire), tri, fiches, étiquettes-cadeaux.
import { objets } from '../commun/objets.js';
import { WHATSAPP, NOMS, MOBILE_MONEY, ARTICLES, EXEMPLES } from './liste-donnees.js';

const demo = new URLSearchParams(location.search).has('demo');
const articles = (demo && !ARTICLES.length ? EXEMPLES : ARTICLES).map(a => ({
  ...a, offert: !!a.offert || (a.restant === 0),
}));

const grille = document.querySelector('[data-grille]');
const onglets = document.querySelector('[data-onglets]');
const tri = document.querySelector('[data-tri]');
const vide = document.querySelector('[data-vide]');
const outils = document.querySelector('[data-outils]');
const compteur = document.querySelector('[data-compteur]');
const aussi = document.querySelector('[data-autrement]');
if (demo) document.querySelector('[data-demo]').hidden = false;

const prix = n => new Intl.NumberFormat('fr-FR').format(n).replace(/ /g, ' ') + ' F CFA';
const categories = [...new Set(articles.map(a => a.categorie))];
let filtre = 'tout';

function messageOffre(a) {
  return `Bonjour ${NOMS}, je souhaite vous offrir : ${a.nom}${a.ref ? ` (réf. ${a.ref})` : ''}, ${prix(a.prix)}.`;
}

function fiche(a) {
  const el = document.createElement('article');
  el.className = 'fiche' + (a.offert ? ' offerte' : '');
  const cat = document.createElement('p'); cat.className = 'fiche-categorie'; cat.textContent = a.categorie;
  const nom = document.createElement('h3'); nom.textContent = a.nom;
  const p = document.createElement('p'); p.className = 'fiche-prix'; p.textContent = prix(a.prix);
  el.append(cat, nom, p);
  if (a.ref) { const r = document.createElement('p'); r.className = 'fiche-ref'; r.textContent = `Réf. ${a.ref}`; el.append(r); }
  if (a.offert) {
    const s = document.createElement('p'); s.className = 'fiche-offert';
    s.innerHTML = '<span class="sceau-offert" aria-hidden="true">Offert<br>♥</span><span>Déjà offert, merci !</span>';
    el.append(s);
  } else {
    if (a.restant && a.total) { const q = document.createElement('p'); q.className = 'fiche-reste'; q.textContent = `Encore ${a.restant} sur ${a.total}`; el.append(q); }
    const lien = document.createElement('a');
    lien.className = 'cadeau-etiquette'; lien.dataset.objet = '';
    lien.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(messageOffre(a))}`;
    lien.target = '_blank'; lien.rel = 'noopener';
    lien.setAttribute('aria-label', `Je l'offre : ${a.nom}`);
    lien.innerHTML = '<span class="cadeau-oeillet" aria-hidden="true"></span><span class="cadeau-texte">Je l’offre<small>par WhatsApp</small></span>';
    el.append(lien);
  }
  return el;
}

function dessiner() {
  let liste = articles.filter(a => filtre === 'tout' ? true : filtre === 'dispo' ? !a.offert : a.categorie === filtre);
  const ordre = tri.value;
  liste = [...liste].sort((a, b) => ordre === 'asc' ? a.prix - b.prix : ordre === 'desc' ? b.prix - a.prix
    : (a.offert - b.offert) || categories.indexOf(a.categorie) - categories.indexOf(b.categorie) || a.prix - b.prix);
  grille.replaceChildren(...liste.map(fiche));
  compteur.textContent = `${liste.length} article${liste.length > 1 ? 's' : ''} affiché${liste.length > 1 ? 's' : ''}`;
  objets(grille);
}

function onglet(cle, libelle) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'onglet-classeur'; b.dataset.objet = ''; b.dataset.cle = cle;
  b.setAttribute('aria-pressed', String(cle === filtre));
  b.textContent = libelle;
  return b;
}

if (!articles.length) {
  outils.hidden = true; grille.hidden = true; compteur.hidden = true; vide.hidden = false;
} else {
  const dispo = articles.filter(a => !a.offert).length;
  onglets.append(onglet('tout', `Tout (${articles.length})`), onglet('dispo', `Disponibles (${dispo})`), ...categories.map(c => onglet(c, c)));
  onglets.addEventListener('click', e => {
    const b = e.target.closest('.onglet-classeur'); if (!b) return;
    filtre = b.dataset.cle;
    onglets.querySelectorAll('.onglet-classeur').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    dessiner();
  });
  tri.addEventListener('change', dessiner);
  dessiner();
}

// Autre façon de participer : mobile money (bloc masqué tant qu'aucun numéro n'est donné)
if (MOBILE_MONEY.length) {
  aussi.hidden = false;
  const zone = aussi.querySelector('[data-numeros]');
  for (const m of MOBILE_MONEY) {
    const c = document.createElement('button');
    c.type = 'button'; c.className = 'carte-visite'; c.dataset.objet = '';
    c.innerHTML = `<span class="carte-role"></span><span class="carte-nom"></span><span class="carte-tel"></span><span class="carte-geste">Copier le numéro</span>`;
    c.querySelector('.carte-role').textContent = m.reseau;
    c.querySelector('.carte-nom').textContent = m.titulaire || '';
    c.querySelector('.carte-tel').textContent = m.numero;
    c.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(m.numero); c.querySelector('.carte-geste').textContent = 'Numéro copié'; } catch { c.querySelector('.carte-geste').textContent = m.numero; }
    });
    zone.append(c);
  }
  objets(zone);
}
objets();
