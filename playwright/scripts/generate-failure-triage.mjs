import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const results = resolve(root, 'allure-results');
const output = resolve(root, 'reports/allure/failure-triage.html');
const categories = [
  { id: 'product', name: 'Product Defects', icon: '✹', color: '#ff4966', note: 'Application behavior or business-rule validation defects.', test: /expect|assert|expected|received|mismatch|incorrect|invalid result/i },
  { id: 'automation', name: 'Automation / Test Defects', icon: '⚙', color: '#ff7a32', note: 'Locator, selector, script, or framework failures.', test: /locator|strict mode|selector|element.*not found|unsupported|typeerror|referenceerror/i },
  { id: 'api', name: 'API / Integration Issues', icon: '↗', color: '#268bff', note: 'HTTP, schema, service, or integration failures.', test: /http|api|response|status code|request failed|endpoint|connection refused/i },
  { id: 'environment', name: 'Environment / Infrastructure', icon: '▤', color: '#9258ff', note: 'Network, server, browser, database, or test-environment failures.', test: /econn|server|browser.*launch|network|database|infrastructure|permission denied/i },
  { id: 'data', name: 'Test Data Issues', icon: '▤', color: '#2fbe78', note: 'Missing, invalid, duplicate, or unavailable test data.', test: /test data|fixture|seed|duplicate|not seeded|missing.*record/i },
  { id: 'timeout', name: 'Timeout / Performance', icon: '◷', color: '#ffbe1b', note: 'Navigation, API, waiting, or response-time thresholds.', test: /timeout|timed out|exceeded.*time|slow|latency|deadline/i },
  { id: 'known', name: 'Known Issues', icon: '⚠', color: '#879bb2', note: 'Tracked product or third-party issues that are already understood.', test: /known issue|flaky|intermittent|third.party/i },
  { id: 'skipped', name: 'Skipped / Pending', icon: '▶', color: '#20b9b5', note: 'Skipped tests, pending implementation, or unavailable dependencies.', test: /./, skipped: true },
];
const escape = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const candidates = readdirSync(results).filter(file => file.endsWith('-result.json')).map(file => {
  try { return JSON.parse(readFileSync(resolve(results, file), 'utf8')); } catch { return null; }
}).filter(item => item && ['failed', 'broken', 'skipped'].includes(item.status));
const cases = candidates.map(result => {
  const message = result.statusDetails?.message ?? result.statusDetails?.trace ?? result.statusDetails?.flaky ?? '';
  const corpus = `${result.name ?? ''} ${result.fullName ?? ''} ${message}`;
  const category = result.status === 'skipped' ? categories.find(item => item.id === 'skipped') : categories.find(item => !item.skipped && item.test.test(corpus)) ?? categories[0];
  return {
    id: result.historyId ?? result.uuid ?? result.name,
    name: result.name ?? 'Unnamed test',
    status: result.status,
    statusText: result.status,
    category: category.id,
    suite: result.labels?.find(label => label.name === 'suite')?.value ?? result.labels?.find(label => label.name === 'parentSuite')?.value ?? 'Automation',
    message: message.slice(0, 14000),
    steps: (result.steps ?? []).map(step => ({ name: step.name, status: step.status, steps: (step.steps ?? []).map(child => ({ name: child.name, status: child.status })) })),
    attachments: (result.attachments ?? []).map(item => ({ name: item.name, source: item.source, type: item.type })),
  };
});
const reportCategories = categories.map(({ id, name, icon, color, note }) => ({
  id, name, icon, color, note, count: cases.filter(item => item.category === id).length,
}));
writeFileSync(resolve(root, 'reports/allure/failure-triage-summary.json'), JSON.stringify(reportCategories));
writeFileSync(resolve(root, 'reports/allure/failure-triage-data.json'), JSON.stringify({ categories: reportCategories, cases }));
writeFileSync(output, '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/reports/allure/overview.html#categories"><title>Allure Categories · ProductFlow 360</title></head><body><p>Opening Categories in the unified Allure report… <a href="/reports/allure/overview.html#categories">Continue</a>.</p><script>location.replace("/reports/allure/overview.html#categories")</script></body></html>');
console.log(`Unified Allure category data created with ${reportCategories.length} existing categories and ${cases.length} triage cases.`);
