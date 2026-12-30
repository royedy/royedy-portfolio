// Two calibrated 17 by 18 V3 view atlases. Mirror the opposite half-turn.
const tile=384,halfSpan=.82
let room,lens,painter,output,blendCan,blendCtx,horse,coats
const pitchView=()=>clamp((pitch-.435)*1.285,0,85*PI/180)
const stepVS=`
uniform float heading, elev, stride, wave, clockDog, mirror, bow, gaitBob;
uniform vec4 footX,footY,travel,rise;
varying vec2 coords;
void main(){
 coords=uv;
 float side=sin(heading),front=cos(heading);
 float view=sin(elev);
 vec2 p=position.xy*1.3913;
 vec4 dx=(footX-p.x)/vec4(.085,.084,.09,.085);
 vec4 dy=(footY-p.y);
 vec4 w=exp(-dx*dx)*(1.-smoothstep(.003,.244,dy))*(1.-smoothstep(.08,.17,-dy));
 w*=1.-smoothstep(.64,1.21,elev);
 w.yw*=1.-smoothstep(.48,.98,side)*.94;
 w.xy*=1.-smoothstep(.65,.99,front)*.96;
 w.zw*=1.-smoothstep(.65,.99,-front)*.95;
 w/=max(.94,dot(w,vec4(1.0)));
 float advance=dot(w,travel);
 float lift=dot(w,rise);
 vec2 headPt=vec2(.21*side,.20*cos(elev)-.25*front*view);
 vec2 tailPt=vec2(-.267*side,.18*cos(elev)+.327*view*front);
 float head=1.-smoothstep(.08,.36,length(p-headPt));
 float tail=(1.-smoothstep(.09,.32,length(p-tailPt)))*smoothstep(.16,.76,side+view-front*.6);
 vec2 delta=p-headPt;
 p+=vec2(-delta.y,delta.x)*(bow+.024*wave*stride)*head;
 p+=vec2(.022*front,-.019*side)*tail*wave;
 p+=vec2(.013*wave*view,.005*sin(clockDog*2.6))*head;
 p.x+=side*advance;
 p.y+=lift*cos(elev)-advance*front*(.22+.78*view)-gaitBob*dot(w,vec4(1.));
 p.x*=mirror;
 float depth=.075+.29*head*max(front,.0)+.215*tail*max(-front,.0);
 depth-=.08*smoothstep(.05,.65,side)*(1.-smoothstep(.025,.132,abs(p.x)));
 depth=mix(depth,-.22,smoothstep(.12,1.2,elev));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,p.y+.5,depth,1.);
}`
const stepFS=`
uniform sampler2D coat, movement;
uniform float yawCell, heightCell, blink, heading, elev;
uniform vec4 eyes;
varying vec2 coords;
vec4 sampleCoat(vec2 cell,vec2 coord){
 vec4 rgba=texture2D(coat,(vec2(cell.x,17.-cell.y)+clamp(coord,.003,.997))/vec2(17.,18.));
 return vec4(rgba.rgb*rgba.a,rgba.a);
}
vec4 flow(vec2 cell,vec2 q){
 vec2 pt=(cell+clamp(vec2(q.x,1.-q.y),.04,.96))/vec2(17.,18.);
 return (texture2D(movement,pt)*255.-128.)/896.;
}
vec4 levelSample(float i,vec2 q){
 float k=floor(heightCell);
 float t=fract(heightCell);
 vec2 delta=flow(vec2(i,k),q).xy;
 return mix(sampleCoat(vec2(i,k),q-delta*t),sampleCoat(vec2(i,min(k+1.,17.)),q+delta*(1.-t)),t);
}
void main(){
 float i=floor(yawCell);
 float t=smoothstep(.19,.81,fract(yawCell));
 vec2 q=coords;
 if(blink>.001){
  vec2 e=length(q-eyes.xy)<length(q-eyes.zw)?eyes.xy:eyes.zw;
  vec2 r=q-e;
  q.y+=sign(r.y)*.023*blink*(1.-smoothstep(.012,.028,length(r)));
 }
 // Interpolate the turn field in elevation so that tilting never swaps a whole field.
 float k=floor(heightCell);
 vec2 turn=mix(flow(vec2(i,k),q).zw,flow(vec2(i,min(k+1.,17.)),q).zw,fract(heightCell));
 vec2 faceCenter=vec2(.51+.274*sin(heading),.625-.115*sin(elev)-.345*sin(elev)*cos(heading));
 float face=(1.-smoothstep(.126,.29,length((q-faceCenter)*vec2(1.,1.08))))
             *(1.-smoothstep(1.61,2.21,heading))*(1.-smoothstep(1.05,1.46,elev));
 // Preserve one set of eyes and nose, while the outer fur crossfades.
 // Align the two wider changes of pose using the nose travel measured in the atlas.
 float rise=smoothstep(0.,.42,elev);
 vec2 travel=turn*.45;
 if(i==1.) travel=vec2(.064+.048*rise,.012+.051*sin(elev));
 if(i==5.) travel=vec2(.019+.018*rise,.005+.024*sin(elev));
 float interior=1.-smoothstep(.68,.78,q.x);
 if(i==5.) interior=1.-smoothstep(.72,.81,q.x);
 turn=mix(turn,travel,face*interior);
 float weight=mix(t,step(.5,t),face);
 float next=min(16.,i+1.);
 vec2 a=q-turn*t, b=q+turn*(1.-t);
 vec4 c=levelSample(i,a);
 if(weight>0.) c=mix(c,levelSample(next,b),weight);
 if(c.a<.036) discard;
 if(face>.01 && c.a>.98){
   float frame=t<.5?i:next;
   vec2 p=t<.5?a:b;
   vec2 dx=vec2(1.35/224.,0.);
   vec4 soft=.25*(levelSample(frame,p+dx)+levelSample(frame,p-dx)+levelSample(frame,p+dx.yx)+levelSample(frame,p-dx.yx));
   vec3 detail=clamp(c.rgb-soft.rgb,vec3(-.085),vec3(.085));
   c.rgb=clamp(c.rgb+.56*face*smoothstep(.92,1.,soft.a)*detail,0.,1.);
 }

 gl_FragColor=vec4(c.rgb/c.a,c.a);
 #include <colorspace_fragment>
}`
// Each pixel stores a pair of vertical-view and horizontal-view motion vectors.
const motionFields = Promise.all([0, 1].map(async id => {
  try {
    const response = await fetch('./village/pets/flow' + id + '.bin')
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (response.ok && bytes.length === 17 * 18 * 14 * 14 * 4) return bytes
  } catch (e) { console.warn('Pet motion field unavailable', id) }
  return new Uint8Array(17 * 18 * 14 * 14 * 4).fill(128)
}))
function initCoats(flows){
 output=document.createElement('canvas')
 painter=new T.WebGLRenderer({canvas:output,alpha:true,antialias:true,premultipliedAlpha:true})
 painter.setClearColor(0,0);painter.setSize(2*tile,tile,false);painter.autoClear=false
 blendCan=document.createElement('canvas');blendCan.width=tile*2;blendCan.height=tile;blendCtx=blendCan.getContext('2d')
 room=new T.Scene()
 lens=new T.OrthographicCamera(-.82,.82,1.46,-.18,.1,9);lens.position.z=4
 let key=new T.DirectionalLight(0xfff6ed,1.77);key.position.set(-5,7,3);room.add(key)
 room.add(new T.HemisphereLight(0xfff7ec,0xffdeca,1.95))
 let rim=new T.DirectionalLight(0xfff1da,.82);rim.position.set(2,5,-4);room.add(rim)
 coats=[art.walk0,art.walk1].map(im=>{
  let t=new T.Texture(im);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.needsUpdate=true;return t
 })
 for(let i=0;i<2;i++){
  let raw=flows[i]
  const tex=new T.DataTexture(raw,17*14,18*14,T.RGBAFormat);tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;coats[i].flowTex=tex
 }
 const uniforms={movement:{value:coats[0].flowTex},coat:{value:coats[0]}}
 for(let k of ['heading','elev','stride','wave','clockDog','mirror','bow','gaitBob','yawCell','heightCell','blink'])uniforms[k]={value:0}
 for(let k of ['footX','footY','travel','rise','eyes'])uniforms[k]={value:new T.Vector4()}
 const mat=new T.ShaderMaterial({uniforms,vertexShader:stepVS,fragmentShader:stepFS,side:T.DoubleSide,transparent:true,depthWrite:true})
 mat.forceSinglePass=true
 horse=new T.Mesh(new T.PlaneGeometry(1,1,68,68),mat);horse.frustumCulled=false;room.add(horse)
 initRider()
}
function seat(d,on){
 updateRider(d,on)
 if(!on)return
 let a=d.angle,view=pitchView(),f=cos(a),s=sin(a)
 const elev=view*.87,k=cos(elev)
 const h=riderRoot.position.y-.5
 const z=riderRoot.position.z
 riderRoot.rotation.order='XYZ';riderRoot.rotation.x=elev
 riderRoot.position.set(-(.085+.046*f)*s,.5+h*k-z*sin(elev)+.037*sin(elev)*f,z*k+h*sin(elev)+.054)
 riderRoot.scale.multiplyScalar(.94)
}
function paintAngles(dt){
 const flight=time-visitorTime<.61,view=pitchView(),u=horse.material.uniforms
 painter.clear()
 for(const d of friends){
  const a=abs(d.angle),id=d.id,side=sin(a),front=cos(a),stride=d.stride
  const h=view*180/PI
  const l=d.phase*TAU
  let sx=[],sy=[],push=[],lift=[]
  for(let leg=0;leg<4;leg++){
   const q=mod(d.phase+(leg===0||leg===3?.5:0)+(leg<2?.068:0)+(d.flip<0?.5:0),1)
   const run=smooth(.48,.987,q),rise=sin(clamp((q-.493)/.507,0,1)*PI)
   push.push((id?.88:1)*stride*(mix(.102,-.102,min(q/.5,1))+.204*run))
   lift.push((id?.081:.094)*stride*rise)
   let ahead=leg<2?-1:1,near=leg%2?-1:1
   let x=.218*ahead*side-.111*near*front
   let y=-.452+.066*abs(side)*smooth(18,61,h)-sin(view)*(.106*ahead*front+.077*near*side)
   if(abs(front)>.94)y=-.458
   sx.push(x);sy.push(y)
  }
  u.footX.value.fromArray(sx);u.footY.value.fromArray(sy);u.travel.value.fromArray(push);u.rise.value.fromArray(lift)
  u.coat.value=coats[id];u.movement.value=coats[id].flowTex;u.heading.value=a;u.elev.value=view;u.stride.value=stride
  u.wave.value=reduced?0:mix(sin(time*3.32+id),sin(l),stride)
  u.clockDog.value=reduced?0:time+id
  u.bow.value=reduced?0:(id?-.04:.029)*(1+.32*sin(time*1.47+id)+2.2*(d.act==='pat'?max(0,1-(time-d.start)/1.25):0))*(1-smooth(3,7,d.pose))*(1-stride)
  u.gaitBob.value=stride*(.004+.03*(1+sin(2*l-.8))*.5)*cos(view)
  u.mirror.value=d.flip;u.yawCell.value=clamp(d.pose,0,16);u.heightCell.value=clamp(h/5,0,17)
  u.blink.value=d.pose<.35&&h<36?d.blink:0
  const eyeY=.624-.0031*h
  u.eyes.value.set(.448,eyeY,.576,eyeY)
  seat(d,id===pet&&!flight)
  horse.material.uniformsNeedUpdate=true
  painter.setViewport(id*tile,0,tile,tile);painter.render(room,lens)
 }
 blendCtx.clearRect(0,0,tile*2,tile);blendCtx.drawImage(output,0,0)
 if(flight){
  const d=friends[pet],from=friends[jumpFrom],t=clamp((time-visitorTime)/.61,0,1)
  horse.visible=false;seat({...d,angle:from.angle+diff(d.angle,from.angle)*smooth(0,1,t)},true)
  painter.clear();painter.setViewport(0,0,tile,tile);painter.render(room,lens);horse.visible=true
 }
}
