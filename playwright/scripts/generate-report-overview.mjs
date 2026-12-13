import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const resultsDir = resolve(root, 'allure-results');
const reportDir = resolve(root, 'reports/allure');
const templatePath = resolve(root, 'templates/report-overview.html');
const results = readdirSync(resultsDir)
  .filter(file => file.endsWith('-result.json'))
  .map(file => {
    try { return JSON.parse(readFileSync(resolve(resultsDir, file), 'utf8')); } catch { return null; }
  })
  .filter(Boolean);
const categoriesPath = resolve(reportDir, 'failure-triage-summary.json');
const triagePath = resolve(reportDir, 'failure-triage-data.json');
const historyPath = resolve(reportDir, 'data/history-trend.json');
const performancePath = resolve(reportDir, 'performance/summary.json');
const regressionHistoryPath = resolve(root, 'reports/.regression-history.json');
const categories = existsSync(categoriesPath) ? JSON.parse(readFileSync(categoriesPath, 'utf8')) : [];
const triage = existsSync(triagePath) ? JSON.parse(readFileSync(triagePath, 'utf8')) : { cases: [] };
const history = existsSync(historyPath) ? JSON.parse(readFileSync(historyPath, 'utf8')) : [];
const performance = existsSync(performancePath) ? JSON.parse(readFileSync(performancePath, 'utf8')) : null;
const reportCasesDir = resolve(reportDir, 'data/test-cases');
const labelsOf = result => result.labels ?? [];
const label = (result, name) => labelsOf(result).find(item => item.name === name)?.value ?? '';
const layerName = result => {
  const raw = label(result, 'layer') || 'ui automation';
  return ({ ui: 'UI Automation', 'ui automation': 'UI Automation', api: 'APIs Automation', database: 'Database Validation', bdd: 'BDD Cases', 'end-to-end': 'UI Automation' })[raw.toLowerCase()] ?? raw;
};
const statusName = result => result.status === 'passed' ? 'Passed' : result.status === 'failed' ? 'Failed' : result.status === 'broken' ? 'Broken' : result.status === 'skipped' ? 'Skipped' : 'Unknown';
const countBy = (items, keyFn) => {
  const map = new Map();
  for (const item of items) {
    const key = keyFn(item) || 'Unclassified';
    const entry = map.get(key) ?? { name: key, total: 0, passed: 0, failed: 0, broken: 0, skipped: 0, unknown: 0 };
    entry.total++;
    const status = statusName(item).toLowerCase();
    entry[status]++;
    map.set(key, entry);
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
};
const suites = countBy(results, layerName);
const components = countBy(results, item => label(item, 'component') || label(item, 'feature'));
const packages = countBy(results, item => label(item, 'package'));
const behaviors = countBy(results, item => label(item, 'feature'));
const statusTotals = results.reduce((counts, item) => {
  const status = statusName(item).toLowerCase();
  counts[status]++;
  return counts;
}, { passed: 0, failed: 0, broken: 0, skipped: 0, unknown: 0 });
const collectAttachments = (steps = [], collected = []) => {
  for (const step of steps) {
    collected.push(...(step.attachments ?? []));
    collectAttachments(step.steps, collected);
  }
  return collected;
};
const reportCases = existsSync(reportCasesDir) ? readdirSync(reportCasesDir).filter(file => file.endsWith('.json')).map(file => {
  try { return JSON.parse(readFileSync(resolve(reportCasesDir, file), 'utf8')); } catch { return null; }
}).filter(Boolean) : [];
const attachments = reportCases.flatMap(item => collectAttachments([...(item.beforeStages ?? []), item.testStage, ...(item.afterStages ?? [])]).map(file => ({
  test: item.name ?? 'Test evidence',
  suite: item.labels?.find(value => value.name === 'parentSuite')?.value ?? 'Automation',
  status: item.status ?? 'unknown',
  name: file.name ?? 'Evidence',
  source: file.source ?? '',
  type: file.type ?? '',
}))).filter(file => file.source);
const timeline = results.map(item => ({
  name: item.name ?? 'Unnamed test',
  suite: label(item, 'parentSuite') || layerName(item),
  component: label(item, 'component') || label(item, 'feature') || 'Unclassified',
  status: statusName(item).toLowerCase(),
  start: Number(item.start ?? 0),
  stop: Number(item.stop ?? 0),
  duration: Math.max(0, Number(item.stop ?? 0) - Number(item.start ?? 0)),
  message: item.statusDetails?.message ?? item.statusDetails?.trace ?? '',
})).sort((a, b) => b.start - a.start);
const executorPath = resolve(resultsDir, 'executor.json');
const executor = existsSync(executorPath) ? JSON.parse(readFileSync(executorPath, 'utf8')) : {};
const runId = String(executor.buildOrder || Math.max(0, ...results.map(item => Number(item.stop || 0))));
let savedRuns = [];
try { savedRuns = JSON.parse(readFileSync(regressionHistoryPath, 'utf8')); } catch {}
if (!Array.isArray(savedRuns)) savedRuns = [];
const previousRun = [...savedRuns].reverse().find(item => item.id !== runId) ?? null;
const statusByCase = Object.fromEntries(results.map(item => [item.historyId || item.fullName || item.name, statusName(item).toLowerCase()]));
const currentRun = {
  id: runId,
  build: executor.buildName || 'Local report',
  generatedAt: new Date().toISOString(),
  total: results.length,
  statuses: statusTotals,
  cases: statusByCase,
  performance: performance ? {
    total: performance.total ?? 0,
    passed: performance.passed ?? 0,
    failed: performance.failed ?? 0,
    p95Ms: performance.p95Ms ?? 0,
    cases: Object.fromEntries((performance.cases ?? []).map(item => [item.id, { status: item.status, p95Ms: item.p95Ms ?? 0, budgetMs: item.latencyBudgetMs ?? 0, name: item.name, path: item.path }])),
  } : null,
};
const priorStatuses = previousRun?.statuses ?? {};
const priorCases = previousRun?.cases ?? {};
const newFailures = Object.entries(statusByCase)
  .filter(([id, status]) => ['failed', 'broken', 'skipped', 'unknown'].includes(status) && priorCases[id] === 'passed')
  .map(([id, status]) => ({ id, status, name: results.find(item => (item.historyId || item.fullName || item.name) === id)?.name || id }));
const recovered = Object.entries(statusByCase)
  .filter(([id, status]) => status === 'passed' && ['failed', 'broken', 'skipped', 'unknown'].includes(priorCases[id]))
  .map(([id]) => ({ id, name: results.find(item => (item.historyId || item.fullName || item.name) === id)?.name || id }));
const functionalPassRate = results.length ? statusTotals.passed / results.length * 100 : 0;
const previousFunctionalPassRate = previousRun?.total ? (priorStatuses.passed || 0) / previousRun.total * 100 : null;
const performanceChanges = [];
if (previousRun?.performance && currentRun.performance) {
  for (const [id, item] of Object.entries(currentRun.performance.cases)) {
    const before = previousRun.performance.cases?.[id];
    if (!before || !before.p95Ms || !item.p95Ms) continue;
    const increaseMs = item.p95Ms - before.p95Ms;
    if (increaseMs >= Math.max(50, before.p95Ms * 0.2)) {
      performanceChanges.push({ id, name: item.name, path: item.path, beforeMs: before.p95Ms, afterMs: item.p95Ms, deltaPercent: increaseMs / before.p95Ms * 100, overBudget: Boolean(item.budgetMs && item.p95Ms > item.budgetMs) });
    }
  }
}
const regression = {
  hasBaseline: Boolean(previousRun),
  currentBuild: currentRun.build,
  previousBuild: previousRun?.build ?? null,
  newFailures,
  recovered,
  functionalPassRate,
  previousFunctionalPassRate,
  passRateDelta: previousFunctionalPassRate === null ? null : functionalPassRate - previousFunctionalPassRate,
  previousPerformanceP95Ms: previousRun?.performance?.p95Ms ?? null,
  performanceP95Ms: currentRun.performance?.p95Ms ?? null,
  performanceChanges: performanceChanges.sort((a, b) => b.deltaPercent - a.deltaPercent).slice(0, 10),
};
const updatedRuns = [...savedRuns.filter(item => item.id !== runId), currentRun].slice(-30);
writeFileSync(regressionHistoryPath, JSON.stringify(updatedRuns, null, 2));
const reportData = {
  name: executor.reportName || 'ProductFlow 360 Automation Report',
  build: executor.buildName || 'Local report',
  generatedAt: new Date().toISOString(),
  total: results.length,
  statuses: statusTotals,
  suites,
  components,
  packages,
  behaviors,
  categories,
  triageCases: triage.cases ?? [],
  history,
  regression,
  performance: performance ? {
    total: performance.total ?? 0, passed: performance.passed ?? 0, failed: performance.failed ?? 0,
    p95Ms: performance.p95Ms ?? 0, avgMs: performance.avgMs ?? 0, requestsPerSecond: performance.requestsPerSecond ?? 0,
    requests: performance.requests ?? 0, generatedAt: performance.generatedAt ?? null,
    avgMs: performance.avgMs ?? 0, medianMs: performance.medianMs ?? 0, p90Ms: performance.p90Ms ?? 0,
    minMs: performance.minMs ?? 0, maxMs: performance.maxMs ?? 0,
    thresholds: performance.thresholds ?? {},
    cases: (performance.cases ?? []).map(item => ({ id: item.id, name: item.name, suite: item.suite, path: item.path, query: item.query, status: item.status, samples: item.samples, repetitions: item.repetitions, avgMs: item.avgMs, p90Ms: item.p90Ms, p95Ms: item.p95Ms, minMs: item.minMs, maxMs: item.maxMs, latencyBudgetMs: item.latencyBudgetMs, failedChecks: item.failedChecks, description: item.description })),
  } : null,
  attachments,
  timeline,
  retries: results.filter(item => item.statusDetails?.flaky || item.statusDetails?.message?.toLowerCase().includes('retry')).length,
};
const safeData = JSON.stringify(reportData).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026');
const template = readFileSync(templatePath, 'utf8');
writeFileSync(resolve(reportDir, 'overview.html'), template.replace('/*__REPORT_DATA__*/', `window.REPORT_DATA=${safeData};`));
copyFileSync(resolve(root, 'templates/report-overview.js'), resolve(reportDir, 'overview.js'));
console.log(`ProductFlow Allure overview created from ${results.length} test results.`);
