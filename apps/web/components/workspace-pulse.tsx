'use client';

import { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowRight, BellRing, CheckCircle2, CircleAlert, Download, FlaskConical, GitPullRequest, ListChecks, Rocket, ShieldCheck, Target } from 'lucide-react';
import { EMPTY_LIFECYCLE, LIFECYCLE_KEY, parseLifecycle, releaseGates, type WorkRecord } from '../lib/lifecycle';
import { parseTestCases, TEST_STORAGE_KEY, type TestCase } from '../lib/test-cases';
import './workspace-pulse.css';

type RequestRef = { id: string; title: string; status: string; priority: string; owner: string; date: string; workspaceId?: string; approvalSteps?: { status: string; approver: string }[] };
type ProjectRef = { id: string; name: string; workspaceId?: string };
type Props = { workspaceId: string; workspaceName: string; requests: RequestRef[]; projects: ProjectRef[]; onNavigate: (module: string) => void; onOpenRequest: (id: string) => void };
type Action = { id: string; title: string; detail: string; module: string; recordId?: string; severity: 'Critical' | 'Warning' | 'Info' };
const today = () => new Date().toISOString().slice(0, 10);
const csvCell = (value: unknown) => {
  const text = String(value ?? '').replace(/^[=+\-@\t\r]/, first => `'${first}`);
  return `"${text.replaceAll('"', '""')}"`;
};

