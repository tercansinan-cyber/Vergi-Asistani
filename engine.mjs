export const norm=s=>String(s??'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[’']/g,'').replace(/\s+/g,' ').trim();
const other=/\b(kdvk?|gvk|kvk|otv|aathuk|aatushk|iyuk|6183|3065|193|5520|4760|2577|katma deger vergisi kanunu|gelir vergisi kanunu|kurumlar vergisi kanunu|amme alacaklarinin tahsil usulu)\b/;
const id=r=>norm(r.article);
export function search(q,rows){
 let text=norm(q);const empty=(reason,missing=[])=>({rows:[],reason,missing});
 if(!text)return empty('empty');if(other.test(text))return empty('unsupported-law');
 text=text.replace(/\b(?:213\s*sayili\s*(?:vergi usul kanunu)?|vergi usul kanunu|vuk)\b/g,' ').trim();
 const range=text.match(/^(?:madde\s*)?(\d+)\s*[-–]\s*(\d+)(?:\s*madde(?:ler(?:i)?)?)?$/);
 if(range){const a=+range[1],b=+range[2];if(b<a||b-a>100)return empty('invalid-range');const requested=Array.from({length:b-a+1},(_,i)=>String(a+i));const missing=requested.filter(n=>!rows.some(r=>id(r)===n));return {rows:rows.filter(r=>requested.includes(id(r))),reason:missing.length?'partial':'exact',missing};}
 const s=text.replace(/\bmadde(?:si|sini|sinde|sinin|leri|lerini)?\b/g,' ').replace(/\b(\d+)\s*(?:inci|nci|uncu|uncu|nci|uncu)\b/g,'$1').replace(/\s+/g,' ').trim();
 const token='(?:mukerrer |ek |gecici )?\\d+(?:\\s*[/]\\s*[a-z0-9]+)?';
 const list=new RegExp('^'+token+'(?:[ ,]+(?:ve |ile )?'+token+')*$');
 let requested=[];
 if(list.test(s))requested=s.match(new RegExp(token,'g'))||[];
 else {const explicit=[...norm(q).matchAll(/\b(?:vuk\s+|madde\s+)((?:mukerrer |ek |gecici )?\d+(?:\s*\/\s*[a-z0-9]+)?)/g)].map(m=>m[1]);const reverse=[...norm(q).matchAll(/\b((?:mukerrer |ek |gecici )?\d+(?:\s*\/\s*[a-z0-9]+)?)\s*\.?\s*(?:inci|nci|uncu)?\s*madde(?:si|sini|sinde|sinin)?\b/g)].map(m=>m[1]);requested=[...explicit,...reverse];if(/\bmukerrer\b/.test(s)&&requested.length&&requested.every(n=>!n.startsWith('mukerrer')))return empty('ambiguous');}
 if(requested.length){requested=[...new Set(requested.map(x=>x.replace(/\s*\/\s*/g,'/')))];const missing=requested.filter(n=>!rows.some(r=>id(r)===n));return {rows:requested.flatMap(n=>rows.filter(r=>id(r)===n)),reason:missing.length?'partial':'exact',missing};}
 if(/\d/.test(s))return empty('ambiguous');
 const ignore=new Set(['vergi','nedir','ne','ve','ile','arasindaki','fark','nasil','bir','acikla','ilgili','mi','midir','nelerdir','hangi','kanun','hakkinda','durumda','olur','yapilir','kac']);
 const words=s.match(/[a-z]+/g)?.filter(w=>w.length>=3&&!ignore.has(w))||[];
 if(!words.length)return empty('empty');
 const ranked=rows.map(r=>{const title=norm(r.title),keys=norm(r.keywords);let matched=0,score=0;for(const w of new Set(words)){if(title.includes(w)){matched++;score+=5;}else if(keys.includes(w)){matched++;score+=3;}}return {r,score,matched};}).filter(x=>x.score>0&&x.matched>=Math.min(2,new Set(words).size)).sort((a,b)=>b.score-a.score);
 return ranked.length?{rows:ranked.slice(0,8).map(x=>x.r),reason:'topic',missing:[]}:empty('no-match');
}
export const lookup=(q,rows)=>search(q,rows).rows;