function pennants(p, z, palette) {
  const cord = []
  for (let k = -5; k <= 5; k++) {
    let x = k * .69,
      y = 4.72 + x * x * .102
    cord.push([x, y, z])
    if (abs(k) === 5) {
      pole(p, tea, x, 2.88, z, .066, 5.81);
      sphere(p, butter, x, 5.9, z, .148)
    }
    let shape = new T.Shape();
    shape.moveTo(-.293, .015);
    shape.lineTo(0, -.421);
    shape.lineTo(.293, .015);
    shape.closePath()
    let flag = mesh(p, new T.ShapeGeometry(shape), palette[(k + 5) % palette.length], x, y, z + .023);
    flag.rotation.z = .186 * x
  }
  line(p, tea, cord, .019)
}

function duck(p, x, z, size) {
  let d = group(p, x, .24, z);
  d.rotation.y = range(-1.25, 1.1);
  d.scale.setScalar(size)
  sphere(d, milk, 0, .15, 0, .367, .268, .481);
  sphere(d, milk, 0, .487, .282, .247)
  for (let s of [-1, 1]) {
    sphere(d, '#563622', s * .126, .521, .476, .036);
    sphere(d, '#f5ce7a', s * .317, .152, -.013, .101, .153, .27)
  }
  sphere(d, '#ff9741', 0, .405, .56, .128, .052, .138)
  let ripple = mesh(d, geos.rip ??= new T.TorusGeometry(.652, .018, 6, 34), '#daeecb', 0, -.04, 0);
  ripple.rotation.x = PI / 2
}

function bookPile(p, x, z) {
  let v = group(p, x, 0, z)
  for (let j = 0; j < 4; j++) {
    let b = group(v, 0, .201 + j * .41, 0);
    b.rotation.y = j * .29
    let color = [red, mint, '#7d93c3', butter][j]
    round(b, milk, 0, 0, 0, 1.436, .319, 1.084)
    for (let s of [-1, 1]) round(b, color, 0, .178 * s, 0, 1.54, .085, 1.18, .039)
    round(b, color, -.727, 0, 0, .159, .42, 1.162, .079)
  }
}

function shopFrame(p, stand, z, zone) {
  let roof = zone === 0 ? '#eb7659' : '#5fa895'
  round(stand, zone === 0 ? '#f9c885' : '#ffe6aa', 0, -.501, -.935, 5.41, 5.403, 1.34, .236)
  round(stand, roof, 0, 1.967, -.804, 5.96, .26, 2.232, .123)
  for (let v of [-1, 1]) {
    round(stand, tea, v * 2.321, -.685, 0, .436, 4.954, .27)
    for (let k = 0; k < 6; k++) round(stand, milk, v * 2.321, -.46 + .307 * k, .175, .291, .057, .09, .028)
  }
  for (let j = -4; j <= 4; j++) round(stand, j % 2 ? milk : roof, j * .461, -2.407, -.213, .247, .839, .15, .069)
  round(stand, tea, 0, -1.566, .11, 5.163, .177, .653, .082)
  for (let i = -5; i <= 5; i++) {
    let col = i % 2 ? milk : roof
    round(stand, col, i * .488, 1.896, .018, .491, .245, 1.149, .117).rotation.x = .245
    round(stand, col, i * .488, 1.667, .538, .497, .328, .254, .115)
  }
  round(stand, tea, 0, 2.507, -.249, 3.525, .776, .245)
  label(stand, zone === 0 ? 'PUPPY POST' : 'BOOKS', 0, 2.525, -.11, 3.154, .594)
}

