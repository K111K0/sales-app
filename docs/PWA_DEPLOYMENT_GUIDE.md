# Production PWA Deployment Guide

## Quick Start - 5 Minutes

### 1. **Build the Application**
```bash
npm run build
```

Expected output structure:
```
dist/
├── index.html
├── assets/
│   ├── chunks/        # Code chunks
│   ├── css/          # Stylesheets  
│   ├── js/           # JavaScript files
│   ├── images/       # Images
│   └── fonts/        # Web fonts
├── manifest.json
├── manifest-sales.json
├── manifest-admin.json
├── favicon.svg
├── offline.html
└── sw.js             # Service Worker
```

### 2. **Run Locally (Docker)**
```bash
# Build the Docker image
docker build -t salespro:latest .

# Run the container
docker run -p 80:80 salespro:latest
```

### 3. **Verify Installation**
```bash
# Access the app
http://localhost/

# Test service worker
# Open DevTools → Application → Service Workers
# Should show registered service workers
```

---

## Detailed Deployment Steps

### Step 1: Pre-Deployment Checklist

```bash
# 1. Verify build succeeds
npm run build

# 2. Check bundle size
du -sh dist/
# Expected: ~500KB - 800KB (gzipped)

# 3. Verify critical files exist
ls -la dist/
# Must have: manifest-*.json, offline.html, sw.js

# 4. Run type check
npm run typecheck

# 5. Test build locally
npm run preview
```

### Step 2: Production Server Setup

#### Option A: Docker (Recommended)

**1. Build and push image:**
```bash
# Build
docker build -t your-registry/salespro:v1.0 .

# Push to registry (Docker Hub, ECR, ACR, etc.)
docker push your-registry/salespro:v1.0
```

**2. Deploy with docker-compose:**
```bash
docker-compose up -d
```

**3. Verify deployment:**
```bash
docker ps
docker logs salespro-app

# Test health
curl http://localhost/
```

#### Option B: Manual Nginx Setup

**1. Install Nginx:**
```bash
# Ubuntu/Debian
sudo apt-get update
sudo apt-get install nginx

# macOS
brew install nginx
```

**2. Copy build files:**
```bash
sudo cp -r dist/* /usr/share/nginx/html/
sudo cp nginx.conf /etc/nginx/nginx.conf
```

**3. Start Nginx:**
```bash
sudo systemctl start nginx
sudo systemctl enable nginx
```

**4. Verify configuration:**
```bash
sudo nginx -t
```

#### Option C: Cloud Deployment (Vercel, Netlify, AWS)

**Deployment Files Required:**
- ✅ `dist/` - Build output
- ✅ `nginx.conf` - Cache configuration
- ✅ `Dockerfile` - Container specification

---

### Step 3: Production Configuration

#### Nginx Cache Headers
The included `nginx.conf` configures:

```nginx
# Service Worker - No cache
location = /sw.js {
  add_header Cache-Control "public, max-age=0, must-revalidate";
}

# Static assets (JS/CSS) - 1 year cache
location ~ \.(js|css)$ {
  if ($uri ~ \.[0-9a-f]{8,}\.(js|css)$) {
    add_header Cache-Control "public, max-age=31536000, immutable";
  }
}

# Images - 30 days cache
location ~ \.(jpg|jpeg|png|gif|webp|svg)$ {
  add_header Cache-Control "public, max-age=2592000, immutable";
}

# Fonts - 1 year cache
location ~ \.(woff|woff2|ttf|eot)$ {
  add_header Cache-Control "public, max-age=31536000, immutable";
}

# HTML - No cache (revalidate)
location ~ \.html?$ {
  add_header Cache-Control "public, max-age=0, must-revalidate";
}
```

#### Environment Variables
Create `.env.production`:
```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
GEMINI_API_KEY=your_gemini_api_key
```

#### Security Headers
All configured in `nginx.conf`:
- ✅ Content-Security-Policy
- ✅ X-Frame-Options: SAMEORIGIN
- ✅ X-Content-Type-Options: nosniff
- ✅ Strict-Transport-Security (with HTTPS)

---

### Step 4: SSL/HTTPS Configuration (Required for PWA)

