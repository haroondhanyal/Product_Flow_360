import test from 'node:test';
import assert from 'node:assert/strict';
import { backlogSignals, deliveryReadiness, emptyDeliveryBoard, makeDeliveryKey, parseDeliveryBoard, readinessStatus, refinementScore, type DeliveryIssue } from './delivery-board-store';

test('delivery board migration adds empty type details without changing existing records', () => {
  const legacy = emptyDeliveryBoard();
  legacy.issues.push({
    id: 'legacy-1', key: 'PF-0001', type: 'Bug / Issue', title: 'Old issue', description: '', acceptanceCriteria: '',
    workspaceId: 'workspace-a', projectId: '', rfcId: '', requirementId: '', parentId: '', status: 'Backlog',
    priority: 'High', assignee: '', reporter: 'Test', labels: [], dueDate: '', estimate: null, sprintId: '',
    testIds: [], defectIds: [], links: [], comments: [], attachments: [], createdAt: '2026-01-01', updatedAt: '2026-01-01',
  });
  const parsed = parseDeliveryBoard(JSON.stringify(legacy));
  assert.deepEqual(parsed.issues[0].details, {});
  assert.equal(parsed.issues[0].title, 'Old issue');
  assert.equal(parsed.issues[0].workspaceId, 'workspace-a');
});

test('delivery board preserves type-specific details, comments and attachments', () => {
  const board = emptyDeliveryBoard();
  board.issues.push({
    id: 'bug-1', key: 'PF-0001', type: 'Bug / Issue', title: 'Bug', description: 'Steps', acceptanceCriteria: 'Expected',
    workspaceId: 'workspace-a', projectId: '', rfcId: '', requirementId: '', parentId: '', status: 'In Progress',
    priority: 'Highest', assignee: 'QA', reporter: 'Test', labels: ['regression'], dueDate: '', estimate: 2, sprintId: 'sprint-a',
    testIds: [], defectIds: ['DEF-1'], links: [], comments: [{ id: 'comment-1', author: 'QA', body: 'Retest attached', at: '2026-01-01' }],
    attachments: [{ id: 'file-1', name: 'evidence.png', type: 'image/png', size: 12, dataUrl: 'data:image/png;base64,AA==' }],
    createdAt: '2026-01-01', updatedAt: '2026-01-01',
    details: { reproductionSteps: 'Open the page', expectedResult: 'It loads', actualResult: 'It fails', environment: 'Chromium' },
  });
  const parsed = parseDeliveryBoard(JSON.stringify(board));
  assert.equal(parsed.issues[0].details?.actualResult, 'It fails');
  assert.equal(parsed.issues[0].comments[0].body, 'Retest attached');
  assert.equal(parsed.issues[0].attachments[0].name, 'evidence.png');
  assert.equal(parsed.issues[0].status, 'In Progress');
});

test('delivery key generation remains zero padded', () => {
  assert.equal(makeDeliveryKey(1), 'PF-0001');
  assert.equal(makeDeliveryKey(12345), 'PF-12345');
});

test('invalid delivery data is rejected without falling back to a blank board', () => {
  assert.throws(() => parseDeliveryBoard('{"version":1,"nextNumber":0,"issues":[],"sprints":[],"audit":[],"savedViews":[]}'), /invalid/i);
});


test('legacy Bug and Issue records migrate to the single Bug / Issue type', () => {
  const board = emptyDeliveryBoard();
  const base = {id:'legacy',key:'PF-0001',title:'Legacy',description:'',acceptanceCriteria:'',workspaceId:'workspace-a',projectId:'',rfcId:'',requirementId:'',parentId:'',status:'Backlog' as const,priority:'Medium',assignee:'',reporter:'',labels:[],dueDate:'',estimate:null,sprintId:'',testIds:[],defectIds:[],links:[],comments:[],attachments:[],createdAt:'2026-01-01',updatedAt:'2026-01-01'};
  const legacy = {...board,issues:[{...base,type:'Bug'},{...base,id:'legacy-issue',key:'PF-0002',type:'Issue'}]};
  const parsed = parseDeliveryBoard(JSON.stringify(legacy));
  assert.deepEqual(parsed.issues.map(issue=>issue.type),['Bug / Issue','Bug / Issue']);
});

