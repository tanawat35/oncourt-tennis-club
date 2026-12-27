// Progressive accumulation: soft area shadows + sky occlusion, same look a baked lightmap gives in the live site
import * as THREE from 'three';
export { THREE };
export function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export async function accumulate(o){
  const {canvas,scene,camera,W,H,passes=96,key,sky,focus=null,aperture=0,exposure=1,span=12,perPass=null,bloom=0,vignette=0}=o;
  const r=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true});
  r.setPixelRatio(1);r.setSize(W,H,false);r.toneMapping=THREE.NoToneMapping;r.outputColorSpace=THREE.LinearSRGBColorSpace;
  r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;
  const mk=()=>new THREE.WebGLRenderTarget(W,H,{type:THREE.FloatType,format:THREE.RGBAFormat,depthBuffer:true});
  const one=mk(),acc=mk();
  const quad=(fs,u)=>{const m=new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false});const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),m));return[s,m]};
  const oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const [as,am]=quad('uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=min(texture2D(t,v),vec4(12.));}',{t:{value:one.texture}});
  am.blending=THREE.CustomBlending;am.blendSrc=am.blendDst=THREE.OneFactor;am.blendEquation=THREE.AddEquation;am.transparent=true;
  const lk=new THREE.DirectionalLight(key.color,0),ls=new THREE.DirectionalLight('#fff',0);
  for(const l of[lk,ls]){l.castShadow=true;l.shadow.mapSize.set(o.shadow||2048,o.shadow||2048);const c=l.shadow.camera;c.left=c.bottom=-span;c.right=c.top=span;c.near=.1;c.far=span*8;l.shadow.bias=o.bias??-.0004;l.shadow.normalBias=o.nbias??.01;l.shadow.radius=1;scene.add(l,l.target)}
  const T=o.target||new THREE.Vector3();lk.target.position.copy(T);ls.target.position.copy(T);
  const R=mulberry(7),base=camera.position.clone(),right=new THREE.Vector3(),up=new THREE.Vector3(),look=o.look.clone();
  r.setRenderTarget(acc);r.setClearColor(0,0);r.clear();
  const kd=new THREE.Vector3().copy(key.dir).normalize();
  for(let i=0;i<passes;i++){
    const j=new THREE.Vector3(R()-.5,R()-.5,R()-.5).multiplyScalar(key.soft*2);
    lk.position.copy(T).addScaledVector(kd.clone().add(j).normalize(),span*3);lk.intensity=key.intensity;
    // cosine hemisphere, stratified
    const u=(i+.5)/passes,ph=i*2.399963+R()*.3,s=Math.sqrt(u);
    const d=new THREE.Vector3(Math.cos(ph)*s,Math.sqrt(1-u)+.08,Math.sin(ph)*s).normalize();
    ls.position.copy(T).addScaledVector(d,span*3);const c=sky(d);ls.color.setRGB(c[0],c[1],c[2]);ls.intensity=o.skyIntensity??1.4;
    camera.position.copy(base);camera.lookAt(look);camera.updateMatrixWorld();
    if(aperture){right.setFromMatrixColumn(camera.matrixWorld,0);up.setFromMatrixColumn(camera.matrixWorld,1);const a=R()*6.283,q=Math.sqrt(R())*aperture;
      const f=focus,dir=look.clone().sub(base).normalize(),fp=base.clone().addScaledVector(dir,f);
      camera.position.addScaledVector(right,Math.cos(a)*q).addScaledVector(up,Math.sin(a)*q);camera.lookAt(fp);camera.updateMatrixWorld();}
    camera.setViewOffset(W,H,R()-.5+(o.shift?.[0]||0),R()-.5+(o.shift?.[1]||0),W,H);
    perPass&&perPass(i,passes,R);
    r.setRenderTarget(one);r.setClearColor(0,1);r.clear();r.render(scene,camera);
    r.setRenderTarget(acc);r.autoClear=false;r.render(as,oc);r.autoClear=true;
    if(i%8===0){r.getContext().finish();document.title='pass '+i+'/'+passes;await new Promise(z=>setTimeout(z))}
  }
  const [fs]=quad(`uniform sampler2D t;uniform float n,e,vg,bl;uniform vec2 px;varying vec2 v;
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec3 c=texture2D(t,v).rgb/n*e;
   if(bl>0.){vec3 b=vec3(0.);float w=0.;for(int i=0;i<90;i++){float f=float(i),a=f*2.39996,q=sqrt(f/90.)*70.;vec3 s=texture2D(t,v+vec2(cos(a),sin(a))*q*px).rgb/n*e;float k=exp(-q*q/1800.);b+=max(s-1.1,0.)*k;w+=k;}c+=b/w*bl;}
   vec2 d=v-.5;c*=1.-vg*dot(d,d);
   c=${o.tone==='aces'?'aces(c*.8)':'mix(c, 1.-exp(-c*1.25), smoothstep(.55,1.1,max(c.r,max(c.g,c.b))))'};
   c=mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
   gl_FragColor=vec4(c,1.);}`,{t:{value:acc.texture},n:{value:passes},e:{value:exposure},vg:{value:vignette},bl:{value:bloom},px:{value:new THREE.Vector2(1/W,1/H)}});
  r.setRenderTarget(null);r.render(fs,oc);r.getContext().finish();document.title='done';
}
