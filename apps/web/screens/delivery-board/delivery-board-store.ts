export const DELIVERY_BOARD_PREFIX = 'pf360-delivery-board-v1:';
export const DELIVERY_STATUSES = ['Backlog','Selected','In Progress','In Review','In Testing','Blocked','Done'] as const;
export const DELIVERY_TYPES = ['Epic','Story','Task','Bug / Issue','Sub-task'] as const;
export const DELIVERY_PRIORITIES = ['Highest','High','Medium','Low','Lowest'] as const;
export type DeliveryStatus = typeof DELIVERY_STATUSES[number];
export type DeliveryType = typeof DELIVERY_TYPES[number];
export type DeliveryLink = {id:string; kind:'blocks'|'relates'; targetId:string};
export type DeliveryComment = {id:string; author:string; body:string; at:string};
export type DeliveryAttachment = {id:string;name:string;type:string;size:number;dataUrl:string};
export type DeliveryIssue = {
 id:string; key:string; type:DeliveryType; title:string; description:string; acceptanceCriteria:string;
 workspaceId:string; projectId:string; rfcId:string; requirementId:string; parentId:string; status:DeliveryStatus;
 priority:string; assignee:string; reporter:string; labels:string[]; dueDate:string; estimate:number|null; sprintId:string;
 testIds:string[]; defectIds:string[]; links:DeliveryLink[]; comments:DeliveryComment[]; attachments:DeliveryAttachment[]; createdAt:string; updatedAt:string;
 details?:Record<string,string>;
};
export type DeliverySprint = {id:string; name:string; goal:string; startDate:string; endDate:string; status:'Planned'|'Active'|'Complete'};
export type DeliveryAudit = {id:string; issueId:string; actor:string; action:string; at:string};
export type DeliverySavedView = {id:string; name:string; view:'Board'|'Backlog'|'List'|'Sprint'; status:string; priority:string; assignee:string; type:string; query:string; projectId?:string};
export type DeliveryBoardData = {version:1; nextNumber:number; issues:DeliveryIssue[]; sprints:DeliverySprint[]; audit:DeliveryAudit[]; savedViews:DeliverySavedView[]; columnOrder?:DeliveryStatus[]};
export const emptyDeliveryBoard = ():DeliveryBoardData => ({version:1,nextNumber:1,issues:[],sprints:[],audit:[],savedViews:[],columnOrder:[...DELIVERY_STATUSES]});
export function deliveryStorageKey(workspaceId:string){return `${DELIVERY_BOARD_PREFIX}${encodeURIComponent(workspaceId||'default')}`}
export function parseDeliveryBoard(raw:string):DeliveryBoardData {
 const parsed=JSON.parse(raw) as DeliveryBoardData;
 if(!parsed||parsed.version!==1||!Number.isInteger(parsed.nextNumber)||parsed.nextNumber<1||!Array.isArray(parsed.issues)||!Array.isArray(parsed.sprints)||!Array.isArray(parsed.audit)||!Array.isArray(parsed.savedViews))throw new Error('Saved Delivery Board data is invalid. Existing data has been left untouched.');
 if(!parsed.issues.every(issue=>issue&&typeof issue.id==='string'&&typeof issue.key==='string'&&([...DELIVERY_TYPES,'Issue','Bug'] as readonly string[]).includes(issue.type as string)&&typeof issue.title==='string'&&DELIVERY_STATUSES.includes(issue.status)&&Array.isArray(issue.labels)&&Array.isArray(issue.links)&&Array.isArray(issue.comments)&&Array.isArray(issue.testIds)&&Array.isArray(issue.defectIds)))throw new Error('A saved delivery issue is invalid. Existing data has been left untouched.');
 return {...parsed,issues:parsed.issues.map(issue=>({...issue,type:(issue.type as string)==='Issue'||(issue.type as string)==='Bug'?'Bug / Issue':issue.type,details:issue.details&&typeof issue.details==='object'?issue.details:{}})),savedViews:parsed.savedViews.map(item=>({...item,type:(item.type as string)==='Issue'||(item.type as string)==='Bug'?'Bug / Issue':item.type})),columnOrder:Array.isArray(parsed.columnOrder)&&parsed.columnOrder.length===DELIVERY_STATUSES.length&&parsed.columnOrder.every((status,index)=>DELIVERY_STATUSES.includes(status)&&parsed.columnOrder!.indexOf(status)===index)?parsed.columnOrder:[...DELIVERY_STATUSES]};
}
export function makeDeliveryKey(number:number){return `PF-${String(number).padStart(4,'0')}`}