function detailsZone(p, zone, kind, z) {
  if (zone === 2) {
    duck(p, 2.68, -3.964, .878);
    duck(p, 3.426, -3.242, .65)
    for (let j = 0; j < 13; j++) round(p, '#d1fff4', range(-3.94, 3.94), .167, range(-7.84, -2.763), range(.21, .75), .021, .059, .01)
    for (let j = 0; j < 14; j++) {
      let x = -4.085 + j * .628
      sphere(p, '#9dcf71', x, .058, -2.771 + range(-.159, .115), .482, .18, .43, 12)
    }
  } else if (zone === 3) {
    for (let i of [-1, 1]) {
      let x = i * 2.922
      for (let k = 0; k < 4; k++) round(p, '#c9824e', x, .485, -3.16 + k * .193, 1.936, .109, .18, .045)
      for (let j of [-1, 1]) round(p, caramel, x + j * .671, .27, -2.91, .154, .498, .458, .055)
      for (let j = 0; j < 2; j++) round(p, '#da9666', x, .81 + j * .234, -3.226, 1.957, .231, .132, .06)
    }
  } else if (zone === 4) {
    pennants(p, -5.539, [milk, red, mint, butter])
    for (let i of [-1, 1]) {
      toy(p, i * 2.915, -3.635, .694);
      toy(p, i * 2.25, -3.028, .283)
    }
  } else if (zone === 5) {
    for (let j = 0; j < 24; j++) {
      let x = (j % 2 ? -1 : 1) * range(1.585, 3.991),
        y = range(.382, 1.292),
        z = range(-4.21, -3.06);
      pole(p, '#759c5a', x, y / 2, z, .031, y);
      daisy(p, x, y, z, .265, pick([milk, '#ff99a3', butter]))
    }
  } else if (zone === 1) {
    bookPile(p, -2.674, -3.242);
    bookPile(p, 2.993, -3.547)
  }
}
let butterflies = [],
  motes

function makeLife() {
  for (let i = 0; i < 4; i++) {
    let e = group(scene),
      wings = []
    for (let s of [-1, 1]) {
      let wing = group(e)
      for (let j = 0; j < 2; j++) sphere(wing, j % 2 ? milk : i % 2 ? '#ff9b4a' : '#fff7bc', s * (.096 - j * .029), 0, .057 - j * .127, .117 - j * .027, .024, .099, 10)
      wings.push(wing)
    }
    butterflies.push({
      e,
      wings
    })
  }
  let g = new T.BufferGeometry(),
    v = []
  for (let i = 0; i < 100; i++) v.push(range(-11, 11), range(.51, 6.74), range(-6, 3.3))
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  motes = new T.Points(g, new T.PointsMaterial({
    size: .045,
    color: 0xfffac8,
    transparent: true,
    opacity: .67,
    depthWrite: false
  }));
  scene.add(motes)
}

function life(t, a) {
  let pos = path(a * RADIUS);
  motes.position.copy(pos);
  motes.rotation.y = a;
  motes.position.y = .231 * sin(t);
  motes.position.x += .46 * sin(t * .61)
  butterflies.forEach(({
    e,
    wings
  }, i) => {
    let x = (i % 2 ? 1 : -1) * (3.53 + sin(i + t * .66) * .77 + (i > 1 ? 1.4 : 0)),
      z = -.169 + sin(t * .286 + 2 * i) * 1.6
    e.position.set(pos.x + x * cos(a) + z * sin(a), 1.99 + sin(i + 1.3 * t) * .3 + cos(i + t * .67) * .8, pos.z - x * sin(a) + z * cos(a))
    e.rotation.set(.77, a + t * .78 + i, .09 * sin(t))
    for (let j = 0; j < 2; j++) wings[j].rotation.z = (j === 0 ? 1 : -1) * (.51 + .686 * sin(t * 14 + i))
  })
}

const order = [4, 17, 19, 23, 6, 15, 13, 22, 11, 10, 2, 21, 8, 9, 1, 20, 14, 12, 3, 5, 0, 7, 16, 18]
const areas = ['햇살 골목', '낮잠 서점', '물빛 호수', '클로버 공원', '장난감 언덕', '별꽃 들판']
const blocks = [],
  paintings = [],
  RADIUS = 32,
  L = TAU * RADIUS,
  span = L / 24
let loader = new T.TextureLoader()
const caramel = '#a66b49',
  tea = '#844c38',
  milk = '#fff1d4',
  mint = '#09b492',
  red = '#ff3720',
  butter = '#ffbc13',
  grass = '#70d775'

