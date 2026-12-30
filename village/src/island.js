// Roy and Eddy's island, world coordinates (east, south).
const places = [
    [-15, 9],
    [-19, -13],
    [.8, -12.8],
    [23, -10.8],
    [22.6, 13.2],
    [-2, 25]
  ],
  plaza = [-1, 3],
  turn0 = .38
const dot2 = (x, z) => Math.hypot(x, z)

function around(x, z, u, v, a = turn0) {
  return [x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a)]
}
const bends = [
  [-13.35, 11.4],
  [1, 13.72],
  [13, 11.5]
]
const river = z => 12.46 + 1.48 * sin((z + 4) * .203) - .64 * cos(z * .27)
const streams = Array.from({
  length: 67
}, (_, i) => [river(i - 23), i - 23])
const routes = [
  [
    [-15, 9],
    [-20, 3],
    [-22, -4],
    [-19, -13]
  ],
  [
    [-19, -13],
    [-11, -10],
    [-5, -11],
    [.8, -12.8],
    [7, -13.35],
    [18, -13.35],
    [23, -10.8]
  ],
  [
    [-15, 9],
    [-10, 8],
    [-6, 4],
    [-1, 3],
    [6, 1],
    [17, 1],
    [23, -3],
    [23, -10.8]
  ],
  [
    [-1, 3],
    [-2, -3],
    [.8, -12.8]
  ],
  [
    [23, -10.8],
    [29, -3],
    [28, 7],
    [22.6, 13.2]
  ],
  [
    [-15, 9],
    [-15, 16],
    [-10, 22],
    [-2, 25],
    [4, 21],
    [7, 15],
    [9, 13],
    [20, 13],
    [22.6, 13.2]
  ],
  [
    [-1, 3],
    [-4, 9],
    [-4, 17],
    [-2, 25]
  ],
  [
    [-4, 9],
    [1, 12],
    [8, 13]
  ]
]
const obstacles = [],
  exhibits = [],
  garden = [],
  waterRings = [],
  lightPosts = []
const terrain = group(scene),
  objects = group(scene)
const hubs = places.concat([plaza])
const basin = (x, z) => Math.hypot((x - 1) / 10, (z + 21.6) / 5.8)

function deepWater(x, z) {
  if (basin(x, z) < .98) return true
  return z > -23 && abs(x - river(z)) < 1.91 && !bends.some(([b]) => abs(z - b) < 1.64)
}

function coast(a) {
  return 1 + .038 * sin(5 * a + .9) + .031 * cos(8 * a) + .026 * sin(11 * a)
}

function inland(x, z) {
  return Math.hypot(x / 42, z / 39) < coast(atan2(z / 39, x / 42)) - .063
}

function obstacle(x, z, r) {
  obstacles.push([x, z, r])
}
const lines = routes.map(pts => new T.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))).getPoints(50))
const distanceRoad = (x, z) => lines.some(l => l.some(pt => (pt.x - x) ** 2 + (pt.z - z) ** 2 < 7.7)) || hubs.some(([a, b]) => dot2(x - a, z - b) < 6.8)

function disk(p, x, z, w, h, color, height) {
  let d = mesh(p, geos.pie ??= new T.CircleGeometry(1, 56), color, x, height, z, w, h)
  d.rotation.x = -PI / 2;
  d.castShadow = false;
  return d
}

function belt(pts, half, col, h) {
  const vs = [],
    ix = []
  pts.forEach((v, j) => {
    const d = pts[min(j + 1, pts.length - 1)].clone().sub(pts[max(0, j - 1)]).normalize()
    let w = half * (1 + .032 * Math.sin(j * .48))
    for (let k of [-1, 1]) vs.push(v.x - d.z * w * k, h, v.z + d.x * w * k)
    if (j) {
      let a = j * 2;
      ix.push(a - 2, a - 1, a, a, a - 1, a + 1)
    }
  })
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vs, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  let e = mesh(terrain, g, col, 0, 0, 0);
  e.castShadow = false
}

