export const norm=s=>String(s??'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[’']/g,'').replace(/\s+/g,' ').trim();
const other=/\b(kdvk?|gvk|kvk|otv|aathuk|aatushk|iyuk|6183|3065|193|5520|4760|2577|katma deger vergisi kanunu|gelir vergisi kanunu|kurumlar vergisi kanunu|amme alacaklarinin tahsil usulu)\b/;
const id=r=>norm(r.article);
function searchScoped(q,rows){
 let text=norm(q);const empty=(reason,missing=[])=>({rows:[],reason,missing});
 if(!text)return empty('empty');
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

const names=[
 ['VUK',/\b(?:vuk|vergi usul kanunu)\b/g],
 ['GVK',/\b(?:gvk|gelir vergisi kanunu)\b/g],
 ['KVK',/\b(?:kvk|kurumlar vergisi kanunu)\b/g],
 ['KDVK',/\b(?:kdvk?|katma deger vergisi kanunu)\b/g],
 ['6183',/\b(?:aatushk|aathuk|atuhk|amme alacaklarinin tahsil usulu hakkinda kanun)\b/g]
];
const nums={'213':'VUK','193':'GVK','5520':'KVK','3065':'KDVK','6183':'6183'};
export function search(q,rows,preferred='VUK'){
 let s=norm(q);const reject=(reason,law=null)=>({rows:[],reason,missing:[],law});
 if(/\b(?:otv|iyuk|damga vergisi kanunu|harclar kanunu)\b/.test(s)||/^(?:4760|2577|488|492)(?:\s|$)/.test(s))return reject('unsupported-law');
 const matches=names.filter(([,p])=>{p.lastIndex=0;return p.test(s)});
 const explicit=[...s.matchAll(/\b(\d{3,4})\s+sayili(?:\s+kanun)?\b/g)];
 if(explicit.some(m=>!nums[m[1]]))return reject('unsupported-law');
 const laws=new Set([...matches.map(x=>x[0]),...explicit.map(m=>nums[m[1]])]);
 if(laws.size>1)return reject('multiple-laws');
 let law=[...laws][0]||preferred||'VUK';
 if(laws.size){for(const [,p] of matches)s=s.replace(p,' ');s=s.replace(/\b\d{3,4}\s+sayili(?:\s+kanun)?\b/g,' ').trim();}
 else {const n=s.match(/^(213|193|5520|3065|6183)(?:\s+(?=(?:madde\s+|mukerrer\s+|ek\s+|gecici\s+)?\d)|$)/);if(n&&(n[1]==='6183'||s!==n[1])){law=nums[n[1]];s=s.slice(n[0].length).trim();laws.add(law);}}
 const data=rows.filter(r=>r.law===law);
 if(!data.length)return reject('unsupported-law',law);
 if(!s&&laws.size)return {rows:data,reason:'law',missing:[],law};
 const r=searchScoped(s,data);return {...r,law};
}
export const lookup=(q,rows,preferred)=>search(q,rows,preferred).rows;
