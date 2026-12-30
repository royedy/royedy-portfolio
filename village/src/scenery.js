// Matte pottery finish. Micro-grain is kept off of artwork and character textures.
const winter = {
    value: 0
  },
  weatherClock = {
    value: 0
  },
  nightMix = {
    value: 0
  },
  wetness = {
    value: 0
  }

function setClay() {
  T.Cache.enabled = true
  R.shadowMap.type = T.PCFSoftShadowMap
  sun.shadow.radius = 3
  sun.shadow.normalBias = .033
  sun.shadow.bias = -.00022
}

const sunset = {value: 0}
function clay(col, greens = false) {
  const m = new T.MeshLambertMaterial({color: col, side: greens ? T.DoubleSide : T.FrontSide})
  m.customProgramCacheKey = () => greens ? 'sway' : 'clay'
  if (greens) m.defines = { CANOPY: 1 }
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {frost: winter, wet: wetness, dusk: nightMix, breeze: weatherClock, afterglow: sunset})
    shader.vertexShader = 'varying vec3 townPoint;uniform float breeze;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      vec4 wpt = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wpt = instanceMatrix * wpt;
      #endif
      townPoint = (modelMatrix * wpt).xyz;
      #ifdef CANOPY
        float wind = sin(townPoint.z * 1.64 + breeze * 1.92 + townPoint.x * .85);
        transformed.x += wind * .045 * max(position.y,0.);
      #endif
      #include <project_vertex>
    `)
    // The two sides of a blade scatter skylight toward the same hemisphere.
    if (greens) shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal *= faceDirection;')
    shader.fragmentShader = 'uniform float frost,wet,dusk,afterglow;varying vec3 townPoint;\n' +
    shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      float up=smoothstep(.12,.91,N.y);
      float rim=pow(max(.0,1.-abs(dot(normal,normalize(vViewPosition)))),2.8);
      float flake=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
      float glaze=pow(max(0.,dot(N,normalize(vec3(-.55,.75,.48)))),25.);
      vec2 p=townPoint.xz;
      float cloud=.5+.26*sin(.57*p.x+.31*p.y+1.54*sin(.38*p.y))+.24*cos(.42*p.y-.24*p.x);
      vec3 albedo=diffuseColor.rgb;
      float brightness=max(max(albedo.r,albedo.g),albedo.b);
      float lit=clamp(dot(outgoingLight,vec3(.23,.68,.09))/(.016+dot(albedo,vec3(.23,.68,.09))),.0,1.);
      float shade=1.-smoothstep(.25,.89,lit);
      if (townPoint.y<.065 && up>.9){
        if(albedo.g>albedo.r && albedo.g>albedo.b) {
          outgoingLight*=mix(vec3(.51,.87,1.16),vec3(1.86,1.08,.48),cloud);
        }else if(albedo.r>albedo.g*1.2) {
          outgoingLight*=mix(vec3(.97,.81,.65),vec3(1.12,1.24,1.19),cloud);
        }
      }
      outgoingLight*=.892+.077*up+.058*flake;
      outgoingLight=mix(outgoingLight,outgoingLight*vec3(.67,.73,.97)+vec3(.029,.022,.063)*brightness,shade);
      #ifdef CANOPY
        outgoingLight*=.96+.13*cloud;
        if (townPoint.y < .99) outgoingLight += albedo*vec3(.17,.12,.092);
      #endif
      outgoingLight+=((.08+.09*wet)*glaze*vec3(1.,.81,.42)+rim*vec3(.029,.022,.026))*(1.-shade*.85);
      outgoingLight+=brightness*afterglow*(vec3(.29,.026,.008)*(1.-shade)+vec3(.03,.0,.08)*shade);
      outgoingLight=mix(outgoingLight,vec3(.685,.878,1.)*(.53+.32*lit+.065*flake),frost*up*.788);
      #include <opaque_fragment>
    `)
  }
  return m
}
const canopyColors = [
  ['#008965', '#00c660', '#8be42e', '#ff8316'],
  ['#d31658', '#ff4262', '#ff9580', '#fff4c4'],
  ['#d76321', '#ff9912', '#ffcd21', '#ff401e'],
  ['#006c6d', '#00ad87', '#35dd93', '#ffe341']
]