function daisy(p, x, y, z, r, col) {
  let h = group(p, x, y, z);
  h.rotation.order = 'YXZ';
  h.rotation.y = range(-.62, .62);
  h.rotation.x = -range(.1, .78)
  for (let i = 0; i < 5; i++) {
    let a = i * TAU / 5;
    sphere(h, col, r * .69 * sin(a), r * .69 * cos(a), 0, .435 * r, .515 * r, .32 * r, 8).rotation.z = -a
  }
  sphere(h, '#ffb543', 0, 0, .23 * r, .41 * r, .41 * r, .29 * r, 8)
}

function bush(p, x, z, size = 1) {
  let b = group(p, x, 0, z);
  b.scale.setScalar(size);
  let col = pick(['#62ce39', '#31c75a', '#15b281', '#8bd733'])
  for (let i = 0; i < 6; i++) {
    let a = TAU * i / 6;
    sphere(b, col, cos(a) * .58, .32, sin(a) * .52, range(.41, .68), range(.5, .86), .54, 12)
  }
  sphere(b, col, 0, .67, 0, .71, .7, .71, 12)
  for (let j = 0; j < 5; j++) {
    let x = range(-.82, .82);
    sphere(b, pick([butter, '#fffdea', '#ff9169']), x, .81 + range(-.1, .36) - .36 * x * x, .68, .108, .114, .12, 9)
  }
}

function tree(...p) {
  orchard(...p)
}

function house(p, x, z, book = false, style = 0, rotation = x > 0 ? -.22 : .29) {
  let h = group(p, x, .04, z);
  h.rotation.y = rotation
  const roof = [red, '#00af92', '#ff9412', '#ff254f'][style],
    wall = [milk, '#ffdd9e', '#ffebd9', '#fdf4ca'][style]
  round(h, wall, 0, 1.86, 0, 5.93, 3.71, 4.22, .29)
  round(h, '#d49871', 0, .2, 0, 6.04, .46, 4.38, .13)
  let tri = new T.Shape();
  tri.moveTo(-2.99, 3.48);
  tri.lineTo(0, 5.7);
  tri.lineTo(2.99, 3.48);
  tri.closePath()
  mesh(h, new T.ExtrudeGeometry(tri, {
    depth: 3.98,
    bevelThickness: .119,
    bevelSize: .04,
    bevelSegments: 4
  }), wall, 0, 0, -1.99)
  for (let d of [-1, 1]) {
    let ro = group(h, 1.735 * d, 4.516, 0);
    ro.rotation.z = -d * .613
    round(ro, roof, 0, 0, 0, 4.442, .42, 5.27, .2)
    for (let j = -5; j <= 5; j++) round(ro, roof, 0, .128, j * .485, 4.52, .361, .49, .172)
    let window = group(h, d * 1.789, 1.912, 2.163)
    round(window, caramel, 0, 0, 0, 1.47, 1.56, .18, .09)
    round(window, '#24a8cf', 0, 0, .08, 1.235, 1.32, .155, .076)
    for (let a of [0, 1]) box(window, milk, 0, 0, .169, a ? .083 : 1.2, a ? 1.28 : .083, .065)
    round(window, roof, 0, -.885, .077, 1.66, .27, .54, .116)
    for (let i = 0; i < 6; i++) {
      let xx = i * .226 - .584;
      sphere(window, '#73b066', xx, -.7, .24, .171, .184, .152, 10);
      sphere(window, i % 2 ? butter : milk, xx, -.57, .306, .109, .124, .124, 9)
    }
  }
  round(h, caramel, 1.71, 5.358, -.89, .753, 2.15, .78, .15)
  round(h, tea, 1.71, 6.38, -.89, .963, .32, .914, .113)
  round(h, style === 1 ? red : mint, 0, 1.16, 2.204, 1.463, 2.401, .225, .112)
  sphere(h, style === 1 ? red : mint, 0, 2.287, 2.204, .726, .698, .114)
  sphere(h, '#ffe09e', 0, 2.167, 2.323, .376, .375, .08)
  sphere(h, butter, .487, 1.032, 2.347, .108)
  round(h, milk, 0, .121, 2.476, 2.07, .29, .81)
  sphere(h, caramel, 0, 4.481, 2.214, .521, .521, .121)
  sphere(h, '#9ad3cc', 0, 4.481, 2.327, .406, .406, .059)
  for (let i = 0; i < 2; i++) box(h, milk, 0, 4.481, 2.397, i ? .08 : .866, i ? .851 : .081, .056)
  if (p.parent === terrain || x === 3.18 || x === -2.51) {
    windowLight(h, -1.789, 1.912, 2.331);
    windowLight(h, 1.789, 1.912, 2.331);
    windowLight(h, 0, 4.481, 2.39, true)
  }
  if (book) {
    round(h, tea, 0, 3.811, 2.791, 4.14, .843, .191)
    label(h, 'BOOKS', 0, 3.81, 2.9, 3.64, .782)
    for (let i = -5; i <= 5; i++) {
      let c = i % 2 ? milk : '#ef9c60'
      round(h, c, i * .555, 3.1, 2.581, .565, .227, 1.32, .102).rotation.x = .313
      round(h, c, i * .555, 2.8, 3.114, .566, .41, .244, .118)
    }
  }
}

