# Sudoku Retors

Application web installable de Sudoku classique 9×9. La génération vise les grilles expertes symétriques avec 22 à 26 indices.

## Lancer en local

```sh
npm install
npm start
```

## Publier sur GitHub Pages

1. Copiez le contenu de ce dossier à la racine d’un dépôt GitHub.
2. Vérifiez que la branche principale s’appelle `main`.
3. Dans **Settings → Pages → Build and deployment**, choisissez **GitHub Actions** comme source.
4. Envoyez les fichiers sur GitHub. Le workflow `.github/workflows/deploy.yml` construit le site et le publie.
5. Ouvrez l’adresse affichée dans **Actions → Deploy Sudoku Retors to GitHub Pages**.

La configuration prend en charge les URL de type `https://compte.github.io/nom-du-depot/`. Elle ne peut pas rendre le site visible tant que ces fichiers ne sont pas poussés dans le dépôt GitHub et que Pages n’est pas activé.
