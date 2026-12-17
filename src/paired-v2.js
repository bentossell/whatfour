// Mapfold v2. Immutable English scene profile; standalone, no remote lookups.
function MapfoldV2(fallback, table, encoded) {
  'use strict';
  const [D,A,V,O]=table.roles;
  const [dm,am,vm,om]=table.roles.map(list=>new Map(list.map((w,i)=>[w,i])));
  const vocabulary=new Set(table.roles.flat());
  if(vocabulary.size!==3981)throw Error('Wrong Mapfold vocabulary');
  const flags=k=>new Set(table[k]);
  const d0=flags('detailsV0'),a0=flags('actorsV0'),v0=flags('verbsV0'),d1=flags('detailsV1'),v1=flags('verbsV1'),o1=flags('objectsV1');
  const H=334,W=267,M=7200000,N=11520000;
  const R=y=>Math.floor((1000*y-49)/3),C=x=>Math.floor((800*x+41)/3);
  const Y=r=>Math.floor((3*r+51)/1000),X=c=>Math.floor((3*c-39)/800);
  const mod=(x,m)=>(x%m+m)%m;
  // Find the last non-greater item; handles repeated prefixes (empty rows).
  function floorIndex(a,x,lo=0,hi=a.length){
    while(lo<hi){const m=(lo+hi)>>>1;if(a[m]<=x)lo=m+1;else hi=m}
    return lo-1;
  }
  // Rows with identical restrictions share their list of allowed partners.
  function palette(left,right,group,ok){
    const offsets=new Uint32Array(left.length+1),rows=[],cache=new Map();
    for(let i=0;i<left.length;i++){
      const key=group(left[i]);
      if(!cache.has(key)){
        const indices=[],inverse=new Int16Array(right.length).fill(-1);
        for(let j=0;j<right.length;j++)if(ok(left[i],right[j])){
          inverse[j]=indices.length;indices.push(j);
        }
        cache.set(key,{indices:Uint16Array.from(indices),inverse});
      }
      const row=cache.get(key);rows.push(row);offsets[i+1]=offsets[i]+row.indices.length;
    }
    return {
      size:offsets[left.length],
      index(i,j){const k=rows[i].inverse[j];return k<0?-1:offsets[i]+k},
      text(n){const i=floorIndex(offsets,n);return left[i]+'.'+right[rows[i].indices[n-offsets[i]]]}
    };
  }
  const mask=(d,a)=>Number(d0.has(d)&&a0.has(a))+2*Number(d1.has(d));
  const panes=[0,1,2,3].map(k=>{
    const subject=palette(D,A,d=>Number(d0.has(d))+2*Number(d1.has(d)),(d,a)=>mask(d,a)===k);
    const predicate=palette(V,O,v=>table.action[v]+':'+Number(v0.has(v))+Number(v1.has(v)),
      (v,o)=>table.pairs[table.target[o]].includes(table.action[v])&&
      !((k&1)&&v0.has(v))&&!((k&2)&&v1.has(v)&&o1.has(o)));
    return {k,subject,predicate,rows:Math.floor(subject.size/H)*H,width:Math.floor(predicate.size/W)*W};
  }).sort((a,b)=>b.width-a.width||a.k-b.k);
  const byMask=[];let S=0;
  for(const p of panes){byMask[p.k]=p;p.start=S;S+=p.rows;p.end=S}
  const pane=s=>panes.find(p=>p.end>s);
  const width=s=>pane(s).width;
  function height(t){for(const p of panes)if(p.width<=t)return p.start;return S}
  // Round-robin over lanes. At each capacity boundary the shortest lanes
  // drop out, always from the end. Count rounds without expanding 6.6m slots.
  const rounds=[];let firstSlot=0,firstTile=0;
  for(let i=panes.length-1;i>=0;i--){
    const lanes=panes[i].end/H,stopSlot=panes[i].width/W;
    const stopTile=firstTile+lanes*(stopSlot-firstSlot);
    rounds.push({firstSlot,firstTile,stopSlot,stopTile,lanes});
    firstSlot=stopSlot;firstTile=stopTile;
  }
  function unpack(text){
    const data=atob(text.trim());let bit=0;
    function next(){if(bit>=25208044)throw Error('Truncated tile data');const i=bit++;return (data.charCodeAt(i>>3)>>(7-i%8))&1}
    function gamma(){let n=0,x=1;while(!next())if(++n>16)throw Error('Bad run');while(n--)x=x*2+next();return x}
    const runBase=new Uint32Array(21601),tileBase=new Uint32Array(21601);
    const starts=new Uint16Array(2633731),prefix=new Uint16Array(2633731);
    let run=0,tiles=0;
    for(let y=0;y<21600;y++){
      const n=gamma()-1;let x=0,count=0;
      for(let j=0;j<n;j++){
        x+=gamma()-1;const len=gamma();if(x+len>43200)throw Error('Invalid tile run');
        starts[run]=x;prefix[run++]=count;count+=len;x+=len;
      }
      runBase[y+1]=run;tiles+=count;tileBase[y+1]=tiles;
    }
    if(data.length!==3151006||bit!==25208044||tiles!==6600000||run!==starts.length)throw Error('Wrong Mapfold tile index');
    return {runBase,tileBase,starts,prefix};
  }
  const {runBase,tileBase,starts,prefix}=unpack(encoded);
  function pair(r,c){
    const y=Y(r),x=X(c);if(y<0||y>=21600||x<0||x>=43200)return null;
    const lo=runBase[y],hi=runBase[y+1],i=floorIndex(starts,x,lo,hi);
    if(i<lo)return null;
    const tile=tileBase[y]+prefix[i]+x-starts[i];
    if(tile>=(i+1<hi?tileBase[y]+prefix[i+1]:tileBase[y+1]))return null;
    const q=rounds.find(b=>tile<b.stopTile),j=tile-q.firstTile;
    return [(j%q.lanes)*H+r-R(y),(q.firstSlot+Math.floor(j/q.lanes))*W+c-C(x)];
  }
  function cell(s,t){
    const lane=Math.floor(s/H),slot=Math.floor(t/W),q=rounds.find(b=>slot<b.stopSlot);
    if(!q||lane>=q.lanes)return null;
    const tile=q.firstTile+(slot-q.firstSlot)*q.lanes+lane;
    if(tile>=6600000)return null;
    const y=floorIndex(tileBase,tile),j=tile-tileBase[y],i=floorIndex(prefix,j,runBase[y],runBase[y+1]);
    const x=starts[i]+j-prefix[i],r=R(y)+s%H,c=C(x)+t%W;
    if(r<0||r>=M||c<0||c>=N||Y(r)!==y||X(c)!==x)return null;
    return [r,c];
  }
  function words(s,t){
    t=(t+967*s)%width(s);s=(s+2137*t)%height(t);t=(t+397*s)%width(s);
    s=(s+1019*t)%height(t);t=(t+811*s)%width(s);
    const p=pane(s);return p.subject.text(s-p.start)+'.'+p.predicate.text(t);
  }
  const alphabet='23456789CFGHJMPQRVWX';
  function plus(r,c){
    let code=alphabet[(r%5)*4+c%4];r=Math.floor(r/5);c=Math.floor(c/4);
    for(let i=0;i<5;i++){
      code=alphabet[r%20]+alphabet[c%20]+code;r=Math.floor(r/20);c=Math.floor(c/20);
    }
    return code.slice(0,8)+'+'+code.slice(8);
  }
  function result(row,col,text){
    const south=row/40000-90,west=col/32000-180;
    return {row,col,south,west,north:south+1/40000,east:west+1/32000,
      lat:south+0.5/40000,lng:west+0.5/32000,plus:plus(row,col),words:text,version:'v2'};
  }
  function scene(r,c){const pt=pair(r,c);return pt?result(r,c,words(pt[0],pt[1])):null}
  function encode(lat,lng){
    if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return null;
    const r=Math.min(M-1,Math.floor((Math.round(lat*1e9)+9e10)/25000));
    const c=Math.floor((Math.round(lng*1e9)+18e10)/31250)%N;
    return scene(r,c)||fallback.encode(lat,lng);
  }
  function fromPlus(code){
    if(!/^[23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{3}$/i.test(code))return null;
    const v=[...code.toUpperCase().replace('+','')].map(ch=>alphabet.indexOf(ch));let r=0,c=0;
    for(let i=0;i<10;i+=2){r=r*20+v[i];c=c*20+v[i+1]}
    r=r*5+Math.floor(v[10]/4);c=c*4+v[10]%4;
    return r>=M||c>=N?null:scene(r,c)||fallback.fromPlus(code);
  }
  function decode(text){
    if(typeof text!=='string'||!/^\s*[a-zA-Z]+(?:[.\s]+[a-zA-Z]+){3}\s*$/.test(text))return null;
    const tokens=text.trim().toLowerCase().split(/[.\s]+/),[d,a,v,o]=tokens;
    if(!(dm.has(d)&&am.has(a)&&vm.has(v)&&om.has(o)))return fallback.decode(text);
    const p=byMask[mask(d,a)],i=p.subject.index(dm.get(d),am.get(a));
    let s=i+p.start,t=p.predicate.index(vm.get(v),om.get(o));
    if(i<0||i>=p.rows||t<0||t>=p.width)return null;
    t=mod(t-811*s,width(s));s=mod(s-1019*t,height(t));t=mod(t-397*s,width(s));
    s=mod(s-2137*t,height(t));t=mod(t-967*s,width(s));
    const rc=cell(s,t);return rc?result(rc[0],rc[1],tokens.join('.')):null;
  }
  function checked(t){
    const m=t.match(/^v(2g?)\/([a-z]+(?:\.[a-z]+){3})\/([23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{3})$/i);
    if(!m)return null;
    const p=decode(m[2]);return p&&p.version==='v'+m[1].toLowerCase()&&p.plus===m[3].toUpperCase()?p:null;
  }
  return {encode,decode,fromPlus,checked,base:fallback,has:w=>vocabulary.has(w)||fallback.has(w)};
}
if(typeof module!=='undefined')module.exports=MapfoldV2;
