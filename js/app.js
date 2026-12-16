const $=document.getElementById("v");
let tab="home",oc=null,cold=false,rain=false,look=null,color="marinho",piece=null,mine={},db=null,col=null,assets=null,status="Conectando para salvar…";
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,x]of Object.entries(a)){if(n.startsWith("on"))e[n]=x;else if(x!=null&&x!==false)e.setAttribute(n,x===true?"":x)}e.append(...k.filter(x=>x!=null&&x!==false));return e};
// ---- previsão do tempo (Open-Meteo, sem chave) ----
const RAIN_AVOID=["sh_beige","sh_white","flip","p_beige","p_jeans","b_linen"];
const WX={mem:{},busy:{},manual:{}};
const wxCond=c=>c==null?"":c===0?"Céu limpo":c<=3?"Parcialmente nublado":c<=48?"Neblina":c<=57?"Garoa":c<=67?"Chuva":c<=77?"Neve":c<=82?"Pancadas de chuva":"Tempestade";
const wxRainy=d=>!!d&&((d.p||0)>=50||[51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(d.c));
const wxCold=d=>!!d&&(d.max<=21||d.min<=14);
const wxDay=d=>d?d.min+"–"+d.max+" °C · "+wxCond(d.c)+(d.p!=null?" · chuva "+d.p+"%":""):"";
const isoDay=(dt=new Date())=>dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0");
async function wxFetch(lat,lon){
  const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude="+lat+"&longitude="+lon+"&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto&forecast_days=10");
  if(!r.ok)throw new Error("http "+r.status);const j=await r.json(),o={};
  j.daily.time.forEach((t,i)=>o[t]={max:Math.round(j.daily.temperature_2m_max[i]),min:Math.round(j.daily.temperature_2m_min[i]),p:j.daily.precipitation_probability_max[i],c:j.daily.weather_code[i]});
  return o}
async function wxGeo(name){
  const r=await fetch("https://geocoding-api.open-meteo.com/v1/search?name="+encodeURIComponent(name)+"&count=1&language=pt");
  if(!r.ok)throw new Error("http "+r.status);const j=await r.json(),x=j.results&&j.results[0];
  return x?{name:x.name+(x.admin1&&x.admin1!==x.name?" · "+x.admin1:""),lat:x.latitude,lon:x.longitude}:null}
// busca (no máximo 1x por hora por lugar) e guarda para usar sem internet
async function wxLoad(key,lat,lon,force){
  const c=WX.mem[key]||(mine["wxc-"+key]&&(WX.mem[key]=mine["wxc-"+key]));
  if(c&&!force&&Date.now()-c.t<36e5)return c;
  if(WX.busy[key])return c;WX.busy[key]=1;
  try{const d=await wxFetch(lat,lon),v={t:Date.now(),d};WX.mem[key]=v;mine["wxc-"+key]=v;if(col)col.doc("wxc-"+key).set(v).catch(()=>{});return v}
  catch(e){return c}finally{WX.busy[key]=0}}
function wxApplyHome(){
  const v=WX.mem.home,d=v&&v.d[isoDay()];if(!d)return;
  if(!WX.manual.cold)cold=wxCold(d);if(!WX.manual.rain)rain=wxRainy(d);todayL=null}
async function wxRefreshHome(force){
  const p=mine["wx-place"];if(!p)return;
  const before=JSON.stringify([cold,rain,(WX.mem.home||{}).t]);
  await wxLoad("home",p.lat,p.lon,force);wxApplyHome();
  if(JSON.stringify([cold,rain,(WX.mem.home||{}).t])!==before&&tab==="home"&&!oc)render()}
async function wxSetPlace(pl){await save("wx-place",pl);delete WX.mem.home;delete mine["wxc-home"];WX.manual={};await wxRefreshHome(true);render()}
// ---- ajustes: perfil, tema e ocasiões ----
const PREF0={name:"Thiago",name2:"Letícia",theme:"auto",accent:"navy"};
const prefs=()=>({...PREF0,...(mine.prefs||{})});
const N1=()=>prefs().name||PREF0.name,N2=()=>prefs().name2||PREF0.name2;
const ACC={navy:["Azul-marinho","#1c2236","#eef0f6"],wine:["Bordô","#6e2433","#e8b4bf"],green:["Verde","#2f4a3a","#b5d3bd"],graphite:["Grafite","#2b2b2b","#e5e5e5"]};
function applyPrefs(){
  const p=prefs(),r=document.documentElement;
  if(p.theme==="auto")r.removeAttribute("data-theme");else r.setAttribute("data-theme",p.theme);
  const dark=p.theme==="dark"||(p.theme==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches),a=ACC[p.accent]||ACC.navy;
  r.style.setProperty("--accent",dark?a[2]:a[1]);r.style.setProperty("--on-accent",dark?"#12151d":"#f4efe7");
  const m=document.querySelector("meta[name=theme-color]");if(m)m.content=dark?"#12151d":"#f4efe7";
  try{localStorage.setItem("gr-theme",JSON.stringify({t:p.theme,a:p.accent}))}catch(e){}
}
try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",applyPrefs)}catch(e){}
const setPref=(k,v)=>{mine.prefs={...prefs(),[k]:v};applyPrefs();save("prefs",mine.prefs)};
const ocset=()=>({hide:[],names:{},subs:{},custom:[],...(mine.ocset||{})});
function applyOc(){
  const s=ocset();
  for(const k of Object.keys(OC0))delete OC0[k];Object.assign(OC0,OC_BASE);
  for(const k of Object.keys(LOOK))delete LOOK[k];Object.assign(LOOK,JSON.parse(JSON.stringify(LOOK_BASE)));
  for(const[k,n]of Object.entries(s.names))if(k in OC_BASE){OC0[k]=n;if(LOOK[k])LOOK[k][0]=n}
  for(const c of s.custom){OC0[c.k]=c.name;LOOK[c.k]=[c.name,c.sub||""]}
}
const OCV=()=>{const h=ocset().hide;return Object.entries(OC0).filter(([k])=>!h.includes(k))};
const saveOc=fn=>{const x=ocset();fn(x);mine.ocset=x;applyOc();save("ocset",x)};
const docs=p=>Object.entries(mine).filter(([k])=>k.startsWith(p));
const OFF=["t_rust"];
const hidden=id=>{const d=mine["hide-"+id];return d?d.h!==0:OFF.includes(id)};
let who="t",person=null,cf="all",favOpen=null;
// her looks: a dress, or top + bottom; shoes, bag and accessory join in once registered
function herOpts(){
  const pool=hers().filter(i=>i.oc.includes(oc)),of=c=>pool.filter(i=>i.cat===c),base=of("dress").concat(of("swim")).map(d=>[d]);
  for(const t of of("top"))for(const b of of("bottom"))if(match(t.color,b.color)>0.3)base.push([t,b]);
  opts=base.sort(()=>Math.random()-.5).slice(0,10).map(a=>{const ids=a.concat(["shoe","bag","acc"].map(c=>of(c).length&&pick(of(c))).filter(Boolean)).map(i=>i.id);return{key:ids.join(),ids,oc}});
  idx=0;look=opts[0]||null;
}
const added=w=>docs("item-").filter(([,d])=>(d.who||"t")===w).map(([k,d])=>({...d,id:k,oc:d.oc||[],src:blobURL[d.asset]||"",user:1}));
const withCol=i=>{const o=mine["color-"+i.id],p=mine["ocp-"+i.id];let r=i;if(o&&COL[o.c])r={...r,color:o.c};if(p&&Array.isArray(p.l))r={...r,oc:p.l};return r};
const all=()=>BASE.concat(added("t")).map(withCol);
const hers=()=>HER.concat(added("l")).map(withCol);
const items=()=>all().filter(i=>!hidden(i.id));
const tile=(i,click)=>el(click?"button":"div",{class:"tile"+(click?"":" card"),onclick:click},el("div",{class:"pic"},el("img",{src:i.src,alt:i.name,loading:"lazy"})),el("span",{},i.name));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const match=(a,b)=>a===b?(a==="preto"||a==="marinho"?0.4:0.2):(PAIR[a]||[]).includes(b)||(PAIR[b]||[]).includes(a)?1:0;

let todayL=null;
function todayLook(){if(todayL)return todayL;const s0=oc;oc="casual";try{todayL=build()}finally{oc=s0}return todayL}
let opts=[],idx=0;
function makeOpts(){
  const seen=new Map();look=null;
  for(let n=0;n<200&&seen.size<10;n++){const l=build();if(!l)break;if(!seen.has(l.key))seen.set(l.key,l);look=l}
  opts=[...seen.values()];
  if(CURATED[oc]){const have=new Set(items().map(i=>i.id)),cur=CURATED[oc].filter(l=>l.ids.split(" ").every(id=>have.has(id))).map(l=>({key:l.key,oc,ids:l.ids.split(" ")}));
    opts=cur.concat(opts.filter(l=>!cur.some(p=>p.key===l.key)))}
  idx=0;look=opts[0]||null;
}
function step(d){if(opts.length<2)return;idx=(idx+d+opts.length)%opts.length;look=opts[idx];render()}
let x0=null,y0=0;
addEventListener("touchstart",e=>{x0=e.target.closest(".look")?e.touches[0].clientX:null;y0=e.touches[0].clientY},{passive:true});
addEventListener("touchend",e=>{if(x0==null||!(tab==="home"&&oc||tab==="closet"&&piece))return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)step(dx<0?1:-1);x0=null},{passive:true});
function build(must){
  const pool=items().filter(i=>i.oc.includes(oc)&&(cold||!i.cold)&&!(rain&&RAIN_AVOID.includes(i.id)));
  const of=c=>must&&must.cat===c?[must]:pool.filter(i=>i.cat===c);
  const combos=[];
  for(const t of of("top"))for(const b of of("bottom")){const s=oc==="treino"?1:match(t.color,b.color);if(s>0.3)combos.push([t,b])}
  const shoes=of("shoe");
  if(!combos.length||!shoes.length)return null;
  let pair,key,n=0;do{pair=pick(combos);key=pair[0].id+pair[1].id}while(look&&look.key===key&&++n<20);
  const good=shoes.filter(s=>match(s.color,pair[1].color)>0);
  const out=[...pair,pick(good.length?good:shoes)];
  for(const c of["watch","cap","glass","sock"]){
    if(oc==="piscina"&&c==="watch")continue;
    if((oc==="encontro"||oc==="casamento"||oc==="coquetel")&&(c==="cap"||c==="glass"))continue;
    if(oc==="trabalho"&&c==="cap")continue;
    const a=of(c);if(a.length)out.push(pick(a));
  }
  return{key,ids:out.map(i=>i.id),oc};
}
async function save(k,data){
  if(data)mine[k]=data;else delete mine[k];
  render();
  if(!col){status="Sem conexão para salvar: isto vale só até fechar a página.";render();return}
  try{data?await col.doc(k).set(data):await col.doc(k).delete()}catch(e){status="Não consegui salvar. Tente de novo.";render()}
}
// every combination of both wardrobes; accessories chosen by position so favourites and photos stay put
let allWho="both",pf="all";
const hash=s=>[...s].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);
function everyLook(w,keep){
  const src=w==="t"?items().filter(i=>(cold||!i.cold||i.id===keep)&&!(rain&&RAIN_AVOID.includes(i.id)&&i.id!==keep)):hers(),seen=new Map();
  for(const[o]of OCV()){
    const of=c=>src.filter(i=>i.cat===c&&i.oc.includes(o));
    const base=of("dress").concat(of("swim")).map(d=>[d]);
    for(const t of of("top"))for(const b of of("bottom"))if(o==="treino"||match(t.color,b.color)>0.3)base.push([t,b]);
    for(const a of base){
      const key=a.map(i=>i.id).join();
      if(seen.has(key)){seen.get(key).fits.push(o);continue}
      const h=hash(key),at=l=>l[h%l.length];
      let extra=["shoe","bag","acc"];
      if(w==="t")extra=["shoe","watch","cap","glass","sock"].filter(c=>!(o==="piscina"&&c==="watch")&&!((o==="encontro"||o==="casamento"||o==="coquetel")&&(c==="cap"||c==="glass"))&&!(o==="trabalho"&&c==="cap"));
      const more=extra.map(c=>{let l=of(c);if(c==="shoe"){const good=l.filter(s=>match(s.color,a[a.length-1].color)>0);if(w==="t"&&good.length)l=good}return l.length&&at(l)}).filter(Boolean);
      if(w==="t"&&!more.some(i=>i.cat==="shoe"))continue;
      seen.set(key,{key,oc:o,fits:[o],who:w,ids:a.concat(more).map(i=>i.id)});
    }
  }
  return[...seen.values()].sort((a,b)=>hash(a.key)-hash(b.key));
}
function allView(){
  title("Todos os looks","Passe pelas setas ou arraste o look");
  $.append(el("div",{class:"row"},...[["both","Os dois"],["t",N1()],["l",N2()]].map(([k,n])=>el("button",{class:allWho===k?"main":null,"aria-pressed":String(allWho===k),onclick:()=>{allWho=k;idx=0;render()}},n))));
  const t=allWho==="l"?[]:everyLook("t"),l=allWho==="t"?[]:everyLook("l");
  opts=[];for(let i=0;i<Math.max(t.length,l.length);i++){if(t[i])opts.push(t[i]);if(l[i])opts.push(l[i])}
  idx=Math.min(idx,Math.max(opts.length-1,0));look=opts[idx]||null;if(look&&sw[swk(look)])look.ids=sw[swk(look)];
  const back=el("span");
  if(!look){$.append(el("p",{class:"card"},"Ainda não há looks para mostrar."),back);return}
  const fk="fav-"+look.oc+"-"+look.ids.slice().sort().join("-");
  $.append(el("p",{class:"note"},"Look de "+(look.who==="t"?N1():N2())+" · serve para: "+look.fits.map(o=>OC[o]).join(", ")),
    lookCard(look.ids,look.oc,look),
    el("div",{class:"pager"},el("button",{"aria-label":"Look anterior",disabled:opts.length<2,onclick:()=>step(-1)},"‹"),el("span",{role:"status"},(idx+1)+" de "+opts.length),el("button",{"aria-label":"Próximo look",disabled:opts.length<2,onclick:()=>step(1)},"›")),
    el("div",{class:"row"},el("button",{onclick:()=>{idx=Math.floor(Math.random()*opts.length);render()}},"Sortear"),
      el("button",{class:"main",onclick:()=>save(fk,mine[fk]?null:{oc:look.oc,ids:look.ids})},mine[fk]?"♥ Favoritado":"♡ Favoritar")),back);
}
// clothes: the looks that contain them; shoes and accessories: swapped into every look of a matching occasion
function looksWith(w,p){
  const all=everyLook(w,p.id);
  if(["top","bottom","dress","swim"].includes(p.cat))return all.filter(l=>l.ids.includes(p.id));
  const m=new Map(items().concat(hers()).map(i=>[i.id,i])),seen=new Set(),out=[];
  for(const l of all){
    const o=p.oc.includes(l.oc)?l.oc:l.fits.find(f=>p.oc.includes(f));
    if(!o||!l.ids.some(id=>m.get(id)?.cat===p.cat))continue;
    const ids=l.ids.map(id=>m.get(id)?.cat===p.cat?p.id:id),key=ids.join();
    if(!seen.has(key)){seen.add(key);out.push({...l,oc:o,ids})}
  }
  return out;
}
function go(t){sw={};swc=null;person=null;target=null;asking=null;tab=t;oc=null;look=null;piece=null;$.textContent="";render();scrollTo(0,0)}
function title(a,b){$.append(el("header",{class:"hd"},el("h1",{},a),b?el("p",{},b):null))}
function photoBox(ids,o){
  const k="pic-"+ids.slice().sort().join("-"),d=mine[k],msg=el("p",{role:"status"});
  const input=el("input",{type:"file",accept:"image/*",hidden:true,onchange:async e=>{
    const f=e.target.files[0];if(!f)return;
    if(!assets||!col){msg.textContent="Armazenamento indisponível neste navegador.";return}
    msg.textContent="Salvando foto…";
    try{const a=await assets.upload(await shrink(f)),n={oc:o,ids,asset:a.id},old=d?.asset;
      await col.doc(k).set(n);mine[k]=n;if(old)assets.delete(old).catch(()=>{});render()}
    catch(x){msg.textContent="Não consegui salvar a foto. Tente de novo."}
  }});
  return el("div",{class:"photo"},
    d&&el("div",{class:"over"},"Em mim"),
    d&&el("img",{src:blobURL[d.asset]||"",alt:"Foto minha usando este look"}),
    el("div",{class:"row"},
      el("button",{onclick:()=>input.click()},d?"Trocar foto":"Adicionar foto do look"),
      d&&el("button",{onclick:e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Toque de novo para remover";return}save(k,null);assets?.delete(d.asset).catch(()=>{})}},"Remover foto")),
    input,msg);
}
let sw={},swc=null;
const swk=l=>l.key+"|"+l.oc+"|"+tab+"|"+(piece||"");
function lookCard(ids,o,lk){
  const m=new Map(items().concat(hers()).map(i=>[i.id,i])),a=ids.map(id=>m.get(id)).filter(Boolean),[n,sub]=LOOK[o]||["",""];
  const mine_=a.length&&hers().some(h=>h.id===a[0].id)?hers():items();
  const alts=c=>mine_.filter(i=>i.cat===c&&i.oc.includes(o)&&!ids.includes(i.id));
  const put=(c,nid)=>{const n2=ids.map(id=>m.get(id)?.cat===c?nid:id);lk.ids=n2;sw[swk(lk)]=n2;swc=null;render()};
  const open=lk&&swc&&a.find(i=>i.cat===swc);
  return el("section",{class:"look"},el("div",{class:"over"},"Look"),el("div",{class:"name"},n),el("div",{class:"sub"},sub),el("hr"),
    el("div",{class:"flat"},...a.map(i=>el("img",{class:i.cat,src:i.src,alt:i.name}))),
    el("ul",{class:"list"},...a.map(i=>el("li",{style:lk&&alts(i.cat).length?"cursor:pointer":null,onclick:lk&&alts(i.cat).length?()=>{swc=swc===i.cat?null:i.cat;render()}:null},el("span",{},PART[i.cat]),i.name+(lk&&alts(i.cat).length?(swc===i.cat?" ▴":" ▾"):"")))),
    lk&&el("p",{class:"names"},"Toque numa peça da lista para ver opções de troca."),
    open&&el("div",{class:"card"},el("b",{},"Trocar "+PART[swc].toLowerCase()+" por:"),el("div",{class:"thumbs"},...alts(swc).map(i=>el("button",{class:"tile","aria-label":i.name,style:"width:84px;padding:4px",onclick:()=>put(swc,i.id)},el("div",{class:"pic"},el("img",{src:i.src,alt:i.name})),el("span",{style:"font-size:10px"},i.name))))),
    photoBox(ids,o),
    el("div",{class:"row"},el("button",{class:"mini ghost share",onclick:e=>shareLook(a,o,e.currentTarget)},"Compartilhar como imagem"),el("button",{class:"mini ghost share",onclick:()=>openFit(a)},"Provar em mim")));
}
const loadImg=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
async function shareLook(parts,o,btn){
  const old=btn.textContent;btn.disabled=true;btn.textContent="Gerando…";
  try{
    try{await Promise.all([document.fonts.load('500 80px "Cormorant Garamond"'),document.fonts.load('500 30px Jost')])}catch(e){}
    const W=1080,H=1350,c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");
    g.fillStyle="#ebe5da";g.fillRect(0,0,W,H);
    g.textAlign="center";g.fillStyle="#8a8071";g.font='500 26px Jost, sans-serif';
    if("letterSpacing"in g)g.letterSpacing="6px";g.fillText("LOOK",W/2,110);if("letterSpacing"in g)g.letterSpacing="0px";
    const[n,sub]=LOOK[o]||["",""];
    g.fillStyle="#2b2721";g.font='500 92px "Cormorant Garamond", Georgia, serif';g.fillText(n,W/2,205);
    g.fillStyle="#6f675a";g.font='italic 400 34px "Cormorant Garamond", Georgia, serif';g.fillText(sub,W/2,258);
    g.fillStyle="#c9bfae";g.fillRect(W/2-40,292,80,2);
    const imgs=await Promise.all(parts.map(async i=>({i,im:await loadImg(i.src).catch(()=>null)})));
    const big=imgs.filter(x=>x.im&&["top","dress","swim","bottom"].includes(x.i.cat)),sm=imgs.filter(x=>x.im&&!["top","dress","swim","bottom"].includes(x.i.cat));
    const fit=(x,bx,by,bw,bh)=>{const r=Math.min(bw/x.im.width,bh/x.im.height),w=x.im.width*r,h=x.im.height*r;g.drawImage(x.im,bx+(bw-w)/2,by+(bh-h)/2,w,h)};
    const top=330,bottom=1090,mainW=sm.length?700:W-120,mainX=sm.length?60:60,bh=big.length?(bottom-top-(big.length-1)*10)/big.length:0;
    big.forEach((x,k)=>fit(x,mainX,top+k*(bh+10),mainW,bh));
    if(sm.length){const sx=mainX+mainW+20,sw_=W-60-sx,sh=(bottom-top-(sm.length-1)*10)/sm.length;sm.forEach((x,k)=>fit(x,sx,top+k*(sh+10),sw_,Math.min(sh,260)))}
    g.fillStyle="#6f675a";g.font='500 27px Jost, sans-serif';
    const names=parts.map(i=>i.name).join("  ·  ");
    const words=names.split("  ·  "),lines=[];let cur="";
    for(const w of words){const t=cur?cur+"  ·  "+w:w;if(g.measureText(t).width>W-140&&cur){lines.push(cur);cur=w}else cur=t}
    if(cur)lines.push(cur);
    lines.slice(0,3).forEach((l,k)=>g.fillText(l,W/2,1150+k*42));
    g.fillStyle="#a39a8a";g.font='500 22px Jost, sans-serif';g.fillText("Meu Guarda-Roupa",W/2,H-42);
    const blob=await new Promise(ok=>c.toBlob(ok,"image/png")),f=new File([blob],"look-"+o+".png",{type:"image/png"});
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:"Look "+n});return}catch(e){if(e&&e.name==="AbortError")return}}
    const a=el("a",{href:URL.createObjectURL(f),download:f.name});document.body.append(a);a.click();a.remove();
  }catch(e){btn.textContent="Não consegui gerar";setTimeout(()=>{btn.textContent=old},2000);btn.disabled=false;return}
  finally{if(btn.textContent==="Gerando…")btn.textContent=old;btn.disabled=false}
}