function banks() {
  const sand = '#e9c185',
    pathcolor = '#ffac60',
    turf = '#53cc67',
    sea = pondFinish()
  let surf = disk(terrain, 0, 0, 151, 151, '#009edb', -.39)
  for (let k = 0; k < 3; k++) {
    let s = new T.Shape()
    for (let j = 0; j <= 180; j++) {
      let a = TAU * j / 180,
        r = coast(a) + (k === 0 ? .079 : k === 1 ? .052 : 0)
      s[j ? 'lineTo' : 'moveTo'](42 * r * cos(a), -39 * r * sin(a))
    }
    let e = mesh(terrain, new T.ShapeGeometry(s), ['#a8e4d7', '#ffdb9f', turf][k], 0, [-.26, -.136, 0][k], 0);
    e.rotation.x = -PI / 2;
    e.castShadow = false
  }
  for (let [x, z] of hubs) {
    disk(terrain, x, z, 6.44, 6.12, '#99df5c', .018);
    disk(terrain, x, z, 5.79, 5.43, pathcolor, .028)
  }
  for (let j = 0; j < lines.length; j++) {
    let l = lines[j];
    belt(l, 2.28, '#99df5c', .009 + j * .0005);
    belt(l, 1.99, pathcolor, .035 + j * .0007)
    for (let k = 0; k < 55; k++) {
      let v = pick(l),
        w = range(.04, .18)
      disk(terrain, v.x + range(-1.38, 1.38), v.z + range(-1.16, 1.16), w, w * .64, pick(['#ed914e', '#ffcb83', '#f19154']), .051)
    }
  }
  const streamPath = streams.map(([x, z]) => V(x, 0, z))
  for (let k = 0; k < 3; k++) {
    let clr = ['#ffaf5f', '#73e7bc', sea][k];
    belt(streamPath, 2.5 - k * .29, clr, .066 + k * .016);
    disk(terrain, 1, -21.6, 10.84 - k * .42, 6.64 - k * .42, clr, .074 + k * .018)
  }
  for (let j = 0; j < 104; j++) {
    let z = range(-21, 39),
      x = river(z) + range(-1.71, 1.71)
    if (j < 46) {
      let a = range(-8, 8),
        w = sqrt(rand()) * .953;
      x = 1 + cos(a) * 9.9 * w;
      z = -21.6 + sin(a) * 5.75 * w
    }
    // Preserve the established island layout when changing surface decorations.
    rand(); rand()
  }
  for (let [z] of bends) {
    let x = river(z),
      p = group(terrain, x, 0, z)
    for (let j = -7; j <= 7; j++) {
      let h = .169 + .237 * cos(j * .209)
      round(p, j % 2 ? '#c98d5a' : '#dda66a', j * .496, h, 0, .487, .171, 3.99, .047)
      if (j % 3 === 0)
        for (let k of [-1, 1]) {
          pole(p, tea, j * .496, h + .433, k * 1.863, .117, .898);
          pole(p, '#ffdd91', j * .496, h + .896, k * 1.863, .134, .153)
        }
    }
    for (let k of [-1, 1]) line(p, caramel, [-6, -3, 0, 3, 6].map(j => [j * .496, .91 + .237 * cos(j * .209), k * 1.863]), .066)
  }
  for (let j = 0; j < 17; j++) {
    let a = j * .75;
    let x = 1 + cos(a) * range(6, 9),
      z = -21.6 + sin(a) * range(3.2, 5.3);
    disk(terrain, x, z, .34, .27, '#6cab67', .138);
    sphere(terrain, '#ffb7b3', x, .195, z, .119, .074, .109)
  }
  swimDucks()
}

function lamp(p, x, z) {
  pole(p, '#7b4932', x, 1.35, z, .087, 2.7, .076);
  pole(p, tea, x, .16, z, .197, .32)
  round(p, '#ffdb7c', x, 2.52, z, .43, .62, .43, .067)
  for (let i of [-1, 1])
    for (let j of [-1, 1]) pole(p, tea, x + i * .21, 2.52, z + j * .21, .028, .61)
  pole(p, tea, x, 2.204, z, .339, .104, .339, 6);
  pole(p, tea, x, 2.975, z, .421, .296, .087, 6)
  sphere(p, butter, x, 3.14, z, .104)
}