function bone(p, x, y, z, w) {
  let b = group(p, x, y, z);
  b.rotation.z = -.296;
  b.rotation.y = .19;
  b.scale.setScalar(w);
  round(b, milk, 0, 0, 0, 1.6, .39, .496, .19);
  for (let i of [-1, 1])
    for (let j of [-1, 1]) sphere(b, milk, i * .78, j * .213, 0, .284)
}

function toy(p, x, z, r) {
  let e = group(p, x, r, z);
  e.rotation.z = range(-1, 1);
  sphere(e, '#ff8c64', 0, 0, 0, r)
  let m = mesh(e, geos.ballring ??= new T.TorusGeometry(.986, .032, 8, 30), milk, 0, 0, 0, r, r, r);
  m.rotation.x = 1.3;
  shadow(p, x, z, r * 3, r * 2)
}

function cushion(p, x, z, w, col) {
  let e = group(p, x, .27 * w, z);
  e.rotation.y = .3
  round(e, col, 0, 0, 0, 2.27 * w, .556 * w, 1.65 * w, .271 * w)
  round(e, milk, 0, 0, 0, 2.312 * w, .064 * w, 1.695 * w, .025 * w)
  for (let i of [-1, 1])
    for (let j of [-1, 1]) sphere(e, milk, i * .611 * w, .28 * w, j * .392 * w, .083 * w, .022 * w, .083 * w, 9)
}

function fence(p, x, z, n = 6) {
  let e = group(p, x, 0, z)
  for (let i = 0; i < n; i++) {
    round(e, milk, (i - (n - 1) / 2) * .58, .667, 0, .343, 1.334, .157, .075)
  }
  for (let i = 0; i < 2; i++) round(e, '#e6b88c', 0, .41 + i * .55, -.102, n * .58, .166, .124, .044)
}

