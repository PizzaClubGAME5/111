import { timingSafeEqual } from 'node:crypto';

export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST') return res.status(405).json({error:'Método no permitido'});
 const {HF_TOKEN,HF_SPACE,HF_ENDPOINT,NEXO_ACCESS_TOKEN}=process.env;
 if(!HF_TOKEN||!HF_SPACE||!HF_ENDPOINT||!NEXO_ACCESS_TOKEN) return res.status(503).json({error:'Falta configurar el Space, endpoint o token en Vercel.'});
 const a=Buffer.from(req.headers.authorization||''),b=Buffer.from('Bearer '+NEXO_ACCESS_TOKEN);
 if(a.length!==b.length||!timingSafeEqual(a,b)) return res.status(401).json({error:'Acceso no autorizado'});
 let stage="importar cliente";
 try{
 const {Client,handle_file}=await import("@gradio/client");
 stage="validar imágenes";
 const {image,face_image,consent}=req.body||{};
 if(consent!==true) return res.status(400).json({error:'Se requiere autorización'});
 const decode=v=>{if(typeof v!=='string'||v.length>1800000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v))throw Error('Imagen inválida');const [head,data]=v.split(',');return handle_file(new Blob([Buffer.from(data,'base64')],{type:head.slice(5,-7)}));};
 const source=decode(image),face=decode(face_image);
 stage="conectar Space";
 const client=await Client.connect(HF_SPACE,{hf_token:HF_TOKEN});
 // FLUX.2 Klein: reference, target, seed, randomize, width, height, steps, guidance.
 stage="ejecutar endpoint";
 const result=await client.predict(HF_ENDPOINT,[face,source,0,true,1024,1024,4,1]);
 // ImageSlider returns the before/after pair; select the second image only.
 stage="interpretar resultado";
 const pair=result.data?.[0];
 const output=Array.isArray(pair)?pair[1]:pair?.images?.[1];
 const url=typeof output==='string'?output:output?.url;
 if(typeof url!=='string'||!url.startsWith('https://'))return res.status(502).json({error:'El modelo no devolvió una imagen HTTPS compatible.'});
 return res.json({url});
 }catch(e){
 const raw=String(e?.message||e?.type||'Error desconocido');
 const code=Number(e?.status||e?.status_code||e?.response?.status)||null;
 // Only allow predefined diagnostic categories; never log raw provider data or credentials.
 const category=/quota|zerogpu|gpu quota/i.test(raw)?'cuota GPU':/unauthorized|forbidden|401|403|authentication/i.test(raw)?'autenticación o permisos':/endpoint|api name|404/i.test(raw)?'endpoint o recurso':/timeout|timed out/i.test(raw)?'tiempo de espera':/handle_file|not a function|export|module/i.test(raw)?'compatibilidad del cliente':/image|imagen|blob|file/i.test(raw)?'formato de imagen o archivo':/fetch|network|connect/i.test(raw)?'conexión': 'error no clasificado';
 console.error(JSON.stringify({event:'nexo_generation_failed',stage,category,status:code}));
 return res.status(502).json({error:`NEXO: ${stage} — ${category}${code?' (HTTP '+code+')':''}.`});
 }
}
