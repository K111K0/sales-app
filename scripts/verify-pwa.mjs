#!/usr/bin/env node

/**
 * PWA Production Verification Script
 * Validates all production-ready PWA configurations
 */

import fs from 'fs';
import path from 'path';

const CHECKS = {
  passed: [],
  failed: [],
  warnings: [],
};

function check(condition, message, level = 'info') {
  if (level === 'error') {
    if (!condition) CHECKS.failed.push(`❌ ${message}`);
    else CHECKS.passed.push(`✅ ${message}`);
  } else if (level === 'warning') {
    if (!condition) CHECKS.warnings.push(`⚠️  ${message}`);
    else CHECKS.passed.push(`✅ ${message}`);
  } else {
    if (condition) CHECKS.passed.push(`✅ ${message}`);
    else CHECKS.failed.push(`❌ ${message}`);
  }
}

function fileExists(filePath, description) {
  const exists = fs.existsSync(filePath);
  check(exists, `${description} exists at ${filePath}`, 'error');
  return exists;
}

function fileContains(filePath, content, description) {
  if (!fs.existsSync(filePath)) {
    CHECKS.failed.push(`❌ ${description} - File not found: ${filePath}`);
    return false;
  }
  
  const fileContent = fs.readFileSync(filePath, 'utf-8');
  const contains = fileContent.includes(content);
  check(contains, `${description}`, 'error');
  return contains;
}

function validateJSON(filePath, description) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    JSON.parse(content);
    check(true, `${description} is valid JSON`);
    return true;
  } catch (error) {
    check(false, `${description} has invalid JSON: ${error.message}`, 'error');
    return false;
  }
}

console.log('\n🔍 PWA Production Verification Script\n');
console.log('=' .repeat(60));

// 1. Essential Files
console.log('\n📂 Essential Files Verification\n');

fileExists('public/sw.js', 'Service Worker');
fileExists('public/offline.html', 'Offline Fallback Page');
fileExists('public/manifest.json', 'Manifest (fallback)');
fileExists('public/manifest-sales.json', 'Sales Manifest');
fileExists('public/manifest-admin.json', 'Admin Manifest');
fileExists('public/favicon.svg', 'Favicon');
fileExists('nginx.conf', 'Nginx Configuration');
fileExists('Dockerfile', 'Docker Configuration');
fileExists('docker-compose.yml', 'Docker Compose');

// 2. Service Worker Validation
console.log('\n⚙️  Service Worker Validation\n');

const swContent = fs.readFileSync('public/sw.js', 'utf-8');
check(
  swContent.includes('const CACHE_NAME') || swContent.includes('const SW_VERSION'),
  'Cache versioning',
  'error'
);
fileContains('public/sw.js', 'addEventListener(\'install\'', 'Install event handler');
fileContains('public/sw.js', 'addEventListener(\'activate\'', 'Activate event handler');
fileContains('public/sw.js', 'addEventListener(\'fetch\'', 'Fetch event handler');
fileContains('public/sw.js', 'addEventListener(\'message\'', 'Message handler');
fileContains('public/sw.js', 'caches.open', 'Cache opening');
fileContains('public/sw.js', 'caches.delete', 'Cache cleanup');

// 3. Manifest Validation  
console.log('\n📋 Manifest Validation\n');

validateJSON('public/manifest-sales.json', 'Sales Manifest');
validateJSON('public/manifest-admin.json', 'Admin Manifest');

// Check manifest contents
const salesManifest = JSON.parse(fs.readFileSync('public/manifest-sales.json', 'utf-8'));
const adminManifest = JSON.parse(fs.readFileSync('public/manifest-admin.json', 'utf-8'));

check(salesManifest.name && salesManifest.short_name, 'Sales manifest has name fields', 'error');
check(adminManifest.name && adminManifest.short_name, 'Admin manifest has name fields', 'error');

check(salesManifest.icons && salesManifest.icons.length > 0, 'Sales manifest has icons', 'error');
check(adminManifest.icons && adminManifest.icons.length > 0, 'Admin manifest has icons', 'error');

check(salesManifest.start_url, 'Sales manifest has start_url', 'error');
check(adminManifest.start_url, 'Admin manifest has start_url', 'error');

check(salesManifest.scope === '/sales/', 'Sales manifest has correct scope', 'error');
check(adminManifest.scope === '/admin/', 'Admin manifest has correct scope', 'error');

check(salesManifest.display === 'standalone', 'Sales manifest display is standalone');
check(adminManifest.display === 'standalone', 'Admin manifest display is standalone');

// 4. HTML Configuration
console.log('\n🌐 HTML Configuration\n');

fileContains('index.html', 'rel="manifest"', 'Manifest link in HTML');
fileContains('index.html', 'name="theme-color"', 'Theme color meta tag');
fileContains('index.html', 'name="apple-mobile-web-app-capable"', 'Apple mobile web app');
fileContains('index.html', 'serviceWorker', 'Service Worker registration code');
fileContains('index.html', 'preconnect', 'DNS preconnect for performance', 'warning');
fileContains('index.html', 'dns-prefetch', 'DNS prefetch for performance', 'warning');

// 5. Offline Support
console.log('\n🔌 Offline Support\n');

