# LubriPlus — Gestion complète d'une entreprise de vente d'huiles & lubrifiants

Application **Next.js 16 + MongoDB** : site de vente en ligne et 3 espaces de travail (admin, commercial, livreur).

## Démarrage

```bash
npm install
npm run seed            # crée l'admin, les catégories, 30 produits et les paramètres (si absents)
npm run dev             # http://localhost:3000
```

- `npm run seed -- --demo` ajoute une équipe, des clients et 60 jours de ventes de démonstration.
- `npm run seed -- --reset --demo` **vide les collections de l'application** puis recrée tout. Ne l'utilisez pas sur une base de production.

La connexion MongoDB et le secret JWT sont dans `.env.local` (non versionné, modèle dans `.env.example`).
Changez `JWT_SECRET` par une longue chaîne aléatoire avant la mise en production.

Production : `npm run build && npm start`. Pour un serveur sans HTTPS, ajoutez `COOKIE_SECURE=false`.
Pour des statistiques jour par jour à l'heure tunisienne, lancez le serveur avec `TZ=Africa/Tunis`.

### Comptes créés par le seed

| Rôle | Email | Mot de passe |
|---|---|---|
| Admin | admin@lubriplus.tn | admin123 |
| Commercial (avec `--demo`) | sami@lubriplus.tn / leila@lubriplus.tn | demo123 |
| Livreur (avec `--demo`) | karim@lubriplus.tn / hatem@lubriplus.tn | demo123 |
| Client (avec `--demo`) | client@lubriplus.tn | demo123 |

Changez ces mots de passe dès la première connexion (menu **Mon profil** ou **Équipe**).

## Fonctionnalités

### Site public
Accueil avec sélecteur « Trouvez la bonne huile », catalogue filtrable (catégorie, viscosité, recherche, tri), fiche produit, panier, commande avec paiement à la livraison, suivi de commande (n° + téléphone), espace professionnels, contact / demande de devis, création de compte client et historique « Mes commandes ».

### Administration (`/admin`)
- **Tableau de bord** : CA du jour vs hier, mois vs mois précédent, encaissements, résultat net, alertes (en attente, sans livreur, stock bas), courbe 30 jours, top produits, catégories, commerciaux, livreurs du jour.
- **Ventes journalières** : pour une journée ou une période : CA, panier moyen, marge, encaissé, livré, litres vendus, impayés, annulations, dépenses, résultat net, ventes par heure, par produit, catégorie, mode de paiement, canal, type de client, commercial (avec commission), livreur, ville, meilleurs clients, détail jour par jour, liste des commandes. Export CSV et impression.
- **Commandes** : filtres, fiche détaillée, changement de statut, assignation du livreur, encaissements partiels, historique, facture et bon de livraison imprimables.
- **Planning livraisons** : colonnes par livreur et commandes non assignées.
- **Produits / catégories** : prix public, prix pro, prix d'achat, marge, images (téléversement), mise en avant.
- **Stock** : valeur du stock, entrées fournisseur, inventaire, pertes, historique des mouvements. Le stock est réservé à la commande et restitué à l'annulation.
- **Clients** : portefeuille, CA, reste dû, plafond de crédit, fiche avec commandes et paiements.
- **Encaissements, dépenses, visites commerciales, messages, équipe, paramètres** (TVA, frais de livraison, seuil de gratuité…).

### Espace commercial (`/commercial`)
Tableau de bord avec objectif mensuel et commission, prise de commande (tarifs pro automatiques), ses commandes, ses ventes du jour, son portefeuille clients, son journal de visites, son catalogue avec prix et stock.

### Espace livreur (`/livreur`, pensé pour mobile)
Livraisons à faire (appel, GPS, démarrer, livrée avec encaissement, échec avec motif), caisse du jour (espèces à remettre, chèques, impression), déclaration de dépenses (carburant…), historique.

## Structure
```
app/(site)/     site public          app/admin/       back-office
app/commercial/ espace commercial    app/livreur/     espace livreur
app/api/        API REST             app/facture/     facture & BL
components/     interface            lib/             db, auth, commandes, statistiques
models/         schémas Mongoose     scripts/seed.mjs données initiales
proxy.js        protection des espaces par rôle
```

## Images (Cloudinary)

