// Recorte automático de fundo liso, direto no aparelho (sem enviar a foto a lugar nenhum).
// Funciona melhor com a peça sobre uma superfície lisa de cor diferente da peça.
async function loadCanvas(file,max=900){
  const url=URL.createObjectURL(file),img=new Image();img.src=url;await img.decode();
  const s=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement("canvas");
  c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));
  c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);return c;
}
// tol: 10 (rigoroso) a 80 (agressivo). Devolve {canvas, ok, why}
function cutout(src,tol=30){
  const w=src.width,h=src.height,d=src.getContext("2d").getImageData(0,0,w,h).data,n=w*h;
  const Y=new Float32Array(n),U=new Float32Array(n),V=new Float32Array(n);
  for(let i=0;i<n;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2],y=.299*r+.587*g+.114*b;Y[i]=y;U[i]=b-y;V[i]=r-y}
  // cor do fundo = mediana da borda da foto
  const bi=[];for(let x=0;x<w;x++){bi.push(x,(h-1)*w+x)}for(let y=0;y<h;y++){bi.push(y*w,y*w+w-1)}
  const med=a=>{const s=Float32Array.from(a).sort();return s[s.length>>1]};
  const by=med(bi.map(i=>Y[i])),bu=med(bi.map(i=>U[i])),bv=med(bi.map(i=>V[i]));
  // distância: crominância pesa cheio; luminosidade pesa pouco (sombras suaves contam como fundo)
  const dist=new Float32Array(n);
  for(let i=0;i<n;i++){const a=(Y[i]-by)*.35,b=U[i]-bu,c=V[i]-bv;dist[i]=Math.sqrt(a*a+b*b+c*c)}
  let uni=0;for(const i of bi)if(dist[i]<=tol*1.5)uni++;uni/=bi.length;
  // preenche a partir das bordas
  const bg=new Uint8Array(n),st=new Int32Array(n);let sp=0;
  for(const i of bi)if(dist[i]<=tol&&!bg[i]){bg[i]=1;st[sp++]=i}
  while(sp){const i=st[--sp],x=i%w,y=(i-x)/w;
    if(x>0&&!bg[i-1]&&dist[i-1]<=tol){bg[i-1]=1;st[sp++]=i-1}
    if(x<w-1&&!bg[i+1]&&dist[i+1]<=tol){bg[i+1]=1;st[sp++]=i+1}
    if(y>0&&!bg[i-w]&&dist[i-w]<=tol){bg[i-w]=1;st[sp++]=i-w}
    if(y<h-1&&!bg[i+w]&&dist[i+w]<=tol){bg[i+w]=1;st[sp++]=i+w}}
  // fica só a peça: o pedaço (não-fundo) com mais área na região central da foto.
  // Pessoas, pés, piso e outros objetos soltos nas bordas viram fundo.
  {const comp=new Int32Array(n),cx0=w*.2,cx1=w*.8,cy0=h*.25,cy1=h*.75;let best=0,bestC=-1,id=0;const cs=[];
   for(let s0=0;s0<n;s0++){if(bg[s0]||comp[s0])continue;id++;let c=0,p2=0;st[p2++]=s0;comp[s0]=id;
     while(p2){const i=st[--p2],x=i%w,y=(i-x)/w;if(x>=cx0&&x<cx1&&y>=cy0&&y<cy1)c++;
       if(x>0&&!bg[i-1]&&!comp[i-1]){comp[i-1]=id;st[p2++]=i-1}
       if(x<w-1&&!bg[i+1]&&!comp[i+1]){comp[i+1]=id;st[p2++]=i+1}
       if(y>0&&!bg[i-w]&&!comp[i-w]){comp[i-w]=id;st[p2++]=i-w}
       if(y<h-1&&!bg[i+w]&&!comp[i+w]){comp[i+w]=id;st[p2++]=i+w}}
     cs[id]=c;if(c>bestC){bestC=c;best=id}}
   // peças listradas ou estampadas se partem em vários pedaços: guarda os que também passam pelo centro
   if(best)for(let i=0;i<n;i++)if(!bg[i]&&cs[comp[i]]<bestC*.08)bg[i]=1}
  // borda suave: perto do fundo, a transparência acompanha a distância da cor
  const near=new Uint8Array(n);
  for(let pass=0;pass<2;pass++){const prev=pass?near:bg,nx=new Uint8Array(n);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;
      nx[i]=prev[i]||(x>0&&prev[i-1])||(x<w-1&&prev[i+1])||(y>0&&prev[i-w])||(y<h-1&&prev[i+w])?1:0}
    near.set(nx)}
  let a=new Float32Array(n),fg=0;
  for(let i=0;i<n;i++){
    if(bg[i])a[i]=0;else if(near[i])a[i]=Math.min(1,Math.max(0,(dist[i]-tol*.45)/(tol*.7)));else a[i]=1;
    if(a[i]>.5)fg++}
  const b2=new Float32Array(n);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0,c=0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx>=0&&xx<w&&yy>=0&&yy<h){s+=a[yy*w+xx];c++}}
    b2[y*w+x]=s/c}
  const out=document.createElement("canvas");out.width=w;out.height=h;
  const g=out.getContext("2d"),im=g.createImageData(w,h);
  let x0=w,y0=h,x1=0,y1=0;
  for(let i=0;i<n;i++){im.data[i*4]=d[i*4];im.data[i*4+1]=d[i*4+1];im.data[i*4+2]=d[i*4+2];
    const al=Math.round(b2[i]*255);im.data[i*4+3]=al;
    if(al>40){const x=i%w,y=(i-x)/w;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
  g.putImageData(im,0,0);
  const frac=fg/n;
  if(uni<.6)return{canvas:out,ok:false,why:"O fundo não parece liso. Tire a foto com a peça sobre uma superfície lisa e de outra cor."};
  if(frac<.03||x1<=x0)return{canvas:out,ok:false,why:"Não achei a peça. Tente aumentar a sensibilidade ou use uma superfície de cor bem diferente."};
  if(frac>.97)return{canvas:out,ok:false,why:"Quase nada foi removido. Aumente a sensibilidade."};
  const pad=Math.round(Math.max(w,h)*.03),cx=Math.max(0,x0-pad),cy=Math.max(0,y0-pad),cw=Math.min(w,x1+pad)-cx,ch=Math.min(h,y1+pad)-cy;
  const crop=document.createElement("canvas");crop.width=cw;crop.height=ch;crop.getContext("2d").drawImage(out,cx,cy,cw,ch,0,0,cw,ch);
  return{canvas:crop,ok:true,why:""};
}


// ---- cor dominante da peça ----
function _lab(r,g,b){const f=v=>{v/=255;return v>.04045?Math.pow((v+.055)/1.055,2.4):v/12.92},R=f(r),G=f(g),B=f(b);
  const x=(R*.4124+G*.3576+B*.1805)/.95047,y=R*.2126+G*.7152+B*.0722,z=(B*.9505+G*.1192+R*.0193)/1.08883,h=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
  return[116*h(y)-16,500*(h(x)-h(y)),200*(h(y)-h(z))]}
function detectColor(cv,palette){
  const w=cv.width,h=cv.height,d=cv.getContext("2d").getImageData(0,0,w,h).data,px=[];
  let x0=w,x1=0,y0=h,y1=0,any=false;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>200){any=true;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(!any){x0=0;y0=0;x1=w-1;y1=h-1}
  // miolo da peça: 30% centrais da caixa, para fugir de gola, punho e bordas
  const cx=(x0+x1)/2,cy=(y0+y1)/2,rx=(x1-x0)*.18,ry=(y1-y0)*.18;
  for(let y=Math.max(0,cy-ry|0);y<=Math.min(h-1,cy+ry);y+=2)for(let x=Math.max(0,cx-rx|0);x<=Math.min(w-1,cx+rx);x+=2){const i=(y*w+x)*4;if(d[i+3]>200)px.push([d[i],d[i+1],d[i+2]])}
  if(px.length<20)return null;
  // com sombra ou flash a peça "desbota" para cinza: fica só com os pixels de cor mais viva da região
  if(px.length>60){const ch=p=>{const l=_lab(p[0],p[1],p[2]);return Math.hypot(l[1],l[2])};px.sort((m,n)=>ch(n)-ch(m));px.length=Math.ceil(px.length*.5)}
  const med=k=>{const a=px.map(p=>p[k]).sort((m,n)=>m-n);return a[a.length>>1]},m=[med(0),med(1),med(2)],L=_lab(m[0],m[1],m[2]),Lc=Math.hypot(L[1],L[2]),Lh=Math.atan2(L[2],L[1])*180/Math.PI;
  let best=null,bd=1e9;
  for(const[k,v]of Object.entries(palette)){if(k==="multi")continue;const hx=v[1],c=_lab(parseInt(hx.slice(1,3),16),parseInt(hx.slice(3,5),16),parseInt(hx.slice(5,7),16)),
    cc=Math.hypot(c[1],c[2]),ch=Math.atan2(c[2],c[1])*180/Math.PI;let dh=Math.abs(Lh-ch);if(dh>180)dh=360-dh;
    const dist=Math.hypot(L[0]-c[0],(L[1]-c[1])*1.2,(L[2]-c[2])*1.2)+dh*.35*Math.min(1,Math.min(Lc,cc)/30);
    if(dist<bd){bd=dist;best=k}}
  return best}
