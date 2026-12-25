/* The 3D opening. Every surface that shows a product is one of the shop's own photos, flattened and wrapped onto a model. */
/* Runs in a worker where the browser allows it, so loading and drawing never hold up scrolling. st: {w,h,dpr,p,mx,my,dark,on,calm} */
self.makeScene=async function(cv,st,ready){
const T=THREE,R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});R.setClearColor(0,0);
const breathe=()=>new Promise(r=>setTimeout(r,0)),mk=d=>self.document?Object.assign(document.createElement('canvas'),{width:d,height:d}):new OffscreenCanvas(d,d);
R.shadowMap.enabled=true;R.shadowMap.type=T.VSMShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const S=new T.Scene(),C=new T.PerspectiveCamera(28,1,.1,60);C.position.z=14;
const load=async n=>{const b=await(await fetch('tex/'+n)).blob(),t=new T.Texture(await createImageBitmap(b,{imageOrientation:'flipY',premultiplyAlpha:'none'}));t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;return t};
const[back,fo,jbl,ps]=await Promise.all(['back.jpg','f_orange.jpg','jbl.jpg','ps5.webp'].map(load));await breathe();
/* studio reflections */
const env=new T.Scene();env.background=new T.Color(0x3a3836);
for(const[x,y,z,w,h,c]of[[0,6,2,8,3,4.5],[-6,1,1,2,8,4],[6,0,1,1.4,8,5],[0,-5,3,8,2,1]]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c,c*.97,c*.92),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m)}
S.environment=new T.PMREMGenerator(R).fromScene(env,.03,.1,20).texture;await breathe();
const sun=new T.DirectionalLight(0xfff1df,2.4);sun.position.set(-4.5,6,8);sun.castShadow=true;sun.shadow.mapSize.set(512,512);sun.shadow.radius=5;sun.shadow.blurSamples=8;sun.shadow.bias=-.0006;
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:26});S.add(sun);
const shM=new T.ShadowMaterial({opacity:.24}),shW=new T.Mesh(new T.PlaneGeometry(40,40),shM);shW.position.z=-1.29;shW.receiveShadow=true;S.add(shW);
const root=new T.Group();S.add(root);
const rr=(w,h,r)=>{const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s};
const PW=.96,PH=2,PD=.112;
const uv=(g,w=PW,h=PH,ox=0,oy=0)=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+ox)/w+.5,(p.getY(i)+oy)/h+.5);return g};
const bodyG=new T.ExtrudeGeometry(rr(PW-.03,PH-.03,.165),{depth:PD-.05,bevelEnabled:true,bevelThickness:.025,bevelSize:.015,bevelSegments:5,curveSegments:20});bodyG.translate(0,0,-(PD-.05)/2);
const faceG=uv(new T.ShapeGeometry(rr(PW-.012,PH-.012,.168),20));
const shadow=o=>(o.traverse(m=>{if(m.isMesh&&!m.userData.flat){m.castShadow=true}}),o);
function phone(col,front,bk){
 const g=new T.Group(),metal=new T.MeshStandardMaterial({color:col,metalness:.85,roughness:.32});
 g.add(new T.Mesh(bodyG,metal));
 const f=new T.Mesh(faceG,new T.MeshStandardMaterial({color:0x111111,map:front,emissive:0xffffff,emissiveMap:front,emissiveIntensity:.85,roughness:.12,envMapIntensity:.22}));f.position.z=PD/2+.002;g.add(f);
 for(const[x,y,h]of[[-PW/2,.52,.1],[-PW/2,.3,.2],[-PW/2,.05,.2],[PW/2,.3,.24],[PW/2,-.28,.2]]){const b=new T.Mesh(new T.BoxGeometry(.018,h,.045),metal);b.position.set(x,y,0);g.add(b)}
 if(bk){const k=new T.Group();k.rotation.y=Math.PI;
  const pm=new T.MeshStandardMaterial({map:bk,metalness:.2,roughness:.45,envMapIntensity:.8,emissive:0xffffff,emissiveMap:bk,emissiveIntensity:.14});
  const p=new T.Mesh(faceG,pm);p.position.z=PD/2+.002;k.add(p);
  /* camera, in millimetres measured on the photo (body 71.9 x 150). mm(x from centre, y from the top edge) */
  const U=PW/71.9,at=(o,x,y,z)=>(o.position.set(x*U,PH/2-y*U,z),k.add(o),o),disc=(r,m)=>new T.Mesh(new T.CircleGeometry(r*U,56),m);
  const alu=new T.MeshStandardMaterial({color:0xf0935c,metalness:.3,roughness:.42,envMapIntensity:.9,emissive:0xf0935c,emissiveIntensity:.16});
  const rim=new T.MeshStandardMaterial({color:0xf3a273,metalness:.85,roughness:.22,envMapIntensity:1.4});
  const tex=(d,f)=>{const c=mk(d);f(c.getContext('2d'),d);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
  const PWm=66.6,PHm=40.4,PT=2.7,base=PD/2,TOP=base+3.1*U;
  const ao=new T.Mesh(new T.PlaneGeometry(PWm*1.16*U,PHm*1.3*U),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(256,(x,d)=>{x.shadowColor='rgba(70,22,0,.85)';x.shadowBlur=16;x.shadowOffsetX=d*2;x.fillStyle='#000';x.beginPath();x.roundRect?x.roundRect(-d*2+22,34,d-44,d-70,46):x.rect(-d*2+22,34,d-44,d-70);x.fill()})}));at(ao,0,PT+PHm/2+1.1,base+.004);ao.userData.flat=1;
  const pg=new T.ExtrudeGeometry(rr((PWm-2.4)*U,(PHm-2.4)*U,11.2*U),{depth:1.7*U,bevelEnabled:true,bevelThickness:1.4*U,bevelSize:1.2*U,bevelSegments:8,curveSegments:28});at(new T.Mesh(pg,alu),0,PT+PHm/2,base);
  const prof=[[8.3,0],[8.3,1.5],[8.12,1.95],[7.8,2.15],[7.45,2.1],[7.2,1.85],[7.1,1.2]].map(a=>new T.Vector2(a[0]*U,a[1]*U)),ringG=new T.LatheGeometry(prof,72);ringG.rotateX(Math.PI/2);
  const glassT=tex(512,(x,d)=>{const r=d/2,g=(a,...s)=>{const q=x.createRadialGradient(r,r,0,r,r,r*a);s.forEach(([o,c])=>q.addColorStop(o,c));x.fillStyle=q;x.beginPath();x.arc(r,r,r*a,0,7);x.fill()};
   x.fillStyle='#050506';x.fillRect(0,0,d,d);g(1,[0,'#0b0c10'],[.8,'#060607'],[1,'#000']);g(.62,[0,'#10131b'],[.86,'#0b0d13'],[.93,'#1b1e27'],[1,'#07080a']);g(.42,[0,'#04050a'],[.55,'#0a0d18'],[.82,'#121521'],[1,'#050609']);g(.17,[0,'#000'],[.8,'#020309'],[1,'#1c2030']);
   x.globalAlpha=.5;x.fillStyle='#7f8fc9';x.beginPath();x.ellipse(r*.84,r*.82,r*.07,r*.045,-.7,0,7);x.fill();x.globalAlpha=.22;x.fillStyle='#a67fc4';x.beginPath();x.ellipse(r*1.17,r*1.2,r*.1,r*.055,-.7,0,7);x.fill()});
  const gm=new T.MeshStandardMaterial({map:glassT,emissive:0xffffff,emissiveMap:glassT,emissiveIntensity:.5,roughness:.16,envMapIntensity:.14});
  for(const[x,y]of[[-23.4,PT+10.3],[-23.4,PT+30.1],[-5.4,PT+20.2]]){at(new T.Mesh(ringG,rim),x,y,TOP-.001);at(disc(7.25,gm),x,y,TOP+1.55*U)}
  const edge=new T.MeshStandardMaterial({color:0xa9572b,metalness:.7,roughness:.4});
  const flash=tex(256,(x,d)=>{const r=d/2,q=x.createRadialGradient(r,r,0,r,r,r);[[0,'#fffdf4'],[.2,'#f3eee2'],[.3,'#c9c4bb'],[.5,'#e9e4da'],[.62,'#b9b4ac'],[.85,'#d8d3ca'],[1,'#8d8881']].forEach(([o,c])=>q.addColorStop(o,c));x.fillStyle=q;x.fillRect(0,0,d,d)});
  at(disc(3.65,edge),24.6,PT+10.6,TOP+.001);at(disc(3.35,new T.MeshStandardMaterial({map:flash,roughness:.25,envMapIntensity:.6})),24.6,PT+10.6,TOP+.002);
  at(disc(.55,new T.MeshBasicMaterial({color:0x2a0f04})),24.6,PT+20.2,TOP+.002);
  at(disc(3.65,edge),24.6,PT+29.8,TOP+.001);at(disc(3.35,new T.MeshStandardMaterial({color:0x17171a,roughness:.2,envMapIntensity:.35})),24.6,PT+29.8,TOP+.002);
  g.add(k)}
 return shadow(g)}
