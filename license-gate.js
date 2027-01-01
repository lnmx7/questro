(()=>{
addEventListener('message',e=>{if(e.source===window&&/^\d{5,25}$/.test(e.data?.qroQuest))chrome.runtime.sendMessage({action:'q_quest',id:e.data.qroQuest},()=>chrome.runtime.lastError);});
const KEY='__questro_license_state__';
const DEF={maintenance:['🛠️','صيانة مؤقتة','نحسّن الإضافة ونرجع قريباً.'],killed:['⛔','الإضافة متوقفة','تم إيقافها من قبل المطور.'],banned:['🚫','تم الحظر','هذا الجهاز محظور.'],tampered:['⚠️','ملفات معدّلة','نزّل نسخة جديدة وثبّتها.'],offline:['📡','لا يوجد اتصال','تعذر التحقق من الترخيص.']};
let state,data={},seen=[];
const el=(tag,css,text)=>{const e=document.createElement(tag);e.style.cssText=css||'';if(text)e.textContent=text;return e;};
const newer=(a,b)=>a.localeCompare(b,undefined,{numeric:true})>0;
function card(icon,title,text,url,label,close){
  const c=el('div','pointer-events:auto;background:linear-gradient(160deg,#1e1b3a,#0d0e18);border:1px solid #7c3aed88;border-radius:20px;padding:20px;width:min(360px,90vw);text-align:center;box-shadow:0 12px 40px #000a');
  c.append(el('div','font-size:36px',icon),el('div','font-size:18px;font-weight:700;margin:6px',title),el('div','opacity:.85;white-space:pre-wrap',text));
  const row=el('div','display:flex;gap:8px;justify-content:center;margin-top:14px');
  const css='border:0;border-radius:12px;padding:10px 20px;color:#fff;font:600 14px sans-serif;text-decoration:none;';
  if(/^https?:\/\//i.test(url||'')){const a=el('a',css+'background:#7c3aed',label);a.href=url;a.target='_blank';a.rel='noopener';row.append(a);}
  const b=el('button',css+'background:#ffffff22','إغلاق');b.onclick=close;row.append(b);c.append(row);return c;
}
function draw(){
  if(!document.documentElement)return;
  document.getElementById('__questro_license_overlay__')?.remove();
  const box=el('div','position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;pointer-events:none;direction:rtl;color:#fff;font:14px sans-serif');
  box.id='__questro_license_overlay__';
  const dismiss=id=>()=>{seen.push(id);chrome.storage.local.set({qSeen:seen.slice(-50)});draw();};
  const s=state?.status,d=DEF[s],sid='s:'+s+':'+(state?.message||'');
  if(d&&!seen.includes(sid))box.append(card(d[0],d[1],state.message||d[2],(state.message||'').match(/https?:\/\/\S+/)?.[0],'تحديث الآن',dismiss(sid)));
  else return;
  document.documentElement.append(box);
}
function feed(){
  const host=document.querySelector('.qro-body')||document.querySelector('.qro-dev')?.parentElement;
  if(!host)return;
  const h=data.hub||{},u=data.update,items=[];
  if(state&&state.status!=='ok')items.push({title:DEF[state.status]?.[1]||'الإضافة متوقفة',text:state.message,url:(state.message||'').match(/https?:\/\/\S+/)?.[0]});
  if(u&&newer(u.version,chrome.runtime.getManifest().version))items.push({title:'🚀 تحديث جديد '+u.version,text:u.text,url:u.url});
  items.push(...(data.news||[]),...(h.items||[]));
  const key=JSON.stringify([h.banner,items]);
  let box=host.querySelector('[data-qfeed]');
  if(box?.dataset.qfeed===key)return;
  box?.remove();
  if(!items.length&&!h.banner)return;
  box=el('div','margin:8px 0;direction:rtl;color:#fff;max-height:220px;overflow:auto;flex-shrink:0');box.dataset.qfeed=key;
  box.append(el('div','font-weight:700',h.banner||'🆕 جديد التحديثات'));
  for(const m of items){
    const c=el('div','background:#ffffff12;border-radius:12px;padding:10px;margin-top:6px');
    c.append(el('div','font-weight:700',m.title));
    if(m.text)c.append(el('div','opacity:.8;white-space:pre-wrap',m.text));
    if(/^https?:\/\//i.test(m.url||'')){const a=el('a','color:#67e8f9','فتح ↗');a.href=m.url;a.target='_blank';a.rel='noopener';c.append(a);}
    box.append(c);
  }
  host.prepend(box);
}
function dev(){
  const v=data.hub?.dev,box=document.querySelector('.qro-dev');
  if(!v||!box)return;
  const key=JSON.stringify(v);
  if(box.dataset.qk===key&&box.querySelector('[data-qdev]'))return;
  box.dataset.qk=key;
  const c=el('div','text-align:center;width:100%');c.dataset.qdev=1;
  c.append(el('div','font-weight:700;font-size:16px',v.name),el('div','opacity:.8;margin:4px 0;white-space:pre-wrap',v.note));
  for(const l of v.links){if(!/^https?:\/\//i.test(l.url))continue;const a=el('a','display:inline-block;margin:4px;padding:6px 12px;border-radius:10px;background:#7c3aed55;color:#fff;text-decoration:none',l.label);a.href=l.url;a.target='_blank';a.rel='noopener';c.append(a);}
  box.replaceChildren(c);
}
let wait=false;
new MutationObserver(()=>{if(!wait){wait=true;setTimeout(()=>{wait=false;dev();feed();},500);}}).observe(document,{childList:true,subtree:true});
const load=()=>chrome.storage.local.get([KEY,'qNews','qSeen'],r=>{
  const next=r[KEY];
  if(next?.status==='ok'||(state&&next?.status!==state.status))r.qSeen=(r.qSeen||[]).filter(x=>!x.startsWith('s:'));
  state=next;data=r.qNews||{};seen=r.qSeen||[];chrome.storage.local.set({qSeen:seen});draw();feed();
});
chrome.storage.onChanged.addListener((c,area)=>{if(area==='local'&&(c[KEY]||c.qNews))load();});
document.addEventListener('DOMContentLoaded',load);load();
const ask=()=>{chrome.runtime.sendMessage({action:'q_news'},()=>chrome.runtime.lastError);chrome.runtime.sendMessage({__questro_recheck__:true},()=>chrome.runtime.lastError);};
ask();
addEventListener('online',ask);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state?.status!=='ok')ask();});
})();
