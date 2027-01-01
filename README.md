# ❦ Notre cabinet de lecture

Application web pour gérer une bibliothèque personnelle partagée à deux lecteurs, sur téléphone et sur ordinateur. Elle s'installe sur l'écran d'accueil comme une vraie application (nom court : **Ex-libris**) et fonctionne aussi sans réseau.

**Adresse :** https://cedcorouge-gif.github.io/ma-bibliotheque/

---

## Ce que fait l'application

- **Bibliothèque** : fiches de livres (titre, auteur, genres, éditeur, pages, parution, emplacement, couverture, résumé, notes, citations, note et coup de cœur).
- **Scan du code-barres** : en librairie, l'appli dit tout de suite si le livre est déjà à la maison, y compris dans une autre édition.
- **Recherche par ISBN** : Google Livres, puis la BnF, puis Open Library.
- **Mode inventaire** (onglet « À compléter ») : on scanne ses livres un par un pour associer chaque code-barres à la bonne fiche. L'éditeur, les pages et la couverture sont complétés au passage.
- **Plusieurs livres en un** (coffret, recueil, intégrale) et **plusieurs ISBN** par fiche (deux exemplaires de deux éditions).
- **Lectures** : qui lit quoi, À lire / En cours / Lu, plusieurs lectures possibles d'un même livre (relecture, autre lecteur).
- **Accueil** : statistiques par genre, par mois, par lecteur, par auteur, et le bilan de l'année.
- **Livres** : affichage en tableau ou par genre, avec les mêmes filtres (la liste d'envies est sous « Je le veux »).
- **Journal culturel** : sorties (théâtre, cinéma, musée, concert, opéra, danse, comédie musicale), vues ou à voir, avec avis, et **répliques à apprendre** avec un mode d'entraînement.
- **Réminiscences** : chaque lecteur se teste sur ce qu’il a lu et vu (questions automatiques tirées des fiches + cartes écrites à la main ou préparées par Claude), avec des révisions espacées.
- **Citations** classées par genre ; on choisit depuis la fiche celles qui figurent dans l’onglet.
- **Synchronisation** entre les appareils grâce à une base en ligne (Supabase).

---

## Installer l'application

**iPhone / iPad :** ouvrir l'adresse dans **Safari**, puis **Partager** › **Sur l'écran d'accueil** › **Ajouter**.

**Android :** ouvrir l'adresse dans **Chrome**, puis menu **⋮** › **Installer l'application**.

**Ordinateur (Chrome ou Edge) :** cliquer sur l'icône d'installation à droite de la barre d'adresse. L'appli peut ensuite être épinglée à la barre des tâches.

À la première ouverture, l'appli demande le **code d'accès** partagé.

---

## Mettre à jour l'application

1. Sur GitHub, ouvrir le dépôt, puis **Add file › Upload files**.
2. Déposer les fichiers modifiés (ils remplacent les anciens), puis **Commit changes**.
3. Attendre une dizaine de minutes (le temps que GitHub diffuse les fichiers), puis ouvrir l'appli : elle passe toute seule à la nouvelle version.

**Déposer tous les fichiers en une seule fois.** `index.html`, `style.css`, `app.js`, `data.js`, `memoire.js` et `sw.js` portent le même numéro de version (par exemple `biblio-v13`). L'appli ne change de version que lorsque les six sont à jour : tant qu'il en manque un, elle garde l'ancienne version complète.

---

## Base en ligne (Supabase)

Les livres, les couvertures et le journal culturel sont enregistrés dans un projet Supabase gratuit.

- **Installation initiale** : exécuter le contenu de `supabase.sql` dans **SQL Editor**. Il crée les tables `livres`, `couvertures` et `journal`, avec leurs règles d'accès.
- **Compte partagé** : un seul utilisateur (Authentication › Users). Son mot de passe sert de code d'accès.
- **Inscriptions fermées** : l'option *Allow new users to sign up* doit rester **désactivée**.
- **Mise en veille** : un projet gratuit se met en pause après environ 7 jours sans activité. Il suffit de le relancer depuis le tableau de bord Supabase.

---

## Sauvegarde

Bouton **« Sauvegarder (fichier) »** : il télécharge un fichier `.json` contenant tous les livres et le journal culturel. À faire de temps en temps et à garder en lieu sûr. **« Importer »** permet de le recharger.

---

## Sécurité : à respecter

- Ce dépôt est **public** : **ne jamais y déposer de fichier de sauvegarde** (`mes-livres.json` ou autre) ni aucune donnée de livres.
- `config.js` contient seulement l'adresse du projet et la clé **publique** (*publishable*) de Supabase. C'est normal : les données sont protégées par le code d'accès et par les règles de la base.
- **Ne jamais** mettre dans ce dépôt la clé secrète Supabase (*service_role* / *secret*), ni le code d'accès.

---

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | page de l'application |
| `app.js` | écrans et interactions |
| `memoire.js` | onglet Réminiscences (quiz, cartes, révisions espacées) |
| `data.js` | données, synchronisation, recherche ISBN, scan |
| `style.css` | charte graphique |
| `config.js` | connexion à Supabase (clé publique) |
| `sw.js` | fonctionnement hors ligne et mises à jour |
| `manifest.json` | nom et icônes de l'application installée |
| `supabase.sql` | création des tables de la base en ligne |
| `zxing.min.js` | lecture des codes-barres |
| `fonts/`, `icon-*.png`, `bandeau.jpg` | polices, icônes, image d'en-tête |

Application sans dépendance ni compilation : HTML, CSS et JavaScript simples, hébergés par GitHub Pages.
