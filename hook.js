(()=>{
const see=u=>{const m=/\/quests\/(\d+)\/(heartbeat|video-progress)/.exec(String(u?.url||u));if(m)window.postMessage({qroQuest:m[1]},location.origin);};
const open=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(...a){see(a[1]);return open.apply(this,a);};
const f=window.fetch;window.fetch=function(...a){see(a[0]);return f.apply(this,a);};
})();
