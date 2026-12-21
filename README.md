# NovaInvest

Plateforme fintech d'investissement par packs avec moteur de tâches quotidiennes, parrainage et retraits Mobile Money (Orange Money & MTN MoMo Cameroun).

## Architecture séparée

```text
NovaInvest/
├── backend/   # API REST Node.js (ESM) + Express v5 + Prisma v7 (prisma7.config.ts) + Neon PostgreSQL
└── frontend/  # SPA React 19 + Vite + Tailwind CSS v4 + Framer Motion + Recharts + Axios
```

### Stack technique
- **Backend** : Node.js ESM (`"type": "module"`), Express 5, Prisma ORM v7 (`@prisma/adapter-pg` + `pg`), Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, Express Rate Limit, Multer, Cloudinary, Axios.
- **Frontend** : React 19, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion, Lucide React, Recharts, React Router DOM v7, React Hot Toast.
- **Base de données** : Neon PostgreSQL (montants en FCFA stockés en `Decimal(12, 2)`).

---

## Règles métier principales

| Pack | Prix | Profit (+300 %) | Retour total (48 j) | Gain / jour | Bonus parrainage |
| --- | ---: | ---: | ---: | ---: | ---: |
| **Nova Starter** | 3 000 F | +9 000 F | **12 000 F** | 250,00 F | 500 F |
| **Nova Bronze** | 5 000 F | +15 000 F | **20 000 F** | 416,67 F | 1 000 F |
| **Nova Silver** | 10 000 F | +30 000 F | **40 000 F** | 833,33 F | 2 500 F |
| **Nova Gold** | 15 000 F | +45 000 F | **60 000 F** | 1 250,00 F | 3 000 F |
| **Nova Platinum** | 25 000 F | +75 000 F | **100 000 F** | 2 083,33 F | 5 000 F |
| **Nova Diamond** | 30 000 F | +90 000 F | **120 000 F** | 2 500,00 F | 7 000 F |

- **Multi-packs** : plusieurs souscriptions actives simultanées autorisées (y compris plusieurs exemplaires du même pack).
- **Moteur de tâches** : 6 clics / 24 h par pack, cooldown strict de **4 h** entre deux clics, **288 clics** sur **48 jours**. Chaque clic rapporte `dailyReward / 6` (~16,67 %) avec ajustement exact au 6e clic.
- **Parrainage** : le code/lien est débloqué uniquement lorsque `hasActiveOrPastPack === true`. Le bonus du parrain est crédité une seule fois dès qu'un filleul s'inscrit **et** active son premier pack.
- **Retraits** : minimum `1 000 F` (configurable), maximum `2` retraits/jour tous packs confondus. Débit immédiat du solde à la demande ; recrédit automatique en cas de rejet admin.

---

## Configuration des services externes

### 1. Neon PostgreSQL (`backend/.env`)
Créez un projet gratuit sur [Neon](https://neon.tech) et récupérez la chaîne de connexion poolée :
```env
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx-pooler.region.aws.neon.tech/neondb?sslmode=verify-full"
```

### 2. Cloudinary (images packs, logo, preuves de retrait)
Depuis votre tableau de bord [Cloudinary](https://cloudinary.com) :
```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### 3. Green API WhatsApp (notifications retraits admin)
Créez une instance sur [Green API](https://green-api.com), scannez le QR code WhatsApp et renseignez :
```env
GREEN_API_ID_INSTANCE=1101xxxxxx
GREEN_API_TOKEN=your_green_api_token
GREEN_API_URL=https://api.green-api.com
```
Numéros admin pré-configurés dans `SiteSetting.whatsappAdminNumbers` (format `237XXXXXXXXX@c.us`) : `237656232129`, `237698663317`, `237690145472`. Un bouton de test est disponible dans `/admin/settings`.

### 4. Agrégateur Mobile Money (`SANDBOX` → Production)
- En **développement / test** : laissez `paymentAggregator = SANDBOX` (dans `/admin/settings` et `PAYMENT_AGGREGATOR_DEFAULT=SANDBOX`). La modale de paiement `/packs` propose alors un bouton de simulation webhook.
- En **production** : renseignez les variables de votre agrégateur (`CAMPAY`, `NOTCHPAY` ou `FAPSHI`) dans `backend/.env`, configurez l'URL de webhook `https://<votre-backend>/api/payments/webhook` chez l'agrégateur, puis activez l'agrégateur choisi depuis `/admin/settings`.

---

## Lancement en local

### 1. Backend (`/backend`, port `5000`)
```bash
cd backend
cp .env.example .env
# Renseignez DATABASE_URL, JWT_SECRET et ADMIN_PASSWORD dans .env
npm install
npx prisma generate --config prisma7.config.ts
npx prisma db push --config prisma7.config.ts
npx prisma db seed --config prisma7.config.ts
npm run dev
```
Vérification santé : `GET http://localhost:5000/api/health`

### 2. Frontend (`/frontend`, port `5173`)
```bash
cd frontend
cp .env.example .env
# VITE_API_URL=http://localhost:5000/api
npm install
npm run dev
```

---

## Déploiement gratuit

### Backend (`/backend`) — Render / Koyeb / Railway
1. **Root Directory** : `backend`
2. **Build Command** : `npm install && npx prisma generate --config prisma7.config.ts`
3. **Start Command** : `npm start` (`node src/server.js`)
4. **Variables d'environnement** : `NODE_ENV=production`, `PORT=5000`, `FRONTEND_URL=https://<votre-frontend>`, `DATABASE_URL` (Neon), `JWT_SECRET` (aléatoire ≥ 32 caractères), `ADMIN_*`, `CLOUDINARY_*`, `GREEN_API_*`, `PAYMENT_AGGREGATOR_*`.

### Frontend (`/frontend`) — Vercel / Cloudflare Pages / Netlify
1. **Root Directory** : `frontend`
2. **Build Command** : `npm run build`
3. **Output Directory** : `dist`
4. **Variable d'environnement** : `VITE_API_URL=https://<votre-backend>/api`
5. **SPA Fallback** : configurez une réécriture `/* -> /index.html` (ex. `vercel.json` ou `_redirects` pour Netlify/Cloudflare Pages) afin que les routes React Router (`/dashboard`, `/admin/*`, etc.) fonctionnent au rechargement.

---

## Checklist manuelle avant ouverture au public
1. Changer `JWT_SECRET` (min. 32 caractères aléatoires) et `ADMIN_PASSWORD` dans les variables de production, puis relancer `seed.js` ou mettre à jour le mot de passe admin.
2. Configurer les clés **Cloudinary** et tester l'upload d'un logo dans `/admin/settings` et d'une image pack dans `/admin/packs`.
3. Connecter l'instance **Green API WhatsApp** et valider l'envoi via le bouton *"Envoyer un message test WhatsApp"* dans `/admin/settings`.
4. Basculer `paymentAggregator` de `SANDBOX` vers `CAMPAY`, `NOTCHPAY` ou `FAPSHI` dans `/admin/settings`, renseigner les secrets webhook correspondants et effectuer un test réel Orange Money / MTN MoMo de bout en bout.
5. Vérifier que `FRONTEND_URL` côté backend correspond exactement au domaine HTTPS déployé (CORS) et que la réécriture SPA `/* -> /index.html` est active côté hébergeur frontend.
