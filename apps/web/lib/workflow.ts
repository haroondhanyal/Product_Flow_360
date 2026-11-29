import type {AuthUser} from './auth';

export type ApprovalStep = {
  id: string;
  name: string;
  approver: 'Owner' | 'Workspace reviewer';
  status: 'Waiting' | 'Pending' | 'Approved' | 'Changes requested';
  actor?: string;
  at?: string;
  comment?: string;
};

export type ApprovalRequest = {id:string;title:string;owner:string;status:string;approvalSteps?:ApprovalStep[]};

export function createApprovalSteps():ApprovalStep[]{
  return [
    {id:'owner-review',name:'Owner review',approver:'Owner',status:'Pending'},
    {id:'workspace-review',name:'Workspace approval',approver:'Workspace reviewer',status:'Waiting'},
  ];
}

export function currentApprovalStep(request:ApprovalRequest):ApprovalStep|null{
  return request.approvalSteps?.find(step=>step.status==='Pending')??null;
}

export function resumeApprovalSteps(steps:ApprovalStep[]|undefined):ApprovalStep[]|undefined{
  if(!steps?.length)return steps;
  return steps.map(step=>step.status==='Changes requested'?{...step,status:'Pending'}:step);
}

export function canReviewRequest(request:ApprovalRequest,user:Pick<AuthUser,'role'|'fullName'>):boolean{
  if(request.status!=='In review')return false;
  const step=currentApprovalStep(request);
  if(!step)return user.role!=='Employee'||request.owner.toLowerCase()===user.fullName.toLowerCase();
  if(step.approver==='Owner')return user.role==='Admin'||request.owner.toLowerCase()===user.fullName.toLowerCase();
  return user.role==='Admin'||user.role==='Department Manager';
}

export function decideRequest(request:ApprovalRequest,approve:boolean,actor:string,at:string){
  const steps=request.approvalSteps;
  if(!steps?.length)return {request:{...request,status:approve?'Approved':'In development'},stepName:'Workspace review'};
  const index=steps.findIndex(step=>step.status==='Pending');
  if(index<0)throw new Error('This RFC has no pending approval step.');
  const current=steps[index];
  const nextSteps=steps.map((step,stepIndex)=>stepIndex===index?{...step,status:approve?'Approved':'Changes requested',actor,at} as ApprovalStep:step);
  if(approve&&nextSteps[index+1]?.status==='Waiting')nextSteps[index+1]={...nextSteps[index+1],status:'Pending'};
  const complete=nextSteps.every(step=>step.status==='Approved');
  return {request:{...request,approvalSteps:nextSteps,status:approve?(complete?'Approved':'In review'):'In development'},stepName:current.name};
}
