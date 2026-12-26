export const norm=s=>String(s??'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
export function lookup(q,rows){
 const text=norm(q).trim();if(!text)return [];
 if(/\b(kdv|gvk|kvk|aathuk|6183|3065|193|5520)\b/.test(text))return [];
 const exact=text.match(/^(?:(?:vuk|213(?: sayili)?)\s*)?(?:madde\s*)?(\d+)(?:\s*[-–]\s*(\d+))?(?:\s*\.?\s*(?:inci|nci|uncu|madde))?$/);
 if(exact){const a=+exact[1],b=+(exact[2]||a);return rows.filter(r=>+r.article>=a&&+r.article<=b);}
 const mentioned=[...text.matchAll(/\b(?:vuk|madde)\s*(\d+)\b/g)].map(x=>x[1]);if(mentioned.length)return rows.filter(r=>mentioned.includes(r.article));
 const ignore=new Set(['vuk','vergi','nedir','ne','ve','ile','arasindaki','fark','nasil','bir','acikla','madde','ilgili','mi','midir','nelerdir']);
 const tokens=text.match(/[a-z0-9]+/g)?.filter(w=>w.length>=3&&!ignore.has(w))||[];
 if(!tokens.length)return [];
 return rows.map(r=>({r,score:tokens.reduce((s,w)=>s+(norm(r.title).includes(w)?5:norm(r.keywords).includes(w)?3:0),0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).map(x=>x.r).slice(0,8);
}