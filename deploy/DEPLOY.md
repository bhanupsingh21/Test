# Ubuntu Deployment (PM2 + Nginx)

## 1) Server bootstrap

```bash
sudo apt update
sudo apt install -y git curl nginx
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
node -v
npm -v
```

## 2) Clone and prepare

```bash
sudo mkdir -p /var/www
sudo chown -R $USER:$USER /var/www
cd /var/www
git clone <your-repo-url> ray-dar-dashboard
cd ray-dar-dashboard
```

Set your domain once for the remaining commands:

```bash
export YOUR_DOMAIN=example.com
```

## 3) Configure environment

Root app env:

```bash
cp .env.example .env
nano .env
```

Required production values in root `.env`:
- `NEXTAUTH_URL=https://$YOUR_DOMAIN/frontend/auth`
- `NEXTAUTH_SECRET=<long-random-secret>`
- `NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS=false` unless you intentionally use Vercel Analytics on this host
- Microsoft auth vars:
  - `AUTH_MICROSOFT_ENTRA_ID_ID`
  - `AUTH_MICROSOFT_ENTRA_ID_SECRET`
  - `AUTH_MICROSOFT_ENTRA_ID_TENANT_ID`
  - `AUTH_MICROSOFT_ENTRA_ID_ISSUER`

API env:

```bash
cp api/.env.example api/.env
nano api/.env
```

Required production values in `api/.env`:
- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `ALLOWED_ORIGINS=https://$YOUR_DOMAIN`
- `DEV_AUTH_BYPASS=false`

## 4) Install, build, and migrate

```bash
cd /var/www/ray-dar-dashboard
npm ci
npm run build

cd /var/www/ray-dar-dashboard/api
npm ci
npm run prisma:generate
npm run prisma:migrate
npm run build
```

## 5) Start processes with PM2

```bash
cd /var/www/ray-dar-dashboard
pm2 start deploy/ecosystem.config.cjs
pm2 status
pm2 save
pm2 startup systemd
```

Run the command printed by `pm2 startup systemd`, then:

```bash
pm2 save
```

## 6) Configure Nginx reverse proxy

```bash
sudo cp /var/www/ray-dar-dashboard/deploy/nginx/ray-dar-dashboard.conf /etc/nginx/sites-available/ray-dar-dashboard
sudo sed -i "s/your-domain.com/$YOUR_DOMAIN/g" /etc/nginx/sites-available/ray-dar-dashboard
sudo ln -s /etc/nginx/sites-available/ray-dar-dashboard /etc/nginx/sites-enabled/ray-dar-dashboard
sudo nginx -t
sudo systemctl reload nginx
```

## 7) Enable HTTPS (Let's Encrypt)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d "$YOUR_DOMAIN"
```

## 8) Post-deploy validation

```bash
curl -i http://127.0.0.1:4001/v1/health
curl -i "https://$YOUR_DOMAIN/v1/health"
pm2 logs ray-dar-api --lines 100
pm2 logs ray-dar-web --lines 100
```

Expected:
- API health returns `200`.
- Frontend loads from `https://$YOUR_DOMAIN`.
- API requests resolve via same-domain `/v1`.
- `https://$YOUR_DOMAIN/frontend/auth/session` returns a NextAuth session payload, not the backend API envelope.

If `/frontend/auth/session` returns your backend JSON envelope with `NOT_FOUND`, your reverse proxy is still routing `/frontend/auth/*` to the API service instead of the Next.js app. Re-copy the nginx config, run `sudo nginx -t`, reload nginx, and restart the web process with updated env before retesting.

## 9) Database permissions checklist

Current runtime logs show permission issues on `source_info` and `notifications`. Ensure the API DB user has required grants.

Example SQL (run with a privileged DB account):

```sql
GRANT USAGE ON SCHEMA public TO <api_user>;

GRANT SELECT ON TABLE
  shows_master,
  shows_details,
  view_count,
  notifications,
  fasttv,
  source_info,
  show_thumbnails
TO <api_user>;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  app_users,
  app_roles,
  app_user_roles,
  app_refresh_tokens,
  source_map
TO <api_user>;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO <api_user>;
```

If your schema is not `public`, replace schema/table references accordingly.
