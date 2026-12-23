# Moving from Vercel to Namecheap (domain + hosting)

This site is a Next.js 15 app with a server side (API routes, admin, forms, Firestore CMS).
It needs **Node.js 20+ running all the time**. Namecheap **shared** hosting is built for PHP and
static files and is not a safe place for it. Use a **Namecheap VPS** (Ubuntu 22.04/24.04, 2 GB RAM or more).
Only the site's own code moves. Firebase/Firestore, Cloudinary, Zoho mail and Google tags stay where they are.

## Order of work (keeps the site and email online)
1. Order the VPS. Note its public IP address.
2. Set up and test the site on the VPS using its IP (section A).
3. Transfer the domain to Namecheap (section B). Copy every DNS record first.
4. Point DNS to the VPS only when the test passes (section C).
5. Keep Vercel running for a few days as a fallback, then remove the domain and project there.

## A. Server setup (Ubuntu, as root, then a normal user)
```bash
adduser deploy && usermod -aG sudo deploy        # then log in as deploy
sudo apt update && sudo apt install -y nginx git ffmpeg ufw
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs
sudo npm i -g pm2
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
git clone <your GitHub repo URL> ~/site && cd ~/site
cp .env.example .env.production.local            # fill in every value from Vercel -> Settings -> Environment Variables
npm ci && npm run build
pm2 start npm --name neoforge -- start -- -p 3000 && pm2 save && pm2 startup
```
Environment variables to copy from Vercel (Settings -> Environment Variables): all `NEXT_PUBLIC_*`
(Firebase, Cloudinary name, site URL, GTM ID, verification codes), `FIREBASE_*`, `ADMIN_EMAILS`,
`CLOUDINARY_*`, `SMTP_*`, `NOTIFY_TO`, `MAIL_FROM`, `ANTHROPIC_*`, `VAPID_*`, and any `*_API_URL`.
`NEXT_PUBLIC_*` values are baked in at build time: rebuild after changing them.
Never paste these values into chat or commit them.

nginx (`/etc/nginx/sites-available/neoforge`, then link into `sites-enabled` and `sudo nginx -t && sudo systemctl reload nginx`):
```nginx
server {
  listen 80; server_name neoforgetechnologies.com www.neoforgetechnologies.com;
  client_max_body_size 100m;           # file uploads (CAD/BIM, video demos)
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_http_version 1.1; proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade";
  }
}
```
HTTPS after DNS points here: `sudo apt install -y certbot python3-certbot-nginx && sudo certbot --nginx -d neoforgetechnologies.com -d www.neoforgetechnologies.com`.

Firebase: in Firebase Console -> Authentication -> Settings -> Authorized domains, make sure the domain is listed (it already is for the live site).

Deploying updates: `cd ~/site && git pull && npm ci && npm run build && pm2 restart neoforge`.
There is no automatic deploy on git push unless you add a GitHub Action over SSH.

Test on the VPS before DNS: `curl -H "Host: www.neoforgetechnologies.com" http://<VPS-IP>/` and check the pages, contact form, admin sign-in, and a demo upload.

## B. Domain transfer to Namecheap
1. Find the current registrar (Vercel -> Domains, or your registrar account).
2. Unlock the domain, turn off WHOIS privacy if it blocks, get the **EPP/authorization code**.
3. **Export or screenshot ALL DNS records** (Zoho MX x3, SPF TXT, DKIM TXT, DMARC, Google verification TXT, any CNAMEs).
4. At Namecheap: Domains -> Transfer, enter the domain and code, pay. Approve the email. Takes up to ~7 days.
5. Domain must be over 60 days old and not recently transferred.

## C. DNS cut-over (Namecheap -> Advanced DNS)
- `A` record `@` -> VPS IP; `A` record `www` -> VPS IP (or CNAME www -> @).
- Re-create every Zoho record exactly as before (MX, SPF, DKIM, DMARC). **Do not delete them: email stops.**
- Keep the Google/Search Console verification TXT record.
- Lower TTL to 300 a day before the switch. After it propagates, run certbot, then re-test.

## D. What changes or is lost when leaving Vercel
- No automatic deploys, previews, edge network or managed SSL: you own updates, backups, security patches and uptime.
- The CCTV demo detects `VERCEL` to decide serverless limits; on a VPS with ffmpeg it can use its worker (`scripts/cctv-worker.mjs`).
- Search Console/GA4/GTM keep working; only the IP behind the domain changes. Resubmit the sitemap afterwards.
