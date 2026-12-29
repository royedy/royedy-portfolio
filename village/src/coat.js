// Roy & Eddy. Two half orbits with common landmarks on the forepaws,
// hindpaws, eyes and the tip of the muzzle. Coordinates local to each capture.
// L-R order = off hind, near hind, near fore, off fore around back, rotated
// into dog space once per sector. Both projections use the same locomotion phase.
const coatLibrary = [],
  tile = 372,
  halfSpan = .82
let painter, room, lens, furMaterial, coatTexture, farMesh, horse
const fronts = [
  // Pivot x, highest ear, sole y, eyes, nose x and y, paw anchors (hind near, hind far, fore near, fore far).
  [160, 14, 304, 150, 201, 178, 118, [105, 220, 139, 201]],
  [155, 12, 304, 167, 216, 200, 114, [88, 128, 145, 203]],
  [154, 11, 304, 184, 229, 222, 112, [83, 124, 157, 213]],
  [154, 10, 304, 210, 249, 249, 109, [76, 122, 173, 221]],
  [155, 13, 302, 228, 262, 266, 110, [85, 131, 190, 232]],
  [155, 12, 302, 244, 270, 280, 104, [83, 125, 195, 232]],
  [156, 13, 301, 257, 0, 288, 102, [85, 112, 202, 226]],
  [156, 14, 301, 261, 0, 288, 103, [83, 97, 213, 192]]
]
const backRoy = [
  [158, 20, 298, [109, 71, 223, 176]],
  [156, 20, 298, [124, 71, 219, 170]],
  [156, 21, 298, [135, 74, 217, 161]],
  [154, 20, 298, [142, 74, 211, 170]],
  [158, 19, 296, [162, 93, 219, 127]],
  [157, 18, 296, [174, 99, 209, 130]],
  [154, 19, 296, [185, 107, 204, 127]],
  [154, 19, 296, [194, 113, 197, 118]]
]
const backEddy = [
  [162, 15, 300, [106, 71, 228, 185]],
  [158, 15, 301, [125, 76, 228, 179]],
  [158, 14, 302, [145, 80, 230, 178]],
  [157, 14, 303, [161, 82, 222, 171]],
  [156, 15, 301, [179, 94, 212, 135]],
  [155, 15, 301, [193, 108, 210, 128]],
  [157, 16, 301, [198, 114, 214, 126]],
  [157, 16, 301, [202, 119, 202, 119]]
]
const eEyes = [
  [149, 202, 176, 117, 101, 101],
  [169, 222, 206, 114, 100, 97],
  [187, 234, 229, 111, 99, 92],
  [218, 258, 259, 106, 96, 87],
  [233, 268, 273, 103, 97, 87],
  [249, 274, 286, 100, 94, 85],
  [261, 0, 293, 98, 92, 0],
  [265, 0, 292, 99, 93, 0]
]

function calibration(id, i) {
  if (!i) return id ? [176, 18, 301, 149, 203, 177, 126, [130, 215, 142, 205], 110, 110] : [177, 22, 301, 153, 201, 180, 125, [124, 209, 135, 199], 110, 109]
  if (i < 9) {
    let [cx, t, y, l, r, n, m, p] = fronts[i - 1]
    if (id) {
      const [L, R, N, M, Y, Z] = eEyes[i - 1];
      return [cx, t - (i <= 4 ? 2 : 0), y, L, R, N, M, p, Y, Z]
    }
    let eyesY = [
      [103, 101],
      [101, 97],
      [101, 94],
      [99, 90],
      [99, 91],
      [96, 86],
      [93, 0],
      [93, 0]
    ][i - 1]
    return [cx, t, y, l, r, n, m, p, ...eyesY]
  }
  let [x, t, b, p] = (id ? backEddy : backRoy)[i - 9]
  return [x, t, b, 0, 0, 0, 0, p, 0, 0]
}

