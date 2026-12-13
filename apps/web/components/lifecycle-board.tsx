'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Circle, Download, Eye, Paperclip, Pencil, Plus, Save, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { activeWorkspaceLink, commitRecord, EMPTY_LIFECYCLE, LIFECYCLE_KEY, MODULES, parseLifecycle, reconciliation, releaseGates, transitionRecord, type LifecycleState, type WorkKind, type WorkRecord } from '../lib/lifecycle';
import { parseTestCases, TEST_STORAGE_KEY, type TestCase } from '../lib/test-cases';
import { RfcDocuments } from './rfc-documents';
import { listDocuments } from '../lib/documents';
import { VersionEditor } from './version-editor';
import { notifyUser } from '../lib/feedback';
import { parseCSV } from '../lib/reporting';
import { RecordTypeSelect, StatusIndicator, StatusSelect } from './status-indicator';
import './lifecycle-form-layout.css';
import './defect-issue-ui.css';
import './defect-actions.css';
import './requirement-actions.css';

type Request = {id: string; title: string};

export function LifecycleBoard({kind, requests, onOpenRequest, onNavigate, workspaceId}: {kind: WorkKind; requests: Request[]; onOpenRequest: (id: string) => void; onNavigate: (module: string) => void; workspaceId?: string}) {
  const [state, setState] = useState<LifecycleState>(EMPTY_LIFECYCLE);
  const [tests, setTests] = useState<TestCase[]>([]);
  const [ready, setReady] = useState(false), [blocked, setBlocked] = useState(false);
  const [error, setError] = useState(''), [message, setMessage] = useState('');
  const [query, setQuery] = useState(''), [requestFilter, setRequestFilter] = useState(''), [statusFilter, setStatusFilter] = useState('');
  const [selectedId, setSelectedId] = useState(''), [editing, setEditing] = useState<WorkRecord | 'new' | null>(null);
  const [draftId, setDraftId] = useState('');
  const [billingBatch, setBillingBatch] = useState<{rows:WorkRecord[];errors:string[];batchId:string}|null>(null);
  const [versionTarget,setVersionTarget]=useState<WorkRecord|null>(null);
  const [releaseEvidenceCount,setReleaseEvidenceCount]=useState(0);
  const editorRef = useRef<HTMLElement>(null);
  const module = MODULES[kind];
  // Local demo data can contain repeated IDs (for example after restoring/importing a
  // workspace). Keep the saved data intact, but render one stable row per ID.
  const requestOptions = Array.from(new Map(requests.map(request => [request.id, request])).values());
  const workspaceRecords = Array.from(new Map(state.records.filter(record => record.workspaceId === workspaceId).map(record => [record.id, record])).values());
  const workspaceTests = Array.from(new Map(tests.filter(test => test.workspaceId === workspaceId).map(test => [test.id, test])).values());
  const selected = workspaceRecords.find(record => record.id === selectedId);
  const dialogOpen = Boolean(editing || selected || versionTarget);
  useEffect(() => {
    try {
      setState(parseLifecycle(localStorage.getItem(LIFECYCLE_KEY) ?? JSON.stringify(EMPTY_LIFECYCLE)));
      setTests(parseTestCases(localStorage.getItem(TEST_STORAGE_KEY) ?? '[]'));
    } catch (error) { setError((error as Error).message); setBlocked(true); }
    setReady(true);
  }, []);
  useEffect(()=>{const open=(event:Event)=>{const detail=(event as CustomEvent<{module:string;id:string}>).detail;if(detail?.module===module.name&&detail.id){setEditing(null);setSelectedId(detail.id);setMessage('')}};window.addEventListener('pf360-open-search-result',open);return()=>window.removeEventListener('pf360-open-search-result',open)},[module.name]);
  useEffect(()=>{if(kind!=='releases'||!selected||selected.kind!=='releases'){setReleaseEvidenceCount(0);return}let current=true;const evidenceId=`work:${selected.id}`;const refresh=()=>void listDocuments(evidenceId).then(items=>{if(current)setReleaseEvidenceCount(items.length)}).catch(()=>{if(current)setReleaseEvidenceCount(0)});const changed=(event:Event)=>{const detail=(event as CustomEvent<{requestId:string;count:number}>).detail;if(detail?.requestId===evidenceId)setReleaseEvidenceCount(detail.count)};refresh();window.addEventListener('pf360-evidence-changed',changed);return()=>{current=false;window.removeEventListener('pf360-evidence-changed',changed)}},[kind,selected?.id,selected?.kind]);
  useEffect(() => { if (!editing && !selected) return; const close = (event: KeyboardEvent) => { if (event.key !== 'Escape' || editing) return; setEditing(null); setSelectedId(''); }; window.addEventListener('keydown', close); return () => window.removeEventListener('keydown', close); }, [Boolean(editing), Boolean(selectedId)]);
  useEffect(() => {
    if (!dialogOpen) return;
    const body = document.body, root = document.documentElement, scrollY = window.scrollY;
    const previous = { bodyOverflow: body.style.overflow, bodyPosition: body.style.position, bodyTop: body.style.top, bodyWidth: body.style.width, rootOverflow: root.style.overflow };
    root.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.width = '100%';
    return () => {
      body.style.overflow = previous.bodyOverflow;
      body.style.position = previous.bodyPosition;
      body.style.top = previous.bodyTop;
      body.style.width = previous.bodyWidth;
      root.style.overflow = previous.rootOverflow;
      window.scrollTo({top: scrollY, behavior: 'instant'});
    };
  }, [dialogOpen]);
  useEffect(() => { if (kind !== 'defects' || !editing) return; const id = requestAnimationFrame(() => editorRef.current?.querySelector('select[name="requestId"]')?.removeAttribute('required')); return () => cancelAnimationFrame(id); }, [kind, editing]);
  useEffect(() => { if (kind !== 'defects' || !editing) return; const frame = requestAnimationFrame(() => { const form = editorRef.current?.querySelector('form'); if (!form || form.querySelector('.defect-result-field')) return; const current = editing === 'new' ? null : editing; const label = document.createElement('label'); label.className = 'defect-result-field'; label.textContent = 'Actual result / observed behaviour'; const textarea = document.createElement('textarea'); textarea.name = 'actual'; textarea.rows = 3; textarea.maxLength = 5000; textarea.placeholder = 'What actually happened? Add error message, impact or observed behaviour.'; textarea.value = current?.actual ?? ''; label.append(textarea); form.querySelector('button[type="submit"]')?.insertAdjacentElement('beforebegin', label); }); return () => cancelAnimationFrame(frame); }, [kind, editing]);

  function save(record: WorkRecord, action: string, expectedVersion = record.version) {
    if (!ready || blocked) return false;
    try {
      const latest = parseLifecycle(localStorage.getItem(LIFECYCLE_KEY) ?? JSON.stringify(EMPTY_LIFECYCLE));
      const existing = latest.records.find(item => item.id === record.id);
      if (existing && existing.version !== expectedVersion) throw new Error('This record changed in another tab. Reopen this module before saving.');
      const next = commitRecord(latest, record, action);
      localStorage.setItem(LIFECYCLE_KEY, JSON.stringify(next));
      setState(next); window.dispatchEvent(new Event('pf360-lifecycle-refresh')); setError(''); setMessage(`${module.singular} saved successfully.`); notifyUser(`${module.singular[0].toUpperCase()}${module.singular.slice(1)} saved successfully.`); return true;
    } catch (error) { const message=error instanceof Error ? error.message : 'Unable to save. Browser storage may be full.'; setError(message); notifyUser(message,'error'); return false; }
  }
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const field = (key: string) => String(data.get(key) ?? '').trim();
    if (!field('title') || !field('owner') || !field('description')) { setError('Title, owner and description are required.'); return; }
    if ((!field('requestId') && kind !== 'defects') || (field('requestId') && !requests.some(request => request.id === field('requestId')))) { setError('Choose an existing RFC, or leave RFC blank only for a standalone defect.'); return; }
    const old = editing && editing !== 'new' ? editing : null;
    const record: WorkRecord = {id: old?.id || draftId || `${kind.slice(0,3).toUpperCase()}-${crypto.randomUUID().slice(0,8).toUpperCase()}`, kind, requestId: field('requestId'), title: field('title'), owner: field('owner'), type: field('type'), status: old?.status ?? module.statuses[0], description: field('description'), notes: field('notes'), linkedId: field('linkedId'), priority: field('priority'), expected: field('expected'), actual: field('actual'), date: field('date'), version: old?.version ?? '1', updatedAt: old?.updatedAt ?? '', ...(kind==='billing'?{tolerance:field('tolerance')||'0'}:{}), ...(kind==='revenue'?{accountReference:field('accountReference'),rootCause:field('rootCause'),recoveryStatus:field('recoveryStatus'),recoveryAmount:field('recoveryAmount')||'0'}:{}), ...(old?.workspaceId ? {workspaceId:old.workspaceId,workspaceName:old.workspaceName} : activeWorkspaceLink())};
    try {
      if (record.linkedId) {
        const match = kind === 'defects' ? tests.find(test => test.id === record.linkedId) : state.records.find(item => item.id === record.linkedId);
        if (!match || match.requestId !== record.requestId) throw new Error('Linked record must belong to the same RFC.');
      }
      if (['billing','revenue'].includes(kind)) record.status = reconciliation(record).status;
      if (save(record, old ? 'Record updated' : 'Record created')) { setEditing(null); setDraftId(''); setSelectedId(record.id); }
    } catch (error) { setError((error as Error).message); }
  }
  async function previewBillingBatch(file:File){
    const batchId=`BILL-${new Date().toISOString().slice(0,10).replaceAll('-','')}-${crypto.randomUUID().slice(0,6).toUpperCase()}`;
    try{
      const parsed=parseCSV(await file.text());if(parsed.length<2)throw new Error('CSV needs a header and at least one data row.');
      const headers=parsed[0].map(value=>value.trim().toLowerCase().replaceAll(' ','').replaceAll('_',''));
      const required=['requestid','title','expected','actual'];const indexes=Object.fromEntries(required.map(key=>[key,headers.indexOf(key)]));
      const missing=required.filter(key=>indexes[key]<0);if(missing.length)throw new Error(`Missing columns: ${missing.join(', ')}. Required: requestId,title,expected,actual. Optional: owner,type,tolerance,accountReference,date.`);
      if(parsed.length>501)throw new Error('Process up to 500 checks per batch.');
      const errors:string[]=[],rows:WorkRecord[]=[];
      parsed.slice(1).forEach((cells,index)=>{const line=index+2,at=(name:string)=>cells[headers.indexOf(name)]?.trim()??'',requestId=at('requestid'),title=at('title'),request=requestOptions.find(item=>item.id===requestId);try{if(!request)throw new Error(`Unknown RFC ${requestId||'(empty)'}`);if(!title)throw new Error('Title is required');const item:WorkRecord={id:`BIL-${crypto.randomUUID().slice(0,8).toUpperCase()}`,kind:'billing',requestId,title,owner:at('owner')||'Billing operations',status:'Pending',type:at('type')||'Billing validation',description:'Imported from billing validation batch.',notes:'',linkedId:'',priority:'Medium',expected:at('expected'),actual:at('actual'),tolerance:at('tolerance')||'0',accountReference:at('accountreference'),date:at('date'),version:'1',updatedAt:'',batchId,...activeWorkspaceLink()};item.status=reconciliation(item).status;rows.push(item)}catch(error){errors.push(`Row ${line}: ${(error as Error).message}`)}});
      if(!rows.length)throw new Error('No valid billing rows found.');setBillingBatch({rows,errors,batchId});setError('');
    }catch(error){setBillingBatch(null);setError((error as Error).message)}
  }
  function commitBillingBatch(){if(!billingBatch||!ready||blocked)return;try{const latest=parseLifecycle(localStorage.getItem(LIFECYCLE_KEY)??JSON.stringify(EMPTY_LIFECYCLE));if(billingBatch.rows.some(row=>!requests.some(request=>request.id===row.requestId)))throw new Error('One or more linked RFCs are no longer available. Refresh and preview the batch again.');let next=latest;for(const row of billingBatch.rows)next=commitRecord(next,row,`Billing batch ${billingBatch.batchId} processed`);localStorage.setItem(LIFECYCLE_KEY,JSON.stringify(next));setState(next);window.dispatchEvent(new Event('pf360-lifecycle-refresh'));setMessage(`${billingBatch.rows.length} billing checks processed in ${billingBatch.batchId}.`);notifyUser(`${billingBatch.rows.length} billing checks processed.`);setBillingBatch(null)}catch(error){setError((error as Error).message);notifyUser((error as Error).message,'error')}}
  function transition(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return;
    const data = new FormData(event.currentTarget);
    if (!String(data.get('status') ?? '').trim()) { setError('Choose the next status before updating this record.'); return; }
    try {
      const latest = parseLifecycle(localStorage.getItem(LIFECYCLE_KEY) ?? JSON.stringify(EMPTY_LIFECYCLE));
      const latestTests = parseTestCases(localStorage.getItem(TEST_STORAGE_KEY) ?? '[]');
      const updated = transitionRecord(selected, String(data.get('status')), String(data.get('notes')), latest, latestTests, releaseEvidenceCount);
      if (save(updated, `${selected.status} → ${updated.status}`)) { setTests(latestTests); event.currentTarget.reset(); }
    } catch (error) { setError((error as Error).message); }
  }
  function exportRecords() {
    const rows = [['ID','RFC','Title','Type','Status','Owner','Version','Updated at'], ...filtered.map(record => [record.id, record.requestId, record.title, record.type, record.status, record.owner, String(record.version), record.updatedAt])];
    const csv = rows.map(row => row.map(value => `"${value.replace(/^[=+@-]/,"'").replaceAll('"','""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})); const a = document.createElement('a'); a.href = url; a.download = `PF360-${kind}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  function removeSelected() {
    if (!selected || !['defects','requirements'].includes(kind)) return;
    const label = kind === 'defects' ? 'defect' : 'requirement';
    if (!window.confirm(`Delete ${label} “${selected.title}”? Linked evidence remains in this browser until removed.`)) return;
    try { const latest = parseLifecycle(localStorage.getItem(LIFECYCLE_KEY) ?? JSON.stringify(EMPTY_LIFECYCLE)); const next = {...latest, records: latest.records.filter(record => record.id !== selected.id)}; localStorage.setItem(LIFECYCLE_KEY, JSON.stringify(next)); setState(next); setSelectedId(''); setMessage(`${label[0].toUpperCase()}${label.slice(1)} deleted successfully.`); notifyUser(`${label[0].toUpperCase()}${label.slice(1)} deleted successfully.`); } catch { setError(`Unable to delete this ${label}.`); notifyUser(`Unable to delete this ${label}. Try again.`,'error'); }
  }
  const filtered = workspaceRecords.filter(record => record.kind === kind && (!requestFilter || record.requestId === requestFilter) && (!statusFilter || record.status === statusFilter) && `${record.id} ${record.title} ${record.owner} ${record.type} ${record.status}`.toLowerCase().includes(query.toLowerCase()));
  const editRecord = editing && editing !== 'new' ? editing : undefined;
  const releaseReadiness = kind === 'releases' && selected ? releaseGates(selected.requestId, workspaceRecords, workspaceTests, selected, releaseEvidenceCount) : [];
  const releaseGatesPassed = releaseReadiness.filter(gate => gate.passed).length;
  const releaseReadyPercent = releaseReadiness.length ? Math.round(releaseGatesPassed / releaseReadiness.length * 100) : 0;
  const lowerPriorityOpenDefects = selected && kind === 'releases' ? workspaceRecords.filter(record => record.requestId === selected.requestId && record.kind === 'defects' && record.status !== 'Closed' && !['Critical','High'].includes(record.priority)) : [];

  return <div className={`lifecycle-board lifecycle-${kind}`}>
    <div className="test-intro"><div><span className="eyebrow">CONNECTED DELIVERY</span><h2>{module.name}</h2><p>{module.description}</p></div><button className="primary" disabled={!ready || blocked || !requests.length} onClick={() => { setDraftId(`${kind.slice(0,3).toUpperCase()}-${crypto.randomUUID().slice(0,8).toUpperCase()}`); setEditing('new'); setSelectedId(''); setMessage(''); }}><Plus size={16}/>New {module.singular}</button></div>
    <div className="workflow-states">{module.statuses.map((status,index) => <span key={status}>{index > 0 && <small>→</small>}<StatusIndicator status={status}/></span>)}</div>
    {kind==='billing'&&<section className="billing-batch-panel"><div><h3>Batch validation</h3><p>Import up to 500 account checks from CSV. Rows are validated before they are saved together.</p></div><label className="row-action"><Paperclip size={14}/>Preview CSV<input type="file" accept=".csv,text/csv" aria-label="Import billing validation CSV" onChange={event=>{const file=event.currentTarget.files?.[0];if(file)void previewBillingBatch(file);event.currentTarget.value=''}}/></label><button type="button" className="row-action" onClick={()=>{const csv='requestId,title,expected,actual,owner,type,tolerance,accountReference,date\nRFC-0001,Sample bill check,100.00,99.50,Billing operations,Billing validation,0.00,ACC-123,2026-12-01';const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));link.download='billing-validation-template.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)}}><Download size={14}/>CSV template</button>{billingBatch&&<div className="billing-batch-preview"><strong>{billingBatch.batchId} · {billingBatch.rows.length} valid rows</strong><span>{billingBatch.errors.length} row errors; invalid rows will be skipped.</span><ul>{billingBatch.rows.slice(0,5).map(row=><li key={row.id}>{row.requestId} · {row.title} — <StatusIndicator status={row.status}/></li>)}</ul>{billingBatch.errors.slice(0,5).map(error=><small className="inline-error" key={error}>{error}</small>)}<button type="button" className="primary" onClick={commitBillingBatch}><CheckCircle2 size={15}/>Process valid rows</button><button type="button" className="text-button" onClick={()=>setBillingBatch(null)}>Cancel</button></div>}</section>}
    {error && <div className="inline-error" role="alert">{error}</div>}{message && <p className="success-message" role="status">{message}</p>}
    {editing && <section ref={editorRef} className="test-editor feature-form lifecycle-edit-dialog"><div className="section-title"><h2>{editRecord ? 'Edit' : 'Create'} {module.singular}</h2><button className="text-button" onClick={() => { setEditing(null); setDraftId(''); }}>Cancel</button></div><RfcDocuments key={`evidence:${editRecord?.id ?? draftId}`} requestId={`work:${editRecord?.id ?? draftId}`} evidence title={`Evidence for this ${module.singular} — screenshots, video & documents`}/><form key={`form:${editRecord?.id ?? draftId}`} onSubmit={submit}>
      <div className="form-row"><label>Linked RFC<select name="requestId" aria-label="Linked RFC" defaultValue={editRecord?.requestId ?? requestFilter ?? ''} required><option value="">Choose RFC</option>{requestOptions.map(request => <option key={request.id} value={request.id}>{request.id} · {request.title}</option>)}</select></label><label>Record type<RecordTypeSelect ariaLabel="Record type" value={editRecord?.type ?? module.types[0]} options={[...module.types]} onChange={()=>{}}/></label></div>
      <label>Title<input name="title" required maxLength={160} defaultValue={editRecord?.title}/></label><div className="form-row owner-priority-row"><label>Owner / reviewer<input name="owner" required maxLength={80} defaultValue={editRecord?.owner}/></label><label>Priority<StatusSelect name="priority" ariaLabel="Priority" value={editRecord?.priority ?? 'Medium'} options={['Critical','High','Medium','Low']} onChange={()=>{}}/></label></div>
      <label>{kind === 'releases' ? 'Rollout plan' : kind === 'configuration' ? 'Configuration definition' : 'Description / steps'}<textarea name="description" required rows={4} maxLength={10000} defaultValue={editRecord?.description}/></label>
      {(kind === 'requirements' || kind === 'defects') && <label>{kind === 'defects' ? 'Linked test case' : 'Parent requirement'}<select name="linkedId" aria-label="Linked record" defaultValue={editRecord?.linkedId ?? ''}><option value="">No linked record</option>{(kind === 'defects' ? workspaceTests : workspaceRecords.filter(record => record.kind === 'requirements' && record.id !== editRecord?.id)).map(record => <option key={record.id} value={record.id}>{record.id} · {record.title}</option>)}</select></label>}
      {['billing','revenue'].includes(kind) ? <><div className="form-row"><label>Expected amount (PKR)<input name="expected" required inputMode="decimal" placeholder="0.00" defaultValue={editRecord?.expected}/></label><label>Actual amount (PKR)<input name="actual" required inputMode="decimal" placeholder="0.00" defaultValue={editRecord?.actual}/></label></div>{kind==='billing'?<div className="form-row"><label>Allowed variance (PKR)<input name="tolerance" inputMode="decimal" placeholder="0.00" defaultValue={editRecord?.tolerance??'0'}/></label><label>Account reference<input name="accountReference" maxLength={100} defaultValue={editRecord?.accountReference}/></label></div>:<><label>Account / invoice reference<input name="accountReference" maxLength={100} defaultValue={editRecord?.accountReference}/></label><div className="form-row"><label>Suspected root cause<input name="rootCause" maxLength={300} defaultValue={editRecord?.rootCause}/></label><label>Recovery status<select name="recoveryStatus" defaultValue={editRecord?.recoveryStatus??'Investigating'}><option>Investigating</option><option>Disputed</option><option>Recovered</option><option>Written off</option></select></label></div><label>Recovered amount (PKR)<input name="recoveryAmount" inputMode="decimal" placeholder="0.00" defaultValue={editRecord?.recoveryAmount??'0'}/></label></>}<p className="report-note">{kind==='billing'?'Checks pass when the variance is within the allowed tolerance.':'Reconciliation compares expected with actual revenue; investigate and record the suspected cause and recovery outcome.'}</p></> : kind === 'releases' ? <label>Rollback plan<textarea name="expected" required rows={3} maxLength={5000} defaultValue={editRecord?.expected}/></label> : null}
      <div className="form-row"><label>Target / effective date<input name="date" type="date" required={kind === 'releases'} defaultValue={editRecord?.date}/></label><label>Initial notes<input name="notes" maxLength={2000} defaultValue={editRecord?.notes}/></label></div><button className="primary" type="submit"><Save size={16}/>Save {module.singular}</button>
    </form></section>}
    <section className="requests"><div className="table-toolbar test-toolbar"><label className="search"><Search size={17}/><input aria-label={`Search ${module.name}`} placeholder="Search title, owner, status…" value={query} onChange={event => setQuery(event.target.value)}/></label><label className="filter"><select aria-label="Filter records by RFC" value={requestFilter} onChange={event => setRequestFilter(event.target.value)}><option value="">All RFCs</option>{requestOptions.map(request => <option key={request.id} value={request.id}>{request.id}</option>)}</select></label><label className="filter status-filter"><StatusSelect ariaLabel={`Filter ${module.name} by status`} value={statusFilter || 'All statuses'} options={['All statuses',...module.statuses]} onChange={value => setStatusFilter(value === 'All statuses' ? '' : value)}/></label><button className="text-button" onClick={exportRecords}><Download size={15}/>Export</button></div><div className="table-scroll"><table><thead><tr><th>RECORD</th><th>RFC</th><th>TYPE</th><th>STATUS</th><th>OWNER</th><th>VERSION</th>{['defects','requirements'].includes(kind) && <th>DESCRIPTION</th>}{kind === 'defects' && <th>RESULT</th>}<th>ACTIONS</th></tr></thead><tbody>{filtered.map(record => <tr key={record.id}><td><button className="request-title" onClick={() => { setSelectedId(record.id); setEditing(null); setMessage(''); }}><small>{record.id}</small><strong>{record.title}</strong></button></td><td><button className="rfc-link" onClick={() => onOpenRequest(record.requestId)}>{record.requestId}</button></td><td><StatusIndicator status={record.type}/></td><td><StatusIndicator status={record.status}/></td><td>{record.owner}</td><td><button className="version-advance" aria-label={`Set version for ${record.id}, currently v${record.version}`} title="Set version manually" onClick={() => setVersionTarget(record)}>v{record.version}<Pencil size={12}/></button></td>{['defects','requirements'].includes(kind) && <td className="lifecycle-board-copy">{record.description || '—'}</td>}{kind === 'defects' && <td className="lifecycle-board-copy">{record.actual || 'Not recorded'}</td>}<td><div className="lifecycle-row-actions"><button className="row-action" aria-label={`View ${record.id}`} onClick={() => { setSelectedId(record.id); setEditing(null); }}><Eye size={14}/>View</button><button className="row-action" aria-label={`Edit ${record.id}`} onClick={() => { setSelectedId(''); setEditing(record); setMessage(''); }}><Pencil size={14}/>Edit</button></div></td></tr>)}</tbody></table></div>{!filtered.length && <div className="empty">{ready ? `No ${module.name.toLowerCase()} found. Create a record to start this workflow.` : 'Loading records…'}</div>}<div className="table-footer"><span>{filtered.length} records</span><span>Local workspace</span></div></section>
    {selected && !editing && <section className="test-editor feature-form lifecycle-detail-dialog" aria-label="Lifecycle record details"><div className="section-title"><div><span className="eyebrow">{selected.id} · VERSION v{selected.version}</span><h2>{selected.title}</h2></div><button className="text-button" onClick={() => setSelectedId('')}>Close details</button></div><div className="test-detail-meta"><span>{selected.owner}</span><StatusIndicator status={selected.type}/><StatusIndicator status={selected.status}/><span>{selected.date}</span></div><div className="test-copy"><h3>{kind === 'releases' ? 'Rollout plan' : 'Description'}</h3><p>{selected.description}</p></div>{kind === 'defects' && <div className="test-copy"><h3>Actual result / observed behaviour</h3><p>{selected.actual || 'No actual result recorded yet.'}</p></div>}{['defects','requirements'].includes(kind) && <div className="lifecycle-detail-actions"><button className="row-action" onClick={() => document.querySelector<HTMLElement>('.lifecycle-board [aria-label="Lifecycle record details"] .evidence-open-button')?.click()}><Paperclip size={14}/>Add evidence</button><button className="row-action" onClick={() => window.dispatchEvent(new CustomEvent('pf360-open-evidence-view',{detail:`work:${selected.id}`}))}><Eye size={14}/>View evidence</button><button className="row-action danger-action" onClick={removeSelected}><Trash2 size={14}/>Delete {kind === 'defects' ? 'issue' : 'requirement'}</button></div>}{selected.linkedId && <p className="report-note">Linked record: {selected.linkedId}</p>}
      {kind === 'releases' && <section className="release-readiness" aria-label="Release readiness scorecard">
        <div className="release-readiness-head"><div><span className="eyebrow"><ShieldCheck size={14}/> RELEASE READINESS SCORECARD</span><h3>Is this release ready to ship?</h3><p>Checks linked RFC work, test outcomes, approvals, financial controls and release evidence.</p></div><div className={`readiness-score ${releaseReadyPercent===100?'ready':'blocked'}`}><strong>{releaseReadyPercent}%</strong><span>{releaseGatesPassed}/{releaseReadiness.length} gates</span></div></div>
        <div className="readiness-meter" role="progressbar" aria-label="Release readiness" aria-valuemin={0} aria-valuemax={100} aria-valuenow={releaseReadyPercent}><i style={{width:`${releaseReadyPercent}%`}}/></div>
        <div className={`readiness-decision ${releaseReadyPercent===100?'ready':'blocked'}`}>{releaseReadyPercent===100?<><CheckCircle2 size={17}/><span>All readiness gates passed. This release can move to Ready.</span></>:<><AlertTriangle size={17}/><span>{releaseReadiness.length-releaseGatesPassed} blocking item{releaseReadiness.length-releaseGatesPassed===1?'':'s'} need attention before the release can advance.</span></>}</div>
        <div className="release-gates">{releaseReadiness.map(gate=><article className={`release-gate ${gate.passed?'passed':'blocked'}`} key={gate.key}><span className="release-gate-icon">{gate.passed?<CheckCircle2 size={19}/>:<Circle size={19}/>}</span><div className="release-gate-copy"><div className="release-gate-title"><h4>{gate.label}</h4><strong>{gate.passed?'Passed':'Blocked'}</strong></div><p>{gate.detail}</p>{gate.blockers.length>0&&<ul className="release-blocker-list">{gate.blockers.map((blocker,index)=><li key={`${gate.key}-${index}`}>{blocker}</li>)}</ul>}{gate.evidence.length>0&&<details className="release-evidence-refs"><summary>Evidence and linked records ({gate.evidence.length})</summary><ul>{gate.evidence.slice(0,8).map((item,index)=><li key={`${gate.key}-evidence-${index}`}>{item}</li>)}</ul></details>}</div>{!gate.passed&&<button type="button" className="release-gate-action" onClick={()=>onNavigate(gate.module)}>Open {gate.module}<ArrowRight size={14}/></button>}</article>)}</div>
        {lowerPriorityOpenDefects.length>0&&<aside className="release-risk-note"><AlertTriangle size={16}/><span><strong>Accepted-risk review:</strong> {lowerPriorityOpenDefects.length} lower-priority defect{lowerPriorityOpenDefects.length===1?'':'s'} remain open. Critical/high defects still block readiness.</span><button type="button" onClick={()=>onNavigate('Defects')}>Review risks</button></aside>}
        <div className="release-evidence-control"><span><strong>Release evidence</strong><small>{releaseEvidenceCount} attached · deployment proof, validation screenshots or rollback evidence</small></span><button type="button" className="row-action" onClick={()=>document.querySelector<HTMLElement>('.lifecycle-board [aria-label="Lifecycle record details"] .evidence-open-button')?.click()}><Paperclip size={14}/>{releaseEvidenceCount?'Manage evidence':'Attach evidence'}</button></div>
        <p className="report-note">Moving to Ready, Deployed or Closed is blocked until all required gates pass. Updating a status records an operator action; it does not deploy to PTCL systems.</p>
      </section>}
      {['billing','revenue'].includes(kind) && <><div className="test-summary"><article><span>Expected PKR</span><strong>{selected.expected}</strong></article><article><span>Actual PKR</span><strong>{selected.actual}</strong></article><article><span>Difference PKR</span><strong>{(reconciliation(selected).difference / 100).toFixed(2)}</strong></article>{kind==='billing'&&<article><span>Allowed variance</span><strong>PKR {selected.tolerance??'0.00'}</strong></article>}</div>{selected.accountReference&&<p className="report-note">Account reference: {selected.accountReference}{selected.batchId?` · Batch ${selected.batchId}`:''}</p>}{kind==='revenue'&&<div className="release-gates"><h3>Leakage investigation</h3><p>Suspected cause: {selected.rootCause||'Not recorded'}</p><p>Recovery status: {selected.recoveryStatus||'Investigating'} · PKR {selected.recoveryAmount||'0.00'}</p></div>}</>}
      <div className="lifecycle-detail-actions"><button className="row-action version-advance-detail" onClick={() => setVersionTarget(selected)}><Pencil size={14}/>Set version · v{selected.version}</button><button className="row-action" onClick={() => { setEditing(selected); setSelectedId(''); }}> <Pencil size={14}/>Edit {module.singular}</button></div>
      {!['billing','revenue'].includes(kind) && <form className="execution-form" onSubmit={transition}><h3>Move this work forward</h3><label>Next status<StatusSelect name="status" ariaLabel="Next status" value="" placeholder="Choose next status" options={module.statuses.filter(status => status !== selected.status)} onChange={() => {}}/></label><label>Decision / evidence notes<textarea name="notes" required rows={3} maxLength={5000}/></label><button className="primary" type="submit">Update status</button></form>}
      <RfcDocuments key={selected.id} requestId={`work:${selected.id}`} evidence title={kind === 'defects' ? 'Defect screenshots, video & evidence' : kind === 'uat' ? 'UAT screenshots, video & evidence' : kind === 'requirements' ? 'Requirement screenshots, video & evidence' : 'Supporting screenshots, video & evidence'}/>
      <div className="run-history"><h3>Version history</h3>{state.audit.filter(entry => entry.recordId === selected.id).map(entry => <article key={entry.id}><div><strong>{entry.before?`v${entry.before.version} → v${entry.after.version}`:`Created v${entry.after.version}`} · {entry.action}</strong><span>{new Date(entry.at).toLocaleString()} · {entry.owner}</span></div><p>{entry.after.notes || entry.after.description}</p><details><summary>Compare previous and saved version</summary><div className="version-snapshot-grid"><section><h4>Previous {entry.before?`v${entry.before.version}`:'record'}</h4><pre>{entry.before?JSON.stringify(entry.before,null,2):"No previous version — this was the initial record."}</pre></section><section><h4>Saved v{entry.after.version}</h4><pre>{JSON.stringify(entry.after,null,2)}</pre></section></div></details></article>)}</div>
    </section>}
    {versionTarget&&<VersionEditor current={versionTarget.version} onClose={()=>setVersionTarget(null)} onSave={version=>{const updated={...versionTarget,version};if(save(updated,'Version manually set',versionTarget.version)){setSelectedId(updated.id);setMessage(`Version set to v${version}.`)}setVersionTarget(null)}}/>}
  </div>;
}
