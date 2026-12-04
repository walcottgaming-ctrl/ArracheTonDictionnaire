# Arrache ton dictionnaire

Une recréation responsive du dictionnaire de référence. Le site comprend une recherche tolérante aux accents, un filtre alphabétique, des propositions publiques en attente et un espace de modération accessible uniquement aux comptes explicitement autorisés.

## Démarrer en local

1. Installe Node.js 20 ou plus récent.
2. Dans ce dossier, lance `npm install` puis `npm run dev`.
3. Sans configuration Supabase, le site s’affiche avec les 21 mots de démonstration. Les propositions restent alors dans la mémoire du navigateur et ne conviennent pas à la publication.

## Créer la base Supabase

1. Connecte-toi à Supabase et crée un projet dans ton organisation. Vérifie le prix affiché avant de confirmer : ce dépôt ne crée aucun service à ta place.
2. Dans le tableau de bord Supabase, ouvre **SQL Editor**, colle le contenu de `supabase/migrations/202612040001_initial.sql` et exécute-le.
3. Dans **Authentication → Users**, crée un utilisateur avec ton adresse. Confirme son adresse selon les réglages de ton projet.
4. Dans **SQL Editor**, ajoute ton compte à la liste privée des administrateurs en remplaçant l’adresse entre apostrophes par celle utilisée à l’étape précédente :

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'toi@exemple.fr'
   on conflict (user_id) do nothing;
   ```

   Vérifie que la requête ajoute une ligne. C’est cette liste côté base, et non le simple fait d’être connecté, qui autorise la modération.
5. Dans **Project Settings → API**, copie l’URL du projet et la clé **Publishable** (`sb_publishable_…`, ou la clé anon si l’interface affiche encore l’ancien format). N’utilise jamais la clé `service_role` ou une clé `secret` dans ce site.

## Publier sur ton Netlify

1. Crée un dépôt GitHub à ton nom et ajoute les fichiers de ce dossier. Ne publie jamais un fichier `.env`.
2. Dans Netlify, choisis **Add new site → Import an existing project**, connecte GitHub et sélectionne ce dépôt.
3. Netlify détecte `netlify.toml` : la commande de construction est `npm run build`, le dossier publié est `dist`.
4. Dans **Site configuration → Environment variables**, ajoute :
   - `VITE_SUPABASE_URL` = URL du projet Supabase
   - `VITE_SUPABASE_ANON_KEY` = clé Publishable / anon du projet
5. Lance le déploiement. À chaque changement ultérieur de variable, relance un déploiement pour reconstruire le site.
6. Dans Supabase **Authentication → URL Configuration**, ajoute l’URL Netlify au site URL et aux URL de redirection autorisées.

Tu restes propriétaire du dépôt GitHub, du site Netlify et du projet Supabase. L’adresse publique ne sera créée qu’après import du dépôt et déploiement dans ton compte Netlify.

## Sécurité incluse

- Les visiteurs peuvent lire le dictionnaire, proposer un mot et voir les propositions encore en attente.
- Ils ne peuvent ni publier un mot directement, ni valider ou supprimer une proposition.
- La modération et les changements au dictionnaire passent par Supabase Auth et des règles Row Level Security.
- La liste des comptes administrateurs est privée et doit être remplie manuellement depuis Supabase par le propriétaire.
- Le frontend ne contient aucune clé privilégiée. Les propositions publiques affichent seulement le pseudo, le mot et la définition.

## Personnaliser

Les 21 entrées de départ sont dans `src/data.js` pour l’aperçu sans base. La migration ajoute les mêmes mots lors de l’installation de Supabase. Après connexion de la base, les mots publiés viennent de Supabase et les nouvelles propositions sont enregistrées en attente.
