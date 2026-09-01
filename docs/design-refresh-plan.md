# Plan de refonte du design — GroceryList

Objectif : passer du Bootstrap quasi par défaut à un design moderne, cohérent et accessible (direction « vert frais »), validé sur maquettes (`design-mockup-green.html`, `design-mockup-green-more.html`, `design-row-options.html`), sans changer les fonctionnalités.

## 0. Prérequis d'architecture (à régler avant tout)

Bootstrap est chargé **deux fois** : `App.js` importe le CSS compilé (`bootstrap/dist/css/bootstrap.min.css`) et `scss/main.scss` importe les sources SCSS. Le CSS compilé écrase toute personnalisation de variables SCSS. Il faut retirer l'import compilé de `App.js` et ne garder que la chaîne SCSS (`main.scss`), afin de pouvoir surcharger les variables Bootstrap (`$primary`, etc.) et brancher la palette.

## 1. Jetons de design (design tokens)

Créer `src/scss/_tokens.scss` importé en tête de `main.scss`, contenant :

- La palette en variables CSS : `--hunter-green #386641`, `--sage-green #6a994e`, `--yellow-green #a7c957`, `--vanilla-cream #f2e8cf`, plus les gris d'encre (`--ink`, `--ink-soft`, `--ink-faint`) déjà foncés pour respecter WCAG AA (contraste ≥ 4,5:1 — à revérifier avec un contrôleur).
- Les surcharges de variables Bootstrap **avant** l'import bootstrap : `$primary: #6a994e;`, `$border-radius`, `$font-family-base`, couleurs de danger, etc.
- Rayons, ombres (`--shadow`, `--shadow-btn`), et transitions standard, repris des maquettes.

Ajouter la police **Inter** (préconnect + `@import` Google Fonts, ou self-host dans `public/`) et la définir comme `$font-family-base`.

## 2. Styles globaux

Dans `main.scss` : fond dégradé de page (mint-cream + halos), `-webkit-font-smoothing`, et surtout une règle globale `:focus-visible` (anneau `--hunter-green`, offset 2px) sur liens, boutons, champs, cases et lignes cliquables. Media query `@media (pointer: coarse)` pour agrandir les zones de tap (cases à cocher, boutons d'action) à ~44px sans changer le visuel.

## 3. Refonte composant par composant

Chaque point = restyler le composant existant selon les maquettes, sans toucher à sa logique.

- **Navbar** (`navbar.component.js`) : barre dégradée hunter→sage, liens en pills, badge d'état serveur, avatar/menu utilisateur.
- **Liste des listes** (`lists/ListItem.jsx`, `Lists.jsx`, `EmptyLists.jsx`) : cartes avec barre d'accent pleine hauteur à gauche (coupée par l'arrondi via `overflow:hidden`), badge de type, date de modification en texte discret, nombre de produits à droite. Intégrer l'**état vide** (icône + titre + CTA) et un **skeleton** de chargement.
- **En-tête de liste** (`ListHeader.jsx`) : hero en dégradé doux, titre, sélecteur magasin (courses uniquement), menu roue crantée.
- **Barre d'ajout** (`ProductSearchBar.jsx`) : champ arrondi ; conserver les deux modes (autocomplete courses vs formulaire simple nom+lien+prix).
- **Produits d'une liste** (`ProductsByAisle.jsx`, `ProductItem.jsx`) :
  - Item aligné : nom sur la ligne de la checkbox, lien (icône + domaine) + prix en dessous, actions crayon/croix à droite (apparition au survol desktop, toujours visibles sur tactile via `@media (hover:none)`).
  - Rappel comportement : lien/prix **masqués** en mode courses, visibles en mode simple.
  - Ajouter le titre de section « À prendre » au-dessus des non-cochés ; onglets Panier/Suggestions restylés en segmented control.
- **Page Produits** (`products/…`) : formulaire d'ajout en carte crème, recherche, tri avec **indicateur de direction** (flèche sur le tri actif seulement), lignes avec rayon en texte discret (option A) + nombre d'ajouts, action destructive globale discrète.
- **Page Rayons** (`aisles/…`) : formulaire d'ajout, lignes avec badge « Par défaut » sur le rayon protégé (pas de suppression).
- **Page Magasins** (`magasins/…`) : cartes cliquables (ouvrent la config), édition/suppression en secondaire, action « Configurer » explicite.
- **Config magasin** (`magasin/Magasin.jsx`, `AisleOrderList.jsx`) : liste avec poignée de drag **et** boutons monter/descendre (alternative tactile + accessible clavier).
- **Auth** (`login`, `register`, `forgot-password`, `reset-password`, `verify-email`) : carte centrée avec liseré d'accent, champs avec libellés, œil afficher/masquer, liens. Ajouter `type="email"`, `autocomplete`, autofocus.
- **Mon compte** (`account.component.jsx`) : section changement de mot de passe avec `PasswordRules` restylé, zone de danger avec **confirmation par saisie** (« taper SUPPRIMER ») avant suppression de compte.
- **PasswordRules** (`reusable/PasswordRules.jsx`) : checklist verte/rouge, annoncée aux lecteurs d'écran (`aria-live="polite"`).

## 4. Passe accessibilité transverse

Contraste des textes secondaires (vérifier chaque couleur), focus clavier partout, cibles tactiles ≥ 44px, alternative clavier au glisser-déposer, libellés accessibles sur les boutons icônes (crayon, croix, œil, drag), `aria-live` sur les zones dynamiques (règles de mot de passe, toasts).

## 5. Passage à l'échelle & états

Recherche/tri **collants** (sticky) en haut des pages Produits et de la liste ouverte ; pagination ou défilement infini au-delà de quelques dizaines d'items ; états vides et squelettes systématisés (composants réutilisables `EmptyState` et `Skeleton`).

## 6. Vérification

- Contrôle de contraste WCAG AA sur toutes les paires texte/fond.
- Navigation complète au clavier (focus visible, ordre logique, drag alternatif).
- Test tactile réel (cibles, actions visibles) sur mobile/PWA.
- Revue visuelle écran par écran contre les maquettes.
- Non-régression fonctionnelle (aucun changement de logique attendu).

## Ordre de mise en œuvre suggéré

1. Prérequis + tokens + police + styles globaux (socle).
2. Navbar + liste des listes + liste ouverte (le cœur de l'usage).
3. Pages de gestion (Produits, Rayons, Magasins, config magasin).
4. Auth + Mon compte.
5. Passe accessibilité + états vides/skeletons + sticky/scale.
6. Vérification finale.
