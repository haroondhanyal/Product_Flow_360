import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const root=resolve(process.cwd(),'../../playwright/reports/allure');
const mime:Record<string,string>={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',jsonl:'application/x-ndjson',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',ico:'image/x-icon',webp:'image/webp',woff:'font/woff',woff2:'font/woff2',txt:'text/plain; charset=utf-8',csv:'text/csv; charset=utf-8'};
export async function GET(request:Request,{params}:{params:Promise<{path?:string[]}>}){
 const requestedPath=(await params).path;
 const pieces=requestedPath?.length?requestedPath:['overview.html'];
 if(pieces.length===1&&pieces[0]==='failure-triage.html')return Response.redirect(new URL('/reports/allure/overview.html#categories',request.url),307);
 if(pieces.length===2&&pieces[0]==='performance'&&pieces[1]==='index.html')return Response.redirect(new URL('/reports/allure/overview.html#performance',request.url),307);
 if(pieces.some(piece=>!piece||piece==='.'||piece==='..'||piece.includes('\\')))return new Response('Invalid path',{status:400});
 const file=resolve(root,...pieces);
 if(file!==root&&!file.startsWith(root+sep))return new Response('Invalid path',{status:400});
 try{const data=await readFile(file);const extension=file.split('.').pop()??'';return new Response(data,{headers:{'Content-Type':mime[extension]??'application/octet-stream','Cache-Control':'no-store'}})}catch{return new Response('Allure report has not been generated. Run npm run test:allure.',{status:404})}
}
