import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyDeliveryBoard, makeDeliveryKey, parseDeliveryBoard } from './delivery-board-store';

test('delivery board migration adds empty type details without changing existing records', () => {
  const legacy = emptyDeliveryBoard();
  legacy.issues.push({
    id: 'legacy-1', key: 'PF-0001', type: 'Bug', title: 'Old issue', description: '', acceptanceCriteria: '',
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
    id: 'bug-1', key: 'PF-0001', type: 'Bug', title: 'Bug', description: 'Steps', acceptanceCriteria: 'Expected',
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
