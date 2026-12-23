// Schematic motion in diagram units. The benchmark records no physical coordinates.
import * as T from './vendor/three.module.min.js';

const $=id=>document.getElementById(id);
const host=$('scene');
try { draw(); } catch (e) { console.warn('Using the static tip diagram.',e); }

function draw(){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-6.5,6.5,4.25,-4.25,.1,80);
  camera.position.set(4.4,10.8,19);
  camera.lookAt(0,2.32,0);
  scene.add(new T.HemisphereLight(0xffffff,0xcddcd9,1.85));
  const sun=new T.DirectionalLight(0xfff9eb,2.2);
  sun.position.set(-4,10,5);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:28});
  sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.014;sun.shadow.bias=-.0003;
  scene.add(sun);
  const dark=0x203b44,teal=0x127a71,steel=0x96aeb4,white=0xf3f7f6,orange=0xee5b19;
  const paint=new Map();
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  function mesh(g,geo,c,x,y,z){
    if(!paint.has(c))paint.set(c,new T.MeshStandardMaterial({color:c,roughness:.48,metalness:c===steel?.48:.09}));
    const obj=new T.Mesh(geo,paint.get(c));g.add(obj);
    obj.position.set(x,y,z);obj.castShadow=obj.receiveShadow=true;return obj;
  }
  const box=(g,c,x,y,z,w,h,d)=>mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z);
  const cyl=(g,c,x,y,z,r,h,b=r)=>mesh(g,new T.CylinderGeometry(r,b,h,24),c,x,y,z);
  function ring(g,c,x,y,z,r,t){
    const m=mesh(g,new T.TorusGeometry(r,t,8,24),c,x,y,z);
    m.rotation.x=Math.PI/2;
  }
  // Deck, feet, rail and linear carriage.
  box(scene,dark,0,-.28,0,9.55,.35,4.25);
  box(scene,0xd1dddd,0,-.055,0,9.65,.11,4.35);
  for(const x of [-4.46,4.46]){
    box(scene,steel,x,2.39,-1.84,.36,4.8,.43);
    box(scene,dark,x,2.39,-1.61,.14,4.8,.04);
    box(scene,dark,x,.25,-1.84,.54,.5,.6);
    box(scene,dark,x,-.53,1.6,.4,.18,.45);
  }
  box(scene,white,0,4.86,-1.78,9.65,.84,.62);
  box(scene,dark,0,4.79,-1.44,9.6,.33,.08);
  box(scene,steel,0,4.8,-1.37,9.58,.09,.08);
  for(let i=-20;i<=20;i++)box(scene,steel,i*.22,5.15,-1.46,.015,i%5===0?.17:.08,.02);
  for(const x of [-2.68,2.68]){
    box(scene,dark,x,.115,.09,3.52,.23,2.98);
    box(scene,steel,x,.28,.09,3.38,.1,2.85);
  }
  // Small representative sections of a tip rack and a plate.
  box(scene,teal,-2.68,.77,.09,3.12,.9,2.55);
  box(scene,0x91cfc1,-2.68,1.24,.09,3.24,.13,2.67);
  box(scene,white,2.68,.54,.09,3.16,.44,2.58);
  box(scene,0xdfe9eb,2.68,.78,.09,3.25,.1,2.68);
  const slots=[];
  for(let j=0;j<5;j++)for(let i=0;i<6;i++){
    const z=.09+(j-2)*.49,x=-2.68+(i-2.5)*.5;
    cyl(scene,dark,x,1.31,z,.167,.02);
    if(j===4&&(i===4||i===5))slots.push(x);
    else{
      cyl(scene,0xc8eae2,x,1.39,z,.149,.16);
      cyl(scene,0x40696b,x,1.474,z,.107,.012);
      ring(scene,white,x,1.465,z,.14,.022);
    }
    const wx=-x;
    cyl(scene,0x587a88,wx,.84,z,.188,.025);
    cyl(scene,j===4&&i===5?0x008cc1:0xb0d1da,wx,.855,z,.151,.018);
    ring(scene,white,wx,.86,z,.192,.028);
  }
  for(const [x,text] of [[-2.68,'TIP RACK'],[2.68,'WELLS']]){
    const label=document.createElement('canvas');label.width=512;label.height=86;
    const ctx=label.getContext('2d');ctx.fillStyle='#e1e9e7';ctx.fillRect(0,0,512,86);
    ctx.fillStyle='#1a3841';ctx.textAlign='center';ctx.font='bold 56px monospace';ctx.fillText(text,256,64);
    const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(new T.PlaneGeometry(2.35,.40),new T.MeshBasicMaterial({map}));
    m.position.set(x,-.226,2.19);scene.add(m);
  }
  const carriage=group(scene);
  box(carriage,dark,0,4.81,-1.18,1.02,1,.51);
  box(carriage,steel,0,4.95,.14,.76,.56,2.65);
  box(carriage,white,0,4.65,1.07,1,1.6,.96);
  box(carriage,dark,0,4.57,1.565,.81,1.12,.06);
  box(carriage,teal,0,5.24,1.07,1.02,.2,1);
  box(carriage,0x65dfbe,0,4.91,1.61,.46,.072,.035);
  for(let i=0;i<4;i++)box(carriage,steel,0,4.23+i*.105,1.61,.5,.028,.035);
  const head=group(carriage,0,0,1.07);
  const piston=cyl(head,steel,0,0,0,.158,1);
  cyl(head,dark,0,.4,0,.228,.54);
  cyl(head,steel,0,.12,0,.164,.26,.098);
  cyl(head,teal,0,.62,0,.24,.1);
  function tip(color){
    const g=group(scene);
    cyl(g,color,0,.47,0,.173,.34);
    cyl(g,color,0,.64,0,.202,.064);
    cyl(g,color,0,-.11,0,.144,.86,.043);
    cyl(g,color,0,-.59,0,.043,.11,.03);
    cyl(g,dark,0,.675,0,.108,.008);
    return g;
  }
  const lost=tip(orange),fresh=tip(0xf3a024);
  const [x2,x1]=slots,well=-x1,mid=(x1+well)/2,low=1.49,high=3.45;
  const duration=10.6;
  const smooth=v=>v*v*(3-2*v);
  function pose(t){
    const move=(a,b)=>smooth(T.MathUtils.clamp((t-a)/(b-a),0,1));
    const x=x1+(mid-x1)*move(1.85,3.05)+(x2-mid)*move(4.1,5.45)+(well-x2)*move(7.35,9.1);
    const y=high-(high-low)*(move(.2,.94)-move(1.1,1.85)+move(5.45,6.32)-move(6.5,7.32))-.98*move(9.1,9.88);
    carriage.position.x=x;head.position.y=y;
    piston.scale.y=4.17-y;piston.position.y=piston.scale.y/2;
    lost.position.set(x1,low-.66,1.07);lost.rotation.z=0;
    if(t>1.1)lost.position.set(x,y-.66,1.07);
    if(t>=3.05){
      const f=Math.min(1,(t-3.05)/.62),bounce=Math.min(1,Math.max(0,(t-3.67)/.36));
      lost.rotation.z=-f*Math.PI/2+.10*Math.sin(bounce*Math.PI);
      lost.position.set(mid+.06*f,high-.66-(high-.84)*f*f+.17*Math.sin(bounce*Math.PI),1.07+.15*f);
    }
    fresh.position.set(t<6.5?x2:x,(t<6.5?low:y)-.66,1.07);
    const phase=t<1.1?'1 · Pick up tip':t<3.05?'2 · Move toward well':t<4.1?'3 · Tip detaches':t<5.45?'4 · Return to rack':t<7.35?'5 · Pick up new tip':'6 · Move to well';
    if($('phase').textContent!==phase)$('phase').textContent=phase;
    renderer.domElement.style.opacity=Math.min(1,(duration-t)/.35,.35+t/.3);
    renderer.render(scene,camera);
  }
  const canvas=renderer.domElement;
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Pipetting head drops an orange tip between the rack and plate, returns for a fresh tip and moves to the well.');
  let time=.17,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=true,frame=0,last=0;
  function resize(){renderer.setSize(host.clientWidth,host.clientHeight,false);pose(time)}
  function tick(now){
    if(last)time=(time+Math.min(.1,(now-last)/1000))%duration;
    last=now;pose(time);frame=requestAnimationFrame(tick);
  }
  function update(){
    cancelAnimationFrame(frame);last=0;
    $('play').textContent=playing?'Pause':'Play';
    if(playing&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  resize();host.replaceChildren(canvas);$('motion').hidden=false;
  $('play').onclick=()=>{playing=!playing;update()};
  $('restart').onclick=()=>{time=0;playing=true;update()};
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(host);
  document.addEventListener('visibilitychange',update);update();
}
