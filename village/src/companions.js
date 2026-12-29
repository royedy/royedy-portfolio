// Screen-facing actors on a common ground plane. Original scale is one Roy.
const stage = $('players'),
  pen = stage.getContext('2d', {
    alpha: true
  }),
  art = {}

function readFrame(name, src) {
  let im = art[name] = new Image();
  im.src = './village/pets/' + src + '.webp';
  return im.decode()
}
const decoded = Promise.all([readFrame('rest', 'stand'), readFrame('hello', 'hello'), readFrame('orbit0', 'orbit0'), readFrame('orbit1', 'orbit1'), readFrame('orbit2', 'orbit2')])

function resizeStage() {
  const dpr = Math.min(2.15, Math.max(1.5, devicePixelRatio), 3360 / max(innerWidth, innerHeight))
  stage.width = Math.round(innerWidth * dpr);
  stage.height = Math.round(innerHeight * dpr)
  pen.setTransform(stage.width / innerWidth, 0, 0, stage.height / innerHeight, 0, 0)
  pen.imageSmoothingEnabled = true;
  pen.imageSmoothingQuality = 'high'
}
const friends = [0, 1].map(id => ({
  id,
  x: 0,
  y: 0,
  h: 0,
  act: 'rest',
  start: -10,
  lastBlink: -5,
  nextBlink: 1.9 + 1.61 * id,
  phase: .4 * id,
  dir: 1,
  lastDir: 1,
  leg: 0,
  lastRun: -10,
  pivot: -10,
  wave: 0,
  slow: 0,
  stamina: 0,
  mood: 0
}))
let followV = 0,
  followZ = -.46,
  leadZ = 0,
  leadV = 0,
  offsetCam = 0,
  leadSpeed = 0,
  started = 0,
  visitorTime = -10,
  jumpFrom = 0,
  focusDir = 1,
  settleLane = false

function resetTrail(facing) {
  visitorTime = -10;
  settleLane = false;
  moveDir = focusDir = facing;
  offsetCam = facing * .91;
  escort = -facing * 2.86;
  followV = 0;
  leadZ = lane;
  leadV = 0;
  followZ = lane - .56;
  leadSpeed = 0
  for (let d of friends) {
    d.dir = d.lastDir = facing;
    d.leg = 0;
    d.act = 'rest';
    d.start = -10;
    d.mood = d.stamina = 0;
    d.lastRun = d.pivot = -10;
    d.slow = 0
  }
}

function mark(d, act) {
  d.act = act;
  d.start = time
}

function hoverDog(i) {
  if (hovered !== i && i >= 0 && !reduced) mark(friends[i], 'hello')
  hovered = i
  for (let j of [0, 1]) $(j ? 'eddy' : 'roy').classList.toggle('hover', j === i)
}

function findDog(x, y) {
  for (let j of [pet, 1 - pet]) {
    let d = friends[j],
      u = (x - d.x) / d.h,
      v = (d.y - y) / d.h
    if (abs(u) < (d.leg > .5 ? .49 : .435) && v > -.028 && v < 1.02) return j
    if (!atHome && pet === j && v > .84 && v < 1.43 && abs(u + d.lastDir * .19) < .24) return j
  }
  return -1
}

function sayHi(j) {
  let d = friends[j];
  mark(d, 'pat')
  for (let i = 0; i < 3; i++) {
    let h = document.createElement('div');
    h.className = 'heart';
    h.textContent = '♥';
    h.style.left = (d.x + (i - 1) * d.h * .122) + 'px';
    h.style.top = d.y - d.h * (pet === j ? 1.19 : .89) + 'px'
    h.style.animationDelay = (i * .099) + 's';
    h.style.fontSize = clamp(d.h * (i === 1 ? .215 : .14), 17, 40) + 'px';
    h.style.opacity = 0;
    h.style.animationFillMode = 'both'
    document.body.append(h);
    setTimeout(() => h.remove(), 1650)
  }
}