const hero=phone(0xd0622a,fo,back);root.add(hero);
const fan=[0x2a2a2c,0xd9d8d4,0x7a2437,0x7f9cc4].map(c=>{const p=phone(c,fo);root.add(p);return p});
/* shelf */
const shelf=new T.Group();root.add(shelf);
const bg=new T.ExtrudeGeometry(rr(3.12,1.05,.12),{depth:.1,bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelSegments:4,curveSegments:12});bg.rotateX(-Math.PI/2);
const board=new T.Mesh(bg,new T.MeshStandardMaterial({color:0xf4551f,roughness:.34,envMapIntensity:.55}));board.position.set(0,-1.12,-.35);shelf.add(board);
const pr=[[0,0],[.25,0],[.35,.03],[.385,.1],[.395,.3],[.4,.95],[.395,1.6],[.385,1.8],[.35,1.87],[.25,1.9],[0,1.9]].map(a=>new T.Vector2(...a));
const jg=new T.LatheGeometry(pr,64);jg.translate(0,-.95,0);{const p=jg.attributes.position,u=jg.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)/.4)*.47+.51,(p.getY(i)/1.9)*.95+.51)}
const spk=new T.Mesh(jg,new T.MeshStandardMaterial({map:jbl,roughness:.75,emissive:0xffffff,emissiveMap:jbl,emissiveIntensity:.22}));spk.position.set(1.08,-.05,-.3);shelf.add(spk);
const ph=2.55,pw=ph*ps.image.width/ps.image.height,con=new T.Mesh(new T.PlaneGeometry(pw,ph),new T.MeshStandardMaterial({map:ps,alphaTest:.04,transparent:true,side:2,roughness:.6,emissive:0xffffff,emissiveMap:ps,emissiveIntensity:.3}));con.position.set(-.98,-1+ph/2-.01,-.55);con.rotation.y=.12;con.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:ps,alphaTest:.5});shelf.add(con);shadow(shelf);board.receiveShadow=true;
/* motion: [progress, ...values], eased between stops */
const kf=(k,p)=>{if(p<=k[0][0])return k[0].slice(1);for(let i=1;i<k.length;i++)if(p<=k[i][0]){let t=(p-k[i-1][0])/(k[i][0]-k[i-1][0]);t=t*t*(3-2*t);return k[i].slice(1).map((v,j)=>k[i-1][j+1]+(v-k[i-1][j+1])*t)}return k[k.length-1].slice(1)};
const P=Math.PI,HK=[[0,.12,0,.3,0,P+.38,0],[.1,.12,0,.3,0,P+.38,0],[.24,0,.05,2.9,.12,P-.42,-.08],[.38,0,.05,2.9,-.1,P+.55,.06],[.52,0,.05,2.9,.05,P*2-.35,-.05],[.64,0,.05,2.9,-.04,P*2+.4,.05],[.76,-.2,-6,1.5,.5,P*2+1.2,.4]];
const FX=[[-1.02,0,-.2,.42],[-.36,.04,.15,.2],[.36,0,.5,-.12],[1.04,.04,0,-.4]];
let mob,W=0,H=0,Q=0,need=3,dk=null,dpr=0;
const size=()=>{if(st.w===W&&st.h===H&&dpr===Q)return;W=st.w;H=st.h;Q=dpr;need=3;R.setPixelRatio(dpr);R.setSize(W,H,false);C.aspect=W/H;C.updateProjectionMatrix();mob=W<900;
 const vh=6.98,vw=vh*C.aspect;if(mob){const s=Math.min(1.3,vw/3.35);root.scale.setScalar(s);root.position.set(0,1.32,0)}else{const s=Math.min(1.75,vw/6.6);root.scale.setScalar(s);root.position.set(vw*.22,.1,0)}};
