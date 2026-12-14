// Chudnovsky series. The product tree combines exact rational partial sums.
function calculatePi(n,report=()=>{}){
  if (!Number.isSafeInteger(n)||n<1||n>10000000) throw new RangeError('Invalid precision');
  const precision=n+32, terms=Math.ceil(precision/14)+1;
  let checkpoint=0;
  function split(lo,hi){
    if(hi-lo===1){
      if(!lo)return [1n,1n,13591409n];
      const k=BigInt(lo);
      const p=(6n*k-5n)*(2n*k-1n)*(6n*k-1n),q=k*k*k*10939058860032000n;
      const sum=p*(13591409n+545140134n*k);
      if(lo>=checkpoint){
        report('Summing the series',Math.floor(lo/terms*54));
        checkpoint=lo+Math.ceil(terms/54);
      }
      return [p,q,lo%2?-sum:sum];
    }
    const mid=(lo+hi)>>1;
    const [p,q,t]=split(lo,mid),[a,b,c]=split(mid,hi);
    return [p*a,q*b,t*b+p*c];
  }
  // Recursively double precision, starting Newton's method just above the root.
  function root(d){
    if(d<=5)return BigInt(Math.floor(Math.sqrt(10005)*10**d));
    const half=Math.ceil(d/2)+1;
    const x=(root(half)+1n)*10n**BigInt(d-half);
    const target=10005n*10n**BigInt(2*d);
    const y=(x+target/x)>>1n;
    return y*y>target?y-1n:y;
  }
  const [,q,t]=split(0,terms);
  report('Computing the square root',57);
  const scale=root(precision);
  report('Dividing at full precision',73);
  const value=(426880n*scale*q)/t;
  report('Formatting digits',92);
  const text=value.toString();
  return text[0]+'.'+text.slice(1,n+1);
}

self.onmessage=({data:{digits,benchmark}})=>{
  try{
    const start=performance.now();
    const result=calculatePi(digits,(label,progress)=>self.postMessage({label,progress}));
    const ms=performance.now()-start;
    if(result.length!==digits+2||!result.startsWith('3.141592653589793238462643383279'.slice(0,digits+2)))throw Error();
    if(benchmark){ self.postMessage({ms,benchmark:true});return }
    self.postMessage({label:'Preparing download',progress:98});
    const file=new Blob([result],{type:'text/plain;charset=utf-8'});
    self.postMessage({ms,file});
  }catch{
    self.postMessage({failed:true});
  }
};
