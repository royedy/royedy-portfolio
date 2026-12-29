// Four-legged neighbours. The joints stay animated when a visitor pauses to say hello.
const visitors = []

function critter(cat, family) {
  const fur = cat ? ['#ff9c37', '#f7e4c9', '#67586f'][family] : ['#bd653e', '#fff2cd', '#e69a32'][family]
  const marking = cat ? ['#ad5129', '#7b5e54', '#473c61'][family] : ['#672f24', '#bf6132', '#974819'][family]
  const cream = '#fff6df',
    ink = '#382239',
    collar = cat ? '#0da891' : '#ee3d46'
  const root = group(objects),
    body = group(root),
    head = group(body, 0, 1.05, .304)
  let paws = [],
    eyes = [],
    ears = []
  sphere(body, fur, 0, .592, 0, .432, .473, .628, 16)
  sphere(body, cream, 0, .596, .258, .389, .414, .451, 14)
  sphere(body, marking, .031, .76, -.315, .371, .293, .326, 12)
  sphere(head, fur, 0, 0, 0, .582, .516, .503, 20)
  sphere(head, cream, 0, -.152, .243, .481, .332, .297, 16)
  sphere(head, cream, 0, .091, .44, .105, .246, .067, 12)
  for (const s of [-1, 1]) {
    let ear = group(head, s * .351, .327, -.02);
    ears.push(ear)
    if (cat) {
      ear.rotation.z = -s * .33
      pole(ear, fur, 0, .109, 0, .227, .47, .035, 10)
      sphere(ear, '#ff8f91', 0, .136, .097, .129, .155, .069, 11)
      sphere(ear, fur, 0, .348, 0, .036, .037, .037, 8)
      for (let j = 0; j < 2; j++) sphere(head, marking, s * (.115 + .104 * j), .388 - j * .046, .283, .044, .122, .065, 9).rotation.z = s * .146
    } else {
      ear.rotation.z = s * .53
      sphere(ear, marking, s * .16, -.165, .014, .211, .409, .203, 14)
      sphere(ear, marking, s * .115, .032, -.014, .186, .216, .171, 12)
      if (s === -1) sphere(head, marking, -.245, .123, .341, .192, .216, .138, 13)
    }
    let eye = group(head, s * .225, .013, .465)
    eyes.push(eye)
    sphere(eye, ink, 0, 0, 0, .063, .084, .052, 14)
    sphere(eye, '#ffffff', -.017, .034, .041, .021, .021, .016, 8)
    sphere(head, '#ffac94', s * .331, -.109, .445, .073, .037, .023, 10)
    sphere(head, cream, s * .079, -.115, .481, .147, .127, .108, 12)
    if (cat)
      for (let j = 0; j < 2; j++) line(head, '#8e523d', [
        [s * .204, -.131, .523],
        [s * .409, -.127 - .044 * j, .516],
        [s * .528, -.103 - .103 * j, .454]
      ], .009)
    for (const b of [-1, 1]) {
      const leg = group(body, .232 * s, .524, .342 * b)
      sphere(leg, fur, 0, -.138, 0, .148, .236, .154, 11)
      sphere(leg, cream, 0, -.37, .039, .153, .152, .186, 12)
      paws.push({
        leg,
        s,
        b
      })
    }
  }
  sphere(head, cat ? '#e77169' : ink, 0, -.073, .58, .087, .061, .055, 12)
  sphere(head, '#833a37', 0, -.205, .516, .126, .09, .055, 12)
  sphere(head, '#ff7187', 0, -.268, .552, .08, .093, .044, 11)
  sphere(body, collar, 0, .747, .237, .483, .096, .431, 15)
  sphere(body, '#ffbb13', 0, .623, .713, .115, .119, .068, 12)
  const tail = group(body, 0, .662, -.435)
  line(tail, fur, [
    [0, 0, 0],
    [0, .178, -.219],
    [0, .451, -.42],
    [0, .654, -.362],
    [0, .696, -.194]
  ], cat ? .088 : .122)
  sphere(tail, cream, 0, .698, -.202, .126, .118, .155, 10)
  shadow(root, 0, 0, 1.75, 1.334, .061)
  const hello = new T.Sprite(new T.SpriteMaterial({
    map: canvasTex(176, 136, c => {
      c.fillStyle = '#fffbee';
      c.beginPath();
      c.roundRect(19, 6, 138, 107, 52);
      c.fill()
      c.beginPath();
      c.moveTo(67, 109);
      c.lineTo(88, 130);
      c.lineTo(104, 108);
      c.fill()
      c.textAlign = 'center';
      c.font = '74px Jua, Arial';
      c.fillStyle = cat ? '#ee516b' : '#ff6846';
      c.fillText('♥', 88, 86)
    }),
    transparent: true,
    depthWrite: false
  }))
  root.add(hello);
  hello.visible = false
  root.traverse(node => {
    node.castShadow = false
  });
  root.scale.setScalar(cat ? .873 : 1.013)
  return {
    root,
    cat,
    body,
    head,
    eyes,
    paws,
    tail,
    ears,
    hello,
    step: 0,
    wait: 0,
    hi: 0,
    cool: 0,
    arrived: false,
    phase: Math.random() * TAU
  }
}