function bench(p, x, z) {
  let g = group(p, x, 0, z);
  for (let j = 0; j < 4; j++) round(g, '#db945f', 0, .58, .208 * j, 2.61, .145, .205, .046)
  for (let i of [-1, 1]) {
    round(g, tea, i, .29, .319, .143, .59, .751);
    pole(g, tea, i, 1.016, -.109, .073, 1.097)
  }
  for (let i of [0, 1]) round(g, caramel, 0, 1.367 - i * .31, -.092, 2.644, .267, .139)
}

function display(x, z, i) {
  const n = order[i],
    item = data[n],
    zone = i >> 2,
    k = i % 4,
    id = String(n + 1).padStart(2, '0')
  const p = group(objects, x, 0, z),
    face = group(p, 0, 3.43, -.105)
  let w = 3.9,
    h = w * .8,
    wood = [caramel, '#935b45', '#50a49e', '#7da268', '#da6c54', '#ad8150'][zone]
  // Two cedar posts, footings, recessed caps and a cross-piece braced to the panel.
  const detail = group(p)
  for (const s of [-1, 1]) {
    const x = s * 1.377
    pole(detail, '#8f6142', x, 1.19, -.155, .168, 2.36, .175, 12)
    pole(detail, '#bf8251', x, 1.18, -.101, .161, 2.32, .161, 12)
    pole(detail, '#f4dbac', x, .159, -.108, .302, .312, .273, 12)
    pole(detail, '#815038', x, .39, -.108, .227, .163, .214, 12)
    pole(detail, '#ffbe65', x, .505, -.108, .199, .072, .199, 12)
    round(detail, wood, x, 1.478, -.059, .47, .386, .4, .066)
    sphere(detail, '#ffdc8c', x, 1.472, .155, .069, .069, .029, 9)
    shadow(detail, x, -.099, .703, .449, .063)
  }
  round(detail, '#a9683c', 0, 1.721, -.034, 3.65, .227, .429, .073)
  batch(detail)

  round(face, wood, 0, 0, 0, w + .411, h + .411, .22, .096);
  round(face, milk, 0, 0, .122, w + .203, h + .203, .08, .039)
  let tex = loader.load(item.thumb);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4
  let art = signTex(face, tex, 0, 0, .178, w, h);
  art.material.fog = false;
  art.material.transparent = false
  if (k === 0 || k === 2 && zone === 1) {
    for (let a = -5; a <= 5; a++) {
      let color = a % 2 ? milk : [red, mint, '#7db7cd', '#739f63', '#f1875c', '#ffa6a2'][zone]
      round(face, color, a * .423, h * .5 + .305, .11, .424, .183, 1.007, .089).rotation.x = .24
      round(face, color, a * .423, h * .5 + .117, .57, .422, .287, .15, .073)
    }
  } else if (k === 1) {
    round(face, caramel, 0, h * .5 + .42, -.048, 4.72, .163, .205)
    for (let s of [-1, 1]) pole(face, tea, s * 1.34, h * .5 + .223, .03, .04, .45)
  } else if (k === 3) {
    round(face, wood, 0, -h * .5 - .177, .145, 4.67, .123, .75)
  }
  const cap = group(face, 0, h * .5 + .595, .34)
  const btn = document.createElement('button');
  btn.className = 'pin';
  btn.innerHTML = '<svg class="pad" viewBox="0 0 32 32" aria-hidden="true"><use href="#paw"/></svg><span></span>';
  btn.querySelector('span').textContent = item.title;
  btn.setAttribute('aria-label', item.title + ' 열기');
  btn.onclick = () => viewWork(n)
  $('tags').append(btn);
  exhibits.push({
    p,
    face,
    art,
    cap,
    btn,
    n,
    i,
    x,
    z,
    zone
  })
  obstacle(x, z, 2.195)
}

