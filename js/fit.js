// Provador de colagem: as peças do look sobre a foto da pessoa (arrastar, aumentar, girar)
const FIT_DEF={cap:[50,9,26],glass:[50,16,20],top:[50,36,58],bottom:[50,66,40],shoe:[50,92,42],watch:[22,52,9],dress:[50,50,58],swim:[50,48,50],bag:[78,56,20],acc:[64,30,12],sock:[50,95,14]};
let fitRoot=null;
function closeFit(){if(fitRoot){fitRoot.remove();fitRoot=null;document.body.style.overflow=""}}
async function fitPhoto(file){
  const c=await loadCanvas(file,1400),blob=await new Promise(r=>c.toBlob(r,"image/jpeg",.88));
  const old=mine.model&&mine.model.asset;
  const a=await assets.upload(blob);await save("model",{asset:a.id});
  if(old&&old!==a.id)assets.delete(old).catch(()=>{});
}
function openFit(parts){
  closeFit();
  const root=el("div",{class:"fit",role:"dialog","aria-label":"Provador"});fitRoot=root;document.body.append(root);document.body.style.overflow="hidden";
  let items=parts.map(i=>{const d=FIT_DEF[i.cat]||[50,50,30];return{k:i.id,i,x:d[0],y:d[1],w:d[2],r:0,on:true}});
  let sel=null,aspect=0.75,bgUrl=null;
  const bar=(extra)=>el("div",{class:"fit-bar"},el("button",{class:"pill",onclick:closeFit},"‹ Fechar"),el("b",{},"Provador"),extra||el("span"));
  async function show(){
    root.textContent="";
    const m=mine.model,url=m&&blobURL[m.asset];
    if(!url){
      const inp=el("input",{type:"file",accept:"image/*"}),msg=el("p",{class:"cutmsg"});
      inp.onchange=async()=>{const f=inp.files[0];if(!f)return;msg.textContent="Salvando…";try{await fitPhoto(f);show()}catch(e){msg.textContent="Não consegui abrir essa foto."}};
      root.append(bar(),el("div",{class:"fit-body"},el("div",{class:"card"},el("b",{},"Sua foto"),
        el("p",{},"Escolha uma foto sua de corpo inteiro, de frente, com fundo simples. Depois você arrasta cada peça do look para o lugar."),
        el("p",{class:"names"},"A foto fica só neste celular, junto do backup. Não é enviada para lugar nenhum."),inp,msg)));
      return;
    }
    bgUrl=url;
    const img=new Image();img.src=url;try{await img.decode()}catch(e){}
    aspect=img.naturalWidth&&img.naturalHeight?img.naturalWidth/img.naturalHeight:0.75;
    const stage=el("div",{class:"fit-stage"}),bg=el("img",{src:url,alt:"Minha foto",draggable:"false"});stage.append(bg);
    const els=new Map();
    const place=it=>{const e=els.get(it.k);if(!e)return;e.style.left=it.x+"%";e.style.top=it.y+"%";e.style.width=it.w+"%";e.style.transform="translate(-50%,-50%) rotate("+it.r+"deg)";e.style.display=it.on?"":"none";e.classList.toggle("sel",sel===it)};
    const mount=()=>{for(const it of items){let e=els.get(it.k);if(!e){e=el("img",{class:"fp",src:it.i.src,alt:it.i.name,draggable:"false","data-k":it.k});els.set(it.k,e)}stage.append(e);place(it)}};
    const size=()=>{const avail=Math.max(200,innerHeight-330),w=Math.min(root.clientWidth-24,avail*aspect);stage.style.width=w+"px";stage.style.height=w/aspect+"px"};
    // gestos: um dedo arrasta, dois dedos aumentam e giram
    const ptrs=new Map();let g=null;
    stage.addEventListener("pointerdown",e=>{const t=e.target.closest(".fp");if(!t&&!ptrs.size){sel=null;items.forEach(place);panel();return}
      if(!t)return;const it=items.find(x=>x.k===t.dataset.k);if(!it)return;
      if(!ptrs.size){sel=it;items=items.filter(x=>x!==it).concat(it);stage.append(t)}
      ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});try{stage.setPointerCapture(e.pointerId)}catch(x){}
      start(e);items.forEach(place);panel();e.preventDefault()});
    function start(e){if(!sel)return;if(ptrs.size===1)g={m:"d",sx:e.clientX,sy:e.clientY,ox:sel.x,oy:sel.y};
      else if(ptrs.size>=2){const[a,b]=[...ptrs.values()];g={m:"p",d:Math.hypot(a.x-b.x,a.y-b.y)||1,a:Math.atan2(b.y-a.y,b.x-a.x),w:sel.w,r:sel.r}}}
    stage.addEventListener("pointermove",e=>{if(!ptrs.has(e.pointerId)||!sel||!g)return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});const R=stage.getBoundingClientRect();
      if(g.m==="d"&&ptrs.size===1){sel.x=g.ox+(e.clientX-g.sx)/R.width*100;sel.y=g.oy+(e.clientY-g.sy)/R.height*100}
      else if(g.m==="p"&&ptrs.size>=2){const[a,b]=[...ptrs.values()];sel.w=Math.max(4,Math.min(150,g.w*Math.hypot(a.x-b.x,a.y-b.y)/g.d));sel.r=g.r+(Math.atan2(b.y-a.y,b.x-a.x)-g.a)*180/Math.PI}
      place(sel);syncSliders()});
    const up=e=>{ptrs.delete(e.pointerId);if(sel&&ptrs.size){const p=[...ptrs.values()][0];start({clientX:p.x,clientY:p.y})}else g=null};
    stage.addEventListener("pointerup",up);stage.addEventListener("pointercancel",up);
    // painel
    const pan=el("div",{class:"fit-panel"});let sw_,sr_;
    function syncSliders(){if(sw_&&sel){sw_.value=sel.w;sr_.value=sel.r}}
    function panel(){
      pan.textContent="";
      const chips=el("div",{class:"fit-chips"},...items.slice().sort((a,b)=>parts.findIndex(p=>p.id===a.k)-parts.findIndex(p=>p.id===b.k)).map(it=>el("button",{class:(it.on?"on ":"")+(sel===it?"cur":""),onclick:()=>{if(it.on&&sel===it)it.on=false,sel=null;else{it.on=true;sel=it}items=items.filter(x=>x!==it).concat(it);mount();panel()}},el("img",{src:it.i.src,alt:it.i.name}))));
      pan.append(chips);
      if(sel){
        sw_=el("input",{type:"range",min:"4",max:"150",step:"0.5",value:sel.w,"aria-label":"Tamanho",oninput:e=>{sel.w=+e.target.value;place(sel)}});
        sr_=el("input",{type:"range",min:"-180",max:"180",step:"1",value:sel.r,"aria-label":"Giro",oninput:e=>{sel.r=+e.target.value;place(sel)}});
        pan.append(el("p",{class:"names"},sel.i.name+" · arraste na foto, ou use dois dedos para aumentar e girar"),el("label",{},"Tamanho",sw_),el("label",{},"Giro",sr_),
          el("div",{class:"row"},el("button",{class:"mini",onclick:()=>{items=items.filter(x=>x!==sel).concat(sel);mount();panel()}},"Trazer para frente"),el("button",{class:"mini ghost",onclick:()=>{sel.on=false;sel=null;items.forEach(place);panel()}},"Tirar")));
      }else pan.append(el("p",{class:"names"},"Toque numa peça na foto (ou nas miniaturas) para ajustar."));
    }
    const save_=el("button",{class:"pill",onclick:async e=>{const b=e.currentTarget;b.textContent="Gerando…";try{await fitExport(url,items.filter(x=>x.on))}finally{b.textContent="Salvar"}}},"Salvar");
    const foot=el("div",{class:"row"},el("button",{class:"mini ghost",onclick:()=>{const inp=el("input",{type:"file",accept:"image/*"});inp.onchange=async()=>{if(inp.files[0]){await fitPhoto(inp.files[0]);show()}};inp.click()}},"Trocar minha foto"),
      el("button",{class:"mini ghost",onclick:async()=>{const a=mine.model&&mine.model.asset;await save("model",null);if(a)assets.delete(a).catch(()=>{});show()}},"Apagar minha foto"));
    root.append(bar(save_),el("div",{class:"fit-body"},stage,pan,foot));
    size();mount();panel();
    addEventListener("resize",size);
  }
  show();
}
async function fitExport(url,list){
  const bg=new Image();bg.src=url;await bg.decode();
  const W=Math.min(1400,bg.naturalWidth),H=Math.round(W*bg.naturalHeight/bg.naturalWidth),c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");
  g.drawImage(bg,0,0,W,H);
  for(const it of list){const im=new Image();im.src=it.i.src;try{await im.decode()}catch(e){continue}
    const w=it.w/100*W,h=w*im.naturalHeight/im.naturalWidth;g.save();g.translate(it.x/100*W,it.y/100*H);g.rotate(it.r*Math.PI/180);g.drawImage(im,-w/2,-h/2,w,h);g.restore()}
  const blob=await new Promise(r=>c.toBlob(r,"image/png")),f=new File([blob],"provador.png",{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:"Provador"});return}catch(e){if(e&&e.name==="AbortError")return}}
  const a=el("a",{href:URL.createObjectURL(f),download:f.name});document.body.append(a);a.click();a.remove();
}