function createVisitors() {
  for (let j = 0; j < 6; j++) visitors.push(critter(j % 2 === 0, j >> 1))
}

function guestPath(b, x, z) {
  const r = dot2(x - b.u, z - b.v)
  for (let i = .13; i < r; i += .213)
    if (!clearPath(mix(b.u, x, i / r), mix(b.v, z, i / r), .443)) return false
  return clearPath(x, z, .443)
}

function roam(b) {
  const [x, z] = places[b.district]
  for (let k = 0; k < 30; k++) {
    let a = Math.random() * TAU,
      len = 2.1 + Math.random() * 5.6
    let u = b.u + len * sin(a),
      v = b.v + len * cos(a)
    if (dot2(u - x, v - z) > 9.65 || !guestPath(b, u, v)) continue
    b.tx = u;
    b.tz = v;
    b.wait = 0;
    return
  }
  b.tx = b.u;
  b.tz = b.v;
  b.wait = 1.3
}

function gatherVisitors(i) {
  let order = visitors.slice().sort(() => Math.random() - .5)
  let pair = [order.find(b => b.cat), order.find(b => !b.cat)]
  if (Math.random() > .5) pair.reverse()
  order = [...pair, ...order.filter(b => !pair.includes(b))]
  order.forEach((b, j) => {
    b.district = (i + max(0, j - 1)) % 6
    const [x, z] = places[b.district];
    b.root.visible = true
    for (let k = 0; k < 64; k++) {
      let a = Math.random() * TAU,
        len = range(3.6, 7.737),
        u = x + len * sin(a),
        v = z + len * cos(a)
      if (j === 0 && k < 8)[u, v] = around(x, z, 2.75 + .21 * Math.random(), -.21 + .441 * Math.random())
      if (!clearPath(u, v, .48) || friends.some(d => dot2(u - d.u, v - d.v) < 2.2) || order.slice(0, j).some(q => dot2(u - q.u, v - q.v) < 2.52)) continue
      b.u = u;
      b.v = v;
      break
    }
    if (b.u === undefined) {
      b.u = x;
      b.v = z
    }
    b.hi = b.cool = 0;
    b.arrived = false;
    b.heading = turn0;
    b.step = 0;
    b.root.position.set(b.u, 0, b.v);
    roam(b)
  })
}

function visitorTick(dt) {
  for (const b of visitors) {
    const player = friends[pet],
      du = player.u - b.u,
      dv = player.v - b.v,
      near = dot2(du, dv)
    b.root.visible = near < 23
    if (!b.root.visible) continue
    b.cool -= dt;
    b.wait -= dt;
    b.hi = max(0, b.hi - dt)
    if (near > 5.13) b.arrived = false
    if (!b.arrived && near < 3.83 && b.cool < 0 && guestPath(b, player.u, player.v)) {
      b.hi = 2.98;
      b.cool = 6;
      b.arrived = true;
      b.wait = 3.33
    }
    let dx = b.tx - b.u,
      dz = b.tz - b.v,
      n = dot2(dx, dz),
      walk = b.wait <= 0 && n > .17
    let heading = b.hi > 0 ? atan2(du, dv) : walk ? atan2(dx, dz) : b.heading
    b.heading += diff(heading, b.heading) * min(1, dt * 7.5)
    if (walk) {
      let step = min(dt * (b.cat ? 1.39 : 1.67), n)
      let ux = b.u + step * dx / n,
        vz = b.v + step * dz / n
      if (!friends.some(d => dot2(d.u - ux, d.v - vz) < 1.7) && clearPath(ux, vz, .44)) {
        b.u = ux;
        b.v = vz;
        b.step += step * 5.03
      } else {
        roam(b);
        b.wait = .4;
        walk = false
      }
      if (n < .3) {
        roam(b);
        b.wait = range(.75, 3.51)
      }
    } else if (b.wait <= 0) roam(b)
    const q = b.hi > 0 ? smooth(0, .317, b.hi) * smooth(0, .359, 2.98 - b.hi) : 0
    b.root.position.set(b.u, surface(b.u, b.v), b.v);
    b.root.rotation.y = b.heading
    b.tail.rotation.z = .64 * sin(time * (q ? 11 : 4.8) + b.phase)
    b.head.rotation.y = q * .42 * sin(yaw - b.heading);
    b.head.rotation.z = .18 * q + .047 * sin(time * 2 + b.phase)
    b.head.rotation.x = -.16 * q + .021 * sin(time * 3.6)
    for (let eye of b.eyes) eye.scale.y = mod(time + b.phase, 4.1) < .133 ? .097 : 1
    for (let {
        leg,
        s,
        b: side
      }
      of b.paws) {
      leg.rotation.x = walk ? .59 * sin(b.step) * s * side : 0;
      leg.rotation.z = 0
      if (q && side > 0 && s === 1) {
        leg.rotation.x = -q * 1.93;
        leg.rotation.z = q * (.55 + .386 * cos(time * 11))
      }
    }
    b.body.position.y = walk ? .058 * abs(sin(b.step)) : .012 * sin(time * 2.85) + q * .133 * abs(sin(time * 5.46))
    b.hello.visible = q > .03
    b.hello.position.set(.21, 2.421 + .071 * sin(time * 4), 0);
    b.hello.scale.set(1.064 * q, .83 * q, 1)
  }
}
