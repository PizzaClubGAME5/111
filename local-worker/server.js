import http from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE=path.dirname(fileURLToPath(import.meta.url)), HOST='127.0.0.1';
const PORT=Number(process.env.NEXO_LOCAL_PORT||4317), TOKEN=process.env.NEXO_LOCAL_TOKEN||'';
const ORIGIN=process.env.NEXO_APP_ORIGIN||'', PYTHON=process.env.FACEFUSION_PYTHON||'';
const FACEFUSION=process.env.FACEFUSION_SCRIPT||'', FFPROBE=process.env.FFPROBE_PATH||'ffprobe';
const WORK=path.resolve(process.env.NEXO_WORK_DIR||path.join(HERE,'work'));
const MAX_VIDEO=Number(process.env.NEXO_MAX_VIDEO_BYTES||104857600), MAX_FACE=Number(process.env.NEXO_MAX_FACE_BYTES||20971520);
const MAX_DURATION=Number(process.env.NEXO_MAX_DURATION_SECONDS||15), MAX_WIDTH=Number(process.env.NEXO_MAX_WIDTH||1280);
const MAX_HEIGHT=Number(process.env.NEXO_MAX_HEIGHT||720), MAX_FPS=Number(process.env.NEXO_MAX_FPS||30);
const TIMEOUT=Number(process.env.NEXO_JOB_TIMEOUT_MS||1200000), jobs=new Map(); let active=null;

