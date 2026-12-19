import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import { INSIDE, OUTSIDE, WIDTHS, type Brochure } from './brochure';
const W=841.89,H=595.276;
type Shape = {kind:'rect';x:number;y:number;w:number;h:number;color:string}|{kind:'circle';x:number;y:number;r:number;color:string}|{kind:'text';x:number;y:number;text:string;size:number;color:string;bold:boolean}|{kind:'image';x:number;y:number;w:number;h:number;src:string};
export type RenderedBrochure={svgs:string[];pdf:Uint8Array;warnings:string[]};
function escape(s:string){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function printable(s:string){return s.replace(/\r/g,'').replace(/[^\x20-\x7e\u00a0-\u00ff\u0152\u0153\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\n]/g,'');}
function color(hex:string){return rgb(parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255);}
async function crop(src:string,w:number,h:number,x=50,y=50,contain=false,light=false){
 const response=await fetch(src); if(!response.ok)throw new Error('Une photo ne peut pas être chargée. Rechargez la version ou remplacez-la.');
 const blob=await response.blob();const object=URL.createObjectURL(blob);
 try{const image=new Image();image.src=object;await image.decode();
 const scale=light?1.4:3.5;const canvas=document.createElement('canvas');canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Le navigateur ne peut pas préparer les images.');
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);
 const ratio=contain?Math.min(canvas.width/image.width,canvas.height/image.height):Math.max(canvas.width/image.width,canvas.height/image.height);
 const dw=image.width*ratio,dh=image.height*ratio;ctx.drawImage(image,(canvas.width-dw)*x/100,(canvas.height-dh)*y/100,dw,dh);
 return canvas.toDataURL('image/jpeg',light?0.7:0.94);
 }finally{URL.revokeObjectURL(object);}
}
export async function renderBrochure(b:Brochure,urls:Record<string,string>,light=false,bleed=false):Promise<RenderedBrochure>{
 const doc=await PDFDocument.create();
 const normal=await doc.embedFont(b.design.font==='serif'?StandardFonts.TimesRoman:StandardFonts.Helvetica);
 const bold=await doc.embedFont(b.design.font==='serif'?StandardFonts.TimesRomanBold:StandardFonts.HelveticaBold);
 const family=b.design.font==='serif'?'Times New Roman,serif':'Arial,sans-serif';
 const pages:Shape[][]=[[],[]],warnings:string[]=[];
 const d=b.design, ink=d.primary,paper=d.paper,accent=d.accent;
 const cache=new Map<string,string>();
 async function image(list:Shape[],key:string,x:number,y:number,w:number,h:number,posX=50,posY=50,contain=false){
 if(!key)return;const src=urls[key];if(!src)throw new Error('Photo manquante. Rechargez la brochure.');
 const id=JSON.stringify([key,w,h,posX,posY,contain]);let cropped=cache.get(id);
 if(!cropped){cropped=await crop(src,w,h,posX,posY,contain,light);cache.set(id,cropped);}
 list.push({kind:'image',x,y,w,h,src:cropped});
 }
 function rect(l:Shape[],x:number,y:number,w:number,h:number,c:string){l.push({kind:'rect',x,y,w,h,color:c});}
 function text(l:Shape[],s:string,x:number,y:number,w:number,size:number,c:string,isBold=false,maxHeight=500,panel=''){
 const font:PDFFont=isBold?bold:normal;let yy=y;const lineHeight=size*1.28;const value=printable(s);
 if(value!==s)warnings.push(`${panel} : certains caractères non pris en charge. Utilisez des lettres et signes typographiques usuels.`);
 for(const para of value.split('\n')){if(!para){yy+=lineHeight*.6;continue;}let line='';
 for(const word of para.split(/\s+/)){const next=line?line+' '+word:word;if(font.widthOfTextAtSize(next,size)>w&&line){emit(line);line=word;}else line=next;
 if(font.widthOfTextAtSize(word,size)>w)warnings.push(`${panel} : mot trop long « ${word} ».`);
 }if(line)emit(line);
 }
 function emit(s:string){if(yy-y+lineHeight>maxHeight){warnings.push(`${panel} : texte trop long. Raccourcissez-le ou réduisez sa taille.`);} l.push({kind:'text',x:d.align==='center'?x+(w-font.widthOfTextAtSize(s,size))/2:x,y:yy,text:s,size,color:c,bold:isBold});yy+=lineHeight;}
 return yy;
 }
 for(let side=0;side<2;side++){
 const list=pages[side]!;rect(list,0,0,W,H,paper);let offset=0;
 const order=side===0?OUTSIDE:INSIDE;
 for(let slot=0;slot<3;slot++){
 const idx=order[slot]!,p=b.panels[idx]!,width=WIDTHS[side]![slot]!,x=offset+24,cw=width-48;const name=`Volet ${idx+1}`;
 rect(list,offset,0,width,H,paper);
 if(idx===0){
 await image(list,p.image,offset,0,width,305,p.imageX,p.imageY);
 rect(list,offset,294,width,301,ink);list.push({kind:'circle',x:offset+width-8,y:310,r:49,color:accent});
 rect(list,x,321,145,52,paper);await image(list,d.logo,x+8,327,129,40,50,50,true);
 text(list,'SIGHT AFRICA / NUMÉRIQUE',x,393,cw,9,accent,true,20,name);
 text(list,p.title,x,419,cw,27, paper,true,115,name);
 text(list,p.body,x,529,cw,10,paper,false,43,name);
 }else if(idx===2){
 rect(list,offset,0,width,8,accent);await image(list,d.logo,x,35,170,55,50,50,true);
 text(list,'CONNECTONS NOS AMBITIONS',x,120,cw,8,accent,true,20,name);
 text(list,p.title,x,149,cw,25,ink,true,110,name);
 text(list,p.body,x,254,cw,d.size,ink,false,88,name);
 let yy=357;
 for(const [label,value] of [['WEB',b.contact.website],['EMAIL',b.contact.email],['TÉL.',b.contact.phone],['ADRESSE',b.contact.address],['SOCIAL',b.contact.social]])if(value){text(list,label!,x,yy,cw,7,ink,true,12,name);yy=text(list,value!,x,yy+13,cw,9,ink,false,40,name)+d.spacing;}
 if(yy>528)warnings.push('Contact : trop de coordonnées. Réduisez le contenu.');
 rect(list,x,537,cw,1,accent);text(list,b.contact.cta,x,552,cw,10,ink,true,29,name);
 }else{
 text(list,`SIGHT AFRICA / 0${idx+1}`,x,29,cw,8,ink,true,15,name);
 text(list,p.title,x,61,cw,23,ink,true,100,name);rect(list,x,159,34,3,accent);
 if(idx===1){text(list,p.body,x,182,cw,d.size,ink,false,205,name);await image(list,p.image,x,402,cw,137,p.imageX,p.imageY);text(list,'Equipping today, Inventing tomorrow',x,557,cw,9,ink,false,18,name);}
 if(idx===3){text(list,p.body,x,181,cw,9,ink,false,42,name);let yy=238;for(let i=0;i<b.services.length;i++){const s=b.services[i]!;list.push({kind:'circle',x:x+10,y:yy+10,r:10,color:ink});list.push({kind:'text',x:x+7,y:yy+6,text:String(i+1),size:8,color:paper,bold:true});text(list,s.title,x+31,yy,cw-31,11,ink,true,29,name);text(list,s.body,x+31,yy+29,cw-31,9,ink,false,30,name);yy+=d.spacing+42;}if(yy>583)warnings.push('Services : trop de contenu pour six volets.');}
 if(idx===4){let yy=183;const steps=p.body.split('\n').filter(Boolean);for(let i=0;i<steps.length;i++){text(list,`0${i+1}`,x,yy,28,16,accent,true,25,name);text(list,steps[i]!,x+38,yy,cw-38,d.size,ink,false,34,name);yy+=d.spacing+28;}if(yy>450)warnings.push('Approche : réduisez le nombre ou la longueur des étapes.');await image(list,p.image,x,463,cw,95,p.imageX,p.imageY);}
 if(idx===5){await image(list,p.image,x,181,cw,140,p.imageX,p.imageY);text(list,p.body,x,343,cw,d.size,ink,false,173,name);rect(list,x,532,cw,45,ink);text(list,b.contact.cta,x+12,544,cw-24,10,paper,true,28,name);}
 }
 if(idx!==0)text(list,`${idx+1} / SIGHT AFRICA`,x,580,cw,6,ink,false,10,name);
 offset+=width;
 }
 }
 const margin=bleed?8.504:0;const svgs:string[]=[];
 for(const list of pages){
 const page=doc.addPage([W+margin*2,H+margin*2]);if(bleed){page.setTrimBox(margin,margin,W,H);page.setBleedBox(0,0,W+margin*2,H+margin*2);page.drawRectangle({x:0,y:0,width:W+margin*2,height:H+margin*2,color:color(paper)});}
 const parts:string[]=[];
 for(const s of list){
 if(s.kind==='rect'){page.drawRectangle({x:s.x+margin,y:H-s.y-s.h+margin,width:s.w,height:s.h,color:color(s.color)});parts.push(`<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="${s.color}"/>`);}
 if(s.kind==='circle'){page.drawCircle({x:s.x+margin,y:H-s.y+margin,size:s.r,color:color(s.color)});parts.push(`<circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="${s.color}"/>`);}
 if(s.kind==='text'){page.drawText(s.text,{x:s.x+margin,y:H-s.y-s.size+margin,size:s.size,font:s.bold?bold:normal,color:color(s.color)});parts.push(`<text x="${s.x}" y="${s.y+s.size}" fill="${s.color}" font-size="${s.size}" font-family="${family}" font-weight="${s.bold?700:400}">${escape(s.text)}</text>`);}
 if(s.kind==='image'){const embedded=await doc.embedJpg(s.src);page.drawImage(embedded,{x:s.x+margin,y:H-s.y-s.h+margin,width:s.w,height:s.h});parts.push(`<image x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" href="${s.src}"/>`);}
 }
 svgs.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${svgs.length===0?'Recto extérieur':'Verso intérieur'}">${parts.join('')}</svg>`);
 }
 doc.setTitle('SIGHT AFRICA — Brochure');doc.setAuthor('SIGHT AFRICA');
 return {svgs,pdf:await doc.save(),warnings:[...new Set(warnings)]};
}
