import fs from 'fs';

const sqlFile = fs.readFileSync('supabase_schema.sql', 'utf8');
const typesFile = fs.readFileSync('types.ts', 'utf8');
const apiFile = fs.readFileSync('services/api.ts', 'utf8');

// Extract all CREATE TABLE statements
const tableMatches = sqlFile.matchAll(/CREATE\s+TABLE\s+(?:public\.|admin\.)?(\w+)\s*\(/gi);
const tables = new Map();

for (const match of tableMatches) {
  const tableName = match[1];
  const startIdx = match.index;
  const endIdx = sqlFile.indexOf(');', startIdx) + 2;
  const tableDef = sqlFile.substring(startIdx, endIdx);
  
  // Extract columns
  const columnMatches = tableDef.matchAll(/(\w+)\s+(\w+(?:\s+with\s+time\s+zone)?(?:\s+GENERATED\s+(?:ALWAYS|BY\s+DEFAULT))?(?:\s+AS\s+IDENTITY)?[^,;]*)/gi);
  const columns = [];
  for (const col of columnMatches) {
    columns.push({ name: col[1], type: col[2].trim() });
  }
  
  tables.set(tableName, columns);
}

console.log('=== COMPLETE TABLE LIST ===\n');
console.log(`Found ${tables.size} tables:\n`);

const sortedTables = Array.from(tables.keys()).sort();
sortedTables.forEach((table, idx) => {
  const cols = tables.get(table);
  console.log(`${idx + 1}. ${table} (${cols.length} columns)`);
});

// Check for duplicates
console.log('\n=== CHECKING FOR DUPLICATES ===\n');
const uniqueTables = new Set(sortedTables);
if (uniqueTables.size === sortedTables.length) {
  console.log('✅ No duplicate table names');
} else {
  console.log('❌ Found duplicate tables!');
  const seen = new Set();
  sortedTables.forEach(t => {
    if (seen.has(t)) console.log(`  - ${t}`);
    seen.add(t);
  });
}

// Check for likely unused tables (not referenced in API)
console.log('\n=== CHECKING TABLE USAGE IN API ===\n');

const usedTables = new Set();
const apiTableRefs = apiFile.matchAll(/\.from\s*\(\s*['"]([\w_]+)['"]/gi);
for (const match of apiTableRefs) {
  usedTables.add(match[1]);
}

console.log('Tables referenced in services/api.ts:');
Array.from(usedTables).sort().forEach(t => console.log(`  ✓ ${t}`));

console.log('\nTables NOT referenced in API (possibly unused):');
const unusedTables = sortedTables.filter(t => !usedTables.has(t));
unusedTables.forEach(t => console.log(`  ⚠️  ${t}`));

// Check TypeScript interfaces
console.log('\n=== TYPESCRIPT INTERFACES ===\n');
const interfaceMatches = typesFile.matchAll(/export\s+interface\s+(\w+)/gi);
const interfaces = [];
for (const match of interfaceMatches) {
  interfaces.push(match[1]);
}
console.log('Found interfaces:', interfaces.join(', '));

// Check for common problems
console.log('\n=== COMMON ISSUES ===\n');

// Check for tables with typos or similar names
const potentialDuplicates = [];
for (let i = 0; i < sortedTables.length; i++) {
  for (let j = i + 1; j < sortedTables.length; j++) {
    const t1 = sortedTables[i].toLowerCase();
    const t2 = sortedTables[j].toLowerCase();
    if (t1.includes(t2) || t2.includes(t1)) {
      potentialDuplicates.push([sortedTables[i], sortedTables[j]]);
    }
  }
}

if (potentialDuplicates.length > 0) {
  console.log('⚠️  Potentially redundant table pairs:');
  potentialDuplicates.forEach(([t1, t2]) => {
    console.log(`  - ${t1} <-> ${t2}`);
  });
} else {
  console.log('✅ No obvious table name redundancy');
}

// Summary
console.log('\n=== SUMMARY ===\n');
console.log(`Total Tables: ${tables.size}`);
console.log(`Referenced in API: ${usedTables.size}`);
console.log(`Potentially Unused: ${unusedTables.length}`);
console.log(`TypeScript Interfaces: ${interfaces.length}`);
