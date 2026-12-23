import { timingSafeEqual } from 'node:crypto';

export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST') return res.status(405).json({error:'Método no permitido'});
 const {HF_TOKEN,HF_SPACE,HF_ENDPOINT,NEXO_ACCESS_TOKEN}=process.env;
 if(!HF_TOKEN||!HF_SPACE||!HF_ENDPOINT||!NEXO_ACCESS_TOKEN) return res.status(503).json({error:'Falta configurar el Space, endpoint o token en Vercel.'});
 const a=Buffer.from(req.headers.authorization||''),b=Buffer.from('Bearer '+NEXO_ACCESS_TOKEN);
 if(a.length!==b.length||!timingSafeEqual(a,b)) return res.status(401).json({error:'Acceso no autorizado'});
 let stage='validar configuración';
 try {
 const space=HF_SPACE.trim();
 if(space.toLowerCase()!=='linoyts/flux2-klein-face-swap') throw Error('SPACE_INVALID');
 const base='https://linoyts-flux2-klein-face-swap.hf.space';
 let endpoint=HF_ENDPOINT.trim().replace(/^\/+/, '');
 if(!/^[a-zA-Z0-9_]+$/.test(endpoint)) throw Error('ENDPOINT_INVALID');
 const auth={Authorization:'Bearer '+HF_TOKEN.trim()};
 const signal=AbortSignal.timeout(55000);
 async function request(path,options={}) {
 const r=await fetch(base+path,{...options,headers:{...auth,...options.headers},signal});
 if(!r.ok) {const e=Error('HTTP '+r.status);e.status=r.status;throw e;}
 return r;
 }
 stage='validar imágenes';
 const {image,face_image,consent}=req.body||{};
 if(consent!==true)return res.status(400).json({error:'Se requiere autorización'});
 function decode(v){if(typeof v!=='string'||v.length>1800000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v))throw Error('IMAGE_INVALID');const [head,data]=v.split(',');return new Blob([Buffer.from(data,'base64')],{type:head.slice(5,-7)});}
 const face=decode(face_image),target=decode(image);
 stage='consultar API';
 const info=await (await request('/gradio_api/info')).json();
 const endpoints=info.named_endpoints || info.api?.named_endpoints || {};
 const normalize=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const compatible=spec=>{const p=spec?.parameters||[];return p.length===8 && /reference|ref_face|refface/.test(normalize(p[0]?.parameter_name||p[0]?.label)) && /target/.test(normalize(p[1]?.parameter_name||p[1]?.label));};
 let spec=endpoints['/'+endpoint]||endpoints[endpoint];
 if(!compatible(spec)){
 const candidates=Object.entries(endpoints).filter(([name,value])=>compatible(value)&&/face_swap|auto_swap_wrapper/.test(name));
 const chosen=candidates.find(([name])=>name==='/face_swap')||(candidates.length===1?candidates[0]:null);
 if(!chosen){console.error(JSON.stringify({event:'nexo_api_schema',endpoints:Object.entries(endpoints).map(([name,v])=>({name,parameters:v.parameters?.map(p=>p.parameter_name||p.label)}))}));throw Error('ENDPOINT_SCHEMA');}
 endpoint=chosen[0].replace(/^\/+/, '');spec=chosen[1];
 }
 if(!/^[a-zA-Z0-9_]+$/.test(endpoint))throw Error('ENDPOINT_INVALID');
 const defaults=[0,true,1024,1024,4,1];
 const settings=spec.parameters.slice(2).map((p,i)=>p.parameter_has_default&&p.parameter_default!=null?p.parameter_default:defaults[i]);
 stage='subir imágenes';
 const form=new FormData();form.append('files',face,'reference.'+face.type.split('/')[1]);form.append('files',target,'target.'+target.type.split('/')[1]);
 const paths=await (await request('/gradio_api/upload',{method:'POST',body:form})).json();
 if(!Array.isArray(paths)||paths.length!==2||paths.some(p=>typeof p!=='string'))throw Error('UPLOAD_SCHEMA');
 const files=paths.map(path=>({path,meta:{_type:'gradio.FileData'}}));
 stage='iniciar inferencia';
 const job=await (await request('/gradio_api/call/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:[...files,...settings]})})).json();
 if(!/^[a-zA-Z0-9_-]+$/.test(job.event_id||''))throw Error('JOB_SCHEMA');
 stage='esperar resultado';
 const stream=await request('/gradio_api/call/'+endpoint+'/'+job.event_id);
 const body=await stream.text();
 let result;
 for(const block of body.split(/\r?\n\r?\n/)){const event=block.match(/^event:\s*(.+)$/m)?.[1];const data=block.match(/^data:\s*(.+)$/m)?.[1];if(event==='error')throw Error('REMOTE_INFERENCE');if(event==='complete'&&data)result=JSON.parse(data);}
 stage='interpretar resultado';
 const pair=result?.[0];const output=Array.isArray(pair)?pair[1]:pair?.images?.[1]??pair?.value?.[1];
 const rawUrl=typeof output==='string'?output:output?.url;
 const url=typeof rawUrl==='string'?new URL(rawUrl,base).href:null;
 if(typeof url!=='string'||!url.startsWith('https://'))throw Error('OUTPUT_SCHEMA');
 return res.json({url});
 }catch(e){const status=Number(e?.status)||null;const raw=String(e?.message||'');const category=/^[A-Z_]+$/.test(raw)?raw:e?.name==='TimeoutError'?'TIMEOUT':status?'HTTP '+status:'NETWORK_OR_PROTOCOL';console.error(JSON.stringify({event:'nexo_http_failure',stage,category,status}));return res.status(502).json({error:`NEXO HTTP: ${stage} — ${category}.`});}
}