function kinetics(d, dt, mounted) {
  const vel = mounted ? velocity : followV,
    v = atHome ? 0 : mounted ? leadSpeed : abs(vel)
  if (v > .19) {
    if (!d.leg && time - d.lastRun > .31) d.phase = .125
    if (abs(vel) > .3 && Math.sign(vel) !== d.dir) {
      d.lastDir = d.dir;
      d.dir = Math.sign(vel);
      d.pivot = time
    }
    d.lastRun = time
  }
  d.stamina = mix(d.stamina, min(1, v / 4.25), 1 - exp(-9 * dt))
  let isMoving = v > .18 || time - d.lastRun < .117
  const rate = isMoving ? clamp(v / (d.id ? 2.25 : 2.65), .68, 2.3) : 0
  d.phase = mod(d.phase + rate * dt, 1)
  const turn = time - d.pivot
  d.leg = (turn < .125 ? 0 : isMoving ? 1 : 0)
  if (turn >= .065) d.lastDir = d.dir
  const age = time - d.start
  const waveEnd = d.act === 'hello' ? .835 : .968
  d.wave = !d.leg && (d.act === 'hello' || d.act === 'pat') && age < waveEnd
  d.waveMix = d.wave ? (reduced ? 1 : smooth(.055, .175, age) * (1 - smooth(waveEnd - .151, waveEnd, age))) : 0
  d.smile = d.wave || (age < 1.98 && (d.act === 'hello' || d.act === 'happy' || d.act === 'pat')) || (!atHome && time - d.lastRun < 1.92) || (!reduced && sin(time * (d.id ? 1.42 : 1.07) + d.id * 1.532) > (d.id ? .28 : .843))
  d.grin = mix(d.grin || 0, d.smile ? 1 : 0, 1 - exp(-18 * dt))
  if (time > d.nextBlink && !d.leg && !d.wave) {
    d.lastBlink = time;
    d.nextBlink = time + 2.35 + rand() * 2.927
  }
  const bt = time - d.lastBlink
  d.blink = reduced ? 0 : smooth(.006, .068, bt) * (1 - smooth(.106, .202, bt))
  d.step = sin(TAU * (d.phase * 2 - .17))
  d.hop = (!reduced && d.wave ? .026 * max(0, sin(min(1, age / .41) * PI)) : 0)
  const phaseFloor = d.phase * 8
  const lifts = [.002, -.013, -.009, -.003, -.011, .003, .020, .037]
  let k = Math.floor(phaseFloor)
  const bounced = mix(lifts[k], lifts[(k + 1) % 8], smooth(0, 1, phaseFloor - k))
  d.lift = d.leg ? bounced + (.01 * d.stamina) : d.hop
  if (!reduced && !d.leg && d.id === pet && !atHome) d.lift -= .019 * exp(-pow((time - visitorTime - .608) / .076, 2))
  d.lean = d.leg ? .018 * cos(d.phase * TAU) : !reduced ? .009 * sin(time * 1.56 + 2 * d.id) + d.hop * .32 : 0
}

function locate(d, home, dt, a) {
  const main = d.id === pet
  kinetics(d, dt, main)
  if (home) {
      const size = min(innerWidth * .514, innerHeight * (viewport < .89 ? .392 : .419), 398)
    d.h = size * (d.id ? .809 : 1);
    d.x = innerWidth * .5 + (d.id ? .493 : -.401) * size
      const ground = viewport < .89 ? .5 + min(.229, 1.83 * viewport / 6.43) : .742
      d.y = innerHeight * ground - d.id * .006 * size
    d.flip = 1
  } else {
    const z = main ? lane : followZ
    const pos = path(progress + (main ? 0 : escort)).multiplyScalar((RADIUS + z) / RADIUS)
    pos.y = .019
    const project = pos.clone().project(cam)
    const px = innerHeight / (2 * (-pos.applyMatrix4(cam.matrixWorldInverse).z) * Math.tan(cam.fov * PI / 360))
    d.x = (1 + project.x) * innerWidth * .5
    d.y = (1 - project.y) * innerHeight * .5
    d.h = min(px * 2.39, innerHeight * .244, innerWidth * .363) * (d.id ? .812 : 1)
    d.flip = d.leg ? d.lastDir : (d.id ? -1 : 1) * d.lastDir
  }
}

