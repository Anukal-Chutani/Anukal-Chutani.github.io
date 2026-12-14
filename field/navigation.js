const home=$('#home'),detail=$('#detail'),nav=$('#nav'),mainTitle=document.title;
const featured=projects.slice(0,3);
const artwork={
  connect:'<g transform="translate(315 294)"><g class="sweep"><path d="M0 0L-20 -108A110 110 0 0 1 76 -80Z" fill="#8df5ff" opacity=".2"/><path d="M0 0L76 -80" stroke="#affbff" stroke-width="2"/></g><circle r="63" class="ping" fill="none" stroke="#c6eaff" stroke-width="3"/></g>',
  cluster:'<g class="pulse" fill="none" stroke="#beffff" stroke-width="4" stroke-linecap="round"><path d="M330 155L218 201M330 155L441 201M215 259L330 318 443 259M145 240L0 309M519 237L662 309"/></g>',
  nexus:[0,70,140].map((y,i)=>'<path class="led" style="animation-delay:-'+i*.64+'s" d="M387 '+(192+y)+'v30" stroke="#92f6fe" stroke-width="4"/>').join('')
};
const cover=p=>'<div class="art">'+'<img class="cover" alt="" width="660" height="346" src="./field/'+p.id+'.svg"><svg viewBox="0 0 660 346" aria-hidden="true">'+artwork[p.id]+'</svg></div>';
const badge=p=>'<span class="status" data-color="'+(p.tone||'purple')+'">'+p.status+'</span>';
const row=(url,body)=>'<a class="row" href="#'+url+'">'+body+icon('right')+'</a>';
const backLink=(url,label)=>'<a class="lite" href="#'+url+'">'+icon('left')+label+'</a>';
$('#featured').innerHTML=featured.map(p=>
  '<a class="card" href="#project/'+p.id+'">'+cover(p)+'<div class="card-txt">'+badge(p)+
  '<div class="card-title"><h3>'+p.name+'</h3>'+icon('out')+'</div><p>'+p.desc+'</p></div></a>').join('');