let target=null,asking=null,tripSel="stock",newTrip=false;
const DOW=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
function customDays(t){const out=[],a=new Date(t.start+"T12:00"),b=new Date(t.end+"T12:00");
  for(let d=new Date(a),n=0;d<=b&&n<31;d.setDate(d.getDate()+1),n++)out.push([t.id+"_"+n,DOW[d.getDay()]+" "+String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0"),"","",isoDay(d)]);
  return out}
const myTrips=()=>docs("mytrip-").map(([k,d])=>({...d,id:k.slice(7)}));
const check=(k,text)=>el("label",{class:"pk"+(mine[k]?" done":"")},el("input",{type:"checkbox",checked:!!mine[k],onchange:e=>save(k,e.target.checked?{ok:1}:null)}),text);
let mix={},mixWho="t";
const MIXCATS={t:["top","bottom","shoe","watch","cap","glass"],l:["top","bottom","dress","swim","shoe","bag","acc"]};
const mixPool=()=>mixWho==="l"?hers():items();
let bagOpen=false,useOpen=null,setsOpen=false;
// mala por viagem: "tbag-<viagem>-<peça>"; a seleção antiga (sem viagem) vale para a Stock Car
const bagSet=(t=tripSel)=>{const a=docs("tbag-"+t+"-").map(([k])=>k.slice(("tbag-"+t+"-").length));return new Set(a.length||t!=="stock"?a:docs("bag-").map(([k])=>k.slice(4)))};
async function bagSave(id,on){
  const t=tripSel,cur=bagSet(t);
  if(t==="stock"&&!docs("tbag-stock-").length)for(const x of cur)await save("tbag-stock-"+x,{ok:1});
  await save("tbag-"+t+"-"+id,on?{ok:1}:null);
}
const mixSel=()=>{const m=new Map(mixPool().map(i=>[i.id,i]));return Object.values(mix).map(id=>m.get(id)).filter(Boolean)};
const BODY=["top","bottom","dress","swim"];
function mixScore(i,sel){
  const a=sel.filter(x=>x.cat!==i.cat);if(!a.length)return null;
  let t=0;
  for(const x of a){
    const body=BODY.includes(i.cat)&&BODY.includes(x.cat),shoeB=(i.cat==="shoe"&&x.cat==="bottom")||(i.cat==="bottom"&&x.cat==="shoe");
    const w=body||shoeB?1:(i.cat==="shoe"||x.cat==="shoe")&&(BODY.includes(i.cat)||BODY.includes(x.cat))?0.5:0.3;
    const occ=i.oc.some(o=>x.oc.includes(o))?0.5:-1;
    t+=w*match(i.color,x.color)+occ;
  }
  return t/a.length;
}
const mixLabel=sc=>sc==null?null:sc>=1?["Combina muito","hi"]:sc>=0.4?["Combina","ok"]:["Pouco indicado","lo"];
function mixPick(i){
  const c=i.cat,body=BODY.includes(c);
  if(mix[c]===i.id){delete mix[c];return}
  if(body){if(c==="dress"||c==="swim"){delete mix.top;delete mix.bottom;delete mix[c==="dress"?"swim":"dress"]}else{delete mix.dress;delete mix.swim}}
  mix[c]=i.id;
}
const nm=i=>i.name.charAt(0).toLowerCase()+i.name.slice(1);
function mixCheck(sel){
  const lines=[],fixes=[];let bad=0,warn=0;
  const key=(a,b)=>[a.cat,b.cat].sort().join("+");
  for(let x=0;x<sel.length;x++)for(let y=x+1;y<sel.length;y++){
    const a=sel[x],b=sel[y],k=key(a,b),colorPair=BODY.includes(a.cat)&&BODY.includes(b.cat)||k==="bottom+shoe"||k==="dress+shoe"||k==="shoe+top",strong=k!=="shoe+top";
    const together=a.oc.some(o=>b.oc.includes(o));
    if(!together){bad++;lines.push({t:"bad",txt:a.name+" e "+b.name+" não costumam ser usados juntos: não há ocasião em comum."});fixes.push(a,b);continue}
    if(!colorPair)continue;
    const m=match(a.color,b.color),cn=c=>(COL[c]?COL[c][0]:c).toLowerCase();
    if(a.color===b.color){
      if(m>=0.4)lines.push({t:"ok",txt:a.name+" com "+b.name+": tom sobre tom, funciona."});
      else{warn++;lines.push({t:"warn",txt:a.name+" e "+b.name+" são da mesma cor ("+cn(a.color)+"): falta contraste."});if(k==="bottom+shoe")fixes.push(b.cat==="shoe"?b:a)}
    }else if(m>0)lines.push({t:"ok",txt:a.name+" com "+b.name+": cores combinam ("+cn(a.color)+" e "+cn(b.color)+")."});
    else if(strong){bad++;lines.push({t:"bad",txt:a.name+" com "+b.name+": "+cn(a.color)+" e "+cn(b.color)+" não combinam bem."});fixes.push(b.cat==="shoe"?b:b.cat==="bottom"?b:a)}
    else{warn++;lines.push({t:"warn",txt:a.name+" com "+b.name+": combinação de cor arriscada."})}
  }
  const have=new Set(sel.map(i=>i.cat)),miss=[];
  if(mixWho==="t"){if(!have.has("top"))miss.push("blusa");if(!have.has("bottom"))miss.push("calça ou short");if(!have.has("shoe"))miss.push("calçado")}
  else if(!have.has("dress")&&!have.has("swim")){if(!have.has("top"))miss.push("blusa");if(!have.has("bottom"))miss.push("parte de baixo");if(!have.has("shoe"))miss.push("calçado")}
  else if(!have.has("shoe"))miss.push("calçado");
  const lvl=bad?"bad":warn?"warn":"ok";
  const head=lvl==="bad"?"Esse look não combina":lvl==="warn"?"Combina, mas com ressalvas":miss.length?"Até agora combina":"Look acertado";
  return{lvl,head,lines,miss,fixes:[...new Set(fixes)]};
}
function mixComplete(){
  const pool=mixPool();
  for(const c of ["top","bottom","shoe","watch"]){
    if(mix[c]||(mixWho==="l"&&c==="watch"))continue;
    if(mixWho==="l"&&(mix.dress||mix.swim)&&(c==="top"||c==="bottom"))continue;
    const sel=mixSel(),a=pool.filter(i=>i.cat===c);
    if(!a.length)continue;
    a.sort((x,y)=>(mixScore(y,sel)??0)-(mixScore(x,sel)??0));mix[c]=a[0].id;
  }
}
function bagCombos(o){
  const bs=bagSet(),pool=items().filter(i=>bs.has(i.id)),of=c=>pool.filter(i=>i.cat===c&&i.oc.includes(o));
  const out=[];
  for(const t of of("top"))for(const b of of("bottom"))for(const sh of of("shoe")){
    const sel=[t,b,sh],v=mixCheck(sel);if(v.lvl==="bad")continue;
    const w=of("watch").map(x=>({x,sc:mixScore(x,sel)??0})).sort((p,q)=>q.sc-p.sc)[0];
    const parts=w?sel.concat(w.x):sel,sc=(mixScore(t,[b,sh])+mixScore(b,[t,sh])+mixScore(sh,[t,b]))/3-(v.lvl==="warn"?0.4:0);
    out.push({parts,sc,t:t.id});
  }
  out.sort((p,q)=>q.sc-p.sc);const used={},res=[];
  for(const c of out){if((used[c.t]=(used[c.t]||0)+1)>2)continue;res.push(c);if(res.length>=6)break}
  return res;
}
function bagPanel(){
  const b=bagSet(),box=el("div",{class:"card"},el("b",{},"Minha mala nesta viagem"),el("p",{},b.size?b.size+" peça"+(b.size>1?"s":"")+" na mala. Abaixo estão os looks possíveis com elas.":"Marque as roupas que você levou e eu mostro os looks possíveis só com elas."));
  box.append(el("div",{class:"row"},el("button",{onclick:()=>{bagOpen=!bagOpen;render()}},bagOpen?"Fechar":b.size?"Editar mala":"Escolher o que levei"),
    !b.size&&tripSel==="stock"?el("button",{class:"ghost",onclick:async()=>{for(const id of TAKE)if(items().some(i=>i.id===id))await save("tbag-stock-"+id,{ok:1})}},"Usar o kit sugerido"):null,
    b.size?el("button",{class:"ghost",onclick:async()=>{for(const[k]of docs("tbag-"+tripSel+"-"))await save(k,null);if(tripSel==="stock")for(const[k]of docs("bag-"))await save(k,null)}},"Limpar"):null));
  if(bagOpen){
    for(const c of ["top","bottom","shoe","watch","cap","glass","sock"]){
      const a=items().filter(i=>i.cat===c);if(!a.length)continue;
      box.append(el("h3",{class:"day"},CAT[c]),el("div",{class:"mixrow"},...a.map(i=>{const on=b.has(i.id);
        return el("button",{class:"tile mixt"+(on?" sel":""),"aria-pressed":String(on),onclick:()=>bagSave(i.id,!on)},el("div",{class:"pic"},el("img",{src:i.src,alt:i.name,loading:"lazy"})),el("span",{},i.name),on?el("em",{},"Na mala"):null)})));
    }
  }
  return box;
}
// looks possíveis com a mala, agrupados pela ocasião em que mais combinam
function bagLooks(days,isStock,$){
  const b=bagSet();if(!b.size)return;
  const order=isStock?["paddock","coquetel","passeio","casual"]:["casual","passeio","encontro","piscina","trabalho","casamento","treino","paddock","coquetel"];
  let any=false;
  for(const o of order){
    const cs=bagCombos(o);if(!cs.length)continue;
    if(!any){any=true;$.append(el("h2",{},"Looks com a sua mala"),el("p",{class:"names"},"Indico cada grupo para a ocasião em que as peças mais combinam. Escolha e toque em “Usar em…” para colocar no dia."))}
    $.append(el("h3",{class:"day"},"Indicados para "+OC[o]));
    cs.slice(0,isStock?4:3).forEach((c,n)=>{const key=o+"-"+n,ids=c.parts.map(i=>i.id);
      const box=el("div",{class:"card"},el("div",{class:"strip light"},...c.parts.map(i=>el("div",{},el("img",{src:i.src,alt:i.name})))),el("p",{class:"names"},c.parts.map(i=>i.name).join(" · ")),
        el("div",{class:"row"},el("button",{class:"mini",onclick:()=>{useOpen=useOpen===key?null:key;render()}},useOpen===key?"Cancelar":"Usar em…"),el("button",{class:"mini ghost",onclick:()=>{mix={};for(const i of c.parts)mix[i.cat]=i.id;mixWho="t";go("mix")}},"Ver detalhes")));
      if(useOpen===key)box.append(el("div",{class:"chips wrap"},...days.flatMap(([day,label])=>Object.entries(SLOT).map(([sl,sn])=>el("button",{onclick:()=>{useOpen=null;save("trip-"+day+"-"+sl,{oc:o,ids})}},label+" · "+sn)))));
      $.append(box);
    });
  }
  if(!any)$.append(el("p",{class:"note"},"Com as peças marcadas ainda não dá para fechar um look completo (blusa, calça e calçado). Marque mais peças na mala."));
}
function wxCard(){
  const p=mine["wx-place"],v=WX.mem.home,d=v&&v.d[isoDay()],msg=el("p",{class:"cutmsg"});
  const box=el("div",{class:"card wxbox"},el("b",{},"Clima"));
  if(p&&d){
    box.append(el("p",{},p.name+" · hoje "+wxDay(d)),el("p",{class:"names"},"O look do dia já considera"+(cold?" frio":"")+(cold&&rain?" e":"")+(rain?" chuva":"")+(!cold&&!rain?" tempo firme":"")+". Você pode corrigir nos interruptores abaixo."));
    box.append(el("div",{class:"row"},el("button",{class:"mini ghost",onclick:async e=>{e.target.textContent="Atualizando…";await wxRefreshHome(true);render()}},"Atualizar"),el("button",{class:"mini ghost",onclick:()=>save("wx-place",null).then(()=>{WX.mem={};render()})},"Trocar cidade")));
  }else{
    const inp=el("input",{type:"text",placeholder:"Sua cidade, ex.: Belo Horizonte",maxlength:40});
    if(p&&!d)box.append(el("p",{},p.name+" · buscando a previsão…"));
    else box.append(el("p",{},"Informe a cidade para o look do dia considerar frio e chuva."));
    box.append(inp,el("div",{class:"row"},
      el("button",{onclick:async()=>{if(!inp.value.trim())return;msg.textContent="Buscando…";try{const g=await wxGeo(inp.value.trim());if(!g){msg.textContent="Não achei essa cidade.";return}await wxSetPlace(g)}catch(e){msg.textContent="Sem internet ou serviço indisponível. Tente de novo."}}},"Buscar"),
      el("button",{class:"ghost",onclick:()=>{if(!navigator.geolocation){msg.textContent="Este aparelho não oferece localização.";return}msg.textContent="Pedindo a localização…";
        navigator.geolocation.getCurrentPosition(async pos=>{try{await wxSetPlace({name:"Minha localização",lat:+pos.coords.latitude.toFixed(2),lon:+pos.coords.longitude.toFixed(2)})}catch(e){msg.textContent="Não consegui buscar a previsão."}},()=>{msg.textContent="Sem permissão de localização. Digite a cidade."},{timeout:10000,maximumAge:36e5})}},"Usar minha localização")),msg);
  }
  return box;
}
const views={
settings(){
  title("Ajustes","Perfil, aparência e ocasiões");
  const p=prefs(),sec=(t,...k)=>$.append(el("section",{class:"card sset"},el("h3",{},t),...k));
  const n1=el("input",{type:"text",value:p.name,maxlength:24,onchange:e=>setPref("name",e.target.value.trim()||PREF0.name)}),
        n2=el("input",{type:"text",value:p.name2,maxlength:24,onchange:e=>setPref("name2",e.target.value.trim()||PREF0.name2)});
  sec("Perfil",el("label",{},"Seu nome",n1),el("label",{},"Segundo perfil (guarda-roupa de outra pessoa)",n2));
  sec("Aparência",el("label",{},"Tema"),el("div",{class:"seg"},...[["auto","Automático"],["light","Claro"],["dark","Escuro"]].map(([k,n])=>el("button",{class:p.theme===k?"on":null,onclick:()=>setPref("theme",k)},n))),
    el("label",{},"Cor de destaque"),el("div",{class:"cpick"},...Object.entries(ACC).map(([k,v])=>el("button",{type:"button",class:"acc"+(p.accent===k?" on":""),"aria-label":v[0],title:v[0],onclick:()=>setPref("accent",k)},el("i",{style:"background:"+v[1]})))));
  const s=ocset(),rows=Object.entries(OC0).map(([k,n])=>{const hid=s.hide.includes(k),cust=s.custom.some(c=>c.k===k);
    return el("div",{class:"orow"+(hid?" off":"")},el("input",{type:"text",value:n,maxlength:28,onchange:e=>{const v=e.target.value.trim();saveOc(x=>{if(cust){const c=x.custom.find(c=>c.k===k);if(c)c.name=v||c.name}else x.names[k]=v||OC_BASE[k]})}}),
      el("button",{class:"mini ghost",onclick:()=>saveOc(x=>{if(cust)x.custom=x.custom.filter(c=>c.k!==k);else x.hide=hid?x.hide.filter(h=>h!==k):x.hide.concat(k)})},cust?"Excluir":hid?"Restaurar":"Remover"));});
  const nn=el("input",{type:"text",placeholder:"Nova ocasião, ex.: Churrasco, Igreja",maxlength:28});
  sec("Ocasiões",el("p",{class:"names"},"Renomeie, remova ou crie as suas. Depois marque, em cada peça, em quais ocasiões ela entra."),...rows,
    el("div",{class:"orow"},nn,el("button",{class:"mini",onclick:()=>{const v=nn.value.trim();if(!v)return;saveOc(x=>x.custom.push({k:"u"+Date.now().toString(36),name:v,sub:""}))}},"Adicionar")));
  sec("Clima",wxCard());
  sec("Dados",backupCard());
},
mix(){
  title("Montar look","Escolha o que quer usar e veja o que combina");
  $.append(el("div",{class:"seg"},...[["t",N1()],["l",N2()]].map(([k,n])=>el("button",{class:mixWho===k?"on":null,onclick:()=>{mixWho=k;mix={};render()}},n))));
  const sel=mixSel(),cats=MIXCATS[mixWho];
  let tail=null;
  if(sel.length){
    const occs=sel.reduce((a,i)=>a.filter(o=>i.oc.includes(o)),Object.keys(OC)),o=occs[0]||sel[0].oc[0]||"casual",ids=sel.map(i=>i.id),fk="fav-"+o+"-"+ids.slice().sort().join("-");
    $.append(el("div",{class:"strip light"},...sel.map(i=>el("div",{},el("img",{src:i.src,alt:i.name})))),el("p",{class:"names"},sel.map(i=>i.name).join(" · ")));
    if(sel.length>1){
      const v=mixCheck(sel),box=el("div",{class:"verdict "+v.lvl,role:"status"},el("b",{},(v.lvl==="ok"?"✓ ":v.lvl==="warn"?"! ":"✕ ")+v.head),
        ...v.lines.map(l=>el("p",{class:l.t},(l.t==="ok"?"✓ ":l.t==="warn"?"! ":"✕ ")+l.txt)));
      if(v.miss.length)box.append(el("p",{class:"miss"},"Falta: "+v.miss.join(", ")+"."));
      for(const f of v.fixes){
        const others=sel.filter(x=>x.id!==f.id&&x.cat!==f.cat),alt=mixPool().filter(i=>i.cat===f.cat&&i.id!==f.id).map(i=>({i,sc:mixScore(i,others)})).filter(x=>x.sc!=null&&x.sc>=0.4).sort((a,b)=>b.sc-a.sc).slice(0,3);
        if(alt.length)box.append(el("div",{class:"fix"},el("span",{},"Trocar "+nm(f)+" por:"),...alt.map(({i})=>el("button",{class:"mini",onclick:()=>{mix[f.cat]=i.id;render()}},i.name))));
      }
      $.append(box);
    }
    $.append(el("div",{class:"row"},el("button",{onclick:()=>{mixComplete();render()}},"Completar para mim"),sel.length>1&&el("button",{onclick:()=>{const t=document.getElementById("mixlook");t&&t.scrollIntoView({behavior:"smooth",block:"start"})}},"Ver look ↓"),el("button",{class:"ghost",onclick:()=>{mix={};render()}},"Limpar")));
    if(sel.length>1)tail=el("div",{id:"mixlook"},lookCard(ids,o),el("div",{class:"row"},el("button",{class:"main",onclick:()=>save(fk,mine[fk]?null:{oc:o,ids})},mine[fk]?"♥ Favoritado":"♡ Favoritar")),...(occs.length?[]:[el("p",{class:"note"},"Essas peças não costumam ser usadas juntas na mesma ocasião.")]));
  }
  const pool=mixPool();
  for(const c of cats){
    let a=pool.filter(i=>i.cat===c);if(!a.length)continue;
    const sc=new Map(a.map(i=>[i.id,mixScore(i,sel)]));
    if(sel.some(x=>x.cat!==c))a=a.slice().sort((x,y)=>(mix[c]===y.id)-(mix[c]===x.id)||(sc.get(y.id)??0)-(sc.get(x.id)??0));
    $.append(el("h3",{class:"day"},PART[c]+" · "+a.length),el("div",{class:"mixrow"},...a.map(i=>{
      const lb=mixLabel(sc.get(i.id)),on=mix[c]===i.id;
      return el("button",{class:"tile mixt"+(on?" sel":"")+(lb&&!on?" "+lb[1]:""),"aria-pressed":String(on),onclick:()=>{mixPick(i);render()}},el("div",{class:"pic"},el("img",{src:i.src,alt:i.name,loading:"lazy"})),el("span",{},i.name),lb&&!on?el("em",{},lb[0]):on?el("em",{},"Escolhido"):null)})));
  }
  if(tail)$.append(tail);
},
trip(){
  const mt=myTrips(),cur=mt.find(t=>t.id===tripSel),isStock=!cur;
  title("Viagens",isStock?"São Paulo · Experiência Stock Car, 11 a 14/12":cur.name);
  $.append(el("div",{class:"chips"},el("button",{class:isStock&&!newTrip?"on":null,onclick:()=>{tripSel="stock";newTrip=false;render()}},"Stock Car SP"),...mt.map(t=>el("button",{class:t.id===tripSel&&!newTrip?"on":null,onclick:()=>{tripSel=t.id;newTrip=false;render()}},t.name)),el("button",{class:newTrip?"on":null,onclick:()=>{newTrip=true;render()}},"+ Nova viagem")));
  if(newTrip){
    const nm=el("input",{type:"text",placeholder:"Destino, ex.: Rio de Janeiro",maxlength:40}),d1=el("input",{type:"date"}),d2=el("input",{type:"date"}),msg=el("p",{class:"cutmsg"});
    $.append(el("div",{class:"card"},el("b",{},"Nova viagem"),el("label",{},"Destino",nm),el("label",{},"Ida",d1),el("label",{},"Volta",d2),msg,
      el("div",{class:"row"},el("button",{onclick:async()=>{
        if(!nm.value.trim()||!d1.value||!d2.value){msg.textContent="Preencha destino, ida e volta.";return}
        if(d2.value<d1.value){msg.textContent="A volta precisa ser depois da ida.";return}
        const id="t"+Date.now().toString(36);await save("mytrip-"+id,{name:nm.value.trim(),start:d1.value,end:d2.value});tripSel=id;newTrip=false;render();
          wxGeo(nm.value.trim()).then(g=>{if(g)save("mytrip-"+id,{name:nm.value.trim(),start:d1.value,end:d2.value,lat:g.lat,lon:g.lon,place:g.name})}).catch(()=>{})}},"Criar viagem"),
        el("button",{class:"ghost",onclick:()=>{newTrip=false;render()}},"Cancelar"))));
    return;
  }
  $.append(bagPanel());const looksBox=el("div",{class:"bagLooks"});$.append(looksBox);
  if(!isStock)$.append(el("div",{class:"note"},"Escolha um look para o dia e para a noite de cada data. A lista de mala abaixo é montada com as peças desses looks."));
  if(isStock)$.append(el("div",{class:"note"},"Mala de mão de até 10 kg: 7 camisetas e polos (uma diferente por dia), 1 suéter, 3 calças e 2 pares de sapato (vá com o tênis preto no pé). Chuva nos dois dias de autódromo, então capa leve na mochila. A previsão do guia é de longo prazo; confira perto da viagem."));
  const m=new Map(items().map(i=>[i.id,i])),need=new Set();
  const days=isStock?DAYS:customDays(cur);
  if(isStock&&docs("trip-").length)$.append(el("div",{class:"row"},el("button",{onclick:()=>docs("trip-").forEach(([k])=>save(k,null))},"Voltar à minha indicação")));
  const tv=!isStock&&cur.lat!=null?WX.mem["t"+cur.id]||(mine["wxc-t"+cur.id]&&(WX.mem["t"+cur.id]=mine["wxc-t"+cur.id])):null;
  if(!isStock&&cur.lat!=null&&(!tv||Date.now()-tv.t>36e5)&&!WX.busy["t"+cur.id])wxLoad("t"+cur.id,cur.lat,cur.lon).then(()=>render());
  for(const[day,label,wx0,ag,iso]of days){const wx=wx0||(tv&&iso&&tv.d[iso]?wxDay(tv.d[iso]):"");
    $.append(el("h3",{class:"day"},label),...(wx?[el("p",{class:"wx"},wx)]:[]),...(ag?[el("p",{class:"ag"},ag)]:[]));
    for(const[sl,sn]of Object.entries(SLOT)){
      const k="trip-"+day+"-"+sl,own=mine[k],d=own?(own.off?null:own):(isStock?REC[day+"-"+sl]:null),a=d?d.ids.map(id=>m.get(id)).filter(Boolean):[];
      a.forEach(i=>need.add(i.id));
      const box=el("div",{class:"slot"},el("div",{class:"slot-h"},el("b",{},sn),d?el("span",{class:"tag"},OC[d.oc]):el("span",{class:"tag off"},"Sem look")));
      if(d)box.append(el("div",{class:"strip light"},...a.slice(0,6).map(i=>el("div",{},el("img",{src:i.src,alt:i.name,title:i.name})))),el("div",{class:"names"},a.map(i=>i.name).join(" · ")));
      if(asking===k)box.append(el("p",{},"Qual é a ocasião?"),el("div",{class:"chips wrap"},...OCV().map(([o,n])=>el("button",{onclick:()=>{asking=null;target={k,label:label+" · "+sn};tab="home";oc=o;person="t";makeOpts();render();scrollTo(0,0)}},n))));
      box.append(el("div",{class:"acts"},el("button",{class:"mini",onclick:()=>{asking=asking===k?null:k;render()}},asking===k?"Cancelar":d?"Trocar look":"Escolher look"),d&&el("button",{class:"mini ghost",onclick:()=>save(k,{off:1})},"Remover")));
      $.append(box);
    }
  }
  bagLooks(days,isStock,looksBox);
  $.append(el("h2",{},"O que levar"));
  if(isStock)TAKE.forEach(id=>m.has(id)&&need.add(id));
  if(!need.size)$.append(el("p",{class:"card"},"Escolha os looks acima e a lista das peças aparece aqui."));
  else{
    const ids=[...need];
    const done=ids.filter(id=>mine["pack-"+id]).length;
    $.append(el("div",{class:"prog"},el("div",{class:"bar"},el("i",{style:"width:"+Math.round(done/ids.length*100)+"%"})),el("span",{},done+" de "+ids.length+" na mala")));
    for(const[c,n]of Object.entries(CAT)){const a=ids.map(id=>m.get(id)).filter(i=>i.cat===c);if(!a.length)continue;
      $.append(el("div",{class:"card"},el("b",{},n),...a.map(i=>check("pack-"+i.id,i.name))))}
  }
  $.append(el("div",{class:"card"},el("b",{},"Não esqueça"),...EXTRA.map((t,n)=>check((isStock?"pack-extra":"pack-"+tripSel+"-x")+n,t))));
  if(!isStock)$.append(el("div",{class:"row"},el("button",{class:"ghost",onclick:async()=>{if(!confirm("Apagar a viagem "+cur.name+"?"))return;for(const[k]of docs("trip-"+cur.id+"_"))await save(k,null);await save("mytrip-"+cur.id,null);tripSel="stock";render()}},"Apagar esta viagem")));
},
home(){
  if(oc==="all")return allView();
  if(!oc){
    const hoje=new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"});
    const tl=todayLook(),mm=new Map(items().map(x=>[x.id,x])),HL=el("div",{class:"hl"}),HR=el("div",{class:"hr"}),wd=(WX.mem.home||{}).d&&WX.mem.home.d[isoDay()];
    $.append(el("div",{class:"homegrid"},HL,HR));
    const sets=el("details",{class:"glass sets",id:"ajustes",open:setsOpen,ontoggle:e=>{setsOpen=e.target.open}},el("summary",{},"Clima e ajustes"),wxCard(),
      el("label",{class:"switch"},el("input",{type:"checkbox",checked:cold,onchange:e=>{cold=e.target.checked;WX.manual.cold=1;todayL=null;render()}}),"Está friozinho"),
      el("label",{class:"switch"},el("input",{type:"checkbox",checked:rain,onchange:e=>{rain=e.target.checked;WX.manual.rain=1;todayL=null;render()}}),"Vai chover (evita camurça, tênis branco e calça clara)"));
    const pill=el("button",{class:"pill",onclick:()=>{setsOpen=true;sets.open=true;sets.scrollIntoView({behavior:"smooth"})}},wd?(rain?"☂ ":cold?"❄ ":"☀ ")+wd.min+"–"+wd.max+"°":"Definir cidade");
    const gear=el("button",{class:"pill gear","aria-label":"Ajustes",onclick:()=>go("settings")});gear.innerHTML='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
    const parts=tl?tl.ids.map(id=>mm.get(id)).filter(Boolean):[];
    HL.append(el("section",{class:"today"},
      el("div",{class:"tt"},el("div",{},el("div",{class:"eyebrow"},hoje),el("h1",{},"Olá, "+N1())),el("div",{class:"tr"},gear,pill)),
      tl?el("div",{class:"flat stage"},...parts.map(x=>el("img",{class:x.cat,src:x.src,alt:x.name}))):el("p",{class:"card"},"Ainda faltam peças para sugerir um look."),
      tl?el("div",{class:"tb"},el("div",{class:"eyebrow"},"Look de hoje"),el("div",{class:"tname"},LOOK[tl.oc][0]),el("p",{class:"tsub"},LOOK[tl.oc][1]),
        el("div",{class:"row"},el("button",{class:"main",onclick:()=>{oc=tl.oc;person="t";makeOpts();opts=[tl].concat(opts.filter(o=>o.key!==tl.key));idx=0;look=tl;render();scrollTo(0,0)}},"Ver look"),
          el("button",{class:"glassbtn",onclick:()=>{todayL=null;render()}},"Outro"))):null,
      el("div",{class:"cue","aria-hidden":"true"},"Ocasiões ↓")));
    HR.append(el("h2",{},"Ocasiões"));
    HR.append(el("div",{class:"g g2",style:"margin-top:0"},...OCV().map(([k,n],ix)=>el("button",{class:"occ",onclick:()=>{oc=k;person=null;look=null;render();scrollTo(0,0)}},el("i",{},String(ix+1).padStart(2,"0")),el("b",{},n),el("small",{},LOOK[k][1])))));
    HR.append(el("button",{class:"link",onclick:()=>{oc="all";person=null;target=null;idx=0;render();scrollTo(0,0)}},el("span",{},"Ver todos os looks"),el("span",{},"›")));
    HR.append(sets);
    return;
  }
  
  const back=el("span");
  if(!person){
    title(OC[oc],"Quem está perguntando?");
    $.append(el("div",{class:"g g2"},...[["t",N1()],["l",N2()]].map(([k,n])=>el("button",{style:"padding:34px 8px;font-weight:600",onclick:()=>{person=k;k==="t"?makeOpts():herOpts();render();scrollTo(0,0)}},n))),back);
    return;
  }
  if(person==="l"&&!look){
    const a=hers().filter(i=>i.oc.includes(oc));
    $.append(el("p",{class:"card"},N2()+", ainda não há peças separadas para “"+OC[oc]+"”. Você pode cadastrar em Roupas e marcar essa ocasião."));
    if(a.length)$.append(el("h2",{},"Peças que já combinam com a ocasião"),el("div",{class:"g g3"},...a.map(i=>tile(i))));
    $.append(back);return;
  }
  if(person==="t"&&look&&NOTES[look.key])$.append(el("p",{class:"note"},NOTES[look.key]));
  if(person==="t"&&oc==="casamento")$.append(el("p",{class:"note"},"Ainda não há camisa social, blazer ou sapato social cadastrados. Isto é um esporte fino simples; confira o traje do convite."));
    if(!look){$.append(el("p",{class:"card"},oc==="treino"?"Falta uma blusa de treino para montar o look completo.":"Ainda faltam peças para esta ocasião."));
    if(oc==="treino")$.append(lookCard(items().filter(i=>i.oc.includes("treino")&&i.cat!=="cap").map(i=>i.id),"treino"));
  }else{
    const fk="fav-"+look.oc+"-"+look.ids.slice().sort().join("-");
    $.append(lookCard(look.ids,look.oc,look),el("div",{class:"pager"},el("button",{"aria-label":"Look anterior",disabled:opts.length<2,onclick:()=>step(-1)},"‹"),el("span",{role:"status"},(idx+1)+" de "+opts.length),el("button",{"aria-label":"Próximo look",disabled:opts.length<2,onclick:()=>step(1)},"›")),
      el("div",{class:"row"},target&&el("button",{class:"main",onclick:()=>{const k=target.k,d={oc:look.oc,ids:look.ids};go("trip");save(k,d)}},"Usar em "+target.label),
        el("button",{class:target?null:"main",onclick:()=>save(fk,mine[fk]?null:{oc:look.oc,ids:look.ids})},mine[fk]?"♥ Favoritado":"♡ Favoritar")));
  }
},
closet(){
  if(piece==="new")return addForm();
  if(piece){const i=(who==="l"?hers():all()).find(x=>x.id===piece);if(i)return detail(i)}
  const sw=el("div",{class:"seg"},...[["t",N1()],["l",N2()]].map(([k,n])=>el("button",{class:who===k?"on":null,"aria-pressed":String(who===k),onclick:()=>{who=k;cf="all";render()}},n)));
  const C=who==="l"?CATL:CAT,list=who==="l"?hers():all();
  if(cf!=="all"&&!C[cf])cf="all";
  title(who==="l"?"Guarda-roupa de "+N2():"Guarda-roupa",list.length+" peças");
  $.append(sw,el("div",{class:"chips"},...[["all","Todas"]].concat(Object.entries(C).filter(([c])=>list.some(i=>i.cat===c))).map(([k,n])=>el("button",{class:cf===k?"on":null,"aria-pressed":String(cf===k),onclick:()=>{cf=k;render()}},n))));
  for(const[c,n]of Object.entries(C)){if(cf!=="all"&&cf!==c)continue;const a=list.filter(i=>i.cat===c);if(!a.length)continue;
    $.append(el("h2",{},n+" · "+a.length),el("div",{class:"g g3",style:"margin-top:0"},...a.map(i=>{const t=tile(i,()=>{piece=i.id;idx=0;pf="all";render();scrollTo(0,0)});if(who==="t"&&hidden(i.id))t.style.opacity=".4";return t})))}
  $.append(el("button",{class:"main fab","aria-label":"Adicionar peça",onclick:()=>{piece="new";render()}},"+"));
},
colors(){
  title("Guia de cores","Toque numa cor para ver o que combina");
  $.append(el("div",{class:"swatches"},...Object.entries(COL).map(([k,[n,h]])=>el("button",{class:"dot"+(k===color?" on":""),style:"background:"+h,"aria-label":n,title:n,onclick:()=>{color=k;render()}}))));
  $.append(el("h2",{},COL[color][0]+" combina com"));
  for(const c of PAIR[color]){const a=items().filter(i=>i.color===c&&(i.cat==="top"||i.cat==="bottom"));
    $.append(el("div",{class:"card"},el("div",{class:"pair"},el("span",{class:"sw",style:"background:"+COL[color][1]}),el("span",{class:"sw",style:"background:"+COL[c][1]}),el("b",{},COL[color][0]+" + "+COL[c][0])),a.length?el("div",{class:"g g3"},...a.map(i=>tile(i,()=>{tab="closet";piece=i.id;idx=0;pf="all";render();scrollTo(0,0)}))):el("p",{},"Você ainda não tem peça nesta cor.")))}
},
favs(){
  title("Favoritos","Os looks que você guardou");
  const f=docs("fav-");if(!f.length)$.append(el("div",{class:"empty"},el("b",{},"Nenhum favorito ainda"),el("p",{},"Escolha uma ocasião no Início e toque em ♡ Favoritar nos looks de que mais gostar.")));
  const mm=new Map(items().concat(hers()).map(x=>[x.id,x]));
  for(const[k,d]of f){
    const a=(d.ids||[]).map(id=>mm.get(id)).filter(Boolean),open=favOpen===k;
    $.append(el("div",{class:"fav"},
      el("button",{class:"fav-h",onclick:()=>{favOpen=open?null:k;render()}},
        el("div",{},el("div",{class:"eyebrow"},(LOOK[d.oc]||[""])[0]),el("div",{class:"strip light"},...a.slice(0,6).map(x=>el("div",{},el("img",{src:x.src,alt:x.name}))))),
        el("span",{class:"chev"},open?"⌃":"⌄")),
      open&&lookCard(d.ids||[],d.oc),
      open&&el("div",{class:"acts"},el("button",{class:"mini ghost",onclick:()=>{favOpen=null;save(k,null)}},"Remover dos favoritos"))))}
  const sig=d=>(d.ids||[]).slice().sort().join("-"),fav=new Set(f.map(([,d])=>sig(d))),used=docs("pic-").filter(([,d])=>!fav.has(sig(d)));
  if(used.length)$.append(el("h2",{},"Looks que já usei"),...used.map(([,d])=>lookCard(d.ids||[],d.oc)));
}};

function detail(i){
  title(i.name,COL[i.color]?.[0]||"");
  $.append(el("div",{class:"hero-pic"},el("div",{class:"pic"},el("img",{src:i.src,alt:i.name}))));
  {
    const orig=(BASE.concat(HER).find(x=>x.id===i.id)||{}).color,has=mine["color-"+i.id];
    $.append(el("div",{class:"card"},el("b",{},"Cor: "),el("b",{class:"cname"},COL[i.color]?COL[i.color][0]:i.color),
      el("div",{class:"cpick"},...Object.entries(COL).map(([k,v])=>el("button",{type:"button","aria-label":v[0],title:v[0],class:k===i.color?"on":null,onclick:()=>save("color-"+i.id,{c:k})},el("i",{style:"background:"+v[1]})))),
      has&&orig&&orig!==i.color?el("button",{class:"mini ghost",style:"margin-top:10px",onclick:()=>save("color-"+i.id,null)},"Voltar à cor original ("+(COL[orig]?COL[orig][0]:orig)+")"):null));
  }
  $.append(el("div",{class:"card"},el("b",{},"Ocasiões desta peça"),el("p",{class:"names"},"Toque para marcar onde ela entra nos looks."),
    el("div",{class:"chips wrap"},...OCV().map(([k,n])=>{const on=i.oc.includes(k);return el("button",{class:on?"on":null,"aria-pressed":String(on),onclick:()=>save("ocp-"+i.id,{l:on?i.oc.filter(x=>x!==k):i.oc.concat(k)})},n)}))));
  $.append(el("div",{class:"row"},who==="t"&&el("button",{onclick:()=>save("hide-"+i.id,{h:hidden(i.id)?0:1})},hidden(i.id)?"Voltar a usar":"Não sugerir"),
    i.user?el("button",{onclick:e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Toque de novo para excluir";return}piece=null;save(i.id,null);assets?.delete(i.asset).catch(()=>{})}},"Excluir"):null));
  const back=el("span");
  $.append(back);
  let every=who==="t"&&hidden(i.id)?[]:looksWith(who,i);
  const ocs=Object.keys(OC).filter(o=>every.some(l=>l.oc===o));
  if(pf!=="all"&&!ocs.includes(pf))pf="all";
  opts=pf==="all"?every:every.filter(l=>l.oc===pf);
  if(ocs.length>1)$.append(el("h2",{},"Sugestões por ocasião"),el("div",{class:"row"},...[["all","Todas"]].concat(ocs.map(o=>[o,OC[o]])).map(([k,n])=>el("button",{class:pf===k?"main":null,"aria-pressed":String(pf===k),onclick:()=>{pf=k;idx=0;render()}},n))));
  idx=Math.min(idx,Math.max(opts.length-1,0));look=opts[idx]||null;if(look&&sw[swk(look)])look.ids=sw[swk(look)];
  $.append(el("h2",{},"Looks com esta peça"));
  if(!look){$.append(el("p",{class:"card"},who==="t"&&hidden(i.id)?"Esta peça está marcada como “Não sugerir”.":"Ainda não há looks com esta peça."));return}
  const fk="fav-"+look.oc+"-"+look.ids.slice().sort().join("-");
  $.append(lookCard(look.ids,look.oc,look),
    el("div",{class:"pager"},el("button",{"aria-label":"Look anterior",disabled:opts.length<2,onclick:()=>step(-1)},"‹"),el("span",{role:"status"},(idx+1)+" de "+opts.length),el("button",{"aria-label":"Próximo look",disabled:opts.length<2,onclick:()=>step(1)},"›")),
    el("div",{class:"row"},el("button",{class:"main",onclick:()=>save(fk,mine[fk]?null:{oc:look.oc,ids:look.ids})},mine[fk]?"♥ Favoritado":"♡ Favoritar")));
}
async function shrink(file){
  const url=URL.createObjectURL(file),img=new Image();img.src=url;await img.decode();
  const s=Math.min(1,900/Math.max(img.width,img.height)),c=el("canvas");c.width=img.width*s;c.height=img.height*s;
  const g=c.getContext("2d");g.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
  // foto já recortada (com transparência) fica em PNG; foto comum continua em JPEG leve
  const px=g.getImageData(0,0,c.width,c.height).data;let alpha=false;
  for(let i=3;i<px.length;i+=4*7){if(px[i]<250){alpha=true;break}}
  return new Promise(r=>alpha?c.toBlob(r,"image/png"):c.toBlob(r,"image/jpeg",.85));
}
function addForm(){
  title(who==="l"?"Peça de "+N2():"Nova peça","O app tira o fundo da foto sozinho");
  const file=el("input",{type:"file",accept:"image/*"}),name=el("input",{type:"text",maxlength:"40",placeholder:"Ex.: Dry fit cinza Nike"});
  const cat=el("select",{},...Object.entries(who==="l"?CATL:CAT).map(([k,n])=>el("option",{value:k},n)));
  const cor={value:"preto"},chosen=el("b",{class:"cname"},COL.preto[0]),hint=el("p",{class:"cutmsg"}),pick=el("div",{class:"cpick"});
  let manualColor=false;
  const setCor=(k,manual)=>{cor.value=k;if(manual)manualColor=true;chosen.textContent=COL[k][0];pick.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.k===k))};
  for(const[k,v]of Object.entries(COL))pick.append(el("button",{type:"button","data-k":k,class:k==="preto"?"on":null,"aria-label":v[0],title:v[0],onclick:()=>{setCor(k,true);hint.textContent=""}},el("i",{style:"background:"+v[1]})));
  const autoColor=()=>{if(manualColor)return;const c=mode==="cut"&&res&&res.ok?res.canvas:src,k=c&&detectColor(c,COL);if(k){setCor(k,false);hint.textContent="Cor detectada pela foto. Toque em outra se não estiver certo."}};
  const boxes=OCV().map(([k,n])=>el("label",{class:"chk"},el("input",{type:"checkbox",value:k}),n));
  const msg=el("p",{role:"status"});
  // recorte automático
  let src=null,res=null,mode="cut";
  const prev=el("div",{class:"cutprev",hidden:true}),cm=el("p",{class:"cutmsg"}),
    tolIn=el("input",{type:"range",min:"10",max:"80",value:"30",step:"1","aria-label":"Sensibilidade do recorte"}),
    tolBox=el("label",{class:"tol",hidden:true},"Sensibilidade",tolIn),
    seg=el("div",{class:"seg",hidden:true},...[["cut","Sem fundo"],["orig","Original"]].map(([k,n])=>el("button",{type:"button",class:k==="cut"?"on":null,onclick:()=>{mode=k;paint()}},n)));
  let tmr=null;
  function paint(){
    seg.querySelectorAll("button").forEach((b,i)=>b.classList.toggle("on",(i===0)===(mode==="cut")));
    tolBox.hidden=mode!=="cut";prev.textContent="";
    const c=mode==="cut"&&res?res.canvas:src;if(c){const v=document.createElement("canvas");v.width=c.width;v.height=c.height;v.getContext("2d").drawImage(c,0,0);prev.append(v)}
    cm.textContent=mode==="cut"&&res&&!res.ok?res.why:"";
    autoColor();
  }
  function run(){if(!src)return;res=cutout(src,+tolIn.value);if(!res.ok&&mode==="cut"&&tolIn.dataset.auto==="1"){}paint()}
  tolIn.oninput=()=>{clearTimeout(tmr);tmr=setTimeout(run,60)};
  file.onchange=async()=>{
    const f=file.files[0];if(!f)return;cm.textContent="Tirando o fundo…";
    try{src=await loadCanvas(f);prev.hidden=seg.hidden=false;mode="cut";run()}
    catch(e){src=null;cm.textContent="Não consegui abrir essa foto."}
  };
  const ok=el("button",{class:"main",onclick:async()=>{
    const f=file.files[0],o=boxes.map(b=>b.firstChild).filter(x=>x.checked).map(x=>x.value);
    if(!f||!name.value.trim()||!o.length){msg.textContent="Escolha a foto, dê um nome e marque ao menos uma ocasião.";return}
    if(!assets||!col){msg.textContent="Armazenamento indisponível neste navegador.";return}
    ok.disabled=true;msg.textContent="Salvando…";
    try{
      const blob=mode==="cut"&&res&&res.ok?await new Promise(r=>res.canvas.toBlob(r,"image/png")):await shrink(f);
      const a=await assets.upload(blob),k="item-"+Date.now(),d={cat:cat.value,name:name.value.trim(),color:cor.value,oc:o,asset:a.id,who};
      await col.doc(k).set(d);mine[k]=d;piece=null;$.textContent="";render();
    }catch(e){ok.disabled=false;msg.textContent="Não consegui salvar essa foto. Tente outra ou tente de novo."}
  }},"Salvar peça");
  $.append(el("label",{},"Foto",file),prev,seg,tolBox,cm,el("label",{},"Nome",name),el("label",{},"Tipo",cat),el("label",{},"Cor: ",chosen),pick,hint,el("label",{},"Ocasiões"),...boxes,msg,el("div",{class:"row"},el("button",{onclick:()=>{piece=null;$.textContent="";render()}},"Cancelar"),ok));
}
const ICON={mix:'<svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><path d="M16.5 13v7M13 16.5h7"/></svg>',home:'<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg>',trip:'<svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 13h16"/></svg>',closet:'<svg viewBox="0 0 24 24"><path d="M12 8V7a2 2 0 1 0-2-2M12 8l8.2 5.6a1 1 0 0 1-.6 1.8H4.4a1 1 0 0 1-.6-1.8L12 8z"/><path d="M4 19h16"/></svg>',colors:'<svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="5"/><circle cx="15" cy="9" r="5"/><circle cx="12" cy="15" r="5"/></svg>',favs:'<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>'};
let lastSig="";
const b64=b=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b)});
async function backupOut(){
  const d=await store.all(),out={v:1,docs:d,blobs:{}};
  for(const id of new Set(Object.values(d).map(x=>x&&x.asset).filter(Boolean))){const b=await tx("blobs","readonly",o=>o.get(id));if(b)out.blobs[id]=await b64(b)}
  const f=new File([JSON.stringify(out)],"guarda-roupa-backup-"+new Date().toISOString().slice(0,10)+".json",{type:"application/json"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:"Backup do guarda-roupa"});return}catch(e){if(e&&e.name==="AbortError")return}}
  const a=el("a",{href:URL.createObjectURL(f),download:f.name});document.body.append(a);a.click();a.remove()}