function coatGeom(id, i) {
  const [pivot, top, bottom, L, F, nose, ny, paws, ly, fy] = calibration(id, i)
  const a = i * stepYaw,
    c = cos(a),
    s = sin(a),
    unit = bottom - top
  const uvCell = i > 0 && i <= 8 ? i - 1 + 8 * id : i === 0 ? 0 : i - 1
  const uvX = Math.round((uvCell % 4) * 313.5),
    uvY = Math.round((uvCell >> 2) * 313.5)
  const vertices = [],
    uvs = [],
    bones = [],
    index = [],
    projection = []
  const sq = x => x * x
  // The head and front ruff, rump and tail occupy separate depths. The eyes and
  // muzzle are registered in the local head coordinates of the photographed view.

  const nx = (nose - pivot) / unit
  const yawHead = i <= 8 ? (.52 * max(0, cos(a * .967))) : (.42 * c)
  const limbDepth = [-.233 * c + .135 * s, -.233 * c - .135 * s, .24 * c + .133 * s, .24 * c - .133 * s]
  const correction = []
  // Recover an individual depth for each cheek/eye and the muzzle by
  // triangulating the calibrated neighbouring camera rays.
  function triangulate(dir) {
    const next = i + dir
    if (next < 0 || next > 8 || i > 8) return []
    const [cx, t, b, l, f, n, m, feet, yl, yf] = calibration(id, next), scale = b - t
    const anchors = []

    function locate(x, y, tx, ty, sh = 0) {
      if (!x || !tx) return
      const px = (x - pivot + (id && F ? sh * .05 * (F - L) : 0)) / unit
      const py = (bottom - y) / unit
      const qx = (tx - cx + (id && f ? sh * .05 * (f - l) : 0)) / scale
      const qy = (b - ty) / scale
      anchors.push([px, py, clamp((qx - px * cos(stepYaw)) / (dir * sin(stepYaw)), -.37, .79), qy - py])
    }
    locate(L, ly, l, yl, 1);
    locate(F, fy, f, yf, -1);
    locate(nose, ny, n, m)
    return anchors
  }
  let before = triangulate(-1),
    after = triangulate(1)

  function facialDepth(anchors, x, y, z) {
    if (!anchors.length) return [z, 0]
    let total = 0,
      tz = 0,
      dy = 0,
      closest = 1
    for (let [u, v, h, d] of anchors) {
      let r = sq(u - x) + sq(v - y)
      const w = 1 / sq(r + .00085)
      total += w;
      tz += h * w;
      dy += d * w;
      closest = min(closest, r)
    }
    let fade = 1 - smooth(.042, .204, sqrt(closest))
    return [mix(z, tz / total, fade), fade * dy / total]
  }
  const steps = 78
  for (let j = 0; j <= steps; j++)
    for (let k = 0; k <= steps; k++) {
      const col = 5 + 303 * k / steps,
        row = 4 + 305 * j / steps
      let x = (col - pivot) / unit,
        y = (bottom - row) / unit
      if (id && F && i < 7) {
        // Keep Eddy's eye separation, including the inner corners, consistent across views.
        let w = clamp(.05 * (F - L), 1.1, 2.65)
        x += (1 - smooth(9, 24, Math.hypot(col - L, row - ly))) * w / unit
        x -= (1 - smooth(9, 24, Math.hypot(col - F, row - fy))) * w / unit
      }
      let chin = .24 * s,
        tail = -.272 * s
      let headWeight = smooth(.19, .62, y) * (1 - smooth(.19, .41, abs(x - chin)))
      let fluff = (1 - smooth(.12, .326, abs(x - tail))) * smooth(.34, .62, y)
      let rear = smooth(6, 11, i)
      let blob = .255 * sqrt(max(0, 1 - sq(x / (.367 + .146 * s)) - sq((y - .433) / .43)))
      let z = mix(blob, .266 * c + .22 * sqrt(max(0, 1 - sq((x - chin) / .327) - sq((y - .697) / .351))), headWeight)
      z = mix(z, -.288 * c + .163 * sqrt(max(0, 1 - sq((x - tail) / .23) - sq((y - .616) / .258))), fluff * rear)
      let face = i < 9 ? exp(-sq((x - nx) / .185) - sq((row - ny) / 58)) : 0
      z = mix(z, yawHead + .052, face)
      // Separate depth for projecting the relief from the saddle's depth for occlusion.
      let parallax = mix(mix(.04 * c, .29 * c, headWeight), -.23 * c, fluff)
      parallax = mix(parallax, yawHead, face)

      let frontDepth = mix(.16 + .022 * s, .44, 1 - smooth(0, 7, i))
      let cover = mix(.12, frontDepth, headWeight)
      cover = mix(cover, .286, fluff * rear)
      cover -= .152 * s * s * (1 - smooth(.106, .238, abs(x + .056))) * smooth(.41, .71, y)
      // Smooth saddle cavity on the nearest side.
      cover = mix(cover, .074, .92 * smooth(.13, .49, s) * (1 - smooth(.09, .19, abs(x + .13))) * smooth(.38, .57, y))
      const jointWeights = paws.map((px, bone) => {
        let v = exp(-sq((col - px) / 31))
        if (bone % 2 === 1) v *= mix(.81, i > 8 ? .32 : .012, smooth(.50, .88, s))
        if (i >= 14 && bone > 1) v *= .015
        if (i <= 1 && bone < 2) v *= .14
        return v
      })
      let total = jointWeights.reduce((a, b) => a + b, 0)
      let joint = 0
      jointWeights.forEach((w, index) => {
        joint += limbDepth[index] * w / (total + 1e-10)
      })
      let influence = (1 - smooth(.064, .327, y)) * smooth(.001, .034, total)
      parallax = mix(parallax, joint, influence)
      for (let v of jointWeights) bones.push(influence * v / (total + .00000001))
      let [zb, hb] = facialDepth(before, x, y, parallax), [za, ha] = facialDepth(after, x, y, parallax)
      correction.push(zb, hb, za, ha)
      projection.push(parallax, cover, headWeight, fluff)
      vertices.push(x, y, z)
      uvs.push((col + uvX) / 1254, 1 - (row + uvY) / 1254)
      if (k && j) {
        let n = (steps + 1) * j + k;
        index.push(n - steps - 2, n - 1, n, n - steps - 2, n, n - steps - 1)
      }
    }
  let g = new T.BufferGeometry()
  for (let [name, arr, n] of [
      ['position', vertices, 3],
      ['uv', uvs, 2],
      ['paw', bones, 4],
      ['calib', correction, 4],
      ['relief', projection, 4]
    ]) g.setAttribute(name, new T.Float32BufferAttribute(arr, n))
  g.setIndex(index);
  g.computeBoundingSphere();
  return g
}
const furVS = String.raw`
 attribute vec4 paw,relief,calib;
 varying vec2 vUv;
 uniform vec4 advance,raise;
 uniform float deep,tiltHead,seam;varying float farVisibility;
 uniform float fringe,hand,look,theta,strength,breath,bob;
 void main(){
  vec3 p=position;
  p.x*=1.-2.*seam;
  vec4 skin=mix(paw,paw.yxwz,seam);
  float dz=dot(skin,advance);
  if(deep>.5)dz=dot(paw,advance.yxwz);
  float lift=dot(skin,raise);
  if(deep>.5)lift=dot(paw,raise.yxwz);
  float legs=dot(paw,vec4(1.));
  // Rotate around the common vertical axis, then advance each paw along the dog's 3D forward axis.
  vec2 cp=fringe<0.?calib.xy:calib.zw;
  float camX=p.x*cos(fringe)+cp.x*sin(fringe);
  p.y+=cp.y*abs(fringe)*5.092958;
  float camZ=p.z*cos(fringe)-p.x*sin(fringe);
  float up=sin(theta)*dz;
  float side=sin(theta),face=cos(theta);
  if(deep>.5)camX+=.253*face;
  float pawX=p.x<0.?-.234:.224;
  float pad=1.-smoothstep(.060,.10+max(0.,p.y)*.13,abs(p.x-pawX));
  farVisibility=pad*smoothstep(.966,.999,side)*(1.-smoothstep(.143,.247,p.y));
  float head=relief.z*smoothstep(.48,.82,p.y);
  float tilt=hand*tiltHead*head;
  p.x=hand*(camX+up)-(p.y-.656)*tilt;
  p.y+=hand*(camX-.238*side)*tilt;
  p.y+=lift+cos(theta)*(-dz)*.19-legs*bob;
  p.y+=breath*relief.z*.006+strength*relief.w*.016;
  // Occlusion uses the actual continuous view of the saddle, shared by both cameras.
  float nearHead=smoothstep(.33,.67,p.y)*(1.-smoothstep(.198,.354,abs(camX-.243*side)));
  float plumage=smoothstep(.34,.564,p.y)*(1.-smoothstep(.12,.345,abs(camX+.245*side)));
  float cover=mix(.112,.157+.263*smoothstep(.045,.985,face),nearHead);
  cover=mix(cover,.282,plumage*smoothstep(-.15,.53,-face));
  float recess=smoothstep(.185,.528,side)*(1.-smoothstep(.057,.192,abs(camX+.14)))*smoothstep(.34,.61,p.y);
  p.z=mix(cover,.008,recess)+camZ*.012;
  if(deep>.5)p.z=-.41;
  p.y+=look*(p.z-.18);
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }
`
const furFS = String.raw`
 uniform sampler2D coat;uniform float deep,blink;varying float farVisibility;
 uniform vec4 eyes;varying vec2 vUv;
 vec4 eyelid(vec4 base,vec2 loc){
   vec2 t=(vUv-loc)*1254.;
   float m=length(t*vec2(.9,1.0));
   if(m>13.||blink<.001)return base;
   float edge=.017*t.x*t.x;
   float open=max(1.,13.*(1.-blink));
   float hide=(1.-smoothstep(9.,13.,m))*smoothstep(open-.9,open+1.,abs(t.y-edge));
   vec4 lid=texture2D(coat,loc+vec2(t.x,sign(t.y)*(12.+.265*abs(t.y)))/1254.);
   return mix(base,lid,hide);
 }
 void main(){
  vec4 fur=texture2D(coat,vUv);
  if(fur.a<.015)discard;
  if(deep>.5){
    if(farVisibility<.03)discard;
    fur.a*=farVisibility;fur.rgb*=.73;
  }else if(blink>.01){
    fur=eyelid(eyelid(fur,eyes.xy),eyes.zw);
  }
  gl_FragColor=fur;
  #include <colorspace_fragment>
 }
`