function orchard(p, x, z, scale = 1, kind = 0) {
  let t = group(p, x, 0, z);
  t.scale.setScalar(scale)
  let [base, mid, top, fruit] = canopyColors[kind], jitter = sin(x * 2.75 + z)
  pole(t, '#995235', 0, 1.71, 0, .389, 3.42, .215, 12)
  for (let j = 0; j < 4; j++) {
    const a = j * PI / 2 + jitter
    let twig = group(t, 0, 0, 0);
    twig.rotation.y = a
    pole(twig, '#a65c39', .42, 2.06, 0, .15, 1.66, .117).rotation.z = -.64
    sphere(twig, '#ac6238', .241, .138, 0, .366, .14, .166, 9)
    sphere(twig, '#339749', .58, .29, .24, .178, .42, .108, 9).rotation.z = -.77
  }
  // Rounded, overlapping crowns and inset pairs of leaves. The trees share geometry.
  const cone = kind === 3 && jitter > -.35
  if (cone) {
    for (let k = 0; k < 3; k++) {
      let b = group(t, 0, 2.55 + 1.146 * k, 0);
      b.rotation.y = k * .47
      for (let j = 0; j < 6; j++) {
        let a = TAU * j / 6,
          r = 1.02 - k * .26
        let l = sphere(b, [base, mid, top][k], r * .82 * cos(a), 0, r * .82 * sin(a), r * 1.07, 1.31 - .07 * k, r * .99, 12)
        l.rotation.z = cos(a) * .38;
        l.rotation.x = -sin(a) * .38
      }
    }
    sphere(t, top, 0, 5.24, 0, .62, 1.02, .61, 12)
  } else {
    for (let j = 0; j < 7; j++) {
      const a = TAU * j / 7 + jitter
      sphere(t, j % 3 === 0 ? base : mid, 1.05 * cos(a), 3.34 + .26 * sin(a * 3), 1.025 * sin(a), 1.223, 1.18, 1.14, 13)
    }
    for (let j = 0; j < 5; j++) {
      const a = TAU * j / 5 + jitter
      sphere(t, j % 3 === 2 ? mid : top, .816 * cos(a), 4.38 + .28 * cos(3 * a), .77 * sin(a), 1.14, 1.159, 1.14, 13)
    }
    sphere(t, top, .22 * jitter, 4.878 + .208 * jitter, 0, 1.105, 1.14, 1.13, 14)
  }
  // Give each lobe its own layer of overlapping folded leaves.
  if (scale > .24) {
    const lobes = []
    t.traverse(m => {
      if (m.isMesh && m.geometry.type === 'SphereGeometry' && m.scale.y > .7) lobes.push(m)
    })
    const crown = geos.crown ??= leafSpray()
    lobes.forEach((lobe,i) => {
      const leaf = mesh(lobe, crown, lobe.material, 0, 0, 0)
      leaf.rotation.y = i * 2.417 + jitter
      leaf.castShadow = false
      lobe.scale.multiplyScalar(.96)
    })
  }
  const count = cone ? 7 : 13
  for (let j = 0; j < count; j++) {
    const a = j * 2.4 + jitter,
      node = group(t, 0, 0, 0)
    node.rotation.y = a
    const upper = j % 2 === 1
    const y = upper ? 4.52 + .124 * sin(a) : 3.20 + .27 * cos(2 * a),
      depth = (cone ? (upper ? 1.086 : 1.74) : (upper ? 1.81 : 2.096))
    if (kind === 1) {
      for (let i = 0; i < 5; i++) {
        let u = i * TAU / 5;
        sphere(node, '#fff2ce', .139 * cos(u), y + .139 * sin(u), depth, .106, .111, .076, 8)
      }
      sphere(node, '#ffb821', 0, y, depth + .071, .092, .092, .067, 8)
    } else {
      sphere(node, fruit, 0, y, depth, .191, .209, .183, 10)
      sphere(node, '#b8f55c', .101, y + .231, depth, .164, .067, .071, 9).rotation.z = .48
      sphere(node, '#fff5cd', -.062, y + .084, depth + .149, .042, .052, .022, 7)
    }
    let leaf = sphere(node, j % 2 ? mid : top, -.327, y + .29, depth - .034, .113, .258, .075, 9)
    leaf.rotation.z = .75
  }
  if (scale > .26) shadow(t, 0, 0, 7, 5.3, .063)
}
const ducklings = [],
  rings = []
let lakeMat