function district(j) {
  let [x, z] = places[j], g = group(terrain, x, 0, z);
  g.rotation.y = turn0
  const local = (u, v) => around(x, z, u, v)
  // Keep the full bridge width clear past the river on both banks.
  const plot = (a, b) => around(0, 0, a - x, b - z, -turn0)
  let pts = [
    [-6.16, -1.63],
    [.18, -5.18],
    [6.34, -1.68],
    [4.87, 5.85]
  ]
  if (j === 2) pts = [
    [-6, -1.8],
    [-.7, -4.83],
    plot(8.97, -18.14),
    [-4.56, 5.79]
  ]
  if (j === 3) {
    pts[0] = plot(16.9, -7.55)
    pts[1] = plot(23, -17.9)
  }
  if (j === 4) {
    pts[0] = plot(17.7, 18.4)
    pts[1] = plot(23.94, 5.76)
  }
  for (let i = 0; i < 4; i++) display(...local(...pts[i]), 4 * j + i)
  if (j !== 2) {
    const houseAt = j === 3 ? plot(17.55, -20.25) : j === 4 ? plot(18.17, 6.74) : j === 5 ? [6.34, -6.88] : [-1.96, -9.17];
    const rotation = j === 4 ? .09 - turn0 : houseAt[0] > 0 ? -.22 : .29
    house(g, ...houseAt, j === 1, [0, 1, 2, 3, 2, 3][j], rotation);
    boundary(...local(...houseAt), 3.11, 2.47, turn0 + rotation, 'house')
    const rail = j === 3 ? plot(17.85, -16.97) : j === 4 ? plot(18.23, 9.60) : [-6.19, -5.37]
    fence(g, ...rail, 7);
    boundary(...local(...rail), 2.02, .15, turn0, 'fence');
    bush(g, rail[0] + (j === 4 ? 1.4 : -1.16), rail[1] + (j === 3 || j === 4 ? .36 : 1.18), 1.124)
  } else {
    for (let i = 0; i < 10; i++) round(g, '#d59f67', -.79, .143, -3.62 - i * .439, 5.22, .176, .429, .05)
    for (let i = 0; i < 6; i++) round(terrain, caramel, 8.97, .143, -17.28 - i * .4, 4.39, .176, .39, .04)
    for (let i of [-1, 1]) pole(g, tea, -.79 + i * 2.39, .473, -7.43, .128, 1.05)
  }
  if (j === 1) {
    bookPile(g, 3.58, -5.12);
    bookPile(g, -4.01, -3.94)
  }
  if (j === 3 || j === 5 || j === 0) {
    bench(g, -4.382, 3.98);
    boundary(...local(-4.382, 4.2), 1.35, .46, turn0, 'bench')
  }
  if (j === 4) {
    pennants(g, -7.14, [red, butter, mint, milk]);
    toy(g, ...plot(23.08, 9.43), .806);
    cushion(g, 3.85, -4.62, 1.03, '#ef9082')
  }
  if (j === 5)
    for (let b = 0; b < 26; b++) {
      let u = range(-7.19, -2.55),
        v = range(-5.457, -2.924),
        h = range(.5, 1.24);
      pole(g, '#7fb96a', u, h / 2, v, .027, h);
      daisy(g, u, h, v, .293, pick([milk, '#ffa285', butter]))
    }
  for (let pt of [
      j === 3 ? plot(19.87, -9.33) : j === 4 ? plot(20.96, 10.07) : [-3.1, -4.033],
      j === 2 ? plot(8.1, -10.12) : [6.87, 3.58]
    ]) {
    lamp(g, ...pt);
    obstacle(...local(...pt), .146);
    lightPosts.push(local(...pt))
  }
  for (let s of [-1, 1]) {
    const site = j === 4 && s < 0 ? plot(20.7, 20.7) : [s * 10.32, -3.58]
    let [u, v] = local(...site);
    if (!deepWater(u, v)) {
      tree(g, ...site, .946, s > 0 ? 1 : 0);
      obstacle(u, v, .328)
    }
  }
  for (let n = 0; n < 19; n++) {
    let t = range(-PI, PI),
      u = cos(t) * 5.53,
      v = sin(t) * 5.53
    if (!deepWater(...local(u, v))) {
      let h = range(.092, .234);
      daisy(g, u, h + .18, v, h, pick([milk, butter, '#ffa387']))
    }
  }
  if (j !== 2) {
    cushion(g, 3.41, -3.223, .978, j % 2 ? '#fa907f' : '#ffbc49');
    toy(g, 3.91, 3.34, .459);
    bone(g, j === 4 ? 2.93 : -3.723, .373, -2.039, .748)
  }
}