const theme=()=>{if(dk===st.dark)return;dk=st.dark;need=3;shM.opacity=dk?.7:.13;sun.intensity=dk?1.5:2.4;R.toneMappingExposure=dk?.92:1.05};
const raf=self.requestAnimationFrame?f=>self.requestAnimationFrame(f):f=>setTimeout(()=>f(performance.now()),16);
let cur=st.p,ax=0,ay=0,last=0,slow=0,fan2=0,live=false;
function draw(t){const p=cur,s=st.calm?0:t/1000;
 const h=kf(HK,p),fl=Math.min(1,Math.max(0,(p-.12)*8));hero.position.set(h[0]-(mob?0:.42*fl),h[1]-(mob?.42*fl:0)+Math.sin(s*1.1)*.03*fl,mob?h[2]:Math.min(h[2],2));hero.rotation.set(h[3]+ay*.2*fl,h[4]+ax*.5+Math.sin(s*.7)*.05*fl,h[5]);hero.visible=p<.76;
 const sy=kf([[0,0],[.1,0],[.25,-6.5]],p)[0];shelf.position.y=sy;shelf.visible=sy>-6;spk.rotation.y=ax*.5-.12;con.rotation.y=.12+ax*.2;
 fan.forEach((f,i)=>{const[x,y,z,r]=FX[i],k=kf([[.66+i*.025,0],[.82+i*.025,1]],p)[0];f.visible=k>0;f.scale.setScalar(.74);f.position.set(x*(mob?1:1.02)-(mob?0:.3),(mob?y-.45:y)+(1-k)*-5+Math.sin(s*.9+i)*.02,z+1);f.rotation.set((1-k)*.8,r+(1-k)*2.4+ax*.4,0)});
 C.position.set(ax*.5,-ay*.35,14);C.lookAt(0,0,0);R.render(S,C)}
