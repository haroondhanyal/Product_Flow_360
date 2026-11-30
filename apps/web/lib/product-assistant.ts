import type { AuthUser } from './auth';
import { releaseGates, type WorkRecord } from './lifecycle';
import type { TestCase } from './test-cases';

export type AssistantRequest = {
  id: string;
  title: string;
  product: string;
  status: string;
  priority: string;
  owner: string;
  date: string;
};

export type AssistantProject = {
  id: string; name: string; code: string; description?: string; baselineStart?: string; baselineEnd?: string;
  milestones?: { id: string; title: string; due: string; status: string }[]; budget?: number; actualSpend?: number;
};

export type AssistantTask = {
  id: string; title: string; assignee: string; assignees?: string[]; team: string; status: string;
  due: string; priority: string; createdBy: string; deletedAt?: string;
};

type AssistantInput = {
  question: string;
  user: AuthUser;
  requests: AssistantRequest[];
  tests: TestCase[];
  work: WorkRecord[];
  projects?: AssistantProject[];
  tasks?: AssistantTask[];
  now?: Date;
};

const closedStatuses = new Set(['approved', 'closed', 'verified', 'deployed', 'passed', 'retired', 'rolled back']);
const isOpen = (status: string) => !closedStatuses.has(status.toLowerCase());

