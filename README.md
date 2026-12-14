# Sudoku Retors

Application web installable (PWA) qui **génère des grilles de Sudoku 9×9 classiques de niveau « Retors »** : symétrie centrale, 22 à 26 indices, solution unique, résolution sans aucun pari. Tout est calculé sur l'appareil, hors ligne.

## Lancer

```sh
npm install
npm run dev        # développement (http://localhost:5173)
npm run build      # production dans dist/
npm run preview    # tester le build (service worker actif)
npm test           # vérifie le moteur (30 grilles), la logique de jeu et le PDF
```

Node 18 ou plus récent.

## Ce que fait « Retors »

Une grille n'est acceptée que si toutes ces conditions sont réunies (`src/engine/generator.js`) :

1. **Symétrie centrale** : la case *i* et la case *80 − i* sont toutes deux indices ou toutes deux vides.
2. **22 à 26 indices.**
3. **Solution unique**, vérifiée par un solveur indépendant qui compte les solutions.
4. **Résoluble sans deviner** avec des techniques humaines (`src/engine/rater.js`).
5. **Au moins une technique avancée nécessaire** : X-Wing, XY-Wing ou Espadon. Singletons, candidats bloqués, paires et triplets ne suffisent pas.

Le nombre d'indices seul ne mesure pas la difficulté : c'est la technique requise qui la définit.

Techniques évaluées, par niveau : singleton nu (1), singleton caché (2), candidats bloqués (3), paire nue (4), paire cachée (5), triplet nu (6), triplet caché (7), X-Wing (8), XY-Wing (9), Espadon (10). L'évaluateur applique toujours la technique la plus simple disponible, donc le niveau mesuré est le minimum réellement requis.

### Réglages

Dans `RETORS` (`src/engine/generator.js`) :

| Réglage | Valeur | Effet |
|---|---|---|
| `minClues` / `maxClues` | 22 / 26 | plage d'indices |
| `minLevel` | 8 | niveau minimal de technique (voir liste ci-dessus) |

Avec une symétrie de 180°, un nombre d'indices impair implique que la case centrale est un indice. Les grilles minimales symétriques tombent le plus souvent vers 24–26 indices ; descendre à 22 est possible mais rare. Mesure sur un ordinateur : environ 50 ms par grille.

## Fonctionnalités

- Notes (candidats) avec nettoyage automatique des voisins, annulation / rétablissement (Ctrl+Z, Ctrl+Maj+Z)
- Surbrillance de la ligne, colonne et bloc, des chiffres identiques et des conflits
- « Vérifier » (erreurs en rouge) et « Indice » (révèle une case)
- Compteur de chiffres restants, chronomètre, sauvegarde automatique, meilleur temps sans indice
- Grille suivante préparée à l'avance : « Nouvelle partie » est instantané
- Copier la grille (81 caractères, `.` = case vide), imprimer la grille en cours (indices seuls)
- **Exporter ou imprimer des lots de grilles** : « Plus d'options → Exporter ou imprimer des grilles ». Vous choisissez le nombre de pages (1 à 25) ; chaque page A4 contient **4 grilles**. Option : ajouter les solutions à la fin. Le PDF est créé sur l'appareil, sans bibliothèque externe
- Clavier : chiffres, flèches, Retour arrière, `N` (notes), `H` (indice)
- Mode sombre automatique, accessible au clavier et aux lecteurs d'écran

## Architecture

```
src/engine/tables.js     tables précalculées (unités, voisins, masques)
src/engine/solver.js     solveur par retour arrière, MRV + masques de bits
src/engine/rater.js      résolution « humaine » et mesure de la difficulté
src/engine/generator.js  génération symétrique + filtre Retors
src/worker.js            Web Worker : génération hors du thread principal
src/generator-client.js  façade Worker, repli sur le thread principal
src/sheets.js            mise en page A4 (4 grilles par page), rendu SVG pour l'impression
src/pdf.js               écriture du PDF (sans dépendance)
src/game.js              état, saisie, notes, annulation, vérification (sans DOM)
src/storage.js           sauvegarde locale avec validation stricte
src/ui.js, main.js       rendu et événements
scripts/                 tests, génération des icônes
```

Le moteur n'a aucune dépendance au DOM : il tourne dans le navigateur, un Worker ou Node.

## Publier sur GitHub Pages

1. Placez le contenu de ce dossier à la racine d'un dépôt GitHub (branche `main`).
2. **Settings → Pages → Build and deployment** : choisissez **GitHub Actions**.
3. Poussez sur `main` : `.github/workflows/deploy.yml` lance les tests, construit le site et le publie.
4. L'adresse apparaît dans **Actions**, puis dans l'étape *deploy*.

Les chemins sont relatifs (`base: "./"`) : cela marche pour `https://compte.github.io/depot/`.

## PWA

`vite-plugin-pwa` génère le manifeste et le service worker avec la liste exacte des fichiers du build (y compris le Worker). La mise à jour est automatique. Les icônes sont dans `public/` ; `npm run icons` les régénère (Python + Pillow).
