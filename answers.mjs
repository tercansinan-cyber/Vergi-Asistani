import {norm,search} from './engine.mjs';
const clean=s=>norm(s).replace(/[.,;:!?]/g,' ').replace(/\s+/g,' ').trim();
const tidy=s=>clean(s).replace(/\s+(?:nedir|nelerdir|açıkla|acikla)$/,'').trim();
const key=(law,article)=>law+':'+norm(article);
export function verifySources(rows,laws){
 const registry=new Map(laws.map(l=>[l.law,l]));
 return rows.filter(r=>{const l=registry.get(r.law);if(!l||l.number!==r.lawNumber||r.kind!=='summary'||r.source!==l.url||!r.summary||!r.article)return false;try{const u=new URL(r.source);return u.protocol==='https:'&&u.hostname==='www.mevzuat.gov.tr'&&!u.username&&!u.password;}catch{return false;}});
}
export function answer(question,rows,laws,topics,preferred='VUK'){
 const q=clean(question),safe=verifySources(rows,laws),byId=new Map(safe.map(r=>[key(r.law,r.article),r]));
 const stop=(reason,sources=[],missing=[])=>({status:'limited',reason,sources,missing,note:''});
 if(!q)return stop('empty');
 if(/\b\d{10,11}\b|[^\s@]+@[^\s@]+\.[^\s@]+/.test(q)||/\b\d{10,11}\b|[^\s@]+@[^\s@]+\.[^\s@]+/.test(String(question)))return stop('privacy');
 if(/\b(?:oran|orani|oranlari|hesapla|hesaplama|tutar|tutari|202[0-9]|202[0-9]de|ozelge|tebligi|tebligine|emsal|mahkeme karari|ceza tutari|istisna sartlari)\b/.test(q))return stop('needs-review');
 const selected=search(question,safe,preferred);
 // Match only curated, bounded questions, not unrestricted natural-language claims.
 const topic=topics.find(t=>{const stripped=q.replace(/^(?:vuk|gvk|kvk|kdvk?|6183)\s+/,'');const explicit=q.match(/^(vuk|gvk|kvk|kdvk?|6183)\s+/);const law=explicit?(explicit[1]==='kdv'?'KDVK':explicit[1].toUpperCase()):null;
 return (!law||law===t.law)&&[t.question,...t.aliases].some(a=>tidy(a)===tidy(stripped));});
 if(topic){const refs=topic.refs.map(x=>byId.get(key(topic.law,x))),missing=topic.refs.filter((_,i)=>!refs[i]);if(missing.length)return stop('missing',[],missing);return {status:'guided',reason:'curated',sources:refs,missing:[],note:topic.note};}
 if(selected.reason==='exact'&&selected.rows.length&&!selected.missing.length)return {status:'reference',reason:'exact',sources:selected.rows,missing:[],note:''};
 return stop(selected.reason==='partial'?'missing':selected.reason,selected.rows||[],selected.missing||[]);
}