function makePainting(parent, i, z) {
  let n = order[i],
    item = data[n],
    zone = i >> 2,
    kind = i % 4
  let w = 3.36,
    h = w * .8,
    top = 3.19
  let stand = group(parent, 0, top, z),
    frame = group(stand);
  let wood = zone === 2 ? '#f5d7a4' : zone === 1 ? '#ac7249' : '#c88655'
  if (zone === 2) {
    round(parent, '#68d2d1', 0, .029, -6.5, 10.78, .18, 8.21, .084)
    round(stand, caramel, 0, -top + .247, 0, 4.486, .38, 1.651, .157)
    for (let j = -2; j < 3; j++) round(stand, '#ffcb86', j * .89, -top + .442, 0, .857, .098, 1.67, .042)
    for (let j = 0; j < 7; j++) {
      let x = range(-4, 4),
        z = range(-7.35, -2.94);
      pole(parent, '#80c586', x, .159, z, .277, .049);
      sphere(parent, j % 2 ? '#ffd0c9' : milk, x, .206, z, .103, .081, .104)
    }
  }
  if ((zone === 0 || zone === 1) && (kind === 0 || kind === 2)) {
    shopFrame(parent, stand, z, zone)
  } else if ((kind === 1 || kind === 3) && zone !== 2) {
    for (let s of [-1, 1]) pole(stand, tea, s * 1.224, 1.805, 0, .032, 1.337)
    round(stand, caramel, 0, 2.347, 0, 4.971, .229, .299)
    round(stand, caramel, 2.283, -.341, 0, .244, 5.819, .29)
    if (kind === 1) tree(parent, 2.283, z - 2.785, 1.053, zone === 5 ? 1 : 3)
    else {
      for (let j = 0; j < 3; j++) {
        sphere(stand, [red, butter, mint][j], 2.279, 1.641 - j * .396, .247, .165)
      }
      sphere(stand, butter, 2.283, 2.61, 0, .25)
    }
  } else {
    for (let m of [-1, 1]) round(stand, caramel, 1.139 * m, -top * .76, -.125, .206, top * .56, .252)
    round(stand, wood, 0, -1.555, 0, w + .81, .16, .467)
    if (zone === 1 || zone === 0)
      for (let j = -3; j < 4; j++) round(stand, j % 2 ? milk : zone === 0 ? '#fb895f' : '#75b8a5', j * .596, 1.651, .015, .603, .289, .787, .122).rotation.x = .14
  }
  round(frame, wood, 0, 0, 0, w + .49, h + .49, .212, .098)
  round(frame, milk, 0, 0, .111, w + .288, h + .288, .105, .045)
  let tex = loader.load(item.thumb);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4
  let art = signTex(frame, tex, 0, 0, .17, w, h);
  art.material.fog = false;
  art.material.transparent = false
  let marker = group(frame, 0, 2.036, .86)
  let icon = document.createElement('button');
  icon.className = 'pin';
  icon.setAttribute('aria-label', item.title + ' 열기');
  icon.innerHTML = '<b>' + String(n + 1).padStart(2, '0') + '</b><span>' + item.title + '</span><i>↗</i>';
  icon.onclick = () => viewWork(n)
  $('tags').append(icon);
  paintings.push({
    i,
    n,
    stand,
    marker,
    art,
    icon,
    zone,
    kind
  })
}

