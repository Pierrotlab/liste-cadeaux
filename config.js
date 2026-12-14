// =============================================================
//  CONFIGURATION DU SITE — c'est le seul fichier .js à modifier
// =============================================================

export const CONFIG = {
  // Ton prénom, affiché en grand en haut de la page
  prenom: "Pierre",

  // Date de ton anniversaire au format "MM-JJ" (ex : "03-27" pour le 27 mars).
  // Laisse "" pour n'afficher que le compte à rebours de Noël.
  anniversaire: "01-01",

  // Colle ici la config de ton projet Firebase (voir LISEZMOI.md, étape 2).
  // Tant que projectId est vide, le site tourne en « mode démo » :
  // les réservations ne sont enregistrées que dans ton navigateur.
  firebase: {
    apiKey: "AIzaSyB28zog1ZO8DfPXroqZfv6Fnw9BmTzhpm8",
    authDomain: "listecadeaux-f2f63.firebaseapp.com",
    projectId: "listecadeaux-f2f63",
    storageBucket: "listecadeaux-f2f63.firebasestorage.app",
    messagingSenderId: "471245096922",
    appId: "1:471245096922:web:7727fb2b2da9137e4fe2e3"
  }
};