**Get SSL Certificate (Let's Encrypt):**
```bash
# Install Certbot
sudo apt-get install certbot python3-certbot-nginx

# Get certificate
sudo certbot certonly --nginx -d your-domain.com

# Auto-renew
sudo systemctl enable certbot.timer
```

**Update Nginx for HTTPS:**
```bash
# Uncomment HTTPS sections in nginx.conf at the bottom
# Configure your domain

# Test configuration
sudo nginx -t

# Reload
sudo systemctl reload nginx
```

---

### Step 5: Testing & Validation

#### Performance Testing
```bash
# Test with Lighthouse (Chrome DevTools)
# Expected Score:
# - PWA: 95+
# - Performance: 90+
# - Accessibility: 95+

# Test with WebPageTest
# https://www.webpagetest.org/
```

#### PWA Installation Testing

**Android (Chrome):**
1. Open app in Chrome
2. Look for "Install app" prompt
3. Verify manifest loads from correct path
4. Install and verify offline mode

**iOS (Safari):**
1. Open app in Safari  
2. Tap Share → Add to Home Screen
3. Wait 10 seconds for icon to load
4. Verify app opens in standalone mode

#### Service Worker Testing
```javascript
// Open DevTools Console
// Check service worker registration
navigator.serviceWorker.getRegistrations().then(regs => {
  regs.forEach(reg => console.log('✅ SW Scope:', reg.scope));
});

// Test offline mode
// DevTools → Network → Offline
// Navigate pages - should show offline.html
```

#### Cache Testing
```javascript
// Check cache storage
caches.keys().then(names => {
  console.log('Caches:', names);
  names.forEach(name => {
    caches.open(name).then(cache => {
      cache.keys().then(requests => {
        console.log(`${name}:`, requests.length, 'files');
      });
    });
  });
});
```

---

### Step 6: Monitoring & Operations

#### Health Check
```bash
# Test service availability
curl -I https://your-domain.com/

# Expected Response:
# HTTP/2 200 OK
# Cache-Control: public, max-age=0, must-revalidate
```

#### Logs
```bash
# Nginx access logs
tail -f /var/log/nginx/salespro-access.log

# Nginx error logs
tail -f /var/log/nginx/salespro-error.log

# Docker logs
docker logs -f salespro-app
```

#### Analytics
Monitor from app:
- Service Worker registration status
- Cache hit rate
- Loading times
- Offline usage patterns
- Installation rate

---

## Version Updates & Deployments

### Updating the App

**1. Development & Testing:**
```bash
# Make changes
git add .
git commit -m "feat: new feature"

# Build
npm run build

# Test locally
npm run preview
```

**2. Version Bump:**
```bash
# Update package.json version
npm version patch|minor|major
```

**3. Update Service Worker:**
```typescript
// In public/sw.js
const CACHE_NAME = 'salespro-v2.2'; // Increment version

// Push to users: they'll see update available toast
// Clicking "Update" will refresh with new cache
```

**4. Deploy:**
```bash
# Docker
docker build -t salespro:v1.1 .
docker push salespro:v1.1
docker-compose up -d  # pulls new image

# Manual
npm run build
sudo cp -r dist/* /usr/share/nginx/html/
sudo systemctl reload nginx
```

### Cache Busting
The build output automatically includes file hashes:
```
assets/main-a3f2d1c9.js
assets/style-b7e4f2d1.css
```

Nginx is configured to cache these for 1 year - safe because they change hash on every rebuild.

---

## Troubleshooting

### Service Worker Not Registering
```javascript
// Check registration
navigator.serviceWorker.getRegistrations().then(r => {
  if (r.length === 0) {
    console.error('No SW registered');
    // Check console for errors
  }
});

// Force update
navigator.serviceWorker.getRegistrations().then(r => {
  r.forEach(reg => reg.update());
});
```

### PWA Not Installing
- [ ] Check manifest is valid: https://manifest-validator.appspot.com/
- [ ] Verify HTTPS (PWA requires HTTPS)
- [ ] Check service worker is active
- [ ] Wait 30 seconds on page (triggers ambient badge)

### Offline Mode Not Working
- [ ] Check nginx cache headers
- [ ] Enable offline.html in sw.js
- [ ] Verify service worker scope
- [ ] Check browser console for errors

### Images Not Loading in Offline
- [ ] Images cached per-request in sw.js IMAGE_CACHE
- [ ] First time viewing might not cache
- [ ] Second visit should load from cache

### Cache Growing Too Large
```javascript
// Clear all caches (admin only)
caches.keys().then(names => {
  Promise.all(names.map(name => caches.delete(name)));
});
```

---

## Performance Optimization Checklist

After deployment:

- [ ] Run Lighthouse audit (target 95+)
- [ ] Test on 3G network (DevTools throttling)
- [ ] Test on low-end device
- [ ] Verify offline functionality
- [ ] Test service worker update
- [ ] Check bundle analysis: `npm run build -- --analyze`
- [ ] Monitor Core Web Vitals (LCP, FID, CLS)
- [ ] Test PWA installation flow  
- [ ] Verify caching with DevTools

---

## Rollback Procedure

If deployment has issues:

```bash
# Docker rollback
docker ps  # Get container ID
docker stop salespro-app
docker tag salespro:previous selespro:latest
docker-compose up -d

# Manual rollback
cd /usr/share/nginx/html
git checkout previous-version
sudo systemctl reload nginx
```

---

## Monitoring Dashboard

Create a simple status page at `/health`:
```json
{
  "app": "salespro",
  "version": "1.0.0",
  "status": "healthy",
  "uptime": "45d 12h",
  "serviceWorker": "active",
  "cacheSize": "45MB"
}
```

---

## Support & Documentation

- **PWA Manifest Validator:** https://manifest-validator.appspot.com/
- **Lighthouse:** `npm install -g lighthouse`
- **WebPageTest:** https://www.webpagetest.org/
- **Chrome DevTools:** F12 → Application tab
- **Service Worker Chrome:** chrome://serviceworker-internals/

---

## Conclusion

Your PWA is now production-ready! Key points:
- ✅ Service Worker handles offline
- ✅ Nginx caching optimized
- ✅ Security headers configured  
- ✅ Quick loading with compression
- ✅ PWA installable on all platforms

Monitor usage metrics and update regularly to keep users engaged.