const lakeView = new T.PerspectiveCamera()
const reflection = {
  shoreMap: {value:null}, projectShore: {value:new T.Matrix4()},
  clock:weatherClock, dusk:nightMix, wet:wetness, frost:winter, sunsetMix:sunset
}
let lakeTarget, lastReflection=-10
function prepareLake() {
  // Only raised scenery goes into the reflection. Skip the user interface, pets,
  // ground, low detail grass, the mirror itself and the backs of project boards.
  terrain.traverse(o => {
    if (o.isMesh && o.castShadow && !o.material.transparent) o.layers.enable(1)
  })
  ducklings.forEach(g=>g.traverse(o=>{ if (o.isMesh) o.layers.enable(1) }))
  lakeView.layers.set(1)
  lakeTarget = new T.WebGLRenderTarget(448, 288, {depthBuffer:true})
  reflection.shoreMap.value = lakeTarget.texture
}

function reflectShore() {
  if (time-lastReflection < 1/18) return
  const d = cam.userData.span * (.82 + .51*cam.aspect)
  if (abs(cx-12.4)>d+3 && dot2(cx-1,cz+21.6)>d+10) return
  lastReflection = time
  const level=.11
  const mirror = cam.getWorldDirection(V())
  mirror.y *= -1
  lakeView.position.copy(cam.position)
  lakeView.position.y = 2*level-cam.position.y
  lakeView.up.set(0,-1,0)
  lakeView.lookAt(mirror.add(lakeView.position))
  lakeView.projectionMatrix.copy(cam.projectionMatrix)
  lakeView.updateMatrixWorld()
  reflection.projectShore.value.multiplyMatrices(lakeView.projectionMatrix,lakeView.matrixWorldInverse)
  const update = R.shadowMap.needsUpdate
  R.shadowMap.needsUpdate = false
  R.setRenderTarget(lakeTarget)
  R.render(scene,lakeView)
  R.setRenderTarget(null)
  R.shadowMap.needsUpdate = update
}

