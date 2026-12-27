'use client';

import { ArrowRight, BookOpen, Bug, ClipboardCheck, FileText, FlaskConical, GitPullRequest, LifeBuoy, Rocket, ShieldCheck, Target } from 'lucide-react';
import './help-resources.css';

const guides = [
  {title:'Start with an RFC',detail:'Capture the request, owner, impact, priority and target date before work begins.',module:'Change requests',icon:GitPullRequest},
  {title:'Break work into requirements',detail:'Connect business needs and acceptance criteria to the request they support.',module:'Requirements',icon:ClipboardCheck},
  {title:'Test the delivery',detail:'Create linked SIT, QA and UAT cases, then record each execution result.',module:'Test management',icon:FlaskConical},
  {title:'Review release readiness',detail:'Check approvals, defects, billing, rollout and rollback evidence before release.',module:'Releases',icon:Rocket},
];

const modules = [
  {name:'Change requests',description:'Intake, prioritize and review RFCs.',icon:GitPullRequest},
  {name:'Delivery Board',description:'Plan backlog, sprint and delivery work.',icon:Target},
  {name:'Requirements',description:'Keep scope and acceptance criteria traceable.',icon:ClipboardCheck},
  {name:'Test management',description:'Run SIT, QA and UAT test cases.',icon:FlaskConical},
  {name:'Defects',description:'Track issues through retest and closure.',icon:Bug},
  {name:'Releases',description:'Check rollout readiness and release evidence.',icon:ShieldCheck},
];

export function HelpResources({onNavigate}:{onNavigate:(module:string)=>void}) {
  return <div className="help-resources-page">
    <header className="help-resources-hero"><span className="help-resources-mark"><LifeBuoy size={22}/></span><div><span className="eyebrow">PRODUCTFLOW 360 GUIDE</span><h1>Help & resources</h1><p>Find the right module and follow the delivery flow from request to release.</p></div></header>
    <section className="help-resources-section"><div className="help-resources-heading"><div><span className="eyebrow">QUICK START</span><h2>Move work through the lifecycle</h2><p>Each step links to the module where your team can continue.</p></div><BookOpen size={20}/></div><div className="help-guide-grid">{guides.map(({title,detail,module,icon:Icon},index)=><button type="button" className="help-guide-card" key={title} onClick={()=>onNavigate(module)}><span className="help-guide-step">0{index+1}</span><span className="help-guide-icon"><Icon size={18}/></span><strong>{title}</strong><p>{detail}</p><span className="help-guide-link">Open {module}<ArrowRight size={14}/></span></button>)}</div></section>
    <section className="help-resources-section"><div className="help-resources-heading"><div><span className="eyebrow">MODULE DIRECTORY</span><h2>Go straight to a module</h2><p>Short descriptions for the main delivery areas.</p></div><FileText size={20}/></div><div className="help-module-grid">{modules.map(({name,description,icon:Icon})=><button type="button" className="help-module-card" key={name} onClick={()=>onNavigate(name)}><span><Icon size={17}/></span><div><strong>{name}</strong><small>{description}</small></div><ArrowRight size={14}/></button>)}</div></section>
    <aside className="help-local-note"><LifeBuoy size={18}/><div><strong>Working with local demo data</strong><p>Workspace records are stored in this browser. Use Workspace tools to switch workspaces, manage projects and review lifecycle history. Export important history before clearing browser data.</p></div><button type="button" onClick={()=>onNavigate('Workspace tools')}>Open workspace tools<ArrowRight size={14}/></button></aside>
  </div>;
}
