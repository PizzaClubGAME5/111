import { timingSafeEqual } from 'node:crypto';

export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');

 if(req.method!=='POST')
 return res.status(405).json({error:'Método no permitido'});

 const key=process.env.WAVESPEED_API_KEY;
 const secret=process.env.NEXO_ACCESS_TOKEN;

 if(!key||!secret)
 return res.status(503).json({error:'Servidor no configurado'});

 const a=Buffer.from(req.headers.authorization||'');
const b = Buffer.from('Bearer ' + secret);

 if(a.length!==b.length||!timingSafeEqual(a,b))
 return res.status(401).json({error:'Acceso no autorizado'});

 const {size,type,consent}=req.body||{};
 const ext={
 'image/jpeg':'jpg',
 'image/png':'png',
 'image/webp':'webp'
 }[type];

 if(consent!==true||!ext||!Number.isInteger(size)||size<1||size>20000000)
 return res.status(400).json({error:'Archivo no válido'});

 try{
 const r=await fetch('https://api.wavespeed.ai/api/v3/media/uploads',{
 method:'POST',
 headers:{
 Authorization:'Bearer '+key,
 'Content-Type':'application/json'
 },
 body:JSON.stringify({
 filename:'photo.'+ext,
 size,
 content_type:type
 }),
 signal:AbortSignal.timeout(15000)
 });

 const j=await r.json();

 if(!r.ok||!j.data?.upload?.url||!j.data?.download_url)
 return res.status(502).json({
 error:'WaveSpeed rechazó la subida (HTTP '+r.status+')'
 });

 return res.json({
 upload:j.data.upload,
 download_url:j.data.download_url
 });

 }catch{
 return res.status(502).json({
 error:'No se pudo contactar con WaveSpeed'
 });
 }
}