function shadePaw(d) {
  if (!atHome) return pawShadows(d)
  pen.save();
  pen.translate(d.x, d.y);
  pen.scale(d.h * d.flip, d.h)
  const g = pen.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, '#78432c');
  g.addColorStop(.6, 'rgba(127,69,41,.6)');
  g.addColorStop(1, 'rgba(106,64,28,0)')

  function spot(x, y, w, h, t) {
    pen.save();
    pen.translate(x, y);
    pen.scale(w, h);
    pen.globalAlpha = t;
    pen.fillStyle = g;
    pen.fillRect(-1, -1, 2, 2);
    pen.restore()
  }
  spot(.041, -.026, d.leg ? .637 : .567, atHome ? .086 : .127, .338 - d.lift * 2.3)
  spot(.003, -.017, .408, .052, .213)
  if (!d.leg) {
    let paws = d.id ? [
      [-.318, -.016],
      [-.09, 0],
      [.063, -.062],
      [.259, -.018]
    ] : [
      [-.29, -.023],
      [-.102, -.052],
      [.044, -.002],
      [.258, -.024]
    ]
    for (let [x, y] of paws)
      if (!d.wave || abs(x) < .213) spot(x, y, .113, .02, .311)
  } else {
    for (let i of [-1, 1]) spot(i * .239 + .087 * cos(TAU * d.phase * i), -.01, .131, .031, .178)
  }
  pen.restore()
}
// Eddy's eye joints use the same source pixels at every zoom. Attach eyelids to the same anchors.
const eyeInset = .05
const glances = [
  [208, 742, 255, 731],
  [521, 742, 568, 732],
  [835, 742, 882, 732],
  [1148, 742, 1196, 733],
  [208, 1055, 255, 1045],
  [521, 1054, 568, 1045],
  [835, 1055, 882, 1045],
  [1147, 1050, 1196, 1040]
]
const eyes = new Map()

function sockets(sheet, coords, r, baseX, baseY, k) {
  let [x1, y1, x2, y2] = coords
  for (let i = 0; i < 2; i++) {
    const x = i ? x2 : x1,
      y = i ? y2 : y1,
      dx = (i ? -1 : 1) * (x2 - x1) * eyeInset,
      dy = (i ? -1 : 1) * (y2 - y1) * eyeInset
    const id = sheet + '_' + x + '_' + y
    if (!eyes.has(id)) {
      const e = document.createElement('canvas');
      e.width = e.height = r * 2
      const q = e.getContext('2d'),
        g = q.createRadialGradient(r, r, r * .69, r, r, r)
      g.addColorStop(0, '#fff');
      g.addColorStop(1, '#ffffff00')
      q.drawImage(art[sheet], x - r, y - r, r * 2, r * 2, 0, 0, r * 2, r * 2)
      q.globalCompositeOperation = 'destination-in';
      q.fillStyle = g;
      q.fillRect(0, 0, r * 2, r * 2);
      eyes.set(id, e)
    }
    pen.drawImage(eyes.get(id), baseX + (x + dx - r) * k, baseY + (y + dy - r) * k, r * 2 * k, r * 2 * k)
  }
}

const gaitX = [0, 314, 627, 941],
  gaitY = [0, 314, 627, 941]

function waveKey(d) {
  pen.save();
  pen.globalAlpha = d.waveMix
  if (d.id) {
    pen.drawImage(art.hello, 1032, 517, 497, 504, -.531, -1.019, 1.033, 1.048)
    sockets("hello", [1191, 655, 1273, 677], 25, -.531 - 1032 * 1.033 / 497, -1.019 - 517 * 1.048 / 504, 1.048 / 504)
  } else pen.drawImage(art.hello, 1025, 0, 509, 512, -.503, -1.022, 1.026, 1.033)
  pen.restore()
}

