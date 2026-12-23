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
 const endpoint=HF_ENDPOINT.trim().replace(/^\/+/, '');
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
 const spec=info.named_endpoints?.['/'+endpoint];
 if(!spec||spec.parameters?.length!==8)throw Error('ENDPOINT_SCHEMA');
 stage='subir imágenes';
 const form=new FormData();form.append('files',face,'reference.'+face.type.split('/')[1]);form.append('files',target,'target.'+target.type.split('/')[1]);
 const paths=await (await request('/gradio_api/upload',{method:'POST',body:form})).json();
 if(!Array.isArray(paths)||paths.length!==2||paths.some(p=>typeof p!=='string'))throw Error('UPLOAD_SCHEMA');
 const files=paths.map(path=>({path,meta:{_type:'gradio.FileData'}}));
 stage='iniciar inferencia';
 const job=await (await request('/gradio_api/call/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:[...files,0,true,1024,1024,4,1]})})).json();
 if(!/^[a-zA-Z0-9_-]+$/.test(job.event_id||''))throw Error('JOB_SCHEMA');
 stage='esperar resultado';
 const stream=await request('/gradio_api/call/'+endpoint+'/'+job.event_id);
 const body=await stream.text();
 let result;
 for(const block of body.split(/\r?\n\r?\n/)){const event=block.match(/^event:\s*(.+)$/m)?.[1];const data=block.match(/^data:\s*(.+)$/m)?.[1];if(event==='error')throw Error('REMOTE_INFERENCE');if(event==='complete'&&data)result=JSON.parse(data);}
 stage='interpretar resultado';
 const pair=result?.[0];const output=Array.isArray(pair)?pair[1]:pair?.images?.[1];
 const url=typeof output==='string'?output:output?.url;
 if(typeof url!=='string'||!url.startsWith('https://'))throw Error('OUTPUT_SCHEMA');
 return res.json({url});
 }catch(e){const status=Number(e?.status)||null;const raw=String(e?.message||'');const category=/^[A-Z_]+$/.test(raw)?raw:e?.name==='TimeoutError'?'TIMEOUT':status?'HTTP '+status:'NETWORK_OR_PROTOCOL';console.error(JSON.stringify({event:'nexo_http_failure',stage,category,status}));return res.status(502).json({error:`NEXO HTTP: ${stage} — ${category}.`});}
}
