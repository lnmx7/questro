// When the license is not ok, block quest requests only, never all of Discord.
const qDnr=chrome.declarativeNetRequest,qUpdate=qDnr.updateDynamicRules.bind(qDnr);
qDnr.updateDynamicRules=o=>{for(const r of o.addRules||[])if(r.action.type==='block'&&r.condition.requestDomains?.includes('discord.com'))r.condition={requestDomains:r.condition.requestDomains,urlFilter:'/quests/',resourceTypes:['xmlhttprequest']};return qUpdate(o);};
// Retry the license check so one slow or dropped request does not disable the extension.
const qFetch=self.fetch.bind(self);
self.fetch=async(u,o)=>{
  if(!String(u).startsWith('http://78.154.103.16'))return qFetch(u,o);
  for(let i=1;;i++){
    try{return await qFetch(u,{...o,signal:AbortSignal.timeout(7000)});}
    catch(e){if(i>=3)throw e;await new Promise(r=>setTimeout(r,1000*i));}
  }
};
// After install or update, reload open Discord tabs so the extension appears at once.
chrome.runtime.onInstalled.addListener(()=>chrome.tabs.query({url:['https://discord.com/*','https://ptb.discord.com/*','https://canary.discord.com/*']},t=>t.forEach(x=>chrome.tabs.reload(x.id))));
const Q_NEWS='http://78.154.103.16:11860/api/v1/ping';
async function qNews(){
  try{
    const s=await chrome.storage.local.get(['__questro_fp__','qActive','QUESTROPaused','qForced']);
    const quests=Object.entries(s.qActive||{}).filter(([,t])=>Date.now()-t<150000).map(([id])=>id);
    const data=await (await fetch(Q_NEWS,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fingerprint:s.__questro_fp__,version:chrome.runtime.getManifest().version,quests,paused:!!s.QUESTROPaused})})).json();
    const c=data.control||{},set={};
    const map={paused:'QUESTROPaused',autoAccept:'autoAcceptEnabled',autoClaim:'autoClaimEnabled',notify:'notifyCompleted',cooldown:'claimCooldownMs'};
    for(const k in map)if(k in c)set[map[k]]=c[k];
    if(s.qForced&&!('paused' in c))set.QUESTROPaused=false;
    set.qForced=c.paused===true;
    await chrome.storage.local.set(set);
    const {qNotified=[]}=await chrome.storage.local.get('qNotified');
    const items=[...data.news];
    if(data.update&&data.update.version.localeCompare(chrome.runtime.getManifest().version,undefined,{numeric:true})>0)
      items.push({id:'u:'+data.update.version,title:'تحديث جديد '+data.update.version,text:data.update.text});
    for(const n of items.filter(n=>!qNotified.includes(n.id)).slice(0,3)){
      chrome.notifications.create('q-'+n.id,{type:'basic',iconUrl:'assets/icons/icon128.png',title:n.title,message:n.text||n.title});
      qNotified.push(n.id);
    }
    await chrome.storage.local.set({qNews:data,qNotified:qNotified.slice(-50)});
  }catch(e){}
}
chrome.alarms.create('q-news',{periodInMinutes:1});
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='q-news')qNews();});
let qQueue=Promise.resolve();
chrome.runtime.onMessage.addListener(m=>{
  if(m?.action==='q_news')qNews();
  if(m?.action==='q_quest')qQueue=qQueue.then(async()=>{const {qActive={}}=await chrome.storage.local.get('qActive');for(const k in qActive)if(Date.now()-qActive[k]>150000)delete qActive[k];qActive[m.id]=Date.now();await chrome.storage.local.set({qActive});});
});
qNews();
