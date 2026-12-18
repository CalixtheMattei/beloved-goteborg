import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {writeFile,rename,unlink} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {resolve,dirname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
const template=readFileSync(resolve(here,'setup.html'),'utf8');
const fields=['VASTTRAFIK_CLIENT_ID','VASTTRAFIK_CLIENT_SECRET'];
function valid(value){return typeof value==='string' && value.length>0 && value.length<=2048 && !/[\s"\x00-\x1f]/.test(value)}
async function persist(file,pair){
 const tmp=file+'.'+randomBytes(12).toString('hex')+'.tmp';
 try{
  await writeFile(tmp,fields.map(key=>key+'="'+pair[key]+'"\n').join(''),{mode:0o600,flag:'wx'});
  await rename(tmp,file);
 }finally{await unlink(tmp).catch(()=>{})}
}
export function localApp({port,createFeed,createHandler,file=resolve(here,'.env.vasttrafik'),environment=process.env}){
 if(resolve(file).startsWith(resolve(here,'dist')+sep))throw Error('Use a private location outside dist.');
 const host='127.0.0.1:'+port, origin='http://'+host;
 const proof=randomBytes(32).toString('hex');
 const preset=fields.every(key=>environment[key]?.trim());
 const existing=existsSync(file);
 const env=preset?environment:existing?parseEnv(readFileSync(file,'utf8')):{};
 let busy=false,feed=fields.every(key=>env[key]?.trim())?createFeed({env}):null;
 let summary={configured:!!feed,source:preset?'environment':feed?'local file':'none'};
 const publicFeed=()=>feed?feed():{error:'not_configured',configured:false,positions:[]};
 publicFeed.arrivals=area=>feed?.arrivals?.(area);
 const serve=createHandler({feed:publicFeed});
 return createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))};
  const fail=(status,message)=>reply(status,{ok:false,message});
  if(req.headers.host!==host||req.socket.remoteAddress!=='127.0.0.1')return fail(403,'Local access only.');
  if(req.method==='GET'&&req.url==='/setup'){
   const nonce=randomBytes(18).toString('base64');
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'nonce-"+nonce+"'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});
   return res.end(template.replaceAll('NONCE',nonce).replaceAll('PROOF',proof).replace('FORMSTATE',preset?'environment':feed?'saved':'new'))
  }
  if(req.method==='GET'&&req.url==='/api/config')return reply(200,summary);
  if(req.url!=='/connect')return serve(req,res);
  if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-setup']!==proof||
     req.headers['content-type']!=='application/json'||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'))return fail(403,'Reload the local form and try again.');
  if(busy)return fail(409,'One save is already running.');
  if(preset)return fail(409,'The app is using server environment variables. Change those on the server.');
  busy=true;
  try{
   let raw='';req.setEncoding('utf8');
   for await (const chunk of req){raw+=chunk;if(raw.length>8192)return fail(413,'Please paste only the two fields.')}
   const {client,secret,replace}=JSON.parse(raw);raw='';
   if(!valid(client)||client.includes(':')||!valid(secret))return fail(400,'Use the individual Client ID and Secret fields from Key management.');
   if(feed&&replace!==true)return fail(409,'Already configured. Reload to replace the saved credentials.');
   const pair={VASTTRAFIK_CLIENT_ID:client,VASTTRAFIK_CLIENT_SECRET:secret};
   let authCode=0,modeCode=0;
   const candidate=createFeed({env:pair,fetchImpl:async(url,opts)=>{
    const response=await fetch(url,opts);
    if(url.endsWith('/token'))authCode=response.status;else if(!response.ok)modeCode=response.status;
    return response
   }});
   const result=await candidate();
   if(result.error){
    const why=[401,400,403].includes(authCode)?'Västtrafik declined the sign-in. Use the separate Client ID and Secret fields.':modeCode===403?'Sign-in worked. Check your Travel Planner v4 subscription.':modeCode===429||authCode===429?'Västtrafik is rate limiting requests. Try again later.':'Could not retrieve vehicle positions. Try again shortly.';
    summary={...summary,authCode,modeCode};
    return fail(502,why)
   }
   await persist(file,pair);
   feed=candidate;summary={configured:true,source:'local file'};
   return reply(200,{ok:true})
  }catch{return fail(400,'Could not save credentials. Check the two fields and local file permissions.')}finally{busy=false}
 })
}