const offlineExists = fs.existsSync('public/offline.html');
check(offlineExists, 'Offline fallback page exists', 'error');

if (offlineExists) {
  fileContains('public/offline.html', 'You\'re Offline', 'Offline page has messaging');
  fileContains('public/offline.html', 'navigator.onLine', 'Offline page checks connection', 'warning');
}

// 6. Caching Configuration
console.log('\n💾 Caching Configuration\n');

fileContains('nginx.conf', 'Cache-Control', 'Nginx cache headers');
fileContains('nginx.conf', 'max-age=0, must-revalidate', 'HTML no-cache policy');
fileContains('nginx.conf', 'max-age=31536000', '1-year asset caching');
fileContains('nginx.conf', 'gzip', 'Gzip compression');
fileContains('nginx.conf', 'brotli', 'Brotli compression');

// 7. Security Configuration
console.log('\n🔒 Security Configuration\n');

fileContains('nginx.conf', 'Content-Security-Policy', 'CSP header');
fileContains('nginx.conf', 'X-Frame-Options', 'X-Frame-Options header');
fileContains('nginx.conf', 'X-Content-Type-Options', 'X-Content-Type-Options header');
fileContains('index.html', 'Content-Security-Policy', 'CSP in HTML meta');

// 8. Build Configuration
console.log('\n🔨 Build Configuration\n');

fileContains('vite.config.ts', 'viteCompression', 'Compression plugin configured');
fileContains('vite.config.ts', 'brotliCompress', 'Brotli compression plugin');
fileContains('vite.config.ts', 'gzip', 'Gzip compression plugin');
fileContains('vite.config.ts', 'manualChunks', 'Code splitting configured');
fileContains('vite.config.ts', 'minify', 'Minification enabled');

// 9. Docker Configuration
console.log('\n🐳 Docker Configuration\n');

fileContains('Dockerfile', 'FROM node', 'Multi-stage build (node stage)');
fileContains('Dockerfile', 'FROM nginx', 'Multi-stage build (nginx stage)');
fileContains('Dockerfile', 'dist', 'Dist directory copied');
fileContains('Dockerfile', 'nginx.conf', 'Nginx config copied', 'error');
fileContains('Dockerfile', 'HEALTHCHECK', 'Health check configured');

if (!fs.existsSync('docker-compose.yml')) {
  check(false, 'Docker Compose file is missing', 'error');
} else {
  fileContains('docker-compose.yml', 'services:', 'Docker Compose has services section');
}

// 10. Performance Metrics
console.log('\n⚡ Performance Optimization\n');

const viteConfig = fs.readFileSync('vite.config.ts', 'utf-8');
check(viteConfig.includes('reportCompressedSize'), 'Compression reporting enabled', 'warning');
check(viteConfig.includes('css-artifact-files'), 'CSS code splitting' , 'warning');

// 11. PWA Specific Features
console.log('\n📱 PWA Features\n');

fileContains('package.json', '@supabase/supabase-js', 'Supabase dependency installed');
const appHasInstallHook = fs.existsSync('App.tsx') && fs.readFileSync('App.tsx', 'utf-8').includes('usePwaInstall');
const bannerHasInstallHook =
  fs.existsSync('components/PwaExperienceBanner.tsx') &&
  fs.readFileSync('components/PwaExperienceBanner.tsx', 'utf-8').includes('usePwaInstall');
check(appHasInstallHook || bannerHasInstallHook, 'PWA install hook available', 'error');
fileContains('App.tsx', 'applyPwaManifest', 'Dynamic manifest switching');
fileContains('public/sw.js', 'PRECACHE_URLS', 'Precache strategy implemented');

// Summary
console.log('\n' + '='.repeat(60));
console.log('\n📊 Verification Summary\n');

const total = CHECKS.passed.length + CHECKS.failed.length + CHECKS.warnings.length;
const percentage = Math.round((CHECKS.passed.length / total) * 100);

console.log(`✅ Passed:  ${CHECKS.passed.length}`);
console.log(`❌ Failed:  ${CHECKS.failed.length}`);
console.log(`⚠️  Warnings: ${CHECKS.warnings.length}`);
console.log(`\nTotal Score: ${percentage}%\n`);

if (CHECKS.failed.length > 0) {
  console.log('Failed Checks:');
  CHECKS.failed.forEach(msg => console.log(`  ${msg}`));
  console.log('');
}

if (CHECKS.warnings.length > 0) {
  console.log('Warnings:');
  CHECKS.warnings.forEach(msg => console.log(`  ${msg}`));
  console.log('');
}

if (CHECKS.passed.length > 0 && CHECKS.passed.length <= 10) {
  console.log('Passed Checks:');
  CHECKS.passed.slice(0, 10).forEach(msg => console.log(`  ${msg}`));
  if (CHECKS.passed.length > 10) {
    console.log(`  ... and ${CHECKS.passed.length - 10} more`);
  }
  console.log('');
}

// Exit code
const exitCode = CHECKS.failed.length > 0 ? 1 : 0;

if (exitCode === 0) {
  console.log('✨ PWA is ready for production!\n');
} else {
  console.log('⚠️  Fix the failed checks before deploying to production.\n');
}

process.exit(exitCode);