- `CLOUDINARY_URL` dans `.env.local`.
- Sur Cloudinary : seulement les images de contenu — produits (`lubriplus/produits`), gammes (`lubriplus/categories`) et téléversements de l'admin (`lubriplus/uploads`).
- `npm run media:upload` crée l'image de chaque produit sans photo (packshot) et de chaque gamme sans photo, les envoie sur Cloudinary et enregistre l'URL en base. À lancer après `npm run seed`. `-- --force` régénère tout.
- Les photos de décor du site (bandeaux, sections) restent chargées depuis Unsplash (`lib/images.js`).

## Espaces et connexion

| Espace | Connexion | Pour qui |
|---|---|---|
| `/compte` | `/connexion` (espace client) | clients du site |
| `/admin` | `/equipe` (espace équipe) | administrateurs |
| `/commercial` | `/equipe` | commerciaux |
| `/magasin` | `/equipe` | magasiniers (gestion de stock) |
| `/livreur` | `/equipe` | livreurs |

Un compte client ne peut pas se connecter sur `/equipe`, et un compte de l'équipe ne peut pas se connecter sur `/connexion`.

## Gestion de stock (magasinier + admin)

- **Préparation des commandes** : file des commandes confirmées, bon de préparation trié par emplacement, « Prête » pour le livreur.
- **Réceptions fournisseurs** : bon de réception (brouillon → reçu), entrée en stock, prix d'achat moyen pondéré (CUMP), règlements fournisseurs (admin).
- **Inventaires** : ouverture (photo du stock théorique), saisie des comptages, validation des écarts, feuille de comptage imprimable.
- **État du stock** : seuils d'alerte, emplacements, ruptures, valeur ; pertes/casse avec motif obligatoire.
- **Mouvements & traçabilité** : chaque mouvement indique qui l'a fait (nom + rôle) ; filtres par personne, produit, type, période ; export CSV.
- **Fournisseurs** : fiche, conditions de paiement, marques fournies.
- Le stock ne peut jamais devenir négatif ; toutes les modifications passent par `lib/stock.js`.

Données de démo magasin : `npm run seed:stock` (compris dans `npm run seed -- --demo`). Compte : `nabil@lubriplus.tn` / `demo123`.

## Fonctions par espace (v2)

**Partout dans l'espace équipe**
- Nouveau design : logo texte LUBRIPLUS, barre du haut avec titre de la page, actions rapides, notifications « À traiter » et menu utilisateur.
- Recherche globale `Ctrl/⌘ + K` : pages, commandes, devis, clients, produits, fournisseurs, équipe (selon les droits).
- Journal d'activité : chaque création / modification / suppression, connexion et échec de connexion est enregistré (qui, quoi, quand, IP) et conservé 1 an.

**Admin** : devis, créances & relances, codes promo, classement des commerciaux, journal d'activité.

**Commercial** : devis (création, envoi WhatsApp, PDF, acceptation, conversion en commande en un clic), créances de son portefeuille avec balance âgée et promesses de paiement, objectifs & classement, relevé de compte client imprimable.

**Livreur** : « Ma tournée » (ordre de passage modifiable, itinéraire Google Maps multi-arrêts, liste de chargement du camion) et « Mes performances » (livraisons, taux de réussite, encaissements sur 30 jours).

**Client** (`/compte`) : tableau de bord, « racheter » ses produits habituels, recommander sa dernière commande, consulter / accepter / refuser ses devis, modifier ses coordonnées et son mot de passe ; code promo au panier.

Données de démo : `npm run seed:extra` (devis, codes promo `BIENVENUE10` et `GARAGE50`, relances).

### Site en arabe
- Tout le site public et l'espace client existent en français et en arabe (affichage de droite à gauche). Le bouton **Français | العربية** est en haut du site ; le choix est gardé un an (cookie `lp_lang`).
- Textes de l'interface : `lib/i18n.js` (dictionnaire et `t.l("français", "عربي")`), langue côté serveur : `lib/i18n-server.js`.
- Contenus en base : champs « en arabe » dans Gammes (nom, description), Produits (usage, description) et Paramètres (adresse, horaires). Vides = texte français affiché.
- Traductions de démo des gammes et produits : `npm run seed:ar` (ne remplit que les champs vides ; appelé aussi par `npm run seed`).
- Le back-office (admin, commercial, livreur, magasin) et les documents imprimés (factures, devis, relevés) restent en français.
