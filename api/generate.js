import { timingSafeEqual } from 'node:crypto';
import { Client, handle_file } from '@gradio/client';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST') return res.status(405).json({error:'Método no permitido'});
 const {HF_TOKEN,HF_SPACE,HF_ENDPOINT,NEXO_ACCESS_TOKEN}=process.env;
 if(!HF_TOKEN||!HF_SPACE||!HF_ENDPOINT||!NEXO_ACCESS_TOKEN) return res.status(503).json({error:'Falta configurar el Space, endpoint o token en Vercel.'});
 const a=Buffer.from(req.headers.authorization||''),b=Buffer.from('Bearer '+NEXO_ACCESS_TOKEN);
 if(a.length!==b.length||!timingSafeEqual(a,b)) return res.status(401).json({error:'Acceso no autorizado'});
 try{
 const {image,face_image,consent}=req.body||{};
 if(consent!==true) return res.status(400).json({error:'Se requiere autorización'});
 const decode=v=>{if(typeof v!=='string'||v.length>1800000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v))throw Error('Imagen inválida');const [head,data]=v.split(',');return handle_file(new Blob([Buffer.from(data,'base64')],{type:head.slice(5,-7)}));};
 const source=decode(image),face=decode(face_image);
 const client=await Client.connect(HF_SPACE,{hf_token:HF_TOKEN});
 // FLUX.2 Klein: reference, target, seed, randomize, width, height, steps, guidance.
 const result=await client.predict(HF_ENDPOINT,[face,source,0,true,1024,1024,4,1]);
 // ImageSlider returns the before/after pair; select the second image only.
 const pair=result.data?.[0];
 const output=Array.isArray(pair)?pair[1]:pair?.images?.[1];
 const url=typeof output==='string'?output:output?.url;
 if(typeof url!=='string'||!url.startsWith('https://'))return res.status(502).json({error:'El modelo no devolvió una imagen HTTPS compatible.'});
 return res.json({url});
 }catch(e){return res.status(502).json({error:'El Space no respondió correctamente. Comprueba el endpoint, permisos, cuota ZeroGPU y disponibilidad del modelo.'});}
}