async function backupIn(file){
  const j=JSON.parse(await file.text());if(!j||!j.docs)throw new Error("arquivo inválido");
  for(const[id,u]of Object.entries(j.blobs||{}))await tx("blobs","readwrite",o=>o.put(await_blob(u),id));
  for(const[k,v]of Object.entries(j.docs))await tx("docs","readwrite",o=>o.put(v,k));
  location.reload()}
function await_blob(u){const[h,d]=u.split(","),t=/data:([^;]+)/.exec(h)[1],bin=atob(d),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:t})}
function backupCard(){
  const msg=el("p",{class:"cutmsg"}),inp=el("input",{type:"file",accept:"application/json,.json",hidden:true,onchange:async e=>{const f=e.target.files[0];if(!f)return;try{await backupIn(f)}catch(x){msg.textContent="Não consegui ler esse arquivo."}}});
  return el("div",{class:"card"},el("b",{},"Backup"),el("p",{},"Suas peças, fotos, favoritos e viagens ficam só neste aparelho. Guarde uma cópia no iCloud ou mande para você mesmo."),
    el("div",{class:"row"},el("button",{onclick:async()=>{msg.textContent="Gerando…";try{await backupOut();msg.textContent=""}catch(x){msg.textContent="Não consegui gerar o backup."}}},"Salvar backup"),el("button",{class:"ghost",onclick:()=>inp.click()},"Restaurar")),inp,msg)}