function buildIsland() {
  banks()
  for (let j = 0; j < 6; j++) district(j)
  let fountain = group(terrain, ...[-1, 0, 3])
  pole(fountain, '#f1c082', 0, .175, 0, 2.21, .35, 2.103, 32)
  pole(fountain, milk, 0, .462, 0, 2.21, .221, 2.21, 32)
  pole(fountain, '#68c8c4', 0, .579, 0, 1.987, .067, 1.98, 32)
  pole(fountain, '#ecc590', 0, 1.02, 0, .481, 1.01, .243)
  pole(fountain, milk, 0, 1.512, 0, .949, .157, 1.053, 32)
  sphere(fountain, butter, 0, 1.914, 0, .385)
  for (let j = 0; j < 8; j++) {
    let a = j * PI / 4
    line(fountain, '#a2ece2', [
      [.92 * sin(a), 1.58, .92 * cos(a)],
      [1.319 * sin(a), 1.46, 1.319 * cos(a)],
      [1.521 * sin(a), .64, 1.521 * cos(a)]
    ], .049)
  }
  obstacle(-1, 3, 2.18)
  for (let i = 0; i < 1140; i++) {
    let x = range(-42, 42),
      z = range(-39, 39)
    if (bends.some(([b]) => abs(z - b) < 2.85 && abs(x - river(b)) < 7.85)) continue
    if (!inland(x, z) || deepWater(x, z) || distanceRoad(x, z) || obstacles.some(([a, b, r]) => dot2(a - x, b - z) < r + 1.35)) continue
    let r = range(.552, 1.12)
    if (i < 174) {
      const underSign = exhibits.some(p => {
        const offset = (x - p.x) * cos(turn0) - (z - p.z) * sin(turn0)
        const depth = (x - p.x) * sin(turn0) + (z - p.z) * cos(turn0)
        return abs(offset) < 5.1 && depth >= -.4 && depth < 7.5
      })
      tree(terrain, x, z, underSign ? .18 : r, pick([0, 0, 1, 2, 3]));
      obstacle(x, z, underSign ? .085 : .32 * r);
      if (i % 2) bush(terrain, x + .865, z + .6, .68)
    } else if (i < 311) {
      bush(terrain, x, z, r)
    } else if (i < 400) {
      sphere(terrain, '#cdcfb0', x, .135, z, r * .541, r * .372, r * .539, 8)
    } else if (i % 3 === 0) daisy(terrain, x, .297, z, .179, pick([milk, butter, '#ffb69d']))
    else
      for (let s = -1; s < 2; s++) pole(terrain, pick(['#75b265', '#81bc64', '#b7d968']), x + .122 * s, .181, z, .115, range(.259, .59), .011, 5).rotation.z = -s * .37
  }
  for (let k = 0; k < 270; k++) {
    let x = range(-40, 40),
      z = range(-36, 36)
    if (!inland(x, z) || deepWater(x, z) || distanceRoad(x, z)) continue
    disk(terrain, x, z, range(.28, 1.56), range(.29, .92), pick(['#79d948', '#21be79', '#5ed957']), .006)
  }
  buildScenery();
  growMeadows();
  batch(terrain)
}

function surface(x, z) {
  for (let [b] of bends) {
    const along = abs(x - river(b))
    if (abs(z - b) <= 1.96 && along < 4.18) return mix(.253 + .238 * cos(along * .42), .049, smooth(3.54, 4.18, along))
  }
  return .049
}

function nearestSite(x, z) {
  let j = 0;
  for (let i = 1; i < 6; i++)
    if (dot2(places[i][0] - x, places[i][1] - z) < dot2(places[j][0] - x, places[j][1] - z)) j = i
  return j
}