function pondFinish() {
  if (lakeMat) return lakeMat
  lakeMat = new T.ShaderMaterial({
    uniforms: reflection,
    vertexShader: `varying vec3 wp;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader: `
      varying vec3 wp;
      uniform float clock,dusk,wet,frost,sunsetMix;
      uniform sampler2D shoreMap;
      uniform mat4 projectShore;
      void main(){
        vec2 p=wp.xz;
        float t=clock;
        float ripple=sin(p.y*7.+sin(p.x*2.4+t)+t*2.2)+cos(p.x*3.1-p.y*4.+t);
        float center=12.46+1.48*sin((p.y+4.)*.203)-.64*cos(p.y*.27);
        float bank=max(0.,1.-abs(p.x-center)/2.);
        float lake=1.-length((p-vec2(1.,-21.6))/vec2(10.,5.8));
        float dist=max(lake*5.8,bank*2.);
        float edge=1.-smoothstep(.02,1.68,dist+.066*ripple);
        float v=.5+.24*sin(p.x*.74+p.y*.39+.5*t)+.26*cos(p.y*.98+t*.32);
        vec3 water=mix(vec3(.002,.224,.573),vec3(.0,.619,.721),v*.77);
        water=mix(water,vec3(.106,.94,.68),edge*.93);
        water=mix(water,vec3(.027,.22,.48)+vec3(.13,.27,.192)*edge,.8*wet);
        water=mix(water,vec3(.131,.578,.885)+vec3(.39,.29,.08)*edge,.78*frost);
        water=mix(water,vec3(.015,.032,.203)+vec3(.039,.15,.29)*(v*.42+edge),dusk);
        water=mix(water,mix(vec3(.085,.095,.31),vec3(.986,.296,.17),edge*.83),sunsetMix);
        vec4 projected=projectShore*vec4(wp,1.);
        vec2 uv=projected.xy/projected.w*.5+.5;
        uv+=vec2(.0047*ripple,.0028*cos(p.y*12.+sin(p.x*4.+t)*1.6+t*2.5))*(1.+wet);
        vec4 refl=texture2D(shoreMap,uv);
        water=mix(water,vec3(.01,.044,.137)+refl.rgb*vec3(.63,.75,.84),refl.a*.66);
        float foamDist=dist+.047*sin(p.y*3.1+p.x*2.6+1.5*t)+.013*ripple;
        float stripe=1.-smoothstep(.008,.042,abs(foamDist-.23));
        float accents=1.-smoothstep(.012,.037,abs(foamDist-.49));
        float band=sin(p.y*1.6+t*.73)*cos(p.x*1.94+.42*t);
        float foam=stripe*(.44+.5*smoothstep(-.5,.47,band)) + accents*smoothstep(.34,.66,band);
        float shine=sin(p.y*10.1+t*2.47+sin(p.x*3.6+t)*.51)+cos(p.x*3.05+p.y*4.98+t*.86);
        float glint=smoothstep(1.854,1.987,shine)*smoothstep(.2,.76,v);
        vec3 reflectionColor=mix(vec3(.94,1.,.86),vec3(.98,.41,.35),sunsetMix);
        water+=reflectionColor*(foam*.84+glint*.83)*(.95-.62*dusk-.48*wet);
        gl_FragColor=vec4(water,1.);
        #include <colorspace_fragment>
      }`,
    side:T.DoubleSide
  })
  return lakeMat
}

function swimDucks() {
  for (let j = 0; j < 5; j++) {
    const d = group(objects)
    duck(d, 0, 0, j === 0 ? 1.17 : .749)
    d.children[0].rotation.y = 0
    d.traverse(node => node.castShadow = false);
    ducklings.push(d)
  }
}

function buildScenery() {
  const water = pondFinish()

  function reed(x, z, angle, size) {
    let s = group(terrain, x, .102, z);
    s.scale.setScalar(size);
    s.rotation.y = angle
    for (let k = -1; k <= 1; k++) {
      let h = .42 + .115 * cos(k * 1.5 + angle)
      sphere(s, k === 1 ? '#c6ed42' : '#53b940', .205 * k, h * .81, 0, .118, h, .083, 8).rotation.z = -.49 * k
    }
    pole(s, '#79a744', .055, .462, .041, .036, .938)
    sphere(s, '#bd6737', .056, .939, .043, .089, .234, .087, 8)
  }

  function lotus(x, z, a) {
    const g = group(terrain, x, .145, z);
    g.rotation.y = a
    sphere(g, '#1eab76', 0, 0, 0, .52, .041, .422, 13)
    sphere(g, '#77df69', .49, 0, .354, .32, .037, .28, 12)
    for (let j = 0; j < 7; j++) {
      let u = TAU * j / 7
      let petal = sphere(g, j % 2 ? '#ff829c' : '#ffe1d4', .166 * sin(u), .144, .166 * cos(u), .109, .112, .171, 9)
      petal.rotation.order = 'YXZ';
      petal.rotation.y = u;
      petal.rotation.x = -.47
    }
    sphere(g, butter, 0, .187, 0, .14, .118, .14, 10)
  }
  for (let k = 0; k < 45; k++) {
    let a = k / 45 * TAU,
      x = 1 + 10.31 * cos(a),
      z = -21.6 + 6.14 * sin(a)
    if (x > 10 || abs(x + 1) < 3 && z > -17) continue
    if (k % 3 === 0) reed(x, z, a, .81 + .4 * sin(a * 6))
    if (k % 5 === 1) lotus(1 + 8.33 * cos(a), -21.6 + 4.97 * sin(a), a)
    for (let j = 0; j < 3; j++) {
      let r = .15 + rand() * .294
      sphere(terrain, pick(['#91adb4', '#f2d6af', '#6aa6bc', '#f9b973']), x + range(-.32, .32), .113, z + range(-.48, .48), r * 1.22, r * .641, r, 9)
    }
  }
  for (let k = 0; k < 55; k++) {
    let z = range(-21, 33)
    if (bends.some(([b]) => abs(b - z) < 2.45)) continue
    let a = k % 2 ? -1 : 1,
      x = river(z) + a * 2.17
    reed(x, z, z, range(.6, 1.23))
    sphere(terrain, pick(['#ced3b8', '#98aeba', '#ffe6be']), x + .2, .126, z + .48, .364, .176, .291, 10)
    if (k % 5 === 0) lotus(x - .684 * a, z + .788, z)
  }
  for (let j = 0; j < 13; j++) {
    let a = TAU * j / 13
    const ring = mesh(objects, geos.ringFx ??= new T.RingGeometry(.91, 1, 40), new T.MeshBasicMaterial({
      color: '#ecfffb',
      transparent: true,
      opacity: .7,
      depthWrite: false,
      side: T.DoubleSide
    }), 1 + 7.73 * cos(a), .145, -21.6 + 4.9 * sin(3 * a))
    ring.rotation.x = -PI / 2;
    rings.push(ring)
  }
  for (let j = 0; j < 6; j++) {
    let [x, z] = places[j], g = group(terrain, x, .046, z);
    g.rotation.y = turn0
    for (let k = 0; k < 7; k++) {
      const a = k % 2 ? -1 : 1,
        u = a * (6.94 + range(.0, 1.01)),
        v = range(1.98, 5.52)
      const [east, south] = around(x, z, u, v)
      if (deepWater(east, south)) continue
      const r = range(.2, .43)
      if (bends.some(([b]) => abs(b - south) < 2.35 && abs(east - river(b)) < 6.4)) continue
      sphere(g, k % 3 ? '#4eb84a' : '#86d72e', u, .182, v, r * 1.48, r, r, 10)
      daisy(g, u, r + .195, v, .206, pick([milk, butter, '#ff729a']))
    }
  }
}

function sceneryTick() {
  trimScenery()
  const now = reduced ? 0 : time
  weatherClock.value = now
  ducklings.forEach((d, j) => {
    const a = now * .178 - j * .38
    d.position.set(.21 + 5.33 * sin(a), .079 + .048 * cos(now * 3.15 + j), -21.65 + 2.038 * cos(a) + .16 * cos(2 * j))
    d.rotation.y = atan2(5.33 * cos(a), -2.038 * sin(a));
    d.rotation.z = .079 * cos(now * 2.88 + j)
  })
  rings.forEach((r, j) => {
    let k = mod(now * .507 + j * .407, 1);
    r.scale.setScalar(.09 + .654 * k);
    r.material.opacity = (1 - k) * .52
  })
}

// Warm glass inserts for the five cottages. Capture transforms before batching.
const glowingGlass = []

function windowLight(h, x, y, z, roundWindow = false) {
  const material = new T.MeshBasicMaterial({
    color: '#ffbb48',
    transparent: true,
    opacity: 0,
    depthWrite: false
  })
  const at = group(h, x, y, z)
  if (roundWindow) {
    let pane = mesh(at, new T.CircleGeometry(.363, 18), material, 0, 0, 0)
    pane.castShadow = false
  } else
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        let pane = mesh(at, geos.flat, material, i * .307, j * .322, 0, .508, .547)
        pane.castShadow = false
      }
  glowingGlass.push(material)
}

function optimizeScenery() {
  terrain.traverse(m => {
    if (!m.isInstancedMesh || m.count < 66) return
    const bag = m.userData
    bag.instances = {
      count: m.count,
      mat: m.instanceMatrix.array.slice(),
      rgb: m.instanceColor.array.slice()
    }
    m.frustumCulled = false
  })
}
let lastClip

function trimScenery() {
  let width = cam.userData.span,
    aspect = cam.aspect
  const key = [Math.round(cx / 2.4), Math.round(cz / 2.4), Math.round(yaw * 9), Math.round(pitch * 14), Math.round(width / 2), Math.round(aspect * 8)].join('/')
  if (key === lastClip) return
  lastClip = key
  const front = width * .5 / (sin(pitch) + .24 * cos(pitch)) + 8
  const back = width * .5 / max(.12, sin(pitch) - .253 * cos(pitch)) + 9
  const half = width * aspect * .503
  const c = cos(yaw),
    s = sin(yaw)
  for (let m of terrain.children) {
    let meta = m.userData.instances
    if (!meta) continue
    let cnt = 0
    const {
      count,
      mat,
      rgb
    } = meta
    for (let k = 0; k < count; k++) {
      const i = k * 16,
        x = mat[i + 12] - cx,
        z = mat[i + 14] - cz
      const depth = x * s + z * c
      if (depth > front || depth < -back || abs(x * c - z * s) > half * (1 + max(0, -depth) / (2 * width)) + 9) continue
      const j = cnt * 16
      for (let a = 0; a < 16; a++) m.instanceMatrix.array[j + a] = mat[i + a]
      for (let a = 0; a < 3; a++) m.instanceColor.array[cnt * 3 + a] = rgb[k * 3 + a]
      cnt++
    }
    m.count = cnt;
    m.instanceColor.needsUpdate = true;
    m.instanceMatrix.needsUpdate = true
  }
}


// A small library of faceted, cupped leaves used by instanced branches and grass.
function leafSpray(grass = false) {
  const vertices = [], indices = [], normals = [], tones = []
  const n = grass ? 41 : 91
  const rng = flowerSeed(grass ? 2387 : 6239)
  for (let i=0; i<n; i++) {
    const phi = i * 2.39996 + .29*rng()
    const h = 1 - (i+.5)/n * 1.953, r = sqrt(1-h*h)
    const plane = V(r*cos(phi), h, r*sin(phi))
    const axis = V(-sin(phi),0,cos(phi)).applyAxisAngle(plane, rng()*PI)
    let a = axis.clone().cross(plane).normalize()
    let center = plane.clone().multiplyScalar(.982 + .032*rng())
    let lift = .119 + rng()*.096, width = lift*(.56+.23*rng())
    let norm = plane.clone()
    if (grass) {
      const rad = .68*sqrt(rng())
      center = V(rad*cos(phi),-.035,rad*sin(phi))
      axis.set(-sin(phi),0,cos(phi))
      a = V(.43*cos(phi),1,.43*sin(phi))
      lift = .13+rng()*.32
      width = .078+rng()*.066
      norm = V(.29*cos(phi),.97,.29*sin(phi)).normalize()
    }
    const key = vertices.length/3, tone = .8+rng()*.48
    const outline = grass ? [[-1,0,0],[.02,1,.17],[1,0,0]] :
      [[0,-.94,0],[-.89,-.33,.12],[-.86,.38,.28],[0,1,.51],[.87,.32,.21],[.9,-.36,.1]]
    for (const [s,b,d] of outline) {
      const point = center.clone().addScaledVector(axis,width*s).addScaledVector(a,lift*b).addScaledVector(norm,d*lift)
      vertices.push(...point.toArray())
      normals.push(...norm.clone().addScaledVector(axis,.32*s).addScaledVector(a,.2*b).normalize().toArray())
      const value = tone * (grass ? .62+.56*b : .98+.17*b)
      tones.push(value*(1+.15*b),value,value*(1-.17*b))
    }
    if (grass) indices.push(key,key+1,key+2)
    else indices.push(key,key+1,key+5,key+1,key+2,key+5,key+2,key+4,key+5,key+2,key+3,key+4)
  }
  let geo = new T.BufferGeometry()
  for (const [k,array] of Object.entries({position: vertices, normal:normals, color:tones}))
    geo.setAttribute(k, new T.Float32BufferAttribute(array,3))
  geo.setIndex(indices)
  return geo
}

function flowerSeed(initial) {
  return () => (initial = (initial * 16807) % 2147483647)/2147483647
}

function growMeadows() {
  const random = flowerSeed(3092)
  const blades = geos.meadow = leafSpray(true)
  const grasses = ['#69d629','#48d24c','#26b361','#a1da2e','#54d345']
  const patches = []
  for (let x=-41; x<41; x+=.89) for (let z=-39; z<39; z+=.88) {
    const u = x + (random()-.5)*.55, v = z + (random()-.5)*.55
    const field = sin(u*1.04 + sin(v*.81)) + cos(v*.97-u*.71)
    const shore = basin(u,v)<1.34 || (v>-23 && abs(u-river(v))<3.36)
    if (!inland(u,v) || (!shore && field<-.43 && random()>.17) ||
        deepWater(u,v) || basin(u,v)<1.116 || (v>-23 && abs(u-river(v))<2.5)) continue
    if (hubs.some(([a,b])=>dot2(u-a,v-b)<6.14) || lines.some(l=>l.some(p=>(p.x-u)**2+(p.z-v)**2<5.74))) continue
    if (walls.some(o => o.kind==='house' && dot2(u-o.x,v-o.z)<3.4)) continue
    const size = (.67+random()*.72)*(shore?1.4:1)
    const tint = grasses[Math.floor(random()*grasses.length)]
    patches.push([u,v,size,tint,random()*TAU])
  }
  const plants = new T.InstancedMesh(blades, plantFinish(), patches.length)
  const obj = new T.Object3D()
  patches.forEach(([x,z,size,tint,a],i)=>{
    obj.position.set(x,0,z)
    obj.rotation.y=a
    obj.scale.set(1.16,size,1.16)
    obj.updateMatrix()
    plants.setMatrixAt(i,obj.matrix)
    plants.setColorAt(i,C(tint))
  })
  plants.receiveShadow = true
  terrain.add(plants)
}

let verdure
function plantFinish() {
  if (!verdure) {
    verdure = clay('#fff', true)
    verdure.vertexColors = true
  }
  return verdure
}