$('#experiments').innerHTML=experiments.map(e=>row('lab/'+e.id,icon(e.icon)+'<div>'+e.name+'<small>'+e.short+'</small></div>')).join('');
$('#posts').innerHTML=posts.map(p=>row('post/'+p.id,'<div><span class="mini">'+p.tag+'</span>'+p.name+'</div>')).join('');
renderIcons();
function encoderFigure(){
  const passed=80,unsupported=48,failed=0;
  return '<figure class="journal-figure">'+
    '<figcaption>Encoder results · One block per test</figcaption>'+
    '<div class="test-grid" aria-hidden="true">'+
      '<i></i>'.repeat(passed)+'<i class="unsupported"></i>'.repeat(unsupported)+
    '</div><div class="readings"><span><b>'+passed+'</b>Passed</span>'+
      '<span><b>'+unsupported+'</b>Unsupported</span><span><b>'+failed+'</b>Failed</span></div></figure>';
}
function playbackFigure(){
  return '<figure class="journal-figure" id="playback">'+
    '<figcaption>Playback speed · 1,800 frames at 8K'+
      '<span role="group" aria-label="Compare playback speeds">'+
      [1,0.5,0.25].map(speed=>'<button type="button" value="'+speed+'" aria-pressed="'+(speed===1)+'">'+speed+'×</button>').join('')+
      '</span></figcaption><div class="frame-strip" aria-hidden="true"></div>'+
    '<div class="readings" aria-live="polite" aria-atomic="true"></div></figure>';
}
function bindPlayback(figure){
  const controls=figure.querySelectorAll('button');
  function show(rate){
    const fps=120*rate;
    controls.forEach(b=>b.setAttribute('aria-pressed',Number(b.value)===rate));
    figure.style.setProperty('--rate',rate);
    figure.querySelector('.readings').innerHTML='<span><b>'+fps+' fps</b>Frame rate</span>'+
      '<span><b>'+(1000/fps).toFixed(2)+' ms</b>Per frame</span>'+
      '<span><b>'+(1800/fps)+' s</b>Duration</span>';
  }
  controls.forEach(b=>b.onclick=()=>show(Number(b.value)));
  show(1);
}
function chart(id){
  if(id==='benchmark')return encoderFigure();
  if(id==='8k')return playbackFigure();
  const series={
    phones:[['Phone A',8392],['Phone B',9592],' primes'],
    digits:[['Calculation',18.66],['Verification',40.96],' s']
  }[id];
  if(!series)return '';
  const total=series[0][1]+series[1][1];
  return '<div class="chart"><div aria-hidden="true" class="compare"><div style="width:'+series[0][1]*100/total+'%"></div></div>'+series.slice(0,2).map(([label,v])=>'<div><span>'+label+'</span><strong>'+v.toLocaleString('en-US')+series[2]+'</strong></div>').join('')+'</div>';
}
function article(p,kind){
  const lab=kind==='lab',project=kind==='project';
  const meta=project?p.category:lab?'Interactive lab':p.tag+' · Journal';
  const back=project?backLink('archive','All projects'):lab?backLink('lab','All experiments'):backLink('journal','Journal');
  const content=lab?'<div class="play"></div>':p.notes.map(([heading,copy])=>'<h2>'+heading+'</h2><p>'+copy+'</p>').join('');
  const actions=(p.links||[]).map(([label,url],i)=>'<a class="btn '+(i?'':'primary')+'" href="'+url+'">'+label+icon(url.startsWith('#')?'right':'out')+'</a>').join('');
  return back+'<article class="article"><div class="meta">'+meta+'</div><h1>'+p.name+'</h1>'+
    (project?badge(p):'')+'<p class="lead">'+(p.lead||p.desc)+'</p>'+
    (featured.includes(p)?cover(p):kind==='post'?chart(p.id):'')+content+(actions?'<div class="buttons">'+actions+'</div>':'')+'</article>';
}
function markActive(id){
  nav.querySelectorAll('a').forEach(a=>{
    if(a.hash==='#'+id)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
function track(){
  if(home.hidden)return;
  const section=['about','journal','research','lab','projects'].find(id=>$('#'+id)?.getBoundingClientRect().top<Math.min(innerHeight*.32,195));
  markActive(innerHeight+scrollY>=document.documentElement.scrollHeight-3?(location.hash==='#journal'?'journal':'about'):(section||'home'));
}
function setMenu(open){
  nav.classList.toggle('open',open);
  $('.menu').setAttribute('aria-expanded',String(open));
}
$('.menu').onclick=()=>setMenu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('.menu'))setMenu(false)});
let clean;
function navigate(){
  clean?.(); clean=null;
  setMenu(false);
  const hash=location.hash.slice(1)||'home';
  const [kind,id]=hash.split('/');
  const list=kind==='project'?projects:kind==='post'?posts:kind==='lab'?experiments:[];
  const entry=list.find(p=>p.id===id);
  const wasHome=!home.hidden;
  if(entry||hash==='archive'){
    home.hidden=true;detail.hidden=false;
    markActive(kind==='lab'?'lab':kind==='post'?'journal':'projects');
    document.title=(entry?.name||'All projects')+' · EX.IGNOTO';
    detail.innerHTML=entry?article(entry,kind):backLink('projects','Selected projects')+'<h1>All projects</h1><div class="rows">'+projects.map(p=>row('project/'+p.id,badge(p)+'<div>'+p.name+'<small>'+p.desc+'</small></div>')).join('')+'</div>';
    renderIcons(detail);
    if(kind==='post'&&id==='8k')bindPlayback($('#playback'));
    if(kind==='lab')clean=entry.run($('.play'));
    window.scrollTo({top:0,behavior:'instant'});
    detail.focus({preventScroll:true});
    if(!document.body.classList.contains('paused'))detail.animate([{opacity:.2,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:270});
  }else{
    home.hidden=false;detail.hidden=true;detail.replaceChildren();document.title=mainTitle;
    const dest=['home','projects','lab','research','journal','about'].includes(hash)&&$('#'+hash)?hash:hash==='connect'?'about':'home';
    if(!wasHome||hash!==dest||location.hash&&scrollY===0)$('#'+dest).scrollIntoView({behavior:'instant'});
    track();
  }
}
addEventListener('hashchange',navigate);
addEventListener('scroll',track,{passive:true});
navigate();
const popup=$('#commands'),query=$('#query'),matches=$('#matches');
const entries=[
  ...[...nav.querySelectorAll('a')].map(a=>[a.hash,a.textContent,'Section']),
  ['#archive','All projects','Page'],
  ...experiments.map(x=>['#lab/'+x.id,x.name,'Lab']),
  ...projects.map(x=>['#project/'+x.id,x.name,'Project']),
  ...posts.map(x=>['#post/'+x.id,x.name,'Journal'])
];
function filter(){
  const q=query.value.toLowerCase().trim().replace(/^>\s*/,'').replace(/^pi\b/,'π');
  matches.innerHTML=entries.filter(([url,name,type])=>(url+' '+name+' '+type).toLowerCase().includes(q)).map(([url,name,type])=>'<a href="'+url+'">'+name+'<small>'+type+'</small></a>').join('')||'<p>No matches. Try “cluster” or “lab”.</p>';
  matches.scrollTop=0;
  matches.querySelector('a')?.classList.add('active');
}
function toggleCommands(){
  if(popup.open){popup.close();return}
  query.value='';filter();popup.showModal();query.focus();
}
$('.shortcut').onclick=toggleCommands;
$('#close').onclick=()=>popup.close();
query.oninput=filter;
popup.onclick=e=>{if(e.target.closest('a')||e.target===popup)popup.close()};
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();toggleCommands();return}
  if(e.key==='Escape')setMenu(false);
  if(!popup.open||e.target!==query)return;
  const current=matches.querySelector('a.active');
  if(e.key==='Enter'){e.preventDefault();current?.click()}
  if(!current||!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  const next=e.key==='ArrowUp'?current.previousElementSibling||matches.lastElementChild:current.nextElementSibling||matches.firstElementChild;
  current.classList.remove('active');next.classList.add('active');next.scrollIntoView({block:'nearest'});
});
const fine=matchMedia('(pointer:fine)');
document.querySelectorAll('.card').forEach(card=>{
  card.addEventListener('pointermove',e=>{
    if(document.body.classList.contains('paused')||!fine.matches)return;
    const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    card.style.setProperty('--mx',x*100+'%');card.style.setProperty('--my',y*100+'%');
    card.style.transform='perspective(840px) rotateX('+(2.5-y*5)+'deg) rotateY('+(x*6-3)+'deg) translateY(-5px)';
  });
  card.addEventListener('pointerleave',()=>card.style.transform='');
});
const observer=new IntersectionObserver(items=>items.forEach(({target,isIntersecting})=>{
  if(!isIntersecting)return;
  observer.unobserve(target);
  if(!document.body.classList.contains('paused'))target.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'translateY(0)'}],{duration:520,easing:'ease-out'});
}),{threshold:.04});
document.querySelectorAll('.card,.split,.now').forEach(element=>observer.observe(element));
