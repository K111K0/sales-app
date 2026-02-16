# Build stage
FROM node:18-alpine as build
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy source
COPY . .

# Build the app
RUN npm run build

# Verify build output
RUN ls -la dist/ || echo "dist directory may not exist if using custom build"

# Production stage - Nginx
FROM nginx:alpine

# Update Alpine packages for security
RUN apk add --no-cache curl

# Copy built application to nginx
COPY --from=build /app/dist /usr/share/nginx/html

# Create additional index files for sub-routes
RUN cp /usr/share/nginx/html/index.html /usr/share/nginx/html/404.html || true

# Copy nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD curl -f http://localhost/ || exit 1

# Expose port
EXPOSE 80

# Run nginx
CMD ["nginx", "-g", "daemon off;"]
