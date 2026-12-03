# Lookbook AI

Une appli perso de « personal shopper » : wishlist glow-up, budget mensuel, mood board d'inspirations (captures Pinterest / Instagram) et veille d'articles réels qui correspondent à mon style.

![Pour toi et wishlist](docs/lookbook-1.jpg)
![Inspirations et quiz de style](docs/lookbook-2.jpg)

*Maquettes, données fictives.*

## Fonctionnalités

- **Quiz de style adaptatif** : 7 étapes ; les vignettes se régénèrent à chaque choix pour affiner (styles → looks générés en image → marques → infos pratiques). Résultat : un profil style modifiable.
- **Mood board** : dépôt de captures ; l'IA repère les pièces visibles, estime le prix neuf et sur Vinted, et les ajoute à la wishlist en un clic.
- **Veille « Pour toi »** : chaque lundi (et à la demande), un agent cherche sur le web des articles réels en vente en France, adaptés au profil, aux inspirations, aux retours « J'adore / Pas pour moi » et au budget restant. Photo du produit récupérée sur la page de la boutique.
- **Budget** : reste à dépenser du mois, indispensables prévus, règle des 48 h, bilan par catégorie et sur six mois.
- **Alerte prix** : relevé quotidien du prix des articles suivis (schema.org / Open Graph), notification quand il baisse.
- **Notifications push** (PWA installable) : sélection prête, baisse de prix.
- **Recherche Vinted pré-remplie** (mots-clés, taille, prix max, tri par nouveautés) pour chaque article.

## Stack

- Next.js 16 (App Router) sur Vercel, fonctions Node.js
- Vercel AI Gateway + AI SDK 7 : Claude Haiku 5.5 (texte, vision, sortie structurée), recherche web Perplexity, FLUX pour les images du quiz
- Vercel Blob privé pour les données et les images
- Web Push (VAPID) + service worker, crons Vercel
- Accès protégé par un code secret (scrypt + cookie HMAC)

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | Ajoutée automatiquement en reliant le store Blob |
| `AI_GATEWAY_MODEL` | Modèle de la veille et de l'analyse (par défaut `anthropic/claude-sonnet-5.5`) |
| `AI_GATEWAY_QUICK_MODEL` | Modèle du quiz (par défaut `anthropic/claude-haiku-5.5`) |
| `AI_GATEWAY_IMAGE_MODEL` | Modèle d'image (par défaut `bfl/flux-3-image-klein`) |
| `CRON_SECRET` | Optionnel, protège les routes de cron |

Sur Vercel, l'authentification à AI Gateway passe par OIDC : aucune clé à configurer.