test('legacy records get safe refinement defaults and new ratings persist', () => {
  const board = emptyDeliveryBoard();
  const base = {id:'refine-1',key:'PF-0001',type:'Task' as const,title:'Refine work',description:'Work details',acceptanceCriteria:'Given a user, then the work is verifiable',workspaceId:'workspace-a',projectId:'',rfcId:'',requirementId:'',parentId:'',status:'Backlog' as const,priority:'High',assignee:'QA',reporter:'Test',labels:[],dueDate:'',estimate:3,sprintId:'',testIds:[],defectIds:[],links:[],comments:[],attachments:[],createdAt:'2026-12-01',updatedAt:'2026-12-20'};
  board.issues.push(base);
  const legacy = parseDeliveryBoard(JSON.stringify(board));
  assert.deepEqual(legacy.issues[0].refinement,{impact:null,urgency:null,effort:null,notes:'',dismissedSignals:[]});
  legacy.issues[0].refinement={impact:5,urgency:4,effort:2,notes:'Customer onboarding blocker',reviewedAt:'2026-12-21T00:00:00.000Z',reviewedBy:'QA Lead',dismissedSignals:['stale']};
  const restored=parseDeliveryBoard(JSON.stringify(legacy)).issues[0];
  assert.equal(refinementScore(restored.refinement),40);
  assert.equal(restored.refinement?.notes,'Customer onboarding blocker');
  assert.deepEqual(restored.refinement?.dismissedSignals,['stale']);
});

test('readiness handles required and non-applicable checks without rewriting priority', () => {
  const ready:DeliveryIssue={id:'ready',key:'PF-0001',type:'Task',title:'Ready task',description:'Details',acceptanceCriteria:'Done means verified',workspaceId:'workspace-a',projectId:'',rfcId:'',requirementId:'',parentId:'',status:'Backlog',priority:'Low',assignee:'QA',reporter:'Test',labels:[],dueDate:'',estimate:2,sprintId:'',testIds:[],defectIds:[],links:[],comments:[],attachments:[],createdAt:'2026-12-20',updatedAt:'2026-12-20',refinement:{impact:4,urgency:3,effort:2,notes:''}};
  assert.equal(readinessStatus(ready,[ready]),'Ready');
  assert.equal(deliveryReadiness(ready,[ready]).find(item=>item.key==='traceability')?.applicable,false);
  const incomplete={...ready,assignee:'',priority:'Highest'};
  assert.equal(readinessStatus(incomplete,[incomplete]),'Needs refinement');
  assert.equal(incomplete.priority,'Highest');
});

test('quality signals identify exact duplicate titles and stale items only as suggestions', () => {
  const make=(id:string,title:string):DeliveryIssue=>({id,key:id,type:'Task',title,description:'',acceptanceCriteria:'',workspaceId:'workspace-a',projectId:'',rfcId:'',requirementId:'',parentId:'',status:'Backlog',priority:'Medium',assignee:'',reporter:'Test',labels:[],dueDate:'',estimate:null,sprintId:'',testIds:[],defectIds:[],links:[],comments:[],attachments:[],createdAt:'2026-01-01',updatedAt:'2026-01-01'});
  const first=make('one','Validate billing export');
  const second=make('two','validate billing-export');
  const signals=backlogSignals(first,[first,second],Date.parse('2026-12-01T00:00:00.000Z'));
  assert.ok(signals.some(signal=>signal.key==='possible-duplicate'));
  assert.ok(signals.some(signal=>signal.key==='stale'));
  assert.ok(signals.some(signal=>signal.key==='missing-owner'));
});