let blendCan, blendCtx, output, frameAge = 0

function initCoats() {
  output = document.createElement('canvas')
  painter = new T.WebGLRenderer({
    canvas: output,
    alpha: true,
    antialias: true,
    premultipliedAlpha: true
  })
  painter.setClearColor(0, 0);
  painter.setSize(2 * tile, 2 * tile, false);
  painter.autoClear = false
  blendCan = document.createElement('canvas');
  blendCan.width = tile * 2;
  blendCan.height = tile;
  blendCtx = blendCan.getContext('2d')
  room = new T.Scene()
  lens = new T.OrthographicCamera(-halfSpan, halfSpan, 2 * halfSpan - .099, -.099, .1, 9)
  lens.position.set(0, 0, 4)
  const l = new T.DirectionalLight(0xfff6ed, 1.77);
  l.position.set(-5, 7, 3);
  room.add(l)
  room.add(new T.HemisphereLight(0xfff7ec, 0xffdeca, 1.95))
  const rim = new T.DirectionalLight(0xfff1da, .82);
  rim.position.set(0, 2, -4);
  room.add(rim)
  coatTexture = [art.orbit0, art.orbit1, art.orbit2].map(im => {
    let t = new T.Texture(im);
    t.colorSpace = T.SRGBColorSpace;
    t.needsUpdate = true;
    return t
  })
  let uniforms = {
    blink: {
      value: 0
    },
    seam: {
      value: 0
    },
    tiltHead: {
      value: 0
    },
    eyes: {
      value: new T.Vector4()
    },
    deep: {
      value: 0
    },
    coat: {
      value: coatTexture[0]
    },
    advance: {
      value: new T.Vector4()
    },
    raise: {
      value: new T.Vector4()
    }
  }
  for (let n of ['fringe', 'hand', 'look', 'theta', 'strength', 'breath', 'bob']) uniforms[n] = {
    value: 0
  }
  furMaterial = new T.ShaderMaterial({
    uniforms,
    vertexShader: furVS,
    fragmentShader: furFS,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: true
  })
  furMaterial.forceSinglePass = true
  for (let id of [0, 1]) coatLibrary.push(Array.from({
    length: 17
  }, (_, i) => coatGeom(id, i)))
  horse = new T.Mesh(coatLibrary[0][0], furMaterial);
  horse.frustumCulled = false;
  room.add(horse)
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...uniforms,
      deep: {
        value: 1
      }
    },
    vertexShader: furVS,
    fragmentShader: furFS,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: true
  })
  mat.forceSinglePass = true
  farMesh = new T.Mesh(horse.geometry, mat);
  farMesh.frustumCulled = false;
  farMesh.renderOrder = -2;
  room.add(farMesh)
  initRider()
}

