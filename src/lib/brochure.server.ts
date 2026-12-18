import { getRequest, setResponseHeader } from '@tanstack/react-start/server';
import { handleSiteAccess } from './site-access';
import type { Brochure } from './brochure';
import { mediaKeys } from './brochure';
import team from '@/assets/brochure-team.png.asset.json';
import work from '@/assets/brochure-work.png.asset.json';
export async function brochureAccess(write=false) {
 const req=getRequest();
 const denied=await handleSiteAccess(req,{email:process.env['SITE_EMAIL'],password:process.env['SITE_PASSWORD'],sessionSecret:process.env['SESSION_SECRET']});
 if(denied || (write && req.headers.get('origin')!==new URL(req.url).origin)) throw new Error('Accès confidentiel requis.');
 setResponseHeader('Cache-Control','private, no-store');
 return (await import('@/integrations/supabase/client.server')).supabaseAdmin;
}
export async function resolveMedia(b: Brochure) {
 const db=await brochureAccess();
 const urls:Record<string,string>={logo:'/sight-logo.png',team:team.url,work:work.url};
 for(const path of mediaKeys(b).filter(k=>k.startsWith('uploads/'))) {
  const {data,error}=await db.storage.from('brochure-media').createSignedUrl(path,3600);
  if(error||!data) throw new Error('Photo indisponible. Rechargez la version.');
  urls[path]=data.signedUrl;
 }
 return urls;
}
