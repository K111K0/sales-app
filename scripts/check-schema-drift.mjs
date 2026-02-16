import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const PUBLIC_TYPES_PATH = path.join(ROOT, 'supabase', 'supabase (1).ts');
const ADMIN_SQL_PATH = path.join(ROOT, 'admin-tables.sql');

const SCAN_ROOTS = ['App.tsx', 'store.ts', 'lib', 'services', 'pages', 'utils'];
const EXCLUDED_DIRS = new Set(['node_modules', 'dist', '.git', 'supabase', 'coverage']);
const EXCLUDED_FILE_PATTERNS = [/\.old_backup\./i, /\bcopy\.tsx$/i, /test-table-access\.ts$/i];

const SQL_COLUMN_SKIP = new Set([
'constraint',
'primary',
'foreign',
'references',
'unique',
'check',
'exclude',
]);

function readText(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function extractBracedBlock(content, anchorRegex) {
  const anchorMatch = anchorRegex.exec(content);
  if (!anchorMatch) return null;

  const anchorStart = anchorMatch.index;
  const openBraceIndex = content.indexOf('{', anchorStart);
  if (openBraceIndex === -1) return null;

  let depth = 0;
  for (let i = openBraceIndex; i < content.length; i += 1) {
    const ch = content[i];
    if (ch === '{') depth += 1;
    if (ch === '}') depth -= 1;

    if (depth === 0) {
      return content.slice(openBraceIndex + 1, i);
    }
  }

  return null;
}

function parsePublicSchema(typeFileContent) {
  const tables = new Map();
  const views = new Set();

  const publicBlock = extractBracedBlock(typeFileContent, /\bpublic:\s*\{/m);
  if (!publicBlock) {
    throw new Error('Could not find `public` schema block in supabase types file.');
  }

  const tablesBlockMatch = publicBlock.match(/Tables:\s*\{([\s\S]*?)\n\s*}\n\s*Views:/m);
  if (!tablesBlockMatch) {
    throw new Error('Could not find `public.Tables` block in supabase types file.');
  }
  const tablesBlock = tablesBlockMatch[1];

  const tableRegex =
    /^\s{6}([A-Za-z0-9_]+):\s*\{\r?\n\s{8}Row:\s*\{\r?\n([\s\S]*?)\r?\n\s{8}\}\r?\n\s{8}Insert:/gm;
  let tableMatch;
  while ((tableMatch = tableRegex.exec(tablesBlock)) !== null) {
    const tableName = tableMatch[1];
    const rowBlock = tableMatch[2];
    const columns = new Set();
    const columnRegex = /^\s{10}([A-Za-z0-9_]+):/gm;
    let colMatch;
    while ((colMatch = columnRegex.exec(rowBlock)) !== null) {
      columns.add(colMatch[1]);
    }
    tables.set(tableName, columns);
  }

  const viewsBlockMatch = publicBlock.match(/Views:\s*\{([\s\S]*?)\n\s*}\n\s*Functions:/m);
  if (viewsBlockMatch) {
    const viewRegex = /^\s{6}([A-Za-z0-9_]+):\s*\{/gm;
    let viewMatch;
    while ((viewMatch = viewRegex.exec(viewsBlockMatch[1])) !== null) {
      const name = viewMatch[1];
      if (name !== '[_ in never]') {
        views.add(name);
      }
    }
  }

  return { tables, views };
}

function parseAdminTables(adminSqlContent) {
  const tables = new Map();
  const tableRegex = /CREATE TABLE(?: IF NOT EXISTS)?\s+admin\.([A-Za-z0-9_]+)\s*\(([\s\S]*?)\);/gim;

  let match;
  while ((match = tableRegex.exec(adminSqlContent)) !== null) {
    const tableName = match[1];
    const body = match[2];
    const columns = new Set();

    for (const rawLine of body.split(/\r?\n/)) {
      const line = rawLine.trim().replace(/,$/, '');
      if (!line) continue;

      const lower = line.toLowerCase();
      const firstToken = lower.split(/\s+/)[0];
      if (SQL_COLUMN_SKIP.has(firstToken)) continue;

      const colMatch = line.match(/^\"?([A-Za-z_][A-Za-z0-9_]*)\"?\s+/);
      if (!colMatch) continue;
      columns.add(colMatch[1]);
    }

    tables.set(tableName, columns);
  }

  return tables;
}

function walkFiles(entryPath, collected) {
  const stat = fs.statSync(entryPath);
  if (stat.isDirectory()) {
    const base = path.basename(entryPath);
    if (EXCLUDED_DIRS.has(base)) return;
    for (const child of fs.readdirSync(entryPath)) {
      walkFiles(path.join(entryPath, child), collected);
    }
    return;
  }

  if (!/\.(ts|tsx)$/i.test(entryPath)) return;
  const normalized = entryPath.replace(/\\/g, '/');
  if (EXCLUDED_FILE_PATTERNS.some((pattern) => pattern.test(normalized))) return;
  collected.push(entryPath);
}

function collectSourceFiles() {
  const files = [];
  for (const rootEntry of SCAN_ROOTS) {
    const absPath = path.join(ROOT, rootEntry);
    if (!fs.existsSync(absPath)) continue;
    walkFiles(absPath, files);
  }
  return files;
}

function lineFromIndex(content, index) {
  return content.slice(0, index).split(/\r?\n/).length;
}

function splitTopLevelColumns(selectClause) {
  const parts = [];
  let current = '';
  let depth = 0;

  for (let i = 0; i < selectClause.length; i += 1) {
    const ch = selectClause[i];
    if (ch === '(') depth += 1;
    if (ch === ')') depth = Math.max(0, depth - 1);

    if (ch === ',' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }

    current += ch;
  }

  if (current.trim()) parts.push(current);
  return parts;
}

function normalizeSelectedColumn(raw) {
  let token = raw.trim();
  if (!token || token === '*') return null;
  if (token.includes('(') || token.includes(')')) return null;
  if (/\$\{/.test(token)) return null;
  if (/^(count|sum|min|max|avg|distinct)\b/i.test(token)) return null;

  // Remove aliasing and casts.
  token = token.replace(/\s+as\s+.+$/i, '');
  token = token.replace(/::.+$/, '');

  if (token.includes(':')) {
    const rhs = token.split(':').pop()?.trim() || '';
    if (!rhs || rhs.includes('(')) return null;
    token = rhs;
  }

  if (token.includes('->') || token.includes('!')) return null;

  token = token.trim();
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(token) ? token : null;
}

function main() {
  const publicTypes = readText(PUBLIC_TYPES_PATH);
  const adminSql = readText(ADMIN_SQL_PATH);

  const { tables: publicTables, views: publicViews } = parsePublicSchema(publicTypes);
  const adminTables = parseAdminTables(adminSql);
  const files = collectSourceFiles();

  const errors = [];

  for (const filePath of files) {
    const rel = path.relative(ROOT, filePath).replace(/\\/g, '/');
    const content = readText(filePath);

    const fromRegex = /\.from\(\s*['"]([A-Za-z0-9_.]+)['"]\s*\)/g;
    let fromMatch;
    while ((fromMatch = fromRegex.exec(content)) !== null) {
      const table = fromMatch[1];
      const line = lineFromIndex(content, fromMatch.index);
      const before = content.slice(Math.max(0, fromMatch.index - 120), fromMatch.index);
      const isAdmin = /\.schema\(\s*['"]admin['"]\s*\)\s*$/s.test(before);

      if (table.includes('.')) {
        errors.push(
          `${rel}:${line} uses dotted relation '${table}'. Use .schema('admin').from('<table>') for admin tables.`
        );
        continue;
      }

      if (isAdmin) {
        if (!adminTables.has(table)) {
          errors.push(`${rel}:${line} references unknown admin table '${table}'.`);
        }
      } else if (!publicTables.has(table) && !publicViews.has(table)) {
        errors.push(`${rel}:${line} references unknown public table/view '${table}'.`);
      }
    }

    const selectRegex =
      /(\.schema\(\s*['"]admin['"]\s*\)\s*)?\.from\(\s*['"]([A-Za-z0-9_]+)['"]\s*\)\s*\.select\(\s*(['"`])([\s\S]*?)\3\s*\)/g;
    let selectMatch;
    while ((selectMatch = selectRegex.exec(content)) !== null) {
      const isAdmin = Boolean(selectMatch[1]);
      const table = selectMatch[2];
      const selectClause = selectMatch[4];
      const line = lineFromIndex(content, selectMatch.index);

      if (/\$\{/.test(selectClause) || selectClause.trim() === '*') continue;

      const tableColumns = isAdmin ? adminTables.get(table) : publicTables.get(table);
      if (!tableColumns) continue;

      const selectedColumns = splitTopLevelColumns(selectClause)
        .map(normalizeSelectedColumn)
        .filter(Boolean);

      for (const column of selectedColumns) {
        if (!tableColumns.has(column)) {
          errors.push(`${rel}:${line} selects missing column '${column}' from '${table}'.`);
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error(`Schema drift check failed with ${errors.length} issue(s):`);
    for (const error of errors) {
      console.error(`- ${error}`);
    }
    process.exit(1);
  }

  console.log(
    `Schema drift check passed. Checked ${files.length} file(s), ${publicTables.size} public table(s), and ${adminTables.size} admin table(s).`
  );
}

main();
