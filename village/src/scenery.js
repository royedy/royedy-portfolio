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

function clay(col) {
  const m = new T.MeshLambertMaterial({
    color: col
  })
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      frost: winter,
      wet: wetness
    })
    shader.fragmentShader = 'uniform float frost,wet;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
   vec3 N=inverseTransformDirection(normal,viewMatrix);
   float up=smoothstep(.15,.92,N.y);
   float rim=pow(max(.0,1.-abs(dot(normal,normalize(vViewPosition)))),2.5);
   float flake=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
   float glaze=pow(max(0.,dot(N,normalize(vec3(-.39,.805,.55)))),18.);
   outgoingLight=outgoingLight*(.945+.058*up+.044*flake)+
    (.061+.066*wet)*glaze*vec3(1.,.945,.75)+rim*vec3(.023,.025,.035);
   outgoingLight=mix(outgoingLight,vec3(.715,.832,.98)*(.69+.28*up+.075*flake),frost*up*.562);
   #include <opaque_fragment>
  `)
  }
  return m
}
const canopyColors = [
  ['#129963', '#43ce67', '#85e548', '#ff8c1a'],
  ['#e64b67', '#ff808b', '#ffb099', '#fff4c4'],
  ['#549828', '#88d632', '#c7ed44', '#ff5b1e'],
  ['#0b9179', '#19be8b', '#55df9d', '#ffe341']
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
  if (scale > .26) shadow(t, 0, 0, 5.8, 4.8, .063)
}
const ducklings = [],
  rings = []
let lakeMat

function pondFinish() {
  if (lakeMat) return lakeMat
  lakeMat = new T.ShaderMaterial({
    uniforms: {
      clock: weatherClock,
      dusk: nightMix,
      wet: wetness,
      frost: winter
    },
    vertexShader: `varying vec3 wp;
   void main(){
    vec4 w=vec4(position,1.);
    #ifdef USE_INSTANCING
    w=instanceMatrix*w;
    #endif
    w=modelMatrix*w; wp=w.xyz;
    gl_Position=projectionMatrix*viewMatrix*w;
   }`,
    fragmentShader: `varying vec3 wp;uniform float clock,dusk,wet,frost;
   void main(){
    vec2 p=wp.xz;float t=clock;
    float ripple=sin(p.y*7.+sin(p.x*2.4+t)+t*2.2)+cos(p.x*3.1-p.y*4.+t);
    float dist=length((p-vec2(1.,-21.6))/vec2(10.,5.8));
    float edge=smoothstep(.59,.99,dist+.014*ripple)*(1.-smoothstep(1.,1.09,dist));
    float glint=smoothstep(1.74,1.994,ripple)*.26;
    float v=sin(p.x*.79+p.y*.33+t*.54)*.5+.5;
    vec3 blue=mix(vec3(.012,.414,.847),vec3(.02,.78,.755),v*.73+.14);
    blue=mix(blue,vec3(.42,.99,.85),edge*.58);
    blue=mix(blue,vec3(.26,.59,.78),wet*.81);
    blue=mix(blue,vec3(.49,.87,.97),frost*.66);
    blue=mix(blue,vec3(.021,.084,.278)+vec3(.05,.055,.102)*v,dusk);
    gl_FragColor=vec4(blue+glint*(.69-.45*dusk),1.);
    #include <colorspace_fragment>
   }`,
    side: T.DoubleSide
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
      if (deepWater(...around(x, z, u, v))) continue
      const r = range(.2, .43)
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