function send(res,status,data,headers={}){const body=JSON.stringify(data);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});res.end(body);}
function originAllowed(o){return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)||Boolean(ORIGIN&&o===ORIGIN);}
function cors(req,res){const o=req.headers.origin||'';if(!o||!originAllowed(o))return false;res.setHeader('Access-Control-Allow-Origin',o);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Methods','GET,POST,DELETE,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type');res.setHeader('Access-Control-Allow-Private-Network','true');res.setHeader('Access-Control-Max-Age','600');return true;}
function auth(req){const a=Buffer.from(req.headers.authorization||''),b=Buffer.from('Bearer '+TOKEN);return TOKEN.length>=32&&a.length===b.length&&timingSafeEqual(a,b);}
function body(req,limit){return new Promise((resolve,reject)=>{let n=0;const chunks=[];req.on('data',c=>{n+=c.length;if(n>limit){reject(Object.assign(Error('REQUEST_TOO_LARGE'),{status:413}));req.destroy();}else chunks.push(c);});req.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString()));}catch{reject(Object.assign(Error('JSON_INVALID'),{status:400}));}});req.on('error',reject);});}
function decode(v,pattern,max,label){if(typeof v!=='string')throw Error(label+'_REQUIRED');const m=pattern.exec(v);if(!m)throw Error(label+'_TYPE_UNSUPPORTED');const data=Buffer.from(m[2],'base64');if(!data.length||data.length>max)throw Error(label+'_SIZE_UNSUPPORTED');return{data,mime:m[1]};}
function run(cmd,args,timeout=30000){return new Promise((resolve,reject)=>{const p=spawn(cmd,args,{windowsHide:true,stdio:['ignore','pipe','pipe']});let out='',err='',ended=false;const timer=setTimeout(()=>{p.kill();finish(Error('PROCESS_TIMEOUT'));},timeout);function finish(e,v){if(ended)return;ended=true;clearTimeout(timer);e?reject(e):resolve(v);}p.stdout.on('data',b=>out+=b);p.stderr.on('data',b=>err=(err+b.toString()).slice(-4000));p.on('error',finish);p.on('close',c=>c===0?finish(null,out):finish(Error('PROCESS_EXIT_'+c+': '+err.slice(-1200))));});}
async function probe(file){return JSON.parse(await run(FFPROBE,['-v','error','-show_entries','format=duration:stream=codec_type,codec_name,width,height,r_frame_rate','-of','json',file]));}
function fps(s){const [a,b]=String(s.r_frame_rate||'0/1').split('/').map(Number);return b?a/b:0;}
async function clean(j){if(j?.dir)await fs.rm(j.dir,{recursive:true,force:true}).catch(()=>{});}
function view(j){return{id:j.id,state:j.state,createdAt:j.createdAt,updatedAt:j.updatedAt,error:j.error||null,resultReady:j.state==='completed'};}
async function processJob(j){
 active=j.id;j.state='validating';j.updatedAt=new Date().toISOString();
 try{
  const meta=await probe(j.videoPath);if(j.cancelRequested)throw Error('JOB_CANCELLED');const v=meta.streams?.find(s=>s.codec_type==='video');
  if(!v||!['h264','hevc'].includes(v.codec_name))throw Error('VIDEO_CODEC_UNSUPPORTED');
  const duration=Number(meta.format?.duration),rate=fps(v);
  if(!Number.isFinite(duration)||duration<=0||duration>MAX_DURATION)throw Error('VIDEO_DURATION_UNSUPPORTED');
  if(!Number.isInteger(v.width)||!Number.isInteger(v.height)||v.width<1||v.height<1||v.width>MAX_WIDTH||v.height>MAX_HEIGHT||!Number.isFinite(rate)||rate<=0||rate>MAX_FPS)throw Error('VIDEO_DIMENSIONS_OR_FPS_UNSUPPORTED');
  if(j.cancelRequested)throw Error('JOB_CANCELLED');const hasAudio=meta.streams.some(s=>s.codec_type==='audio'),output=path.join(j.dir,'result.mp4');
  j.state='processing';j.updatedAt=new Date().toISOString();
  const args=[FACEFUSION,'headless-run','--source-paths',j.facePath,'--target-path',j.videoPath,'--output-path',output,'--processors','face_swapper','--face-selector-mode','one'];
  const child=spawn(PYTHON,args,{cwd:path.dirname(FACEFUSION),windowsHide:true,stdio:['ignore','ignore','pipe']});j.child=child;
  let stderr='';child.stderr.on('data',b=>stderr=(stderr+b.toString()).slice(-5000));
  const timer=setTimeout(()=>child.kill(),TIMEOUT);
  const code=await new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',resolve);});clearTimeout(timer);j.child=null;
  if(j.cancelRequested)throw Error('JOB_CANCELLED');
  if(code!==0)throw Error('FACEFUSION_FAILED: '+stderr.slice(-1000));
  j.state='verifying';j.updatedAt=new Date().toISOString();
  const out=await probe(output),ov=out.streams?.find(s=>s.codec_type==='video'),oa=out.streams?.some(s=>s.codec_type==='audio');
  if(!ov||(hasAudio&&!oa))throw Error('OUTPUT_STREAM_VERIFICATION_FAILED');
  if(Math.abs(Number(out.format?.duration)-duration)>0.75)throw Error('OUTPUT_DURATION_MISMATCH');
  j.state='completed';j.resultPath=output;j.updatedAt=new Date().toISOString();j.expiry=setTimeout(async()=>{await clean(j);j.resultPath=null;j.state='expired';j.updatedAt=new Date().toISOString();},60*60*1000);
 }catch(e){j.state=j.cancelRequested?'cancelled':'failed';j.error=String(e.message||'PROCESSING_FAILED').slice(0,1200);j.updatedAt=new Date().toISOString();await clean(j);}
 finally{active=null;j.child=null;}
}
async function handler(req,res){
 const o=req.headers.origin||'';if(o&&!cors(req,res))return send(res,403,{error:'ORIGIN_NOT_ALLOWED'});
 if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
 if(req.method==='GET'&&req.url==='/health')return send(res,200,{service:'NEXO local video worker',ready:TOKEN.length>=32&&Boolean(PYTHON&&FACEFUSION),engineConfigured:Boolean(PYTHON&&FACEFUSION),activeJob:active!==null});
 if(!auth(req))return send(res,401,{error:'UNAUTHORIZED'});
 if(req.method==='POST'&&req.url==='/jobs'){
  if(active)return send(res,429,{error:'WORKER_BUSY'});
  let b;try{b=await body(req,Math.ceil((MAX_VIDEO+MAX_FACE)*1.4));}catch(e){return send(res,e.status||400,{error:e.message});}
  let video,face;try{
   video=decode(b.video,/^data:(video\/(?:mp4|quicktime));base64,([A-Za-z0-9+/]+={0,2})$/,MAX_VIDEO,'VIDEO');
   face=decode(b.face,/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/,MAX_FACE,'FACE');
   if(b.consent!==true)throw Error('EXPLICIT_CONSENT_REQUIRED');
   if(video.mime==='video/mp4'&&video.data.subarray(4,8).toString()!=='ftyp')throw Error('VIDEO_SIGNATURE_INVALID');
   if(face.mime==='image/png'&&face.data.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('FACE_SIGNATURE_INVALID');
   if(face.mime==='image/jpeg'&&face.data[0]!==255)throw Error('FACE_SIGNATURE_INVALID');
  }catch(e){return send(res,400,{error:e.message});}
  const id=randomBytes(18).toString('hex'),dir=path.join(WORK,id);await fs.mkdir(dir,{recursive:true});
  const facePath=path.join(dir,'reference.'+(face.mime==='image/png'?'png':face.mime==='image/webp'?'webp':'jpg')),videoPath=path.join(dir,video.mime==='video/quicktime'?'input.mov':'input.mp4');
  await fs.writeFile(facePath,face.data,{flag:'wx',mode:0o600});await fs.writeFile(videoPath,video.data,{flag:'wx',mode:0o600});
  const j={id,dir,facePath,videoPath,state:'queued',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),cancelRequested:false,child:null};jobs.set(id,j);processJob(j);
  return send(res,202,view(j));
 }
 const m=/^\/jobs\/([a-f0-9]{36})(?:\/(result))?$/.exec(req.url||'');if(!m)return send(res,404,{error:'NOT_FOUND'});
 const j=jobs.get(m[1]);if(!j)return send(res,404,{error:'JOB_NOT_FOUND'});
 if(req.method==='GET'&&!m[2])return send(res,200,view(j));
 if(req.method==='DELETE'&&!m[2]){j.cancelRequested=true;if(j.expiry)clearTimeout(j.expiry);if(j.child)j.child.kill();else{j.state='cancelled';await clean(j);}return send(res,202,view(j));}
 if(req.method==='GET'&&m[2]){
  if(j.state!=='completed'||!j.resultPath)return send(res,409,{error:'RESULT_NOT_READY'});
  res.writeHead(200,{'Content-Type':'video/mp4','Content-Disposition':'attachment; filename="nexo-face-swap.mp4"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  const stream=(await import('node:fs')).createReadStream(j.resultPath);stream.on('error',()=>res.destroy());stream.pipe(res);return;
 }
 return send(res,405,{error:'METHOD_NOT_ALLOWED'});
}
if(TOKEN.length<32)console.error('Set NEXO_LOCAL_TOKEN to a random secret of at least 32 characters.');
if(!PYTHON||!FACEFUSION)console.error('Set FACEFUSION_PYTHON and FACEFUSION_SCRIPT before processing.');
await fs.mkdir(WORK,{recursive:true});
http.createServer((req,res)=>handler(req,res).catch(e=>{if(!res.headersSent)send(res,500,{error:'WORKER_INTERNAL_ERROR'});else res.destroy();console.error(e);})).listen(PORT,HOST,()=>console.log('NEXO local video worker: http://'+HOST+':'+PORT));
