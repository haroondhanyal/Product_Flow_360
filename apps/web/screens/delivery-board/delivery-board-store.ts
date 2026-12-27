export const DELIVERY_BOARD_PREFIX = 'pf360-delivery-board-v1:';
export const DELIVERY_STATUSES = ['Backlog','Selected','In Progress','In Review','In Testing','Blocked','Done'] as const;
export const DELIVERY_TYPES = ['Epic','Story','Task','Bug / Issue','Sub-task'] as const;
export const DELIVERY_PRIORITIES = ['Highest','High','Medium','Low','Lowest'] as const;
export type DeliveryStatus = typeof DELIVERY_STATUSES[number];
export type DeliveryType = typeof DELIVERY_TYPES[number];
export type DeliveryLink = {id:string; kind:'blocks'|'relates'; targetId:string};
export type DeliveryComment = {id:string; author:string; body:string; at:string};
export type DeliveryAttachment = {id:string;name:string;type:string;size:number;dataUrl:string};
export type DeliveryRefinement = {impact:number|null;urgency:number|null;effort:number|null;notes:string;reviewedAt?:string;reviewedBy?:string;dismissedSignals?:string[]};
export type DeliveryIssue = {
 id:string; key:string; type:DeliveryType; title:string; description:string; acceptanceCriteria:string;
 workspaceId:string; projectId:string; rfcId:string; requirementId:string; parentId:string; status:DeliveryStatus;
 priority:string; assignee:string; reporter:string; labels:string[]; dueDate:string; estimate:number|null; sprintId:string;
 testIds:string[]; defectIds:string[]; links:DeliveryLink[]; comments:DeliveryComment[]; attachments:DeliveryAttachment[]; createdAt:string; updatedAt:string;
 details?:Record<string,string>; refinement?:DeliveryRefinement;
};
export type DeliverySprint = {id:string; name:string; goal:string; startDate:string; endDate:string; status:'Planned'|'Active'|'Complete'};
export type DeliveryAudit = {id:string; issueId:string; actor:string; action:string; at:string};
export type DeliverySavedView = {id:string; name:string; view:'Board'|'Backlog'|'List'|'Sprint'; status:string; priority:string; assignee:string; type:string; query:string; projectId?:string;readinessFilter?:string;sortMode?:string};
export type DeliveryBoardData = {version:1; nextNumber:number; issues:DeliveryIssue[]; sprints:DeliverySprint[]; audit:DeliveryAudit[]; savedViews:DeliverySavedView[]; columnOrder?:DeliveryStatus[]};
export const emptyDeliveryBoard = ():DeliveryBoardData => ({version:1,nextNumber:1,issues:[],sprints:[],audit:[],savedViews:[],columnOrder:[...DELIVERY_STATUSES]});
export function deliveryStorageKey(workspaceId:string){return `${DELIVERY_BOARD_PREFIX}${encodeURIComponent(workspaceId||'default')}`}
export function parseDeliveryBoard(raw:string):DeliveryBoardData {
 const parsed=JSON.parse(raw) as DeliveryBoardData;
 if(!parsed||parsed.version!==1||!Number.isInteger(parsed.nextNumber)||parsed.nextNumber<1||!Array.isArray(parsed.issues)||!Array.isArray(parsed.sprints)||!Array.isArray(parsed.audit)||!Array.isArray(parsed.savedViews))throw new Error('Saved Delivery Board data is invalid. Existing data has been left untouched.');
 if(!parsed.issues.every(issue=>issue&&typeof issue.id==='string'&&typeof issue.key==='string'&&([...DELIVERY_TYPES,'Issue','Bug'] as readonly string[]).includes(issue.type as string)&&typeof issue.title==='string'&&DELIVERY_STATUSES.includes(issue.status)&&Array.isArray(issue.labels)&&Array.isArray(issue.links)&&Array.isArray(issue.comments)&&Array.isArray(issue.testIds)&&Array.isArray(issue.defectIds)))throw new Error('A saved delivery issue is invalid. Existing data has been left untouched.');
 return {...parsed,issues:parsed.issues.map(issue=>({...issue,type:(issue.type as string)==='Issue'||(issue.type as string)==='Bug'?'Bug / Issue':issue.type,details:issue.details&&typeof issue.details==='object'?issue.details:{},refinement:normalizeRefinement(issue.refinement)})),savedViews:parsed.savedViews.map(item=>({...item,type:(item.type as string)==='Issue'||(item.type as string)==='Bug'?'Bug / Issue':item.type})),columnOrder:Array.isArray(parsed.columnOrder)&&parsed.columnOrder.length===DELIVERY_STATUSES.length&&parsed.columnOrder.every((status,index)=>DELIVERY_STATUSES.includes(status)&&parsed.columnOrder!.indexOf(status)===index)?parsed.columnOrder:[...DELIVERY_STATUSES]};
}
function normalizeRefinement(value:unknown):DeliveryRefinement {
 const source=value&&typeof value==='object'?value as Partial<DeliveryRefinement>:{};
 const rating=(item:unknown)=>Number.isInteger(item)&&Number(item)>=1&&Number(item)<=5?Number(item):null;
 return {impact:rating(source.impact),urgency:rating(source.urgency),effort:rating(source.effort),notes:typeof source.notes==='string'?source.notes:'',...(typeof source.reviewedAt==='string'?{reviewedAt:source.reviewedAt}:{}),...(typeof source.reviewedBy==='string'?{reviewedBy:source.reviewedBy}:{}),dismissedSignals:Array.isArray(source.dismissedSignals)?source.dismissedSignals.filter((item):item is string=>typeof item==='string'):[]};
}
export function refinementScore(refinement:DeliveryRefinement|undefined):number|null {
 if(!refinement||!refinement.impact||!refinement.urgency||!refinement.effort)return null;
 return Math.round(refinement.impact*refinement.urgency*4/refinement.effort);
}
export type ReadinessCheck={key:string;label:string;passed:boolean;applicable:boolean;detail:string};
export function deliveryReadiness(issue:DeliveryIssue,allIssues:DeliveryIssue[]):ReadinessCheck[] {
 const check=(key:string,label:string,passed:boolean,applicable=true,detail='')=>({key,label,passed,applicable,detail});
 const blockers=issue.links.filter(link=>link.kind==='blocks');
 const missing=blockers.filter(link=>!allIssues.some(item=>item.id===link.targetId));
 const checks=[
  check('description','Description',Boolean(String(issue.description??'').trim())),
  check('acceptance','Acceptance criteria',Boolean(String(issue.acceptanceCriteria??'').trim())),
  check('estimate','Estimate',issue.estimate!==null&&Number.isFinite(issue.estimate)),
  check('owner','Owner',Boolean(String(issue.assignee??'').trim())),
  check('dependencies','Dependencies resolve',missing.length===0,true,missing.length?`${missing.length} linked item(s) are missing`:''),
  check('traceability','RFC or requirement link',Boolean(issue.rfcId||issue.requirementId),issue.type==='Epic'||issue.type==='Story','Not required for this work item type'),
 ];
 return checks;
}
export function readinessStatus(issue:DeliveryIssue,allIssues:DeliveryIssue[]):'Ready'|'Needs refinement'|'Not assessed' {
 if(refinementScore(issue.refinement)===null)return 'Not assessed';
 return deliveryReadiness(issue,allIssues).every(item=>!item.applicable||item.passed)?'Ready':'Needs refinement';
}
export type BacklogSignal={key:string;label:string;detail:string};
export function backlogSignals(issue:DeliveryIssue,allIssues:DeliveryIssue[],now=Date.now()):BacklogSignal[] {
 const checks=deliveryReadiness(issue,allIssues);
 const signals:BacklogSignal[]=[];
 for(const key of ['description','acceptance','estimate','owner','dependencies']) {
  const item=checks.find(check=>check.key===key);
  if(item&&item.applicable&&!item.passed)signals.push({key:`missing-${key}`,label:`Missing ${item.label.toLowerCase()}`,detail:`Add ${item.label.toLowerCase()} before scheduling this item.`});
 }
 const updated=Date.parse(issue.updatedAt);
 if(Number.isFinite(updated)&&now-updated>30*24*60*60*1000)signals.push({key:'stale',label:'No update in 30+ days',detail:`Last updated ${new Date(updated).toLocaleDateString()}.`});
 const normalized=(value:string)=>value.toLowerCase().replace(/<[^>]*>/g,' ').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
 const title=normalized(issue.title);
 if(title&&allIssues.some(other=>other.id!==issue.id&&normalized(other.title)===title))signals.push({key:'possible-duplicate',label:'Possible duplicate title',detail:'Another item has the same normalized title. Review both before merging.'});
 return signals;
}
export function makeDeliveryKey(number:number){return `PF-${String(number).padStart(4,'0')}`}
