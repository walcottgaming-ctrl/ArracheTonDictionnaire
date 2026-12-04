# Arrache ton dictionnaire

Dictionnaire responsive avec recherche qui ignore les accents et filtre alphabétique. Le site est statique : aucune base de données ni compte administrateur n’est requis.

## Ajouter ou modifier un mot

Les mots sont dans le fichier `src/data.js`. Ajoute une ligne au tableau, par exemple :

```js
["Nouveau mot", "Sa définition.", "expression"],
```

Catégories possibles : `personne`, `expression`, `verbe`, `nom`, `exclamation`. Enregistre le fichier puis envoie le changement sur GitHub : Netlify republiera automatiquement le site.

## Ouvrir le projet dans VS Code

Il faut Node.js 20 ou plus récent. Dans le terminal intégré de VS Code, lance `npm install` puis `npm run dev`. Pour préparer la version publiée, lance `npm run build` ; les fichiers seront créés dans `dist`.

## Publication

Netlify utilise `npm run build` et publie le dossier `dist`. Aucune variable secrète ou configuration Supabase n’est nécessaire.
