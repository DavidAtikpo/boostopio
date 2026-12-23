# Boostopio

Create Better. Share Everywhere.

Application Next.js bilingue français / anglais pour créer des publications, des visuels et compresser des images. Le compte est facultatif.

## Lancer

```bash
npm install
npm run db:setup   # crée la base et les tables ; sans risque si elles existent déjà
npm run dev
```

Puis ouvrir [http://localhost:3000](http://localhost:3000). En production : `npm run build`, puis `npm start`.

## Outils

- Légendes, hashtags, idées de publications, calendrier éditorial (export CSV)
- Publication, miniature YouTube, story, redimensionnement
- Script vidéo, titres YouTube
- Bio, reformulation
- Compresseur d’images avec comparaison avant / après

Les textes sont écrits par l’IA. Les images sont traitées dans le navigateur ; un visuel n’est envoyé à Cloudinary que si l’on demande un lien de partage.

## Modèles de visuels

Les modèles sont décrits dans `lib/templates.ts` : mise en page, police, trois couleurs (fond, accent, texte) et textes d’exemple dans les deux langues. Pour en ajouter un, copier une entrée et changer son `id`. Les mises en page sont dessinées dans `lib/canvas.ts` et s’adaptent à tous les formats.

Le visiteur change les textes, les couleurs, la police, la photo et le logo, puis déplace ou agrandit chaque élément. Ses modèles enregistrés (20 au maximum) restent dans son navigateur, sans la photo ni le logo. `/post?template=promo` ouvre directement un modèle.

## Offre Pro

| | Gratuit | Pro |
| --- | --- | --- |
| Textes écrits par l’IA | 5 par jour | 100 par jour |
| Modèles de visuels | 13 (téléchargement) | Tous les 25 |
| Modèles enregistrés | 3 | 20 |
| Liens de partage | Non | Oui |

Prix, durées et limites : `lib/plans.ts`. Modèles réservés : `pro: true` dans `lib/templates.ts`. Les modèles Pro restent modifiables par tous ; seul le téléchargement est bloqué (dans le navigateur). Le quota de textes et les liens de partage sont contrôlés par le serveur.

Paiement unique de 30 jours ou d’un an, sans renouvellement automatique, par FedaPay (Mobile Money) ou Stripe (carte), en F CFA. Il faut un compte. Le serveur ne se fie jamais à l’adresse de retour : il demande l’état du paiement au prestataire (montant compris) à chaque chargement du compte, pour les paiements en attente de moins de 2 jours. Un paiement ne peut prolonger l’offre qu’une fois ; une prolongation s’ajoute au temps restant.

## Comptes

Connexion par code à 6 chiffres envoyé par e-mail (valable 10 minutes, 5 essais), sans mot de passe. La base ne contient que l’empreinte des codes et des sessions. Une session dure 60 jours.

Sans compte, l’historique reste dans le navigateur. Avec un compte, les 200 derniers textes sont enregistrés dans PostgreSQL et disponibles sur tous les appareils. Supprimer le compte efface l’adresse et les textes.

## Variables d’environnement (`.env`)

| Variable | Usage |
| --- | --- |
| `ANTHROPIC_API_KEY` | Génération des textes |
| `ANTHROPIC_MODEL` | Facultatif, `claude-sonnet-5-6` par défaut |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Liens de partage |
| `DATABASE_URL` | Comptes et historique (PostgreSQL) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_FROM_EMAIL` | Codes de connexion et formulaire de contact |
| `CONTACT_EMAIL` | Destinataire du formulaire de contact |
| `ADMIN_EMAILS` | Adresses autorisées à `/admin` (séparées par une virgule). À défaut, `CONTACT_EMAIL` |
| `FEDAPAY_SECRET_KEY`, `FEDAPAY_MODE` | Paiement Mobile Money (`live` ou `sandbox`) |
| `STRIPE_SECRET_KEY` | Paiement par carte |
| `SITE_URL` | Adresse publique du site, pour le retour après paiement (ex. `https://www.boostopio.pro`) |

## Limites d’usage

| Action | Par visiteur et par heure | Tout le site, par jour |
| --- | --- | --- |
| Générer un texte | 30 | 500 |
| Envoyer un message | 5 | 100 |
| Créer un lien de partage | 10 | 200 |
| Demander un code de connexion | 10 (5 par adresse) | 300 |

Les compteurs sont en mémoire : ils repartent à zéro au redémarrage et ne sont pas partagés entre plusieurs serveurs. Ils se règlent dans `app/api/*/route.ts`.