function tick(t){raf(tick);if(!st.on)return;if(!dpr)dpr=Math.min(st.dpr,st.w<900?1.75:1.5);size();theme();
 const tg=st.p,mv=Math.abs(tg-cur)+Math.abs(st.mx-ax)+Math.abs(st.my-ay)>.0008;
 /* a still picture is not redrawn; the slow float runs at half rate */
 if(!mv&&!need&&(st.calm||tg<.12||t-last<30))return;
 const gap=t-last;last=t;cur+=(tg-cur)*(st.jump||st.calm?1:1-Math.pow(.88,Math.min(4,gap/16.7)));ax+=(st.mx-ax)*.08;ay+=(st.my-ay)*.08;if(need)need--;draw(t);
 /* step the resolution down on phones that cannot keep up */
 if(live&&mv&&gap<400){slow+=gap>27?1:-1;if(slow<0)slow=0;if(slow>14&&dpr>1){dpr=Math.max(1,dpr-.25);slow=0}}}
dpr=Math.min(st.dpr,st.w<900?1.75:1.5);size();theme();draw(0);await breathe();ready();live=true;raf(tick);
/* the last scene's four screens arrive after the first picture is up */
for(const[i,n]of['f_black.jpg','f_silver.jpg','f_wine.jpg','f_blue.jpg'].entries()){const t=await load(n),m=fan[i].children[1].material;m.map=m.emissiveMap=t;R.initTexture(t);need=2;await breathe()}
fan.forEach(f=>f.visible=true);R.compile(S,C);need=2;
};