function resting(d) {
  if (d.waveMix >= .9999) {
    waveKey(d);
    return
  }
  // Full resolution poses. The eyelid and tongue keys share the original eye/nose anchors.
  const e = d.id,
    top = e ? 969 : 970,
    left = e ? 1199 : 410,
    H = e ? 741 : 905
  if (e) pen.drawImage(art.rest, 845, 177, 691, 847, (845 - left) / H, (177 - top) / H, 691 / H, 847 / H)
  else pen.drawImage(art.rest, 0, 0, 840, 1024, -left / H, -top / H, 840 / H, 1024 / H)
  if (e) sockets("rest", [1030, 434, 1155, 467], 38, -left / H, -top / H, 1 / H)

  function key(x, y, ax, ay, rw, rh, k, opacity) {
    pen.save();
    pen.translate((x - left) / H, (y - top) / H);
    pen.scale(1 / H, 1 / H)
    pen.beginPath();
    pen.ellipse(0, 0, rw, rh, 0, 0, TAU);
    pen.clip()
    pen.globalAlpha = opacity
    pen.drawImage(art.hello, ax - rw * k, ay - rh * k, 2 * rw * k, 2 * rh * k, -rw, -rh, 2 * rw, 2 * rh)
    pen.restore()
  }
  if (d.grin > .005) {
    if (e) key(1077, 513, 716, 711, 63, 46, .643, d.grin)
    else key(589, 443, 868, 225, 77, 43, .57, d.grin)
  }
  if (d.blink > 0) {
    if (e) {
      key(1030 + 125 * eyeInset, 434 + 33 * eyeInset, 193, 663, 33, 29, .654, d.blink);
      key(1155 - 125 * eyeInset, 467 - 33 * eyeInset, 276, 681, 33, 30, .654, d.blink)
    } else {
      key(493, 375, 314, 195, 43, 36, .584, d.blink);
      key(629, 325, 401, 164, 43, 37, .584, d.blink)
    }
  }
  if (d.waveMix > 0) waveKey(d)
}

function pawShadows(d) {
  pen.save();
  pen.translate(d.x, d.y);
  pen.scale(d.h, d.h)
  const e = pen.createRadialGradient(0, 0, 0, 0, 0, 1)
  e.addColorStop(0, '#673820');
  e.addColorStop(.7, '#7d4a285c');
  e.addColorStop(1, '#7d4a2800')
  const sq = clamp(1 - d.lift * 1.39, .21, 1)

  function drop(x, y, w, h, o) {
    pen.save();
    pen.translate(x, y);
    pen.scale(w, h);
    pen.globalAlpha = sq * o;
    pen.fillStyle = e;
    pen.fillRect(-1, -1, 2, 2);
    pen.restore()
  }
  drop(0, -.04, .416 + .196 * abs(sin(d.angle)), .128 + .018 * cos(d.angle), .37)
  for (let j = 0; j < 4; j++) {
    let u = j % 2 ? .128 : -.128,
      v = j < 2 ? -.21 : .21
    drop(u * cos(d.angle) + v * sin(d.angle), -.02 + .061 * (v * cos(d.angle) - u * sin(d.angle)), .125, .039, .246)
  }
  pen.restore()
}

function drawDog(d, carry) {
  pen.save();
  pen.translate(d.x, d.y);
  pen.scale(d.h, d.h)
  pen.translate(0, -d.lift);
  pen.rotate(d.lean)
  if (atHome) resting(d)
  else pen.drawImage(blendCan, d.id * tile, 0, tile, tile, -halfSpan, .099 - 2 * halfSpan, 2 * halfSpan, 2 * halfSpan)
  pen.restore()
}

function drawFriends(dt, a) {
  pen.clearRect(0, 0, innerWidth, innerHeight)
  friends.forEach(d => atHome ? locate(d, true, dt, a) : placeDog(d, dt))
  if (!atHome) paintAngles(dt)
  for (let d of friends) shadePaw(d)
  const t = (time - visitorTime) / .61,
    flight = t >= 0 && t < 1 && !atHome
  for (const d of [...friends].sort((a, b) => a.y - b.y)) drawDog(d, d.id === pet && !atHome && !flight)
  if (flight) {
    let from = friends[jumpFrom],
      to = friends[pet]
    let factor = smooth(.023, .979, t),
      arc = 4 * t * (1 - t)
    let h = mix(from.h, to.h, factor),
      dx = mix(from.x, to.x, factor),
      dy = mix(from.y - from.lift * from.h, to.y - to.lift * to.h, factor) - .433 * h * arc
    pen.save();
    pen.translate(dx, dy);
    pen.scale(h, h)
    pen.drawImage(output, 0, 0, tile, tile, -halfSpan, .099 - 2 * halfSpan, 2 * halfSpan, 2 * halfSpan)
    pen.restore()
  }
}