function world() {
  let field = group(scene)
  pole(field, grass, 0, -.235, 0, 79, .432, 79, 128)

  function ringAt(radius, w, col, y) {
    let o = mesh(field, new T.RingGeometry(radius - w, radius + w, 260), col, 0, y, 0);
    o.rotation.x = -PI / 2;
    o.castShadow = false
  }
  ringAt(RADIUS, 2.93, '#e98149', .003);
  ringAt(RADIUS, 2.745, '#ffb46b', .006)
  for (let i = 0; i < 24; i++) {
    let base = group(scene);
    base.rotation.y = (i + .5) * TAU / 24
    let outer = group(base, 0, 0, RADIUS),
      block = group(outer)
    blocks.push({
      i,
      base,
      block,
      outer
    })
    let zone = i >> 2,
      kind = i % 4
    let z = zone === 2 ? -4.26 : -3.88
    makePainting(outer, i, z)
    let decor = group(outer);
    detailsZone(decor, zone, kind, z);
    blocks[i].decor = decor;
    batch(decor)
    if (i === 0) {
      house(block, 3.18, -9.255, false, 0);
      tree(block, 1.25, -6.84, 1.16, 1);
      tree(block, 4.32, -5, .86, 0)
    } else if (i === 23) {
      tree(block, -1.78, -6.389, 1.24, 0);
      house(block, -2.51, -10.305, false, 1)
    } else if (zone === 1 || zone === 0) {
      house(block, -.868, -8.465, zone === 1, (i + 1) % 4);
      tree(block, 2.944, -6.775, 1.021, i % 2 ? 1 : 0)
    } else if (zone === 2) {
      tree(block, 3.46, -11.2, .782, 3);
      bush(block, 2.146, -10.537, .97);
      bush(block, -2.62, -11.19, 1.03)
    } else {
      if (kind % 2 === 1) house(block, -1.63, -10.32, false, (i + 1) % 4)
      tree(block, -2.54, -6.21, 1.17, zone === 5 ? 1 : 2);
      tree(block, 1.43, -8.06, 1.27, i % 3)
    }
    if (zone !== 2) {
      if (i % 3 !== 1 && i !== 0 && zone !== 3) fence(block, -2.24, -5.04, 7)
      bush(block, -2.75, -4.27, range(.71, 1.146))
      if (i % 2 === 0 && zone !== 3 && zone !== 1 && zone !== 4) cushion(block, 2.92, -3.13, .94, zone === 4 ? '#e78b70' : '#e9aa51')
      else if (i !== 23 && zone !== 3 && zone !== 1 && zone !== 4) toy(block, 3.07, -3.21, .493)
      if (zone === 4 || kind === 0 && zone === 0 && i !== 0) bone(block, -2.845, .512, -3.08, 1.072)
      if (false)
        for (let j = 0; j < 5; j++) round(block, [red, butter, mint, tea, '#a2c3dd'][j], -2.483, .134 + .253 * j, -3.291, 1.58, .25, .95, .056).rotation.y = j * .38
    }
    for (let j = 0; j < 18; j++) {
      let x = range(-4.15, 4.15),
        side = rand() < .5 ? -1 : 1
      let v = side * range(2.86, 3.42) - x * x / 66
      if (zone === 2 && side < 0) continue
      let u = range(.059, .224)
      for (let k = -1; k < 2; k++) sphere(block, pick(['#79b360', '#96ca68', '#a2cd76']), x + k * .117, u * .473, v, .072, u, .069, 8).rotation.z = -k * .42
      if (j % 2) daisy(block, x, u + .05, v, range(.095, .195), pick([milk, '#fff1c3', '#ffb496', '#ff8f80', butter]))
    }
    for (let k = 0; k < 25; k++) {
      let x = range(-4.11, 4.11),
        z = range(-2.59, 2.52)
      sphere(block, pick(['#f5cf94', '#ffebc8', '#fad49a']), x, .012, z, range(.05, .166), .005, range(.034, .092), 8).castShadow = false
    }
    batch(block)
  }
  const mid = group(scene)
  for (let i = 0; i < 18; i++) {
    let a = i * TAU / 18
    sphere(mid, pick(['#86c985', '#92c690', '#a0d394', '#b1d386']), 15 * sin(a), -.34, 15 * cos(a), 5.91, range(2.31, 4.4), 5.44, 20)
    tree(mid, 16 * sin(a), 16 * cos(a), range(.8, 1.4), i % 4)
  }
  for (let i = 0; i < 20; i++) {
    let a = TAU * i / 20
    sphere(mid, '#a4ccaa', 50 * sin(a), -2, 50 * cos(a), 13, range(9, 19), 11, 18)
  }
  batch(mid)
  const sky = group(scene)
  for (let j = 0; j < 16; j++) {
    let a = j * TAU / 16,
      x = cos(a) * 22,
      z = sin(a) * 22,
      y = range(9, 16)
    for (let k = -2; k <= 2; k++) {
      let h = 1.047 + (2 - abs(k)) * .53;
      let puff = sphere(sky, '#fff7e3', x + k * 1.47 * sin(a), y + h * .21, z - k * 1.47 * cos(a), 1.69, h * .88, 1.67);
      puff.castShadow = false
    }
  }
  batch(sky);
  makeLife()
  const intro = group(scene, 0, 0, RADIUS)
  for (let j of [-1, 1]) {
    bush(intro, j * 4.42, 2.64, .765)
    for (let k = 0; k < 15; k++) {
      let x = range(2.04, 5.43) * j,
        z = range(2.76, 3.704);
      daisy(intro, x, range(.11, .361), z, range(.092, .231), pick([milk, butter, milk, '#ffa08d']))
    }
  }
  toy(intro, 3.057, 1.315, .404);
  bone(intro, -3.038, .366, 1.203, .728);
  batch(intro)
  return intro
}
