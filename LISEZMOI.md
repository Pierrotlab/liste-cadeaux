# 🎁 Ma liste d'envies : mode d'emploi

## Contenu du dossier

```
site/
├── index.html        → la page (pas besoin d'y toucher)
├── style.css         → le design (pas besoin d'y toucher)
├── app.js            → le fonctionnement (pas besoin d'y toucher)
├── config.js         → ⚙️ ton prénom, ta date d'anniversaire, la config Firebase
├── cadeaux.json      → 🎁 TA LISTE : c'est ici que tu ajoutes tes idées
├── firestore.rules   → les règles de sécurité à coller dans Firebase
├── LISEZMOI.md       → ce fichier
└── images/
    ├── intercom.png
    ├── manteau.png
    └── parfum.png
```

---

## 1. Mettre le site sur GitHub Pages

1. Sur github.com, crée un nouveau dépôt **public** (ex. `liste-cadeaux`).
2. Clique sur **Add file → Upload files**, puis glisse **le contenu** du dossier `site/` (pas le dossier lui-même : `index.html` doit être à la racine du dépôt). Valide avec **Commit changes**.
3. Va dans **Settings → Pages**. Dans *Source*, choisis **Deploy from a branch**, branche **main**, dossier **/ (root)**, puis **Save**.
4. Une à deux minutes plus tard, ton site est en ligne à l'adresse `https://TON-PSEUDO.github.io/liste-cadeaux/`.

Tant que Firebase n'est pas configuré, un bandeau jaune « Mode démo » s'affiche. Le site marche, mais les réservations restent dans le navigateur de chaque personne.

---

## 2. Configurer Firebase (≈ 5 minutes)

### a) Créer le projet
1. Va sur <https://console.firebase.google.com> et clique sur **Créer un projet**.
2. Donne-lui un nom (ex. `liste-cadeaux-pierre`). Tu peux désactiver Google Analytics, il ne sert à rien ici.

### b) Créer la base de données
1. Dans le menu de gauche : **Créer → Firestore Database → Créer une base de données**.
2. Choisis un emplacement en Europe (ex. `eur3` ou `europe-west`).
3. Choisis **Démarrer en mode production**.

### c) Coller les règles de sécurité
1. Toujours dans Firestore Database, ouvre l'onglet **Règles**.
2. Efface tout, colle **tout le contenu** du fichier `firestore.rules`, puis clique sur **Publier**.

Ces règles empêchent de réserver un cadeau déjà pris et d'annuler sans le bon code. Elles rendent aussi les codes illisibles.

### d) Récupérer la config web
1. Clique sur la roue dentée ⚙️ en haut à gauche → **Paramètres du projet**.
2. En bas, dans *Vos applications*, clique sur l'icône **`</>`** (Web).
3. Donne un surnom (ex. `site`). **Ne coche pas** Firebase Hosting, puis clique sur **Enregistrer l'application**.
4. Firebase affiche un bloc `const firebaseConfig = { apiKey: "...", ... }`. Copie les valeurs dans `config.js` :

```js
firebase: {
  apiKey: "AIza....",
  authDomain: "liste-cadeaux-pierre.firebaseapp.com",
  projectId: "liste-cadeaux-pierre",
  storageBucket: "liste-cadeaux-pierre.firebasestorage.app",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
}
```

Ces clés peuvent être publiques sans problème : ce sont les règles de l'étape c) qui protègent les données.

### e) Envoyer la modif sur GitHub
Remplace `config.js` dans ton dépôt (**Add file → Upload files**, ou clique sur le fichier puis sur le crayon ✏️ pour l'éditer directement sur GitHub). Le bandeau jaune disparaît et les réservations deviennent partagées entre tout le monde.

### Bonus : remettre un cadeau à zéro toi-même
Dans Firestore Database → **Données** → collection `reservations`, supprime le document du cadeau (son nom est l'`id` du cadeau). Supprime aussi celui de la collection `codes`.

---

## 3. Ajouter une idée de cadeau

1. Mets la photo dans `images/` (ex. `images/boots.png`). L'idéal est un fond blanc : il se fond alors dans la couleur de la carte.
2. Dans `cadeaux.json`, copie un bloc et modifie-le :

```json
{
  "id": "boots-snowboard-burton",
  "titre": "Boots de snowboard Burton",
  "image": "images/boots.png",
  "prix": 199.99,
  "lien": "https://...",
  "details": ["Pointure : 43", "Couleur : noir"]
}
```

3. **Attention aux virgules** : chaque bloc `{ ... }` est séparé du suivant par une virgule, mais il n'y en a pas après le dernier.

### Tous les champs possibles

| Champ | Obligatoire | À quoi ça sert |
|---|---|---|
| `id` | ✅ | Identifiant unique, sans espaces ni accents. **Ne le change jamais** une fois en ligne, sinon la réservation est perdue. |
| `titre` | ✅ | Nom du cadeau |
| `image` | | Chemin de la photo. Sans image, un 🎁 s'affiche. |
| `prix` | | Un nombre avec un point : `89.99` |
| `variantes` | | Plusieurs tailles ou prix, ex. `[{ "nom": "30 mL", "prix": 11.95 }]`. Le site affiche alors « dès 11,95 € ». |
| `lien` | | Lien vers le site marchand (bouton « Voir ↗ ») |
| `details` | | Un texte, ou une liste de textes : taille, couleur… |
| `dejaPris` | | `true` si quelqu'un te l'a déjà promis en vrai. Le cadeau s'affiche alors « Réservé » et personne ne peut annuler. |

### Les idées « en réflexion »
En bas de `cadeaux.json`, la liste `enReflexion` contient des idées encore floues. Elles s'affichent en petites étiquettes et ne sont pas réservables. Quand une idée est prête, retire-la de cette liste et crée un vrai bloc cadeau.

---

## 4. Tester sur ton ordinateur (optionnel)

Si tu ouvres `index.html` en double-cliquant dessus, la liste ne se charge pas : le navigateur bloque la lecture du JSON en local. Utilise plutôt :
- **VS Code** avec l'extension *Live Server* (clic droit → *Open with Live Server*),
- ou, dans un terminal ouvert dans le dossier : `python -m http.server`, puis ouvre <http://localhost:8000>.

Sinon, mets directement tes fichiers sur GitHub : le site se met à jour en une minute environ.