export function WorkspacePulse({ workspaceId, workspaceName, requests, projects, onNavigate, onOpenRequest }: Props) {
  const [lifecycle, setLifecycle] = useState(EMPTY_LIFECYCLE);
  const [tests, setTests] = useState<TestCase[]>([]);
  const [filter, setFilter] = useState<'All actions' | 'Critical' | 'Warning'>('All actions');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const refresh = () => {
      try {
        const savedLifecycle = localStorage.getItem(LIFECYCLE_KEY);
        const savedTests = localStorage.getItem(TEST_STORAGE_KEY);
        const nextLifecycle = savedLifecycle ? parseLifecycle(savedLifecycle) : EMPTY_LIFECYCLE;
        const nextTests = savedTests ? parseTestCases(savedTests) : [];
        setLifecycle({ ...nextLifecycle, records: nextLifecycle.records.filter(record => !record.workspaceId || record.workspaceId === workspaceId) });
        setTests(nextTests.filter(test => !test.workspaceId || test.workspaceId === workspaceId));
      } catch {
        setLifecycle(EMPTY_LIFECYCLE);
        setTests([]);
      }
    };
    refresh();
    window.addEventListener('pf360-lifecycle-refresh', refresh);
    window.addEventListener('pf360-test-cases-changed', refresh);
    window.addEventListener('pf360-requests-changed', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('pf360-lifecycle-refresh', refresh);
      window.removeEventListener('pf360-test-cases-changed', refresh);
      window.removeEventListener('pf360-requests-changed', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [workspaceId]);

  const workspaceRequests = useMemo(() => requests.filter(request => !request.workspaceId || request.workspaceId === workspaceId), [requests, workspaceId]);
  const workspaceProjects = useMemo(() => projects.filter(project => !project.workspaceId || project.workspaceId === workspaceId), [projects, workspaceId]);
  const requirements = lifecycle.records.filter(record => record.kind === 'requirements');
  const coveredRequirements = requirements.filter(requirement => tests.some(test => test.requirementId === requirement.id && test.requestId === requirement.requestId));
  const requirementCoverage = requirements.length ? Math.round(coveredRequirements.length / requirements.length * 100) : null;
  const passed = tests.filter(test => test.status === 'Passed').length;
  const executed = tests.filter(test => ['Passed', 'Failed', 'Blocked'].includes(test.status)).length;
  const passRate = executed ? Math.round(passed / executed * 100) : null;
  const openDefects = lifecycle.records.filter(record => record.kind === 'defects' && record.status !== 'Closed');
  const criticalDefects = openDefects.filter(record => ['Critical', 'High'].includes(record.priority));
  const releases = lifecycle.records.filter(record => record.kind === 'releases');
  const activeReleases = releases.filter(release => !['Verified', 'Closed', 'Rolled back'].includes(release.status));
  const releaseBlockers = activeReleases.reduce((sum, release) => sum + releaseGates(release.requestId, lifecycle.records, tests, release).filter(gate => !gate.passed).length, 0);

  const actions = useMemo<Action[]>(() => {
    const currentDay = today();
    const dueRequests = workspaceRequests.filter(request => request.date && request.date < currentDay && request.status !== 'Approved');
    const approvals = workspaceRequests.filter(request => request.status === 'In review' && request.approvalSteps?.some(step => step.status === 'Pending'));
    const failedTests = tests.filter(test => test.status === 'Failed' || test.status === 'Blocked');
    const highDefects = criticalDefects;
    const missingCoverage = requirements.filter(requirement => !tests.some(test => test.requirementId === requirement.id && test.requestId === requirement.requestId));
    const staleTestLinks = tests.filter(test => test.requirementId && !requirements.some(requirement => requirement.id === test.requirementId && requirement.requestId === test.requestId));
    const blockedReleases = activeReleases.flatMap(release => {
      const blockers = releaseGates(release.requestId, lifecycle.records, tests, release).filter(gate => !gate.passed);
      return blockers.length ? [{ release, blockers }] : [];
    });
    return [
      ...dueRequests.map(request => ({ id: `due:${request.id}`, title: 'RFC past due', detail: `${request.id} · ${request.title} · due ${request.date}`, module: 'Change requests', recordId: request.id, severity: 'Warning' as const })),
      ...approvals.map(request => ({ id: `approval:${request.id}`, title: 'Approval needs review', detail: `${request.id} · ${request.title} · owner: ${request.owner}`, module: 'Change requests', recordId: request.id, severity: 'Warning' as const })),
      ...failedTests.map(test => ({ id: `test:${test.id}`, title: `Test ${test.status.toLowerCase()}`, detail: `${test.id} · ${test.title} · ${test.requestId}`, module: 'Test management', recordId: test.id, severity: test.status === 'Failed' ? 'Critical' as const : 'Warning' as const })),
      ...highDefects.map(defect => ({ id: `defect:${defect.id}`, title: `${defect.priority} defect open`, detail: `${defect.id} · ${defect.title} · ${defect.requestId}`, module: 'Defects', recordId: defect.id, severity: defect.priority === 'Critical' ? 'Critical' as const : 'Warning' as const })),
      ...missingCoverage.map(requirement => ({ id: `coverage:${requirement.id}`, title: 'Requirement has no linked test', detail: `${requirement.id} · ${requirement.title} · ${requirement.requestId}`, module: 'Requirements', recordId: requirement.id, severity: 'Warning' as const })),
      ...staleTestLinks.map(test => ({ id: `stale-test-link:${test.id}`, title: 'Test links to a missing requirement', detail: `${test.id} · ${test.title} · ${test.requestId}`, module: 'Test management', recordId: test.id, severity: 'Warning' as const })),
      ...blockedReleases.map(({ release, blockers }) => ({ id: `release:${release.id}`, title: 'Release readiness blockers', detail: `${release.id} · ${release.title} · ${blockers.length} gate${blockers.length === 1 ? '' : 's'} need attention`, module: 'Releases', recordId: release.id, severity: 'Warning' as const })),
    ].sort((a, b) => (a.severity === 'Critical' ? 0 : 1) - (b.severity === 'Critical' ? 0 : 1) || a.title.localeCompare(b.title));
  }, [workspaceRequests, tests, criticalDefects, requirements, releases, lifecycle.records]);
  const visibleActions = actions.filter(action => filter === 'All actions' || action.severity === filter);
  useEffect(() => { window.dispatchEvent(new CustomEvent('pf360-pulse-count', { detail: actions.length })); }, [actions.length]);

  const setupSteps = [
    { label: 'Create a project', complete: workspaceProjects.length > 0, module: 'Workspace tools', icon: Target },
    { label: 'Capture a change request', complete: workspaceRequests.length > 0, module: 'Change requests', icon: GitPullRequest },
    { label: 'Add a requirement', complete: requirements.length > 0, module: 'Requirements', icon: ListChecks },
    { label: 'Create and run a test', complete: tests.some(test => test.runs.length > 0), module: 'Test management', icon: FlaskConical },
    { label: 'Review release readiness', complete: releases.some(release => release.status !== 'Planned'), module: 'Releases', icon: Rocket },
  ];
  const completedSetup = setupSteps.filter(step => step.complete).length;
  const nextStep = setupSteps.find(step => !step.complete);

  function openAction(action: Action) {
    if (action.module === 'Change requests' && action.recordId) { onOpenRequest(action.recordId); return; }
    onNavigate(action.module);
    if (action.recordId) requestAnimationFrame(() => requestAnimationFrame(() => window.dispatchEvent(new CustomEvent('pf360-open-search-result', { detail: { module: action.module, id: action.recordId } }))));
  }
  function exportCoverage() {
    const rows = [['Workspace', 'RFC', 'Requirement ID', 'Requirement', 'Requirement status', 'Linked test ID', 'Test title', 'Test stage', 'Test status', 'Test owner']];
    for (const requirement of requirements) {
      const linked = tests.filter(test => test.requirementId === requirement.id && test.requestId === requirement.requestId);
      if (!linked.length) rows.push([workspaceName, requirement.requestId, requirement.id, requirement.title, requirement.status, '', '', '', 'No linked test', '']);
      for (const test of linked) rows.push([workspaceName, requirement.requestId, requirement.id, requirement.title, requirement.status, test.id, test.title, test.stage, test.status, test.owner]);
    }
    const csv = rows.map(row => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = `pf360-${workspaceName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-traceability.csv`; link.click(); URL.revokeObjectURL(url);
  }

  return <section className="workspace-pulse" aria-label={`${workspaceName} delivery pulse`}>
    <div className="pulse-heading"><div><span className="eyebrow">WORKSPACE DELIVERY PULSE</span><h2>Risks, traceability and next steps</h2><p>{workspaceName} · {actions.length} active action{actions.length === 1 ? '' : 's'} across delivery modules</p></div><button type="button" className="pulse-export" onClick={exportCoverage} disabled={!requirements.length}><Download size={15}/>Export traceability</button></div>
    <div className="pulse-metrics"><article><span><ShieldCheck size={17}/>Requirement coverage</span><strong>{requirementCoverage === null ? '—' : `${requirementCoverage}%`}</strong><small>{coveredRequirements.length} of {requirements.length} requirements linked to tests</small></article><article><span><CheckCircle2 size={17}/>Executed test pass rate</span><strong>{passRate === null ? '—' : `${passRate}%`}</strong><small>{passed} passed out of {executed} executed</small></article><article><span><CircleAlert size={17}/>High priority defects</span><strong>{criticalDefects.length}</strong><small>{openDefects.length} open defects total</small></article><article><span><Rocket size={17}/>Release gate blockers</span><strong>{releaseBlockers}</strong><small>{releases.length} release plan{releases.length === 1 ? '' : 's'} evaluated</small></article></div>
    <div className="pulse-grid"><section id="workspace-action-center" className="pulse-card pulse-actions"><div className="pulse-card-head"><div><span className="pulse-card-icon"><BellRing size={16}/></span><div><h3>Action center</h3><p>Live items that need a decision or follow-up</p></div></div><label className="pulse-filter"><span className="sr-only">Filter action center</span><select value={filter} onChange={event => setFilter(event.target.value as typeof filter)}><option>All actions</option><option>Critical</option><option>Warning</option></select></label></div>{visibleActions.length ? <div className="pulse-action-list">{visibleActions.slice(0, expanded ? 30 : 6).map(action => <button type="button" className={`pulse-action ${action.severity.toLowerCase()}`} key={action.id} onClick={() => openAction(action)}><span className="pulse-severity"><CircleAlert size={15}/></span><span><b>{action.title}</b><small>{action.detail}</small></span><ArrowRight size={15}/></button>)}</div> : <div className="pulse-empty"><CheckCircle2 size={18}/><span>{actions.length ? 'No actions match this filter.' : 'No cross-module action items right now.'}</span></div>}{visibleActions.length > 6 && <button type="button" className="pulse-show-more" onClick={() => setExpanded(value => !value)}>{expanded ? 'Show fewer' : `Show all ${visibleActions.length} actions`}</button>}</section>
      <section className="pulse-card pulse-onboarding"><div className="pulse-card-head"><div><span className="pulse-card-icon"><Activity size={16}/></span><div><h3>{nextStep ? 'Guided workspace setup' : 'Delivery flow established'}</h3><p>{completedSetup}/{setupSteps.length} setup steps complete</p></div></div></div><div className="pulse-progress"><i style={{ width: `${completedSetup / setupSteps.length * 100}%` }}/></div><div className="pulse-setup-list">{setupSteps.map(step => <button type="button" key={step.label} className={step.complete ? 'complete' : ''} onClick={() => onNavigate(step.module)}><span>{step.complete ? <CheckCircle2 size={16}/> : <step.icon size={16}/>}</span><b>{step.label}</b><small>{step.complete ? 'Done' : 'Open'}</small><ArrowRight size={14}/></button>)}</div></section></div>
    <p className="pulse-storage-note">Current web workspace data is stored in this browser. Cross-device sharing and server-enforced roles need the configured ProductFlow API and shared database.</p>
  </section>;
}
