const data = []
const $ = s => document.getElementById(s),
  T = THREE,
  PI = Math.PI,
  TAU = PI * 2,
  {
    sin,
    cos,
    abs,
    sqrt,
    exp,
    max,
    min,
    pow,
    atan2
  } = Math,
  mod = (x, n) => (x % n + n) % n,
  clamp = (x, a, b) => max(a, min(x, b)),
  smooth = (a, b, x) => {
    let u = clamp((x - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u)
  },
  mix = (a, b, t) => a + (b - a) * t
let seed = 7431;
const rand = () => ((seed = seed * 16807 % 2147483647) / 2147483647),
  range = (a, b) => mix(a, b, rand()),
  pick = a => a[Math.floor(rand() * a.length)]
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  C = x => new T.Color(x)
let scene = new T.Scene(),
  cam = new T.PerspectiveCamera(35, 1, .1, 145),
  R = null

function initRenderer() {
  R = new T.WebGLRenderer({
    canvas: $('c'),
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  R.setClearColor(0, 0)
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap
  scene.fog = new T.FogExp2(0xffefd5, .022)
  scene.add(new T.HemisphereLight(0xfff8f3, 0xffe7da, 1.91))
  let key = new T.DirectionalLight(0xfff4e1, 1.88);
  scene.add(key);
  key.position.set(-8, 13, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -17,
    right: 17,
    top: 16,
    bottom: -16,
    near: 1,
    far: 58
  });
  key.shadow.bias = -.00042;
  key.shadow.normalBias = .025
  let rim = new T.DirectionalLight(0xffe3c9, 1.18);
  rim.position.set(2, 5, -10);
  scene.add(rim)
  return key
}
let sun
const group = (p, x = 0, y = 0, z = 0) => {
  let o = new T.Group();
  p.add(o);
  o.position.set(x, y, z);
  return o
}
const geos = {},
  mats = {}

function mat(col) {
  if (col?.isMaterial) return col;
  return mats[col] ??= clay(col)
}

function mesh(p, geo, col, x, y, z, a = 1, b = 1, d = 1) {
  let o = new T.Mesh(geo, mat(col));
  o.position.set(x, y, z);
  o.scale.set(a, b, d);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o
}
const sphere = (p, col, x, y, z, a, b = a, d = a, n = 16) => mesh(p, geos['s' + n] ??= new T.SphereGeometry(1, n, max(7, Math.floor(n * .65))), col, x, y, z, a, b, d)
const box = (p, col, x, y, z, a, b, d) => mesh(p, geos.b ??= new T.BoxGeometry(1, 1, 1), col, x, y, z, a, b, d)

function round(p, col, x, y, z, a, b, d, r = .1) {
  r = min(r, a * .499, b * .499, d * .499)
  const id = [a, b, d, r].join('_');
  let geo = geos[id]
  if (!geo) {
    geo = new T.BoxGeometry(a, b, d, 6, 6, 6);
    let pos = geo.attributes.position,
      nor = geo.attributes.normal
    for (let i = 0; i < pos.count; i++) {
      let v = new T.Vector3().fromBufferAttribute(pos, i),
        u = v.clone().clamp(V(r - a / 2, r - b / 2, r - d / 2), V(a / 2 - r, b / 2 - r, d / 2 - r)),
        n = v.sub(u).normalize();
      u.addScaledVector(n, r);
      pos.setXYZ(i, u.x, u.y, u.z);
      nor.setXYZ(i, n.x, n.y, n.z)
    }
    geos[id] = geo
  }
  return mesh(p, geo, col, x, y, z)
}

function pole(p, col, x, y, z, r, h, rt = r, n = 14) {
  let k = 'c' + [rt / r, n].join('/');
  return mesh(p, geos[k] ??= new T.CylinderGeometry(rt / r, 1, 1, n), col, x, y, z, r, h, r)
}

function line(p, col, ps, width) {
  let path = new T.CatmullRomCurve3(ps.map(v => V(...v)));
  return mesh(p, new T.TubeGeometry(path, 16, width, 8), col, 0, 0, 0)
}

function canvasTex(w, h, draw) {
  let e = document.createElement('canvas');
  e.width = w;
  e.height = h;
  draw(e.getContext('2d'), w, h);
  let map = new T.CanvasTexture(e);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map
}

function signTex(p, tex, x, y, z, w, h) {
  let e = mesh(p, geos.flat ??= new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({
    map: tex,
    transparent: true
  }), x, y, z, w, h, 1);
  e.castShadow = e.receiveShadow = false;
  return e
}
const shadowMap = canvasTex(128, 128, g => {
  let q = g.createRadialGradient(64, 64, 6, 64, 64, 64);
  q.addColorStop(0, 'rgba(62,25,72,.64)');
  q.addColorStop(.5, 'rgba(62,35,71,.31)');
  q.addColorStop(1, 'rgba(50,33,71,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 128, 128)
})
const shadowMat = new T.MeshBasicMaterial({
  map: shadowMap,
  transparent: true,
  depthWrite: false
})

function shadow(p, x, z, a, b, y = .025) {
  let q = mesh(p, geos.flat ??= new T.PlaneGeometry(1, 1), shadowMat, x, y, z, a, b);
  q.castShadow = q.receiveShadow = false;
  q.rotation.x = -PI / 2;
  return q
}

function label(p, txt, x, y, z, w, h, col = '#fff8d7', font = 'Jua') {
  return signTex(p, canvasTex(512, 128, g => {
    g.font = '96px ' + font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = col;
    g.fillText(txt, 256, 68, 488)
  }), x, y, z, w, h)
}

function batch(root) {
  root.updateWorldMatrix(true, true);
  let inv = root.matrixWorld.clone().invert(),
    set = new Map()
  root.traverse(o => {
    if (!o.isMesh || o.material.transparent || o.material.isShaderMaterial || o.material.map || o.material.vertexColors || o.isInstancedMesh) return;
    const k = o.geometry.uuid + (o.castShadow ? 'c' : '');
    if (!set.has(k)) set.set(k, []);
    set.get(k).push(o)
  })
  for (let a of set.values()) {
    if (a.length < 2) continue;
    let ins = new T.InstancedMesh(a[0].geometry, a[0].geometry === geos.crown ? plantFinish() : mat('#ffffff'), a.length);
    ins.castShadow = a[0].castShadow;
    ins.receiveShadow = true;
    a.forEach((o, i) => {
      ins.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      ins.setColorAt(i, o.material.color);
      o.removeFromParent()
    });
    root.add(ins)
  }
}
