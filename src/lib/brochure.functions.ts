import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { brochureSchema, DEFAULT_BROCHURE, validateMedia } from './brochure';
export const loadBrochures=createServerFn({method:'GET'}).handler(async()=>{
 const {brochureAccess,resolveMedia}=await import('./brochure.server');
 const db=await brochureAccess();
 const {data,error}=await db.from('brochure_versions').select('id,label,status,created_at').order('created_at',{ascending:false}).order('id').limit(30);
 if(error) throw new Error('Chargement des versions impossible.');
 return {versions:data??[],defaults:DEFAULT_BROCHURE,urls:await resolveMedia(DEFAULT_BROCHURE)};
});
export const getBrochure=createServerFn({method:'GET'}).inputValidator((v:unknown)=>z.object({id:z.string().uuid()}).parse(v)).handler(async({data})=>{
 const {brochureAccess,resolveMedia}=await import('./brochure.server');
 const db=await brochureAccess();
 const {data:row,error}=await db.from('brochure_versions').select('content').eq('id',data.id).single();
 if(error||!row) throw new Error('Version indisponible.');
 const content=brochureSchema.parse(row.content);
 return {content,urls:await resolveMedia(content)};
});
export const saveBrochure=createServerFn({method:'POST'}).inputValidator((v:unknown)=>z.object({content:brochureSchema.refine(validateMedia),label:z.string().min(1).max(80),status:z.enum(['draft','published'])}).parse(v)).handler(async({data})=>{
 const {brochureAccess}=await import('./brochure.server');
 const db=await brochureAccess(true);
 const {data:row,error}=await db.from('brochure_versions').insert({label:data.label,status:data.status,content:JSON.parse(JSON.stringify(data.content))}).select('id').single();
 if(error||!row) throw new Error('Enregistrement impossible.');
 return row;
});
export const uploadBrochureImage=createServerFn({method:'POST'}).inputValidator((v:unknown)=>z.object({bytes:z.string().max(11200000),mime:z.enum(['image/png','image/jpeg'])}).parse(v)).handler(async({data})=>{
 const {brochureAccess}=await import('./brochure.server');
 const db=await brochureAccess(true);
 const bytes=Uint8Array.from(atob(data.bytes),c=>c.charCodeAt(0));
 if(bytes.length>8*1024*1024 || bytes.length<8) throw new Error('Photo : 8 Mo maximum.');
 const png=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71;
 const jpg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 if((data.mime==='image/png'&&!png)||(data.mime==='image/jpeg'&&!jpg)) throw new Error('Format de photo invalide.');
 const path=`uploads/${crypto.randomUUID()}.${png?'png':'jpg'}`;
 const {error}=await db.storage.from('brochure-media').upload(path,bytes,{contentType:data.mime,upsert:false});
 if(error) throw new Error('Envoi de la photo impossible.');
 const {data:link,error:linkError}=await db.storage.from('brochure-media').createSignedUrl(path,3600);
 if(linkError||!link) throw new Error('Photo enregistrée, mais aperçu indisponible.');
 return {path,url:link.signedUrl};
});
