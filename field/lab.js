// All experiments run on demand, in this tab. No telemetry or external connections.
const maxPiDigits=10000;
const piLimitLabel=maxPiDigits.toLocaleString('en-US');
const experiments=[
 {id:'cluster',name:'Cluster simulator',icon:'net',short:'Split a workload across devices',desc:'Try assigning equal shares of a job to identical workers. This model assumes perfect parallelism and one coordination cost per extra worker.',run:clusterLab},
 {id:'pi',name:'π calculator',icon:'pi',short:'Calculate up to '+piLimitLabel+' decimal places',desc:'Compute π locally with integer arithmetic and Machin’s formula. The result is truncated to the requested number of decimal places.',run:piLab},
 {id:'cpu',name:'CPU benchmark',icon:'cpu',short:'Time a single JavaScript worker',desc:'Run a short, single-worker prime count. This measures the browser on this device. Power settings and background activity can affect the result.',run:cpuLab},
 {id:'nexus',name:'Inside NEXUS',icon:'layers',short:'Explore a home server diagram',desc:'Select a component to see its role. This is a simplified illustration of how shared storage works on a local network.',run:nexusLab},
 {id:'base',name:'Number converter',icon:'code',short:'Translate between binary, decimal and hex',desc:'Enter an unsigned integer in any field. The other two update as you type. Values can be up to 64 bits long.',run:baseLab}
];
function calculatePi(n){
  // Fixed point with 16 extra digits to absorb rounding of the intermediate series.
  const scale=10n**BigInt(n+16);
  function atan(inv){
    let value=0n,term=scale/inv;
    for(let k=1n;term!==0n;k+=2n){
      value+=term/k;
      term=-term/(inv*inv);
    }
    return value;
  }
  const digits=((16n*atan(5n)-4n*atan(239n))/10000000000000000n).toString();
  return digits[0]+'.'+digits.slice(1);
}
function piLab(box){
  box.innerHTML='<form><label>Decimal places <span aria-hidden="true">(1–'+piLimitLabel+')</span><input type="number" inputmode="numeric" id="digits" value="100" min="1" max="'+maxPiDigits+'" step="1" required aria-description="From 1 to '+piLimitLabel+'"></label><div class="buttons"><button class="btn primary">Calculate π</button><a class="btn" hidden>Download TXT</a></div></form><output id="timing"></output><pre class="digits"></pre>';
  const form=box.querySelector('form'),input=form.querySelector('input'),btn=form.querySelector('button');
  const save=form.querySelector('a'),timing=box.querySelector('output'),result=box.querySelector('pre');
  let worker=null,download=null;
  function clear(){
    worker?.terminate();worker=null;
    if(download)URL.revokeObjectURL(download);
    download=null;save.hidden=true;save.removeAttribute('href');
    result.textContent=timing.textContent='';
    btn.disabled=false;
  }
  input.oninput=clear;
  form.onsubmit=e=>{
    e.preventDefault();
    const n=input.valueAsNumber;
    if(!Number.isInteger(n)||n<1||n>maxPiDigits||btn.disabled)return;
    clear();btn.disabled=true;timing.textContent='Calculating…';
    function show(value,ms){
      worker?.terminate();worker=null;btn.disabled=false;
      timing.textContent=n.toLocaleString('en-US')+(n===1?' decimal place':' decimal places')+' · '+(ms<.1?'under 0.1':ms.toFixed(1))+' ms';
      result.textContent=value;
      download=URL.createObjectURL(new Blob([value],{type:'text/plain'}));
      save.href=download;save.download='pi-'+n+'.txt';save.hidden=false;
    }
    function local(){
      const start=performance.now(),value=calculatePi(n);
      show(value,performance.now()-start);
    }
    if(n<=1000||typeof Worker==='undefined'){local();return}
    const code=calculatePi.toString()+'\nonmessage=({data})=>{const t=performance.now(),value=calculatePi(data);postMessage([value,performance.now()-t])}';
    const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    try{
      worker=new Worker(url);
      worker.onmessage=({data})=>show(...data);
      worker.onerror=local;
      worker.postMessage(n);
    }catch{local()}
    finally{URL.revokeObjectURL(url)}
  };
  return clear;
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