export function answerProductQuestion({ question, user, requests, tests, work, projects = [], tasks = [], now = new Date() }: AssistantInput): string {
  const query = question.trim().toLowerCase();
  if (!query) return 'Ask about an RFC, overdue work, test coverage, open defects, release readiness, or your next action.';

  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const overdue = requests.filter(item => item.date && item.date < today && item.status !== 'Approved');
  const failed = tests.filter(item => item.status === 'Failed');
  const blocked = tests.filter(item => item.status === 'Blocked');
  const openBugs = work.filter(item => item.kind === 'defects' && isOpen(item.status));
  const highBugs = openBugs.filter(item => ['High', 'Critical'].includes(item.priority));
  const visibleTasks = tasks.filter(task => !task.deletedAt);
  const openTasks = visibleTasks.filter(task => isOpen(task.status));
  const overdueTasks = openTasks.filter(task => task.due && task.due < today);
  const pendingMilestones = projects.flatMap(project => (project.milestones ?? []).filter(milestone => milestone.status.toLowerCase() !== 'done').map(milestone => ({ ...milestone, project: project.name })));

  if (query.includes('billing') || query.includes('revenue') || query.includes('reconciliation') || query.includes('leakage')) {
    const billing = work.filter(item => /billing|revenue|reconciliation|leakage/i.test(`${item.kind} ${item.title} ${item.status} ${item.description ?? ''}`));
    const exceptions = billing.filter(item => isOpen(item.status));
    const amounts = billing.flatMap(item => [item.expected, item.actual, item.recoveryAmount].map(value => Number(value))).filter(value => Number.isFinite(value));
    return billing.length ? `Billing/revenue workspace records: ${billing.length} total, ${exceptions.length} still open${amounts.length ? `, ${amounts.length} recorded amount values totaling ${amounts.reduce((sum, value) => sum + value, 0).toLocaleString()}` : ''}. Open exceptions: ${exceptions.slice(0, 6).map(item => `${item.id} ${item.title} (${item.status}, ${item.owner || 'unassigned'})`).join('; ') || 'none'}. Validate the source batch and approval evidence before closing or posting a financial change.` : 'No billing or revenue records were found in the loaded workspace data. Open the Billing or Revenue Assurance module and refresh the Command Center to load its current records.';
  }

  if (query.includes('project') || query.includes('milestone') || query.includes('portfolio') || query.includes('schedule') || query.includes('risk')) {
    if (!projects.length) return `No project plans are loaded. Workspace snapshot: ${requests.filter(item => item.status !== 'Approved').length} active RFCs, ${overdue.length} overdue RFCs, ${openTasks.length} open WorkForce tasks.`;
    const projectRows = projects.map(project => {
      const milestones = project.milestones ?? [];
      const late = milestones.filter(milestone => milestone.status.toLowerCase() !== 'done' && milestone.due < today);
      const related = requests.filter(request => request.product.toLowerCase().includes(project.name.toLowerCase()) || request.product.toLowerCase().includes(project.code.toLowerCase()));
      const risks = related.filter(request => ['high', 'critical'].includes(request.priority.toLowerCase()) && request.status !== 'Approved');
      return `${project.name} (${project.code}): ${milestones.filter(item => item.status.toLowerCase() === 'done').length}/${milestones.length} milestones done, ${late.length} overdue milestones, ${risks.length} high/critical active RFC risks${project.baselineEnd ? `, baseline ends ${project.baselineEnd}` : ''}${typeof project.budget === 'number' ? `, budget ${project.budget.toLocaleString()}${typeof project.actualSpend === 'number' ? ` / spend ${project.actualSpend.toLocaleString()}` : ''}` : ''}`;
    });
    const lateNames = pendingMilestones.filter(item => item.due < today).slice(0, 4).map(item => `${item.project}: ${item.title} (due ${item.due})`);
    return `${projects.length} project plans loaded. ${projectRows.slice(0, 6).join('; ')}.${lateNames.length ? ` Overdue milestones: ${lateNames.join('; ')}.` : ' No overdue milestones are recorded.'} Treat this as a snapshot of saved workspace fields; it does not infer historical trend without dated project snapshots.`;
  }

  if (query.includes('workforce') || query.includes('task') || query.includes('deadline') || query.includes('assigned')) {
    const mine = openTasks.filter(task => task.createdBy.toLowerCase() === user.fullName.toLowerCase() || task.assignee.toLowerCase() === user.fullName.toLowerCase() || (task.assignees ?? []).some(name => name.toLowerCase() === user.fullName.toLowerCase()));
    const selected = query.includes('my') || query.includes('assigned to me') ? mine : openTasks;
    const ordered = [...selected].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
    return `${selected.length} open ${selected === mine ? 'personal' : 'WorkForce'} tasks; ${selected.filter(task => task.due && task.due < today).length} overdue. ${ordered.slice(0, 8).map(task => `${task.id} ${task.title} (${task.status}, ${task.priority}, ${task.assignee || task.assignees?.join(', ') || 'unassigned'}${task.due ? `, due ${task.due}` : ''})`).join('; ') || 'No matching open tasks are recorded.'}`;
  }

  const rfcId = query.match(/\brfc[-\s#]*([a-f0-9]{8}|\d{3,})\b/i)?.[1];
  if (rfcId) {
    const request = requests.find(item => item.id.toLowerCase() === `rfc-${rfcId}`.toLowerCase() || item.id.toLowerCase() === rfcId.toLowerCase());
    if (!request) return `I couldn't find RFC-${rfcId} in the saved workspace. Refresh the Command Center or check the RFC ID.`;
    const relatedTests = tests.filter(item => item.requestId === request.id);
    const relatedWork = work.filter(item => item.requestId === request.id);
    const failedCount = relatedTests.filter(item => ['Failed', 'Blocked'].includes(item.status)).length;
    const next = request.status === 'In review' ? 'complete the review and capture its decision' : request.status === 'In development' ? 'confirm requirement traceability before QA' : request.status === 'In testing' ? 'resolve failed or blocked tests and attach execution evidence' : 'confirm release gates and production ownership';
    return `${request.id} · ${request.title}\nStatus: ${request.status} · Priority: ${request.priority} · Owner: ${request.owner || 'Unassigned'} · Due: ${request.date || 'No due date'}\nLinked checks: ${relatedTests.length} tests (${failedCount} failed/blocked), ${relatedWork.filter(item => item.kind === 'defects' && isOpen(item.status)).length} open defects, ${relatedWork.length} lifecycle items.\nSuggested next step: ${next}.`;
  }

  if (query.includes('overdue') || query.includes('late')) {
    if (!overdue.length) return `No overdue, unapproved RFCs found as of ${today}.`;
    const ordered = [...overdue].sort((a, b) => a.date.localeCompare(b.date));
    return `${ordered.length} overdue RFC${ordered.length === 1 ? '' : 's'} need attention: ${ordered.slice(0, 6).map(item => `${item.id} (${item.owner || 'unassigned'}, due ${item.date})`).join('; ')}. Start with the oldest due date and confirm a new owner/date if the plan changed.`;
  }

  if (query.includes('due date') || query.includes('due soon') || query.includes('due this') || query.includes(' due') || query.startsWith('due')) {
    const upcoming = requests.filter(item => item.date && item.date >= today && item.status !== 'Approved').sort((a, b) => a.date.localeCompare(b.date));
    return upcoming.length ? `${upcoming.length} active RFC${upcoming.length === 1 ? '' : 's'} due today or later: ${upcoming.slice(0, 6).map(item => `${item.id} (${item.owner || 'unassigned'}, due ${item.date})`).join('; ')}.` : 'No upcoming due dates are recorded for active RFCs.';
  }

  if (query.includes('my work') || query.includes('assigned to me') || query.includes('my next') || query.includes('my task') || query.includes('my assigned')) {
    const mine = [...requests.filter(item => item.owner.toLowerCase() === user.fullName.toLowerCase() && isOpen(item.status)).map(item => `${item.id}: ${item.title} (${item.status})`), ...work.filter(item => item.owner.toLowerCase() === user.fullName.toLowerCase() && isOpen(item.status)).map(item => `${item.id}: ${item.title} (${item.status})`), ...openTasks.filter(task => task.createdBy.toLowerCase() === user.fullName.toLowerCase() || task.assignee.toLowerCase() === user.fullName.toLowerCase() || (task.assignees ?? []).some(name => name.toLowerCase() === user.fullName.toLowerCase())).map(task => `${task.id}: ${task.title} (${task.status}, ${task.priority})`)];
    return mine.length ? `${mine.length} open item${mine.length === 1 ? '' : 's'} assigned to ${user.fullName}: ${mine.slice(0, 8).join('; ')}.` : `No open items are assigned to ${user.fullName} in the saved workspace.`;
  }

  if (query.includes('coverage') || query.includes('test') || query.includes('uat')) {
    const stages = ['SIT', 'QA', 'UAT'];
    const stageSummary = stages.map(stage => `${stage} ${tests.filter(item => item.stage === stage).length}`).join(' · ');
    const noCoverage = requests.filter(request => !tests.some(test => test.requestId === request.id));
    return `Test inventory: ${tests.length} total (${stageSummary}). ${failed.length} failed, ${blocked.length} blocked. ${noCoverage.length} RFC${noCoverage.length === 1 ? '' : 's'} have no linked test case${noCoverage.length === 1 ? '' : 's'}${noCoverage.length ? `: ${noCoverage.slice(0, 5).map(item => item.id).join(', ')}` : ''}. Next: unblock cases, rerun failures, then capture evidence before sign-off.`;
  }

  if (query.includes('bug') || query.includes('defect')) {
    return openBugs.length ? `${openBugs.length} open defects; ${highBugs.length} are high/critical. Highest-priority items: ${[...highBugs, ...openBugs.filter(item => !highBugs.includes(item))].slice(0, 5).map(item => `${item.id} ${item.title} (${item.status}, ${item.owner || 'unassigned'}, RFC ${item.requestId})`).join('; ')}. Confirm retest evidence before closing.` : 'No open defects found in the saved workspace.';
  }

  if (query.includes('release') || query.includes('ready') || query.includes('deploy')) {
    const active = requests.filter(item => item.status !== 'Approved');
    const blockedReleases = active.map(request => ({ request, missing: releaseGates(request.id, work, tests).filter(gate => !gate.passed) })).filter(item => item.missing.length > 0);
    if (!active.length) return 'All saved RFCs are approved. Before deployment, confirm the production window, rollback owner, CAB/RA evidence, and post-release validation.';
    const sample = blockedReleases.slice(0, 3).map(item => `${item.request.id}: ${item.missing.slice(0, 3).map(gate => gate.label).join(', ')}`).join('; ');
    return `Release gate review: ${blockedReleases.length} of ${active.length} active RFCs have unmet release gates. ${highBugs.length} high/critical open defects, ${failed.length} failed tests, ${blocked.length} blocked tests, and ${overdue.length} overdue RFCs. ${sample ? `Examples: ${sample}.` : ''} Review each RFC's linked evidence before scheduling deployment.`;
  }

  if (query.includes('next') || query.includes('priorit')) {
    const candidate = [...overdue, ...requests.filter(item => ['High', 'Critical'].includes(item.priority) && item.status !== 'Approved')].sort((a, b) => a.date.localeCompare(b.date))[0];
    const signal = highBugs[0] ? `Retest ${highBugs[0].id} (${highBugs[0].priority} defect)` : failed[0] ? `Investigate ${failed[0].id} (${failed[0].title})` : candidate ? `Review ${candidate.id} (${candidate.status}, ${candidate.priority}, due ${candidate.date})` : 'Review the oldest open RFC and confirm its next owner action';
    return `Recommended next action: ${signal}. Workspace signals: ${overdue.length} overdue RFCs, ${failed.length} failed tests, ${blocked.length} blocked tests, ${highBugs.length} high/critical open defects.`;
  }

    const billingCount = work.filter(item => /billing|revenue|reconciliation|leakage/i.test(`${item.kind} ${item.title}`)).length;
    return `Workspace snapshot: ${projects.length} project plans, ${requests.filter(item => item.status !== 'Approved').length} active RFCs, ${overdue.length} overdue RFCs, ${tests.length} test cases (${failed.length} failed, ${blocked.length} blocked), ${openBugs.length} open defects, ${openTasks.length} open WorkForce tasks (${overdueTasks.length} overdue), and ${billingCount} billing/revenue records. Try “Project risks”, “My tasks”, “Billing exceptions”, “What is overdue?”, “Show UAT coverage”, or an RFC ID.`;
}
