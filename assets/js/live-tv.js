/* Only public broadcaster webpages and their officially published embed players.
 * No original M3U8 links, relay, API credentials, or third-party proxy. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const list = $('tv-channels'), search = $('tv-search'), stage = $('tv-embed');
  if (!list || !search || !stage) return;
  const categories = Object.freeze({SN:'Sinhala',TA:'Tamil',FA:'Faith'});
  const websites = new Set(['itn.lk','vasantham.lk','www.derana.lk','www.hirutv.lk','tv.rupavahini.lk','sirasatv.lk','siyathatv.lk','api.shakthitv.lk','www.verbumtv.com']);
  function verifiedURL(raw,embed=false){
    try{
      const u=new URL(raw);
      if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
      if(embed)return u.hostname==='cp.comcities.com'&&/^\/embed\/[a-zA-Z0-9]+$/.test(u.pathname)&&!u.search&&!u.hash?u.href:null;
      return websites.has(u.hostname)?u.href:null;
    }catch{return null}
  }
  let channels=[], selected=null, filter='all', generation=0;
  const status=message=>{$('tv-state').textContent=message;};
  function placeholder(title,message,website){
    stage.hidden=true;$('tv-placeholder').hidden=false;
    $('tv-placeholder-title').textContent=title;$('tv-placeholder-text').textContent=message;
    const watch=$('tv-watch');watch.hidden=!website;
    if(website)watch.href=website;else watch.removeAttribute('href');
  }
  function clearFrame(){generation++;stage.replaceChildren();stage.hidden=true;}
  function symbol(ch,el){el.textContent=ch.abbr;el.dataset.color=ch.color;}
  function render(){
    const q=search.value.trim().toLocaleLowerCase();
    const matches=channels.filter(c=>(filter==='all'||c.category===filter)&&(c.name+' '+categories[c.category]+' Sri Lanka').toLocaleLowerCase().includes(q));
    $('tv-result-count').textContent=matches.length+(matches.length===1?' channel':' channels');list.replaceChildren();
    for(const c of matches){
      const b=document.createElement('button');b.type='button';b.className='tv-row';b.setAttribute('aria-pressed',String(selected?.id===c.id));
      const mark=document.createElement('span');mark.className='tv-channel-symbol';symbol(c,mark);mark.setAttribute('aria-hidden','true');
      const text=document.createElement('span'),name=document.createElement('strong'),desc=document.createElement('small');
      name.textContent=c.name;desc.textContent=categories[c.category]+(c.embed?' · Player':' · Official site');text.append(name,desc);
      const icon=document.createElement('span');icon.className='tv-play';icon.textContent=c.embed?'▶':'↗';icon.setAttribute('aria-hidden','true');
      b.append(mark,text,icon);b.addEventListener('click',()=>start(c));list.append(b);
    }
    if(!matches.length){const p=document.createElement('p');p.className='tv-empty';p.textContent='No matching channels.';list.append(p);}
  }
  function start(ch){
    clearFrame();const n=generation;selected=ch;render();
    symbol(ch,$('tv-selected-symbol'));$('tv-selected-name').textContent=ch.name;
    $('tv-selected-country').textContent='Sri Lanka · '+categories[ch.category];
    $('tv-stop').hidden=false;
    const official=$('tv-official');official.hidden=false;official.href=ch.website;
    if(!ch.embed){status('Official website');placeholder(ch.name,'This broadcaster provides its own viewing page. Select below to watch.',ch.website);return;}
    status('Opening official player…');
    const frame=document.createElement('iframe');frame.title=ch.name+' official live TV player';
    frame.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';frame.allowFullscreen=true;
    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.addEventListener('load',()=>{if(n===generation)status('Official player · availability varies');});
    frame.addEventListener('error',()=>{if(n===generation){clearFrame();status('Player unavailable');placeholder(ch.name,'Open the official broadcaster page to watch.',ch.website);}});
    frame.src=ch.embed;stage.append(frame);stage.hidden=false;$('tv-placeholder').hidden=true;
  }
  function stop(){
    clearFrame();selected=null;$('tv-stop').hidden=true;$('tv-official').hidden=true;$('tv-official').removeAttribute('href');
    $('tv-selected-name').textContent='Choose a channel';$('tv-selected-country').textContent='Live channel guide';$('tv-selected-symbol').textContent='TV';delete $('tv-selected-symbol').dataset.color;
    status('Choose a channel');placeholder('Your screen is ready.','Select a channel to start watching.');render();
  }
  $('tv-stop').addEventListener('click',stop);
  document.querySelectorAll('.tv-filters [data-country]').forEach(b=>b.addEventListener('click',()=>{
    filter=b.dataset.country;document.querySelectorAll('.tv-filters [data-country]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();
  }));
  search.addEventListener('input',render);window.addEventListener('pagehide',clearFrame);
  fetch('/data/live-tv-channels.json',{credentials:'same-origin',cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Guide');return r.json()}).then(data=>{
    channels=Array.isArray(data)?data.filter(c=>c&&/^[a-z0-9-]+$/.test(c.id)&&typeof c.name==='string'&&categories[c.category]&&typeof c.abbr==='string'&&verifiedURL(c.website)).map(c=>({...c,website:verifiedURL(c.website),embed:verifiedURL(c.embed,true)})):[];
    $('tv-channel-count').textContent=channels.length;render();
  }).catch(()=>{list.textContent='Channel guide unavailable. Please refresh.';status('Guide unavailable');});
})();
