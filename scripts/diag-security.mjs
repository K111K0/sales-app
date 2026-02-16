import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const SCAN_PATHS = ['lib', 'pages', 'services', 'utils', 'scripts', 'verify-import.js', 'vite.config.ts'];
const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'coverage', 'supabase/.temp']);

const checks = [
  {
    name: 'Hardcoded Supabase key',
    pattern: /(sb_secret_[A-Za-z0-9_-]{16,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,})/,
  },
  {
    name: 'Vite service-role env exposure',
    pattern: /^\s*VITE_SUPABASE_ACCESS_TOKEN\s*=/,
  },
  {
    name: 'Hardcoded Gemini key',
    pattern: /AIza[0-9A-Za-z_-]{20,}/,
  },
];

const files = [];

function walk(entry) {
  const abs = path.join(ROOT, entry);
  if (!fs.existsSync(abs)) return;
  const stat = fs.statSync(abs);
  if (stat.isDirectory()) {
    if (IGNORE_DIRS.has(entry) || IGNORE_DIRS.has(path.basename(entry))) return;
    for (const child of fs.readdirSync(abs)) {
      walk(path.join(entry, child));
    }
    return;
  }
  if (!/\.(ts|tsx|js|mjs|cjs|json|md)$/i.test(entry)) return;
  files.push(abs);
}

for (const entry of SCAN_PATHS) walk(entry);

const findings = [];
for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const lines = content.split(/\r?\n/);
  lines.forEach((line, idx) => {
    checks.forEach((check) => {
      if (!check.pattern.test(line)) return;
      findings.push(`${rel}:${idx + 1} - ${check.name}`);
    });
  });
}

if (findings.length > 0) {
  console.error(`Security diagnostics failed with ${findings.length} issue(s):`);
  findings.forEach((item) => console.error(`- ${item}`));
  process.exit(1);
}

console.log(`Security diagnostics passed. Scanned ${files.length} files.`);