function render(){
  const sig=[tab,oc,person,piece,who,target&&target.k].join("|");$.classList.toggle("enter",sig!==lastSig);lastSig=sig;
  if(piece==="new"&&$.querySelector("input[type=file]"))return;
  $.textContent="";
  if(tab==="home"&&oc||tab==="closet"&&piece||tab==="settings"){
    const lbl=tab==="settings"?"Início":tab==="closet"?"Roupas":target?"Mala":"Ocasiões";
    $.append(el("button",{class:"back",onclick:()=>{if(tab==="settings")go("home");else if(tab==="closet"){piece=null;look=null;$.textContent="";render()}else go(target?"trip":"home")}},el("span",{},"‹"),lbl));
  }
  views[tab]();
  if(status)$.append(el("p",{style:"font-size:13px;margin-top:18px"},status));
  const n=document.getElementById("nav");n.textContent="";
  for(const[k,t]of[["home","Início"],["mix","Montar"],["trip","Viagens"],["closet","Roupas"],["colors","Cores"],["favs","Favoritos"]]){const b=el("button",{class:k===tab?"on":null,"aria-label":t,"aria-current":k===tab?"page":null,onclick:()=>go(k)},el("span",{}),t);b.firstChild.innerHTML=ICON[k];n.append(b)}
}
render();
// ---- armazenamento local (IndexedDB) ----
var IDB=new Promise((ok,no)=>{const r=indexedDB.open("guarda-roupa",1);
  r.onupgradeneeded=()=>{r.result.createObjectStore("docs");r.result.createObjectStore("blobs")};
  r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
var tx=async(st,mode,fn)=>{const d=await IDB;return new Promise((ok,no)=>{const t=d.transaction(st,mode),r=fn(t.objectStore(st));t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)})};
var store={
  doc:k=>({set:v=>tx("docs","readwrite",o=>o.put(v,k)),delete:()=>tx("docs","readwrite",o=>o.delete(k))}),
  all:async()=>{const d=await IDB;return new Promise((ok,no)=>{const out={},c=d.transaction("docs").objectStore("docs").openCursor();
    c.onsuccess=()=>{const x=c.result;if(x){out[x.key]=x.value;x.continue()}else ok(out)};c.onerror=()=>no(c.error)})}
};
var blobs={
  upload:async b=>{const id="b"+Date.now()+Math.random().toString(36).slice(2,7);await tx("blobs","readwrite",o=>o.put(b,id));
    // mostra a foto na hora, sem esperar o service worker
    blobURL[id]=URL.createObjectURL(b);return{id}},
  delete:id=>tx("blobs","readwrite",o=>o.delete(id))
};
var blobURL=blobURL||{};
(async()=>{
  try{
    col=store;assets=blobs;
    mine=await store.all();
    // troca /_blob/<id> por URLs locais
    const ids=[...new Set(Object.values(mine).map(d=>d&&d.asset).filter(Boolean))];
    await Promise.all(ids.map(async id=>{const b=await tx("blobs","readonly",o=>o.get(id));if(b)blobURL[id]=URL.createObjectURL(b)}));
    applyPrefs();applyOc();status="";render();
    if(mine["wx-place"]){const c=mine["wxc-home"];if(c)WX.mem.home=c;wxApplyHome();render();wxRefreshHome()}
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
  }catch(e){status="Salvamento indisponível neste navegador.";render()}
})();
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
