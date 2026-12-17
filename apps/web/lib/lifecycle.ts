import type { TestCase } from './test-cases';
import { normalizeVersion, parseVersionInput } from './versions';

export const LIFECYCLE_KEY = 'pf360-lifecycle-v1';
export const REQUIREMENT_TYPES = ['Idea', 'Business requirement', 'Functional requirement', 'User story', 'Acceptance criteria', 'Zero Hour', 'Development task'] as const;
export type WorkKind = 'requirements' | 'defects' | 'uat' | 'configuration' | 'billing' | 'revenue' | 'releases';
export type WorkRecord = {
  id: string; kind: WorkKind; requestId: string; title: string; owner: string; status: string;
  type: string; description: string; notes: string; linkedId: string; priority: string;
  expected: string; actual: string; date: string; version: string; updatedAt: string; workspaceId?: string; workspaceName?: string;
  tolerance?: string; batchId?: string; accountReference?: string; rootCause?: string; recoveryStatus?: string; recoveryAmount?: string;
  customFields?: Record<string,string>;
};
export type AuditEntry = {id: string; recordId: string; action: string; at: string; owner: string; before: WorkRecord | null; after: WorkRecord};
export type LifecycleState = {version: 1; records: WorkRecord[]; audit: AuditEntry[]};
export const EMPTY_LIFECYCLE: LifecycleState = {version: 1, records: [], audit: []};
export function activeWorkspaceLink(): Pick<WorkRecord, 'workspaceId' | 'workspaceName'> { try { const workspaceId = localStorage.getItem('pf360-active-workspace') ?? ''; const workspaces = JSON.parse(localStorage.getItem('pf360-workspaces') ?? '[]') as {id:string;name:string}[]; const workspaceName = workspaces.find(workspace => workspace.id === workspaceId)?.name; return workspaceName ? {workspaceId, workspaceName} : {}; } catch { return {}; } }
export const MODULES: Record<WorkKind, {name: string; singular: string; description: string; types: readonly string[]; statuses: string[]}> = {
  requirements: {name: 'Requirements', singular: 'requirement', description: 'Connect ideas, requirements and delivery tasks to the RFC they support.', types: REQUIREMENT_TYPES, statuses: ['Draft', 'In review', 'Approved', 'Rejected']},
  defects: {name: 'Defects', singular: 'defect', description: 'Track failures from discovery through fix, retest and closure.', types: ['Functional', 'Billing', 'Performance', 'Integration', 'UI'], statuses: ['Open', 'In progress', 'Fixed', 'Retesting', 'Closed', 'Reopened']},
  uat: {name: 'UAT approvals', singular: 'UAT review', description: 'Record business acceptance with test evidence and an accountable reviewer.', types: ['Business acceptance', 'Operational readiness', 'Customer experience', 'Compliance sign-off'], statuses: ['Pending', 'Approved', 'Rejected']},
  configuration: {name: 'Telecom configuration', singular: 'configuration', description: 'Track product tariffs, speed profiles and provisioning definitions.', types: ['Tariff', 'Speed profile', 'Provisioning', 'Bundle', 'Eligibility'], statuses: ['Draft', 'In review', 'Approved', 'Retired']},
  billing: {name: 'Billing validation', singular: 'billing check', description: 'Compare expected and actual amounts for billing and pre-bill checks.', types: ['Billing validation', 'Pre-bill validation'], statuses: ['Pending', 'Passed', 'Failed']},
  revenue: {name: 'Revenue assurance', singular: 'revenue check', description: 'Reconcile expected revenue with collected amounts and investigate differences.', types: ['Revenue reconciliation', 'Leakage investigation'], statuses: ['Pending', 'Passed', 'Failed']},
  releases: {name: 'Releases', singular: 'release', description: 'Plan rollout, check readiness, record deployment and verify production.', types: ['Standard', 'Hotfix'], statuses: ['Planned', 'Ready', 'Deployed', 'Verified', 'Closed', 'Rolled back']},
};
const keys = ['id','requestId','title','owner','status','type','description','notes','linkedId','priority','expected','actual','date','updatedAt'];
export function parseLifecycle(raw: string): LifecycleState {
  const state = JSON.parse(raw) as LifecycleState;
  if (state?.version !== 1 || !Array.isArray(state.records) || !Array.isArray(state.audit) || !state.records.every(record => record && record.kind in MODULES && keys.every(key => typeof record[key as keyof WorkRecord] === 'string') && parseVersionInput(normalizeVersion(record.version)) !== null && MODULES[record.kind].statuses.includes(record.status)) || !state.audit.every(entry => entry && typeof entry.id === 'string' && typeof entry.at === 'string' && typeof entry.action === 'string' && typeof entry.recordId === 'string' && typeof entry.owner === 'string' && entry.after && typeof entry.after.id === 'string')) {
    throw new Error('Saved lifecycle data is invalid. Existing data has been left untouched.');
  }
  return {
    ...state,
    records: state.records.map(record => ({...record, version: normalizeVersion(record.version)})),
    audit: state.audit.map(entry => ({
      ...entry,
      before: entry.before ? {...entry.before, version: normalizeVersion(entry.before.version)} : null,
      after: {...entry.after, version: normalizeVersion(entry.after.version)},
    })),
  };
}
export function commitRecord(state: LifecycleState, record: WorkRecord, action: string): LifecycleState {
  const before = state.records.find(item => item.id === record.id) ?? null;
  const next = {...record, version: normalizeVersion(record.version), updatedAt: new Date().toISOString()};
  const event: AuditEntry = {id: crypto.randomUUID(), recordId: next.id, action, at: next.updatedAt, owner: next.owner, before, after: next};
  return {...state, records: [next, ...state.records.filter(item => item.id !== next.id)], audit: [event, ...state.audit].slice(0,1000)};
}
export function moneyCents(value: string): number {
  const clean = value.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) throw new Error('Enter a non-negative amount with at most two decimal places.');
  const [whole, fraction = ''] = clean.split('.');
  const result = Number(whole) * 100 + Number(fraction.padEnd(2,'0'));
  if (!Number.isSafeInteger(result) || result > 1_000_000_000_000) throw new Error('Amount is too large.');
  return result;
}
export function reconciliation(record: Pick<WorkRecord, 'expected' | 'actual'> & Partial<Pick<WorkRecord, 'tolerance'>>) {
  const expected = moneyCents(record.expected), actual = moneyCents(record.actual);
  const tolerance = moneyCents(record.tolerance?.trim() || '0');
  return {expected, actual, tolerance, difference: actual - expected, status: Math.abs(actual - expected) <= tolerance ? 'Passed' : 'Failed'};
}
export type ReleaseGate = {key: string; label: string; passed: boolean; module: string; detail: string; blockers: string[]; evidence: string[]};
export function releaseGates(requestId: string, records: WorkRecord[], tests: TestCase[], release?: WorkRecord, releaseEvidenceCount?: number): ReleaseGate[] {
  const linked = records.filter(record => record.requestId === requestId), cases = tests.filter(test => test.requestId === requestId);
  const releaseRecord = release ?? linked.find(record => record.kind === 'releases');
  const requirements = linked.filter(record => record.kind === 'requirements');
  const criticalDefects = linked.filter(record => record.kind === 'defects' && ['Critical','High'].includes(record.priority) && record.status !== 'Closed');
  const allOpenDefects = linked.filter(record => record.kind === 'defects' && record.status !== 'Closed');
  const approvals = linked.filter(record => record.kind === 'uat');
  const billing = linked.filter(record => record.kind === 'billing');
  const revenue = linked.filter(record => record.kind === 'revenue');
  const configurations = linked.filter(record => record.kind === 'configuration' && record.status !== 'Retired');
  const summarize = (items: WorkRecord[]) => items.map(item => `${item.id} · ${item.title} (${item.status})`);
  const stages = ['SIT','QA','UAT'];
  const missingStages = stages.filter(stage => !cases.some(test => test.stage === stage));
  const unresolvedTests = cases.filter(test => test.status !== 'Passed');
  const testEvidence = cases.map(test => `${test.id} · ${test.stage} · ${test.status}${test.runs[0] ? ` · ${test.runs[0].tester}` : ''}`);
  const billingTypes = ['Billing validation','Pre-bill validation'];
  const missingBillingTypes = billingTypes.filter(type => !billing.some(record => record.type === type && record.status === 'Passed'));
  const activeDate = releaseRecord?.date ?? '';
  const dateIsPast = Boolean(activeDate && activeDate < new Date().toISOString().slice(0,10) && !['Deployed','Verified','Closed','Rolled back'].includes(releaseRecord?.status ?? ''));
  const make = (key: string, label: string, passed: boolean, module: string, detail: string, blockers: string[] = [], evidence: string[] = []): ReleaseGate => ({key,label,passed,module,detail,blockers,evidence});
  return [
    make('requirements','Approved requirements and Zero Hour',requirements.length > 0 && requirements.every(record => record.status === 'Approved') && requirements.some(record => record.type === 'Zero Hour'),'Requirements',requirements.length ? `${requirements.filter(record => record.status === 'Approved').length}/${requirements.length} approved; Zero Hour ${requirements.some(record => record.type === 'Zero Hour') ? (requirements.find(record => record.type === 'Zero Hour')?.status ?? 'missing') : 'missing'}.` : 'No requirements are linked to this RFC.',[...summarize(requirements.filter(record => record.status !== 'Approved')), ...(!requirements.some(record => record.type === 'Zero Hour') ? ['Zero Hour requirement has not been added.'] : [])],summarize(requirements)),
    make('test-coverage','SIT, QA and UAT test coverage',missingStages.length === 0 && unresolvedTests.length === 0,'Test management',`${cases.filter(test => test.status === 'Passed').length}/${cases.length} linked cases passed; ${missingStages.length ? `missing stages: ${missingStages.join(', ')}.` : 'SIT, QA and UAT are represented.'}`, [...missingStages.map(stage => `Add at least one ${stage} test case.`),...unresolvedTests.map(test => `${test.id} · ${test.stage} is ${test.status}.`) ],testEvidence),
    make('defects','Critical and high defects closed',criticalDefects.length === 0,'Defects',criticalDefects.length ? `${criticalDefects.length} critical/high defect${criticalDefects.length === 1 ? '' : 's'} still open.` : allOpenDefects.length ? `No critical/high defects. ${allOpenDefects.length} lower-priority defect${allOpenDefects.length === 1 ? ' remains' : 's remain'} open; review the accepted-risk list.` : 'No open defects.',summarize(criticalDefects),summarize(allOpenDefects)),
    make('uat-approval','Business UAT approval recorded',approvals.length > 0 && approvals.every(record => record.status === 'Approved'),'UAT approvals',approvals.length ? `${approvals.filter(record => record.status === 'Approved').length}/${approvals.length} approvals recorded.` : 'No UAT approval record is linked.',summarize(approvals.filter(record => record.status !== 'Approved')).concat(approvals.length ? [] : ['Add a UAT approval with an accountable reviewer.']),summarize(approvals)),
    make('billing','Billing and pre-bill checks passed',missingBillingTypes.length === 0 && billing.every(record => record.status === 'Passed'),'Billing validation',missingBillingTypes.length ? `Passed checks are missing for ${missingBillingTypes.join(' and ')}.` : `${billing.length} billing check${billing.length === 1 ? '' : 's'} passed.`,[...missingBillingTypes.map(type => `Add and pass a ${type} record.`),...summarize(billing.filter(record => record.status !== 'Passed'))],summarize(billing)),
    make('revenue','Revenue assurance passed',revenue.length > 0 && revenue.every(record => record.status === 'Passed'),'Revenue assurance',revenue.length ? `${revenue.filter(record => record.status === 'Passed').length}/${revenue.length} reconciliations passed.` : 'No revenue-assurance check is linked.',summarize(revenue.filter(record => record.status !== 'Passed')).concat(revenue.length ? [] : ['Add a revenue-assurance record.']),summarize(revenue)),
    make('configuration','Telecom configuration approved',configurations.length > 0 && configurations.every(record => record.status === 'Approved'),'Telecom configuration',configurations.length ? `${configurations.filter(record => record.status === 'Approved').length}/${configurations.length} active configurations approved.` : 'No active telecom configuration is linked.',summarize(configurations.filter(record => record.status !== 'Approved')).concat(configurations.length ? [] : ['Add an active telecom configuration.']),summarize(configurations)),
    make('rollout','Rollout plan and target date documented',Boolean(releaseRecord?.description.trim() && releaseRecord.date && !dateIsPast),'Releases',!releaseRecord ? 'Create a release record to add the rollout plan and target date.' : dateIsPast ? `Target date ${activeDate} has passed; update it or record the deployment.` : releaseRecord.description.trim() && releaseRecord.date ? `Plan recorded for ${activeDate}.` : 'Add the rollout plan and target date.',!releaseRecord ? ['Create a release record.'] : [ ...(!releaseRecord.description.trim() ? ['Rollout plan is missing.'] : []),...(!releaseRecord.date ? ['Target date is missing.'] : []),...(dateIsPast ? ['Target date has passed.'] : [])],releaseRecord ? [`${releaseRecord.id} · ${releaseRecord.title}`] : []),
    make('rollback','Rollback plan documented',Boolean(releaseRecord?.expected.trim()),'Releases',releaseRecord?.expected.trim() ? 'Rollback steps are documented.' : 'A tested fallback plan is required before deployment.',releaseRecord?.expected.trim() ? [] : ['Add rollback steps to the release record.'],releaseRecord ? [`${releaseRecord.id} · ${releaseRecord.title}`] : []),
    make('evidence','Release evidence attached',releaseEvidenceCount === undefined || releaseEvidenceCount > 0,'Releases',releaseEvidenceCount === undefined ? 'Evidence count is evaluated by the release scorecard.' : releaseEvidenceCount ? `${releaseEvidenceCount} supporting file${releaseEvidenceCount === 1 ? '' : 's'} attached.` : 'Attach a deployment, rollback or validation artifact to this release.',releaseEvidenceCount === undefined || releaseEvidenceCount > 0 ? [] : ['Attach at least one evidence file to the release.'],releaseEvidenceCount ? [`${releaseEvidenceCount} release evidence file${releaseEvidenceCount === 1 ? '' : 's'}`] : []),
  ];
}
export function transitionRecord(record: WorkRecord, status: string, notes: string, state: LifecycleState, tests: TestCase[], releaseEvidenceCount = 0): WorkRecord {
  if (!notes.trim()) throw new Error('Add a decision or evidence note before changing status.');
  if (record.status === status) throw new Error('Choose a different status.');
  if (!MODULES[record.kind].statuses.includes(status)) throw new Error('Invalid status.');
  const flows: Partial<Record<WorkKind, Record<string,string[]>>> = {
    requirements: {'Draft':['In review'], 'In review':['Approved','Rejected'], 'Rejected':['Draft'], 'Approved':['Draft']},
    configuration: {'Draft':['In review'], 'In review':['Approved','Draft'], 'Approved':['Retired','Draft'], 'Retired':['Draft']},
    defects: {'Open':['In progress'], 'In progress':['Fixed'], 'Fixed':['Retesting'], 'Retesting':['Closed','Reopened'], 'Reopened':['In progress'], 'Closed':['Reopened']},
    uat: {'Pending':['Approved','Rejected'], 'Rejected':['Pending'], 'Approved':['Pending']},
    releases: {'Planned':['Ready'], 'Ready':['Deployed','Planned'], 'Deployed':['Verified','Rolled back'], 'Verified':['Closed','Rolled back'], 'Closed':[], 'Rolled back':['Planned']},
  };
  if (flows[record.kind] && !flows[record.kind]![record.status]?.includes(status)) throw new Error(`Cannot move directly from ${record.status} to ${status}. Follow the workflow in order.`);
  const linked = tests.filter(test => test.requestId === record.requestId);
  if (record.kind === 'uat' && status === 'Approved' && (!linked.some(test => test.stage === 'UAT') || linked.filter(test => test.stage === 'UAT').some(test => test.status !== 'Passed'))) throw new Error('All linked UAT tests must pass before acceptance.');
  if (record.kind === 'defects' && status === 'Closed' && record.linkedId) {
    const test = linked.find(test => test.id === record.linkedId);
    if (!test || test.status !== 'Passed') throw new Error('The linked test must pass its retest before closing the defect.');
  }
  if (record.kind === 'releases' && ['Ready','Deployed','Verified','Closed'].includes(status)) {
    const missing = releaseGates(record.requestId, state.records, tests, record, releaseEvidenceCount).filter(gate => !gate.passed);
    if (missing.length) throw new Error(`Release blocked: ${missing.map(gate => `${gate.label} — ${gate.blockers.join(', ') || gate.detail}`).join('; ')}.`);
    if (!record.description.trim() || !record.expected.trim() || !record.date) throw new Error('Add a rollout plan, rollback plan and target date first.');
  }
  return {...record, status, notes: notes.trim()};
}