function paintAngles(dt) {
  const flight = time - visitorTime < .61
  painter.setScissorTest(false);
  painter.clear()
  const u = furMaterial.uniforms
  for (const d of friends) {
    const a = abs(d.angle),
      id = d.id
    const p = clamp(d.pose, 0, 16)
    u.blink.value = d.blink || 0
    let affection = d.act === 'pat' ? max(0, 1 - (time - d.start) / 1.25) : 0
    u.tiltHead.value = reduced ? 0 : (id ? -.062 : .042) * (1 + 2.36 * affection + .46 * sin(time * 1.563 + id)) * (1 - smooth(3, 7, p)) * (1 - .68 * d.stride)
    farMesh.visible = sin(a) > .94 && d.stride > .005
    let first = Math.floor(p),
      last = min(first + 1, 16)
    let t = p - first
    d.fraction = mix(t, smooth(0, 1, t), .49)
    updateRider(d, d.id === pet && !flight)
    let pos = [],
      alt = []
    for (let leg = 0; leg < 4; leg++) {
      const q = mod(d.phase + (leg === 0 || leg === 3 ? .5 : 0) + (leg < 2 ? .068 : 0) + (d.flip < 0 ? .5 : 0), 1)
      const swing = smooth(.48, .987, q)
      const push = mix(.106, -.106, min(q / .50, 1)) + .212 * swing
      const rise = sin(clamp((q - .493) / .507, 0, 1) * PI)
      pos.push((id ? .92 : 1) * d.stride * push)
      alt.push((id ? .083 : .094) * rise * d.stride)
    }
    u.advance.value.fromArray(pos);
    u.raise.value.fromArray(alt)
    u.strength.value = reduced ? 0 : sin(time * 3.761 + id * 2.31) * (1 - d.stride) + sin(d.phase * TAU) * d.stride
    u.breath.value = reduced ? 0 : sin(time * 2.54 + id * .98)
    u.hand.value = d.flip;
    u.theta.value = a;
    u.look.value = (.688 - pitch) * .36
    u.bob.value = d.stride * (.004 + .030 * (1 + sin(d.phase * TAU * 2 - .8)) * .5)
    for (let h = 0; h < 2; h++) {
      const i = h ? last : first
      if (h && d.fraction < .002) {
        d.fraction = 0;
        continue
      }
      u.fringe.value = a - i * stepYaw
      u.seam.value = (i === 0 || i === 16) && d.flip < 0 ? 1 : 0
      u.coat.value = coatTexture[i > 0 && i < 9 ? 2 : id]
      horse.geometry = farMesh.geometry = coatLibrary[id][i]
      farMesh.material.uniformsNeedUpdate = true
      let frame = i > 0 && i <= 8 ? i - 1 + 8 * id : i === 0 ? 0 : i - 1
      let bx = Math.round((frame % 4) * 313.5),
        by = Math.round((frame >> 2) * 313.5)
      let [, , , l, r, , , , yl, yr] = calibration(id, i)
      u.eyes.value.set(l ? (bx + l) / 1254 : -1, 1 - (by + yl) / 1254, r ? (bx + r) / 1254 : -1, 1 - (by + yr) / 1254)
      furMaterial.uniformsNeedUpdate = true
      painter.setViewport(id * tile, (1 - h) * tile, tile, tile)
      painter.render(room, lens)
    }
  }
  blendCtx.clearRect(0, 0, tile * 2, tile)
  blendCtx.globalCompositeOperation = 'lighter'
  for (const d of friends) {
    for (let k = 0; k < 2; k++) {
      const w = k ? d.fraction : 1 - d.fraction
      if (w < .0001) continue
      blendCtx.globalAlpha = w
      blendCtx.drawImage(output, d.id * tile, k * tile, tile, tile, d.id * tile, 0, tile, tile)
    }
  }
  blendCtx.globalAlpha = 1;
  blendCtx.globalCompositeOperation = 'source-over'
  if (flight) {
    const d = friends[pet],
      from = friends[jumpFrom],
      t = clamp((time - visitorTime) / .61, 0, 1)
    horse.visible = farMesh.visible = false
    updateRider({
      ...d,
      angle: from.angle + diff(d.angle, from.angle) * smooth(0, 1, t)
    }, true)
    painter.clear();
    painter.setViewport(0, tile, tile, tile);
    painter.render(room, lens)
    horse.visible = true
  }
}
