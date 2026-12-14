// All experiments run on demand, in this tab. No telemetry or external connections.
// Leave more headroom when a browser reports a small memory budget.
const piMemory=typeof navigator==='undefined'?0:(navigator.deviceMemory||0);
const maxPiDigits=piMemory&&piMemory<=2?1000000:piMemory&&piMemory<=4?5000000:10000000;
const piLimitLabel=maxPiDigits.toLocaleString('en-US');
const experiments=[
 {id:'cluster',name:'Cluster simulator',icon:'net',short:'Split a workload across devices',desc:'Try assigning equal shares of a job to identical workers. This model assumes perfect parallelism and one coordination cost per extra worker.',run:clusterLab},
 {id:'pi',name:'π calculator',icon:'pi',short:'Calculate up to '+piLimitLabel+' decimal places',desc:'Calculate π on this device using the Chudnovsky algorithm. Browse the digits here or download the full result.',run:piLab},
 {id:'cpu',name:'CPU benchmark',icon:'cpu',short:'Time a single JavaScript worker',desc:'Run a short, single-worker prime count. This measures the browser on this device. Power settings and background activity can affect the result.',run:cpuLab},
 {id:'nexus',name:'Inside NEXUS',icon:'layers',short:'Explore a home server diagram',desc:'Select a component to see its role. This is a simplified illustration of how shared storage works on a local network.',run:nexusLab},
 {id:'base',name:'Number converter',icon:'code',short:'Translate between binary, decimal and hex',desc:'Enter an unsigned integer in any field. The other two update as you type. Values can be up to 64 bits long.',run:baseLab}
];
// Scale from a short trial using this same worker, including decimal conversion.
// The exponent is a heuristic for large products. Report estimates, never deadlines.
function piSuggestion(ms,limit){
  const estimate=100000*Math.pow(5000/Math.max(ms,1),1/1.3);
  const step=estimate>=1000000?100000:estimate>=100000?10000:1000;
  return Math.min(limit,Math.max(1000,Math.floor(estimate/step)*step));
}
function piLab(box){
  const fmt=n=>n.toLocaleString('en-US');
  const duration=ms=>ms<1000?Math.max(.1,ms).toFixed(1)+' ms':(ms/1000).toFixed(2)+' s';
  const local=s=>box.querySelector(s),pageSize=1000;
  box.classList.add('pi-lab');
  box.innerHTML=`
    <form>
      <div class="pi-label"><label for="digits">Decimal places</label><span id="pi-limit">1 – ${fmt(maxPiDigits)}</span></div>
      <input id="digits" type="number" min="1" max="${maxPiDigits}" value="100000" step="1" inputmode="numeric" required aria-describedby="pi-limit">
      <div class="pi-options" role="group" aria-label="Choose a precision">
        ${[10000,100000,1000000,maxPiDigits].filter((n,i,a)=>a.indexOf(n)===i).map(n=>'<button type="button" data-n="'+n+'">'+fmt(n)+'</button>').join('')}
      </div>
      <div class="pi-adapt">
        <button type="button" id="tune">${icon('cpu')} Auto-size</button>
        <span id="advice">Run a short speed test to choose about 5 seconds of work for this device.</span>
      </div>
      <div class="buttons">
        <button class="btn primary" type="submit">Calculate π</button>
        <button class="btn" type="button" id="stop" hidden>Stop</button>
        <a class="btn" hidden>Download TXT</a>
      </div>
    </form>
    <div id="pi-meter" hidden>
      <progress max="100" value="0" aria-label="Calculation progress"></progress>
      <div><span id="pi-stage"></span><span id="pi-elapsed"></span></div>
    </div>
    <output id="timing" aria-live="polite"></output>
    <section id="pi-result" aria-label="Digits of pi" hidden>
      <div class="pi-label"><span id="pi-range"></span><span id="pi-total"></span></div>
      <form id="pi-pager">
        <button type="button" id="prev">Previous</button>
        <label for="pi-page">Page</label>
        <input id="pi-page" type="number" value="1" step="1" min="1" inputmode="numeric" required>
        <button type="submit">Go</button>
        <button type="button" id="next">Next</button>
      </form>
      <pre></pre>
    </section>`;
  renderIcons(box);
  const form=local('form'),input=local('#digits'),main=local('.primary'),save=local('a');
  const tune=local('#tune'),advice=local('#advice'),timing=local('#timing'),stop=local('#stop');
  const meter=local('#pi-meter'),progress=local('progress'),stage=local('#pi-stage'),elapsed=local('#pi-elapsed');
  const result=local('#pi-result'),pager=local('#pi-pager'),number=local('#pi-page'),pre=local('pre');
  const presets=box.querySelectorAll('[data-n]');
  let worker=null,clock=null,download=null,file=null,page=1,count=0,trial=0,request=0;
  const defaultAdvice=advice.textContent;

  function resetResult(){
    request++;
    if(download)URL.revokeObjectURL(download);
    file=download=null;
    save.removeAttribute('href');save.hidden=result.hidden=true;
    pre.textContent=timing.textContent='';
  }
  function update(){
    resetResult();
    const n=input.valueAsNumber;
    presets.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.n===n)));
    advice.textContent=trial&&input.validity.valid
      ?'Estimated time '+duration(trial*Math.pow(n/100000,1.3))+' based on your speed test. Actual times can vary.'
      :n>=1000000?'Large runs may take a minute or more. Use Auto-size for a shorter run.':defaultAdvice;
  }
  function busy(active){
    for(const control of [main,tune,input,...presets])control.disabled=active;
    stop.hidden=meter.hidden=!active;
    if(!active){
      worker?.terminate();worker=null;
      clearInterval(clock);clock=null;
    }
  }
  function cancel(){
    busy(false);resetResult();
  }
  function fail(){
    cancel();
    timing.textContent='Could not complete the calculation. Try a smaller number or a browser that allows web workers.';
  }
  async function view(index){
    const pages=Math.ceil(count/pageSize);
    if(!file||!Number.isInteger(index)||index<1||index>pages)return;
    const id=++request,start=(index-1)*pageSize,end=Math.min(count,start+pageSize);
    page=index;number.value=index;number.max=pages;
    pager.hidden=pages===1;
    local('#prev').disabled=index===1;
    local('#next').disabled=index===pages;
    local('#pi-total').textContent=pages===1?'':'Page '+fmt(index)+' of '+fmt(pages);
    local('#pi-range').textContent=count===1?'First decimal place':'Places '+fmt(start+1)+'–'+fmt(end);
    try{
      const part=await file.slice(start===0?0:start+2,end+2).text();
      if(id===request)pre.textContent=part;
    }catch{
      if(id===request)pre.textContent='Use Download TXT to read the full result.';
    }
  }
  function launch(benchmark){
    const digits=benchmark?100000:input.valueAsNumber;
    if(worker||!Number.isSafeInteger(digits)||digits<1||digits>maxPiDigits)return;
    resetResult();busy(true);progress.value=0;
    const start=performance.now();
    stage.textContent=benchmark?'Testing 100,000 places…':'Starting…';
    elapsed.textContent='0.0 s';
    clock=setInterval(()=>elapsed.textContent=((performance.now()-start)/1000).toFixed(1)+' s',150);
    try{
      const job=new Worker('./field/pi-worker.js?v=1');worker=job;
      job.onerror=()=>{if(worker===job)fail()};
      job.onmessage=({data})=>{
        if(worker!==job)return;
        if(data.failed){fail();return}
        if(data.label){
          progress.value=data.progress;
          stage.textContent=(benchmark?'Testing speed · ': '')+data.label;
          return;
        }
        busy(false);
        if(benchmark){
          trial=Math.max(data.ms,1);
          input.value=piSuggestion(trial,maxPiDigits);
          update();
          timing.textContent='Suggested '+fmt(+input.value)+' places. The 100,000-place test took '+duration(trial)+'.';
          main.focus({preventScroll:true});
          return;
        }
        file=data.file;
        if(!file||file.size!==digits+2){fail();return}
        count=digits;
        download=URL.createObjectURL(file);
        save.href=download;save.download='pi-'+digits+'.txt';save.hidden=false;
        timing.textContent=fmt(digits)+(digits===1?' decimal place':' decimal places')+' · '+duration(data.ms);
        result.hidden=false;
        view(1);
      };
      job.postMessage({digits,benchmark});
    }catch{fail()}
  }
  presets.forEach(b=>b.onclick=()=>{input.value=b.dataset.n;update()});
  input.oninput=update;
  tune.onclick=()=>launch(true);
  stop.onclick=()=>{cancel();timing.textContent='Stopped.';main.focus({preventScroll:true})};
  form.onsubmit=e=>{e.preventDefault();launch(false)};
  pager.onsubmit=e=>{e.preventDefault();view(number.valueAsNumber)};
  local('#prev').onclick=()=>view(page-1);
  local('#next').onclick=()=>view(page+1);
  update();
  return cancel;
}
function estimate(workers,work,cost){
  const compute=work/workers,overhead=cost*(workers-1),total=compute+overhead;
  return {compute,overhead,total,speedup:work/total};
}
function clusterLab(box){
  const inputs=[['Workers',1,12,1,3,''],['Single worker time',100,5000,50,900,' ms'],['Cost per added worker',0,500,5,80,' ms']];
  box.innerHTML=inputs.map(([name,min,max,step,value])=>'<label>'+name+'<strong></strong><input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>').join('')+
    '<div class="bars"><div>One worker <span></span></div><div>Cluster <span></span></div></div><output></output>';
  const render=()=>{
    const [count,work,cost]=[...box.querySelectorAll('input')].map((input,i)=>{
      input.parentNode.querySelector('strong').textContent=input.value+inputs[i][5];return Number(input.value);
    });
    const {compute,overhead,total,speedup}=estimate(count,work,cost);
    const [one,all]=box.querySelectorAll('.bars span');
    const max=Math.max(work,total);
    one.style.width=work*100/max+'%';all.style.width=total*100/max+'%';
    const share=100*compute/total;
    all.style.background='linear-gradient(90deg,var(--ice) '+share+'%,var(--lav) '+share+'%)';
    box.querySelector('output').textContent=speedup.toFixed(2)+'× speedup · '+total.toFixed(1)+' ms total\n'+compute.toFixed(1)+' ms computing + '+overhead+' ms coordinating';
  };
  box.oninput=render;render();
}
function countPrimes(limit){
  const marked=new Uint8Array(limit);
  let count=0;
  for(let i=2;i<limit;i++){
    if(marked[i])continue;
    count++;
    for(let j=i*i;j<limit;j+=i)marked[j]=1;
  }
  return count;
}
function cpuLab(box){
  let worker;
  box.innerHTML='<p>Count primes below 1,000,000 with the sieve of Eratosthenes. After a warm-up, the worker repeats the calculation for about half a second.</p><button class="btn primary">Run benchmark</button><output></output>';
  const btn=box.querySelector('button'),out=box.querySelector('output');
  function finish(msg){
    worker?.terminate();worker=null;btn.disabled=false;btn.textContent='Run again';out.textContent=msg;
  }
  btn.onclick=()=>{
    btn.disabled=true;btn.textContent='Running…';out.textContent='';
    const url=URL.createObjectURL(new Blob([countPrimes.toString(),`
      const expected=countPrimes(1000000);
      const start=performance.now();let n=0,count=0;
      do{count=countPrimes(1000000);n++}while(performance.now()-start<500&&n<1000);
      postMessage({n,ms:performance.now()-start,count,expected});
    `],{type:'text/javascript'}));
    try{
      worker=new Worker(url);
      worker.onmessage=({data:{n,ms,count,expected}})=>{
        finish(count===78498&&count===expected?(ms/n).toFixed(2)+' ms per run · '+n+' runs in '+Math.round(ms)+' ms\nVerified 78,498 primes per run.':'The result did not pass the prime count check.');
      };
      worker.onerror=()=>finish('This browser blocked the worker. Try another browser.');
    }catch{finish('This browser cannot start a worker.')}
    finally{URL.revokeObjectURL(url)}
  };
  return ()=>worker?.terminate();
}
function nexusLab(box){
  const nodes=[
    ['code','Client','A device asks for a file by name. The device can close it after reading without keeping a second permanent copy.'],
    ['net','Local network','The local network carries the request to the home server and returns the response. This diagram uses no real device addresses.'],
    ['cpu','Server','The laptop runs the file service. It checks the request against sharing permissions and asks its file system for the data.'],
    ['layers','Storage','The storage device holds the file. Shared folders keep everyday files separate from experiments and application settings.']
  ];
  box.innerHTML='<div class="nodes">'+nodes.map(([ic,name])=>'<button>'+icon(ic)+name+'</button>').join('')+'</div><output></output>';
  renderIcons(box);
  const buttons=box.querySelectorAll('button');
  buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    box.querySelector('output').textContent=nodes[i][2];
  });buttons[0].click();
}
function convertValue(v,base){
  if(!v)return '';
  if(!({2:/^[01]+$/,10:/^\d+$/,16:/^[0-9a-f]+$/i})[base].test(v)||v.length>64)return null;
  const n=BigInt(({2:'0b',10:'',16:'0x'})[base]+v);
  return n<2n**64n?n:null;
}
function baseLab(box){
  const fields=[['Decimal',10],['Binary',2],['Hexadecimal',16]];
  box.innerHTML=fields.map(([label,base])=>'<label>'+label+'<input spellcheck="false" autocomplete="off" value="'+(255).toString(base).toUpperCase()+'"></label>').join('')+'<output></output>';
  const inputs=box.querySelectorAll('input');
  inputs.forEach((el,i)=>el.oninput=()=>{
    const n=convertValue(el.value.trim(),fields[i][1]);
    inputs.forEach((input,j)=>{
      input.setAttribute('aria-invalid',String(j===i&&n===null));
      if(i!==j)input.value=typeof n==='bigint'?n.toString(fields[j][1]).toUpperCase():'';
    });
    box.querySelector('output').textContent=n===null?'Use valid '+fields[i][0].toLowerCase()+' digits and a value below 2⁶⁴.':'';
  });
}
