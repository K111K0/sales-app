import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();

function assertContains(file, snippets) {
  const abs = path.join(ROOT, file);
  const content = fs.readFileSync(abs, 'utf8');
  const missing = snippets.filter((snippet) => !content.includes(snippet));
  return missing.map((snippet) => `${file} missing snippet: ${snippet}`);
}

const failures = [];

failures.push(
  ...assertContains('pages/admin/services/analyticsNormalizer.ts', [
  'timestamp: toDate(row.created_at)',
  'targetVisits: toNumber(row.target_visits)',
    "statusCode === 'C' || statusCode === 'P'",
  'assignee,',
  ])
);

failures.push(
  ...assertContains('pages/admin/services/performanceAnalyticsService.ts', [
    "supabase.from('profiles').select('id,email')",
  'normalizeAnalyticsData',
  ])
);

if (failures.length > 0) {
  console.error(`Contract diagnostics failed with ${failures.length} issue(s):`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log('Contract diagnostics passed.');
