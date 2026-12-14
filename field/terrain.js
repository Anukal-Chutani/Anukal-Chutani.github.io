// Each elevation is sliced out of the same synthetic height field in both views.
(() => {
  const canvas=document.querySelector('#surface'), hero=document.querySelector('#hero');
  const ctx=canvas.getContext('2d'), mode=document.querySelector('#mode');
  if(!ctx) return;
  const {exp,sin,cos,min,max,round,hypot}=Math;
  const gauss=(x,y,a,b)=>exp(-((x/a)**2+(y/b)**2));
  function land(x,z){
    const u=x+.043*sin(7*z+3*x)+.012*sin(18*z-4*x)+.007*sin(23*x+26*z);
    const v=z+.057*cos(7*x-3*z)+.014*sin(18*x+6*z)+.006*sin(18*x-22*z);
    const t=.93*gauss(u+.015,v+.13+.48*u,.32,.36)
      +.53*gauss(u+.44,v+.025+.3*u,.31,.33)
      +.52*gauss(u-.59,v+.24-.22*u,.34,.43)
      +.36*gauss(u-.30,v-.52+.62*u,.4,.25)
      +.36*gauss(u+.7,v-.72-.35*u,.47,.27)
      +.25*gauss(u-.02,v+.05,1,.76);
    return t*(1+.029*cos(16*x+10*z)+.018*sin(19*z-6*x)+.009*sin(27*x+12*z));
  }
  const n=301,step=4/(n-1),field=new Float32Array(n*n);
  let peak=0,peakX,peakZ;
  for(let i=0;i<field.length;i++){
    let x=(i%n)*step-2,z=Math.floor(i/n)*step-2;
    field[i]=land(x,z);
    if(field[i]>peak){peak=field[i];peakX=x;peakZ=z}
  }
  // Edge indices let adjacent cells share their exact interpolated crossings.
  const levels=63, rings=Array.from({length:levels},()=>[]);
  for(let i=0;i<field.length-n;i++){
    if(i%n===n-1) continue;
    const a=field[i],b=field[i+1],c=field[i+1+n],d=field[i+n];
    const x=i%n*step-2,z=Math.floor(i/n)*step-2;
    const start=max(1,Math.floor(min(a,b,c,d)*levels/peak)+1);
    const end=min(levels-1,Math.floor(max(a,b,c,d)*levels/peak));
    for(let k=start;k<=end;k++){
      const h=k*peak/levels,pts=[];
      if((a<h)!=(b<h))pts.push([2*i,x+step*(h-a)/(b-a),z]);
      if((b<h)!=(c<h))pts.push([2*i+3,x+step,z+step*(h-b)/(c-b)]);
      if((d<h)!=(c<h))pts.push([2*(i+n),x+step*(h-d)/(c-d),z+step]);
      if((a<h)!=(d<h))pts.push([2*i+1,x,z+step*(h-a)/(d-a)]);
      if(pts.length===4&&((a<h)===((a+b+c+d)/4<h)))pts.push(pts.shift());
      for(let j=0;j<pts.length;j+=2)rings[k].push([pts[j],pts[j+1]]);
    }
  }
  const paths=rings.map(segments=>{
    const next=new Map(),loops=[];
    for(const [a,b] of segments){
      for(const [p,q] of [[a,b],[b,a]]){
        if(!next.has(p[0]))next.set(p[0],[]);
        next.get(p[0]).push(q);
      }
    }
    for(const key of next.keys()){
      const polygon=[]; let id=key;
      while(next.has(id)){
        const p=next.get(id).find(q=>next.has(q[0]))||next.get(id)[0];
        polygon.push(p); next.delete(id);id=p[0];
      }
      loops.push(polygon);
    }
    return loops;
  });
  let flat=false, scene=0, markX, markY;
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const mobile=w<=760, ratio=min(2,Math.max(devicePixelRatio,1.45));
    canvas.width=round(w*ratio);canvas.height=round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const X=w*(mobile?.55:.765),Y=h*(flat?.54:.71),sx=mobile?w*.64:w*.367;
    const sy=h*(flat?.79:.38),lift=flat?0:h*.48;
    const xAt=x=>X+x*sx,yAt=(z,k)=>Y+z*sy-k*lift;
    ctx.lineWidth=.9;ctx.strokeStyle='#c8b7ff50';
    for(let y=64;y<h;y+=128)for(let x=w-64;x>w*.38;x-=128){
      ctx.beginPath();ctx.moveTo(x-3,y);ctx.lineTo(x+3,y);ctx.moveTo(x,y-3);ctx.lineTo(x,y+3);ctx.stroke();
    }
    ctx.lineJoin='round';
    if(scene===1)return;
    for(let k=1;k<levels;k++){
      let t=k/levels;
      const gradient=ctx.createLinearGradient(X-.96*sx,0,X+.6*sx,0);
      gradient.addColorStop(0,'#6351aa');gradient.addColorStop(.25,'#9472ff');
      gradient.addColorStop(.5,'#c7a0ff');gradient.addColorStop(.65,'#a6acff');
      gradient.addColorStop(.84,'#79e4fa');gradient.addColorStop(1,'#678fea');
      ctx.beginPath();
      for(const loop of paths[k]){
        loop.forEach(([,x,z],i)=>{
          const px=xAt(x),py=yAt(z,t);
          if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
        });
        ctx.closePath();
      }
      ctx.fillStyle='rgb('+(10+21*t)+' '+(10+15*t)+' '+(21+42*t)+')';
      ctx.globalAlpha=min(1,k/9);
      ctx.fill('evenodd');
      ctx.lineWidth=(mobile?.76:1.07)*(k%5===0?1.46:1);
      ctx.globalAlpha=min(1,.16+t*1.35+(k%5===0?.17:0));
      ctx.strokeStyle=gradient;
      ctx.stroke();
    }
    ctx.globalAlpha=1;
    const px=xAt(peakX),py=yAt(peakZ,1);
    markX=px;markY=py;
    function mark(x,y,label,ht){
      ctx.lineWidth=1;ctx.strokeStyle='#cac5fa9c';ctx.setLineDash([3,4]);ctx.beginPath();
      ctx.moveTo(x,y);ctx.lineTo(x,y-ht);ctx.stroke();ctx.setLineDash([]);
      ctx.strokeStyle='#c7edff88';ctx.fillStyle='#ebfeff';ctx.shadowColor='#a8daff';ctx.shadowBlur=9;
      ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0;
      ctx.font='12px monospace';
      ctx.lineWidth=3;ctx.strokeStyle='#0b0918';ctx.strokeText(label,x+8,y-ht+6);
      ctx.fillStyle='#e0e0f6';ctx.fillText(label,x+8,y-ht+6);
    }
    mark(px,py,'2,846 m',mobile?19:min(56,py-15));
    if(!mobile&&!flat)mark(xAt(-.5),yAt(.16,land(-.5,.16)/peak),Math.round(2846*land(-.5,.16)/peak).toLocaleString('en-US')+' m',64);
    const fade=ctx.createLinearGradient(0,h*.67,0,h);
    fade.addColorStop(0,'#07070900');fade.addColorStop(1,'#070709ea');
    ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
  }
  mode.hidden=false;
  const spark=$('#spark'),pen=spark.getContext('2d'),wave=$('#wave'),scope=wave.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  let paused=reduce.matches,showHero=false,showLab=false,phase=0,pointerX=0,pointerY=0,dx=0,dy=0;
  let spin=0,grab=null,frequency=1,goal=1,last=0,raf=0;
  const tau=Math.PI*2;
  const stars=Array.from({length:130},(_,i)=>[.5+.5*sin(i*137.23),.5+.45*cos(i*76.061),.6+.55*cos(i*17)]);
  const dots=Array.from({length:1950},(_,i)=>{
    const y=(2*i+1)/1950-1,r=Math.sqrt(1-y*y);
    return [r*cos(i*2.399963),y,r*sin(i*2.399963)];
  });
  function orbit(w,h){
    const x=w*(w<=760?.5:.745),y=h*(w<=760?.43:.455),r=min(w*(w<=760?.28:.173),h*(w<=760?.31:.354));
    const rot=phase*.26+spin+dx*.7,tilt=.31+dy*.57;
    const c=cos(rot),s=sin(rot),a=cos(tilt),b=sin(tilt);
    const glow=pen.createRadialGradient(x,y,r*.28,x,y,r*1.33);
    glow.addColorStop(0,'#10142c');glow.addColorStop(.71,'#563eac66');glow.addColorStop(1,'#24176100');
    pen.fillStyle=glow;pen.fillRect(x-r*1.34,y-r*1.34,r*2.68,r*2.68);
    pen.lineWidth=1;
    for(let i=0;i<3;i++){
      const tilt=-.48+i*.19;
      pen.beginPath();pen.ellipse(x,y,r*(1.29+i*.08),r*(.26+i*.06),tilt,0,tau);
      pen.strokeStyle=['#ba9fff8f','#a6f2ff5c','#b8afff49'][i];pen.stroke();
      const u=cos(phase*(.6+i*.1)+2*i+spin)*r*(1.29+i*.08),v=sin(phase*(.6+i*.1)+2*i+spin)*r*(.26+i*.06);
      pen.beginPath();pen.arc(x+u*cos(tilt)-v*sin(tilt),y+u*sin(tilt)+v*cos(tilt),3.5,0,tau);
      pen.fillStyle='#abecff';pen.shadowColor='#7cbdff';pen.shadowBlur=12;pen.fill();pen.shadowBlur=0;
    }
    for(const [u,v,z] of dots){
      let px=u*c+z*s,pz=z*c-u*s,py=v*a-pz*b,depth=v*b+pz*a;
      const scale=r*(1+.035*sin(v*21+phase*1.8));
      const size=(1.3+depth*.83)*min(1,r/150);
      pen.fillStyle=px+.34*py>0?'#82f1ff':'#c0a6ff';pen.globalAlpha=depth<0?.19:.65+.33*depth;
      pen.beginPath();pen.arc(x+px*scale,y+py*scale,size,0,tau);pen.fill();
    }
    pen.globalAlpha=1;
  }
  function animateScene(){
    const w=spark.clientWidth,h=spark.clientHeight;
    if(!w||!h)return;
    pen.clearRect(0,0,w,h);
    if(scene===1)orbit(w,h);
    else{
      const pulse=phase*.65%1;
      pen.lineWidth=1;pen.strokeStyle='rgba(151,232,255,'+(.84*(1-pulse))+')';
      pen.beginPath();pen.arc(markX,markY,6+pulse*26,0,tau);pen.stroke();
      const rise=paused?0:sin(phase*.84)*4;
      canvas.parentElement.style.transform='translate3d('+(dx*10)+'px,'+(dy*6+rise)+'px,0)';
    }
    pen.fillStyle='#ddd7ff';
    for(const [x,y,size] of stars){
      const pos=(y-phase*(.002+size*.006)+10000)%1;
      pen.globalAlpha=.39+.3*sin(x*120+phase*1.5);
      pen.beginPath();pen.arc(w*((w<=760?0:.42)+(w<=760?1:.58)*x)+dx*size*10,h*pos,size,0,tau);pen.fill();
    }
    pen.globalAlpha=1;
  }
  function signal(){
    const w=wave.clientWidth,h=wave.clientHeight;
    if(!w||!h)return;
    scope.clearRect(0,0,w,h);
    const color=scope.createLinearGradient(0,0,w,0);
    ['#9670ff00','#b8a0ff','#9caaff','#8aeaff','#87efff00'].forEach((c,i)=>color.addColorStop(i*.25,c));
    scope.strokeStyle=color;
    for(let j=0;j<21;j++){
      scope.beginPath();
      for(let x=0;x<=w;x+=2){
        const u=x/w,amp=h*.32*sin(Math.PI*u);
        const y=h*.5+amp*(sin(u*(10+frequency*2)+phase*1.4+j*.13)+.37*sin(u*21-phase+j*.24));
        scope.lineTo(x,y);
      }
      scope.globalAlpha=.28+.4*j/21;scope.stroke();
    }
  }
  function tick(time){
    raf=0;
    if(document.hidden||paused||!(showHero||showLab))return;
    if(time-last>=32){
      phase+=min(55,time-last)/1000;last=time;
      dx+=(pointerX-dx)*.12;dy+=(pointerY-dy)*.12;frequency+=(goal-frequency)*.07;
      if(showHero)animateScene();
      if(showLab)signal();
    }
    resume();
  }
  function resume(){if(!paused&&!raf&&(showHero||showLab)&&!document.hidden)raf=requestAnimationFrame(tick)}
  function updateMotion(){
    document.body.classList.toggle('paused',paused);
    const p=$('#pause');p.title=paused?'Play motion':'Pause motion';
    p.setAttribute('aria-label',p.title);p.innerHTML=icon(paused?'play':'pause');renderIcons(p);
    if(paused){pointerX=pointerY=dx=dy=0;animateScene();signal()}
    else resume();
  }
  function switchScene(id){
    scene=id;flat=id===2;
    mode.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.scene===id)));
    hero.classList.toggle('globe',scene===1);
    canvas.parentElement.style.transform='';
    draw();animateScene();
    if(!paused)canvas.parentElement.animate([{opacity:.25,scale:'.96'},{opacity:1,scale:'1'}],{duration:440,easing:'ease-out'});
  }
  mode.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>switchScene(+b.dataset.scene));
  $('#pause').onclick=()=>{paused=!paused;updateMotion()};
  reduce.onchange=()=>{paused=reduce.matches;updateMotion()};
  const fit=new ResizeObserver(entries=>{
    for(const {target} of entries){
      const ratio=min(2,devicePixelRatio);
      target.width=round(target.clientWidth*ratio);target.height=round(target.clientHeight*ratio);
      target.getContext('2d').setTransform(ratio,0,0,ratio,0,0);
      if(target===spark){draw();animateScene()}else signal();
    }
  });
  fit.observe(spark);fit.observe(wave);
  const visible=new IntersectionObserver(entries=>{
    entries.forEach(e=>{if(e.target===wave)showLab=e.isIntersecting;else showHero=e.isIntersecting});
    resume();
  });
  visible.observe(hero);visible.observe(wave);
  document.addEventListener('visibilitychange',resume);
  hero.addEventListener('pointerdown',e=>{
    if(e.target.closest('a,button,.intro'))return;
    grab={x:e.clientX,angle:spin};
    hero.setPointerCapture(e.pointerId);
  });
  hero.addEventListener('pointermove',e=>{
    if(grab&&scene===1){
      spin=grab.angle+(e.clientX-grab.x)*.016;
      if(paused)animateScene();
    }
    if(paused||e.pointerType==='touch')return;
    const bounds=hero.getBoundingClientRect();
    pointerX=e.clientX/bounds.width*2-1;
    pointerY=(e.clientY-bounds.y)/bounds.height*2-1;
  });
  hero.addEventListener('pointerup',e=>{
    if(grab&&scene!==1&&Math.abs(e.clientX-grab.x)>50)switchScene((scene+(e.clientX>grab.x?2:1))%3);
    grab=null;
  });
  hero.onpointercancel=()=>grab=null;
  hero.onpointerleave=()=>{pointerX=pointerY=0};
  const setGoal=e=>{const el=e.target.closest('.row');if(el)goal=1+[...el.parentElement.children].indexOf(el)};
  $('#experiments').onpointerover=setGoal;
  $('#experiments').onfocusin=setGoal;
  wave.onpointermove=e=>goal=1+6*e.offsetX/wave.clientWidth;
  updateMotion();
})();
