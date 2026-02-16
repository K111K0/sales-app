# DhyafaTech Management - DevOps Guide

## Project Overview
**DhyafaTech Management** is a field sales management platform with real-time GPS tracking, visit workflows, call logging, and admin telemetry. It consists of two integrated applications (field app + admin portal) built as a monorepo.

- **Frontend**: React 19 + TypeScript + Vite
- **Backend**: Supabase (managed PostgreSQL)
- **Deployment**: Docker + Nginx
- **Build Size**: Optimized with Brotli/Gzip compression

---

## Technology Stack

| Component | Version |
|-----------|---------|
| Node.js   | 18-alpine |
| React     | 19.2.3 |
| TypeScript| 5.9.3 |
| Vite      | 6.4.1 |
| Nginx     | Alpine |
| Supabase  | 2.95.3 |

---

## Project Structure (Minimal)

```
dhyafatech-management/
├── Dockerfile              # Multi-stage build (Node 18 → Nginx)
├── docker-compose.yml      # Container orchestration
├── nginx.conf              # Nginx SPA routing config
├── package.json            # Dependencies & build scripts
├── tsconfig.json           # TypeScript config
├── vite.config.ts          # Build tool config (dev server, chunks, compression)
├── .env.local              # Environment variables (not in git)
│
├── src/                    # Source code (React + TypeScript)
│   ├── App.tsx             # Main routing & layout
│   ├── pages/              # Route components (field app + admin)
│   │       ├── sales_app/  
│   │       ├── admin_dashboard/          
│   ├── components/        # Shared UI components
│   ├── services/          # API layer (Supabase, Gemini)
│   ├── store.ts           # Zustand state management
│   ├── types.ts           # TypeScript interfaces
│   └── utils/             # Helpers (geofence, location, etc.)
│
├── dist/                   # Built output (after npm run build)
├── public/                 # Static assets (logo, icons)
├── supabase/              # Database migrations & SQL
└── logs/                  # Nginx logs (created by Docker)
```

---

## Prerequisites

### Development
- Node.js 18+ (LTS recommended)
- npm 9+
- Git

### Production
- Docker & Docker Compose
- 512MB+ RAM per container
- Edge location with ~100ms latency for geofencing (GPS-dependent)

---

## Environment Variables

**Required for both dev and production** (create `.env.local`):

```env
# Supabase
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
VITE_SUPABASE_KEY=eyJhbGc...

# Gemini AI (for voice assistant)
GEMINI_API_KEY=AIzaSyD...

# Optional: Firebase (for telemetry)
VITE_FIREBASE_CONFIG={"apiKey":"..."}
```

**Warning**: Never commit `.env.local` to version control. Use secret management (AWS Secrets Manager, HashiCorp Vault, etc.) in production.

---

## Build & Deploy

### Local Development
```bash
npm install
npm run dev        # Runs on http://localhost:9090
```

### Production Build
```bash
npm install
npm run build      # Creates optimized dist/ folder
npm run preview    # Test production build locally
```

**Build Output**: 
- ~500KB gzipped (optimized with brotli + gzip)
- Chunk splitting: React vendors, UI libraries, app code
- Source maps included

---

## Docker Deployment

### Build & Run
```bash
# Build image
docker build -t dhyafatech-management:latest .

# Run container
docker run -d \
  --name dhyafatech-management \
  -p 80:80 \
  -e NGINX_HOST=yourdomain.com \
  -e NGINX_PORT=80 \
  -v ./logs/nginx:/var/log/nginx \
  --health-cmd="curl -f http://localhost/ || exit 1" \
  --health-interval=30s \
  dhyafatech-management:latest
```

### Docker Compose
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f dhyafatech-management

# Stop
docker-compose down
```

---

## Health Checks

The application includes automated health checks:

- **Endpoint**: `GET http://localhost/`
- **Interval**: 30 seconds
- **Timeout**: 10 seconds
- **Retries**: 3 before marking unhealthy
- **Start Period**: 5 seconds

Monitor container status:
```bash
docker ps --format "table {{.Names}}\t{{.Status}}"
```

---

## Nginx Configuration

