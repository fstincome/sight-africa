import { z } from 'zod';
export const panelSchema = z.object({ title: z.string().min(1).max(90), body: z.string().max(650), image: z.string().max(300), imageX: z.number().min(0).max(100), imageY: z.number().min(0).max(100) });
export const brochureSchema = z.object({
  panels: z.array(panelSchema).length(6),
  services: z.array(z.object({ title: z.string().min(1).max(65), body: z.string().max(150) })).max(6),
  contact: z.object({ website: z.string().max(120), email: z.string().max(100), phone: z.string().max(60), address: z.string().max(140), social: z.string().max(160), cta: z.string().max(160) }),
  design: z.object({ primary: z.string().regex(/^#[0-9a-fA-F]{6}$/), accent: z.string().regex(/^#[0-9a-fA-F]{6}$/), paper: z.string().regex(/^#[0-9a-fA-F]{6}$/), font: z.enum(['sans','serif']), size: z.number().min(9).max(12), spacing: z.number().min(10).max(18), align: z.enum(['left','center']), logo: z.string().max(300) }),
});
export type Brochure = z.infer<typeof brochureSchema>;
export const PANEL_NAMES = ['Couverture', 'À propos', 'Contact', 'Services', 'Notre approche', 'Pourquoi SIGHT AFRICA'];
export const OUTSIDE = [1,2,0];
export const INSIDE = [3,4,5];
export const WIDTHS = [[275,283.445,283.445],[283.445,283.445,275]];
export const DEFAULT_BROCHURE: Brochure = {
 panels: [
 { title: 'Le numérique,\npensé pour\nvotre réalité.', body: 'Des solutions pertinentes pour les organisations du Burundi et de l’Afrique de l’Est.', image:'team', imageX:50,imageY:50 },
 { title: 'Une vision locale.\nUn horizon ouvert.', body:'SIGHT AFRICA développe un écosystème de solutions numériques au Burundi. Notre ambition : rapprocher les organisations des technologies qui répondent à leurs besoins.\n\nNous privilégions une écoute attentive, une conception adaptée au contexte et le renforcement des compétences locales.',image:'work',imageX:50,imageY:50 },
 { title: 'Construisons\nla suite, ensemble.', body:'Votre organisation évolue. Vos outils numériques peuvent évoluer avec elle. Parlons de vos besoins et des prochaines étapes.',image:'',imageX:50,imageY:50 },
 { title: 'Des solutions\nqui vous font avancer.', body:'Des domaines d’intervention à adapter à vos offres réellement disponibles.',image:'',imageX:50,imageY:50 },
 { title: 'De l’écoute\nà l’impact.', body:'Comprendre vos besoins\nAnalyser les enjeux techniques et fonctionnels\nConcevoir une solution adaptée\nMettre en œuvre et intégrer\nFormer et accompagner\nAméliorer dans la durée',image:'work',imageX:50,imageY:50 },
 { title: 'Le bon partenaire\npour votre évolution.', body:'Des solutions adaptées aux réalités africaines.\n\nUne approche pratique, orientée vers vos objectifs.\n\nUne attention portée aux besoins de votre organisation.\n\nUne ambition de qualité, d’innovation et de collaboration durable.',image:'team',imageX:50,imageY:50 },
 ],
 services:[{title:'Logiciels & développement web',body:'Des outils et plateformes conçus autour de vos usages.'},{title:'Transformation numérique',body:'Accompagner l’évolution de vos processus et de vos outils.'},{title:'Conseil & stratégie IT',body:'Clarifier les priorités et les choix technologiques.'},{title:'E-learning & formation',body:'Faciliter l’apprentissage et le développement des compétences.'},{title:'Données & systèmes d’information',body:'Structurer l’information pour mieux la rendre utile.'},{title:'Support & infrastructure',body:'Préparer un environnement numérique fiable et adapté.'}],
 contact:{website:'https://www.core.sightnetwork.org/',email:'',phone:'',address:'',social:'',cta:'Échangeons sur votre prochain projet.'},
 design:{primary:'#123D39',accent:'#D79B42',paper:'#F7F3EA',font:'sans',size:10,spacing:14,align:'left',logo:'logo'},
};
export function mediaKeys(b: Brochure) { return [...new Set([b.design.logo,...b.panels.map(p=>p.image)].filter(Boolean))]; }
export function validateMedia(b: Brochure) { return mediaKeys(b).every(k=>['logo','team','work'].includes(k)||/^uploads\/[a-f0-9-]+\.(png|jpg)$/.test(k)); }
