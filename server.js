import 'dotenv/config';
import express from 'express';
import OpenAI from 'openai';
import crypto from 'node:crypto';

const app=express();
const port=Number(process.env.PORT||3000);
const apiKey=process.env.OPENAI_API_KEY?.trim();
const client=apiKey?new OpenAI({apiKey}):null;
const model=process.env.OPENAI_MODEL||'gpt-5-mini';
const limiter=new Map();
const cache=new Map();

app.disable('x-powered-by');
app.set('trust proxy',1);
app.use(express.json({limit:'32kb'}));
app.use(express.static('public',{extensions:['html'],maxAge:'1h'}));

function rateLimit(req,res,next){const ip=req.ip||'unknown',now=Date.now(),windowMs=60_000,max=12;const row=limiter.get(ip)||{start:now,count:0};if(now-row.start>windowMs){row.start=now;row.count=0}row.count++;limiter.set(ip,row);if(row.count>max)return res.status(429).json({error:'Se hicieron demasiadas consultas. Espera un minuto y vuelve a intentar.'});next()}
app.get('/api/estado',(_req,res)=>{res.set('Cache-Control','no-store');res.json({servidor:true,claveConfigurada:Boolean(client),modelo:model})});
app.post('/api/retroalimentacion',rateLimit,async(req,res)=>{if(!client)return res.status(503).json({error:'El tutor de IA todavía no fue configurado por la docente.'});try{const{consigna,respuesta,esperada,tema}=req.body??{};if(![consigna,respuesta,esperada].every(v=>typeof v==='string'&&v.trim()))return res.status(400).json({error:'Faltan datos para evaluar la respuesta.'});if(respuesta.length>1200||consigna.length>1800||esperada.length>5000)return res.status(413).json({error:'La respuesta supera la extensión permitida.'});const hash=crypto.createHash('sha256').update(consigna+'|'+respuesta+'|'+esperada).digest('hex');if(cache.has(hash))return res.json(cache.get(hash));const response=await client.responses.create({model,instructions:`Actua como tutor de Biologia para estudiantes que comienzan la escuela secundaria argentina. Evalua solo con el criterio provisto. Acepta formulaciones cientificamente equivalentes y errores menores de escritura. No exijas vocabulario de cursos superiores. La devolucion debe tener entre 2 y 4 oraciones: primero reconoce qué idea logró el estudiante; después indica qué relación debe completar o corregir. Usa lenguaje claro y respetuoso. En las indicaciones escribe explica, revisa, relaciona e identifica, sin voseo tildado. No menciones puntajes ni la respuesta modelo.`,input:`TEMA\n${tema||'Biología'}\n\nCONSIGNA\n${consigna}\n\nRESPUESTA DEL ESTUDIANTE\n${respuesta}\n\nCRITERIO DE EVALUACIÓN\n${esperada}`,text:{format:{type:'json_schema',name:'retroalimentacion_biologia',strict:true,schema:{type:'object',additionalProperties:false,properties:{estado:{type:'string',enum:['correcta','incompleta','incorrecta']},puntaje:{type:'number',enum:[1,.5,0]},retroalimentacion:{type:'string',minLength:30,maxLength:650}},required:['estado','puntaje','retroalimentacion']}}}});const data=JSON.parse(response.output_text);cache.set(hash,data);if(cache.size>500)cache.delete(cache.keys().next().value);res.set('Cache-Control','no-store');res.json(data)}catch(error){const status=Number(error?.status||502),code=error?.code||error?.error?.code||'openai_error';console.error('OpenAI:',status,code,error?.message||error);let message='El tutor de IA no pudo responder en este momento.';if(status===401)message='La clave de OpenAI configurada en el servidor fue rechazada.';else if(status===429)message='La cuenta de OpenAI alcanzó su límite temporal o no tiene saldo disponible.';else if(status===404)message='El modelo configurado no está disponible para esta cuenta.';res.status(status>=400&&status<600?status:502).json({error:message,code})}});
app.get('*',(_req,res)=>res.sendFile(new URL('./public/index.html',import.meta.url).pathname));
app.listen(port,()=>console.log(`Simulador disponible en http://localhost:${port}`));