The application runs behind Nginx with:
- SPA routing (all routes → `index.html`)
- Gzip/Brotli compression enabled
- Security headers configured
- CORS support for external APIs

**HTTPS/SSL Setup**:
1. Obtain SSL certificate (Let's Encrypt recommended)
2. Mount cert into container: `-v /etc/letsencrypt:/etc/letsencrypt`
3. Uncomment port 443 in `docker-compose.yml`
4. Update `nginx.conf` with SSL directives

---

## Database Setup (Supabase)

### Schema Initialization
The application requires these tables in Supabase:
- `users` - User profiles & roles
- `customers_import` - Customer data
- `visits` - Visit check-ins with geofence metadata
- `calls` - Call logs
- `orders` - Sales orders
- `audit_logs` - Admin actions audit trail

**All tables have Row-Level Security (RLS) enabled**. Ensure:
- Proper RLS policies are deployed
- Service role key for admin operations
- Anon key restricted to authenticated users

---

## Performance Optimization

- **Compression**: Brotli (streaming) + Gzip (fallback)
- **Code Splitting**: React vendors in separate chunk
- **Tree Shaking**: Unused imports removed at build time
- **CDN Ready**: All assets are immutable (cacheable)

Set cache headers in your CDN/reverse proxy:
```
Cache-Control: max-age=31536000, immutable  (for *.js, *.css with content hash)
Cache-Control: no-cache                     (for index.html)
```

---

## Monitoring & Logging

### Nginx Logs
- **Access logs**: `/var/log/nginx/access.log`
- **Error logs**: `/var/log/nginx/error.log`
- Mount from host: `-v ./logs/nginx:/var/log/nginx`

### Application Logs
- Browser console errors available in DevTools
- Supabase query logs in dashboard
- Audit trail in `audit_logs` table

### Recommended Tools
- **ELK Stack** for centralized logging
- **Sentry** for error tracking
- **Datadog** for APM & infrastructure monitoring

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Container won't start | Check `docker logs DhyafaTech-Management` for build errors |
| 404 after deploy | Nginx config may be incorrect; verify SPA routing |
| ENV vars not loaded | Ensure `.env.local` exists; docker-compose loads from OS env |
| Slow geofence responses | Check GPS accuracy (>50m error = unreliable); add network latency monitoring |
| High memory usage | Increase heap: `NODE_OPTIONS=--max-old-space-size=1024` |

---

## Scaling Recommendations

- **Horizontal**: Run multiple container replicas behind a load balancer (keep `.env` consistent)
- **Caching**: Optional Redis for session/geofence cache (commented in docker-compose)
- **CDN**: CloudFront/Cloudflare for static assets + DDoS protection
- **Database**: Supabase auto-scales; monitor connection pool limits

---

## Security Checklist

- [ ] `.env.local` never committed to git
- [ ] Use secrets management in production
- [ ] Enable HTTPS (SSL/TLS)
- [ ] Restrict container to read-only filesystem where possible
- [ ] Run Nginx as non-root user (default in image)
- [ ] Regular dependency updates (`npm audit`)
- [ ] Monitor Supabase RLS policies
- [ ] Enable audit logging for admin actions

---

## Support & Documentation

- **Frontend Issues**: Check `docs/` folder for auth, geofence, and admin potal guides
- **Database Schema**: Refer to SQL migration files in `supabase/` folder
- **Type Definitions**: See `types.ts` and `types.admin.ts`
- **Build Optimization**: See Vite config in `vite.config.ts`

---

## Quick Reference: Deployment Checklist

```
[ ] Node.js 18+ installed
[ ] Dependencies: npm install
[ ] Environment variables set (.env.local)
[ ] Build test: npm run build
[ ] Docker built: docker build -t dhyafatech-management:latest .
[ ] Container runs: docker-compose up -d
[ ] Health check passes: curl http://localhost/
[ ] Supabase tables verified
[ ] SSL certificate prepared (if needed)
[ ] Nginx config reviewed
[ ] Monitoring/logging configured
[ ] Database backups configured
[ ] Deployment pipeline tested
```

Version: 1.0  
Last Updated: February 2026
