// Données de la liste de mariage. C'est le SEUL fichier à modifier pour la mettre à jour.
// Tant que ARTICLES est vide, la page affiche « la liste est en préparation » (rien n'est inventé).
// Ajoutez ?demo à l'adresse de la page pour la voir avec des articles d'exemple.

// Numéro qui reçoit les « Je l'offre » (même numéro que les réponses ; à confirmer par les mariés)
export const WHATSAPP = '24104296764';
export const NOMS = 'Claude Ophélie et Ludovic';

// Mobile money : { reseau: 'Airtel Money', numero: '07 00 00 00', titulaire: 'Nom' } (vide = bloc masqué)
export const MOBILE_MONEY = [];

// Un article : { id, categorie, nom, prix (en F CFA), ref (facultatif), restant et total (facultatifs), offert: true }
// Pour marquer un article « offert », passer offert à true, ou restant à 0.
export const ARTICLES = [];

// Articles d'exemple, visibles seulement avec ?demo (pour montrer le fonctionnement)
export const EXEMPLES = [];
