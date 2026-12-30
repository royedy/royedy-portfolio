const guide = $('mapBox'),
  panel = $('mapField'),
  ray = new T.Raycaster(),
  plane = new T.Plane(V(0, 1, 0), 0)
let lane = 0,
  moveDir = 1,
  escort = -2.8,
  velocity = 0,
  ready = false,
  atHome = true,
  pet = 0,
  hovered = -1,
  time = 0,
  prevT = 0,
  viewport = 1,
  focus = 0,
  intro, keys = {},
  oldParts = [],
  goal = null
let idleYaw = turn0,
  yaw = turn0,
  az = turn0,
  pitch = .692,
  tilt = .692,
  zoom = 1,
  zoomTo = 1,
  cx = 0,
  cz = 0,
  rx = 0,
  rz = 0,
  ctrlX = 0,
  ctrlZ = 0,
  nearDist = 999,
  chosen = 0
let held = new Map(),
  pinch = null,
  trace = [],
  handMove = 0,
  lastStation = -1,
  jumpAt = -10
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches,
  diff = (t, s, n = TAU) => mod(t - s + n * .5, n) - n * .5
const path = a => V(RADIUS * sin(a / RADIUS), 0, RADIUS * cos(a / RADIUS))

function layout() {
  viewport = innerWidth / innerHeight
  R.setPixelRatio(min(1.42, max(1, devicePixelRatio), 2120 / max(innerWidth, innerHeight)));
  R.setSize(innerWidth, innerHeight, false)
  cam.aspect = viewport;
  resizeStage()
  $('how').textContent = innerWidth < 715 ? '드래그로 이동  ·  두 손가락으로 회전과 확대' : '방향키로 이동　·　드래그로 회전　·　휠로 확대　·　M 지도'
}
let orbit = null

function stopOrbit() {
  if (!orbit) return
  orbit = null;
  $('spin').setAttribute('aria-pressed', 'false');
  $('spin').textContent = '360°'
}

function cancelMotion() {
  stopOrbit();
  keys = {};
  held.clear();
  pinch = null;
  goal = null;
  ctrlX = ctrlZ = rx = rz = 0
}

function fade() {
  if (!reduced)
    for (let id of ['c', 'players']) $(id).animate([{
      opacity: .3,
      filter: "blur(4px)"
    }, {
      opacity: 1,
      filter: 'none'
    }], {
      duration: 355,
      easing: 'ease-out'
    })
}

function sceneMode(home) {
  atHome = home;
  document.body.classList.toggle('welcome', home)
  oldParts.forEach(el => el.visible = home)
  terrain.visible = objects.visible = !home
  $('walk').hidden = $('tags').hidden = $('again').hidden = $('mapbtn').hidden = home
  $('aboutBtn').hidden = $('intro').hidden = !home
  scene.fog.density = home ? .019 : .005;
  resetLight(home);
  pen.clearRect(0, 0, innerWidth, innerHeight)
  R.shadowMap.autoUpdate = home;
  R.shadowMap.needsUpdate = true
  for (let p of paintings) p.icon.hidden = true
  hoverDog(-1)
}

function toHome() {
  if (!ready) return
  cancelMotion();
  if (!atHome) fade()
  sceneMode(true);
  resetTrail(1);
  for (let d of friends) {
    d.nextBlink = time + 1.5 + d.id * 1.03;
    d.hop = 0
  }
  $('c').style.cursor = 'default'
}

function choose(j) {
  if (!ready) return
  pet = j;
  sceneMode(false);
  warp(j ? 2 : 0);
  started = time
  $('again').textContent = pet ? '로이로 바꾸기' : '에디로 바꾸기';
  document.activeElement?.blur()
}

function warp(i) {
  cancelMotion();
  fade();
  resetTrail(1);
  idleYaw = yaw = az = turn0;
  zoom = zoomTo = 1;
  pitch = tilt = .688
  chosen = i;
  lastStation = -1
  const [x, z] = places[i];
  cx = x;
  cz = z
  let j = 0
  for (const d of [friends[pet], friends[1 - pet]]) {
    ;
    [d.u, d.v] = around(x, z, j ? -2.18 : .691, j ? 1.38 : 1.11)
    d.route = null;
    d.delay = 0;
    d.heading = turn0 + 3 * stepYaw;
    d.speed = 0;
    d.bearing = 3;
    d.turn = 0;
    d.stride = 0;
    d.pose = 4;
    d.phase = d.id * .31;
    d.spin = 0;
    d.look = 0;
    d.poseTime = 0;
    d.paws = 0;
    d.lastRun = -10;
    d.leap = -10;
    j++
  }
  trace = [];
  jumpAt = -10;
  gatherVisitors(i)
}

function rideOther() {
  if (atHome || !ready || time - visitorTime < .61) return
  cancelMotion();
  jumpFrom = pet;
  pet = 1 - pet;
  started = -10;
  visitorTime = reduced ? -10 : time;
  trace = []
  $('again').textContent = pet ? '로이로 바꾸기' : '에디로 바꾸기';
  lastStation = -1
  for (const d of friends) {
    d.delay = 0;
    d.route = null;
    mark(d, 'happy')
  }
}
$('again').onclick = rideOther;
$('home').onclick = toHome;
['roy', 'eddy'].forEach((id, i) => {
  let b = $(id);
  b.onclick = () => choose(i);
  b.onpointerenter = () => hoverDog(i);
  b.onpointerleave = () => hoverDog(-1)
})

function walk(dt) {
  let b = friends[pet],
    f = friends[1 - pet]
  const beforeX = b.u,
    beforeZ = b.v
  const press = k => keys[k] ? 1 : 0
  if (orbit) {
    let k = clamp((time - orbit.start) / 7, 0, 1)
    az = orbit.yaw + TAU * (k - .091 * sin(k * TAU))
    if (k >= 1) stopOrbit()
  }
  az += ((press('KeyE') - press('KeyQ')) * 1.885) * dt
  yaw += clamp(diff(az, yaw) * (1 - exp(-14 * dt)), -dt * 4.9, dt * 4.9)
  pitch = mix(pitch, tilt, 1 - exp(-11 * dt));
  zoom = mix(zoom, zoomTo, 1 - exp(-10 * dt))
  let a = press('ArrowRight') - press('ArrowLeft') + press('KeyD') - press('KeyA') + ctrlX
  let e = press('ArrowDown') - press('ArrowUp') + press('KeyS') - press('KeyW') + ctrlZ
  let vx = a * cos(yaw) + e * sin(yaw),
    vz = -a * sin(yaw) + e * cos(yaw)
  const maxSpeed = (keys.ShiftLeft || keys.ShiftRight) ? 10.31 : 6.65
  if (goal) {
    vx = goal.x - b.u;
    vz = goal.z - b.v
    if (dot2(vx, vz) < .35) {
      goal = null;
      vx = vz = 0
    }
  }
  let n = max(1, dot2(vx, vz)),
    factor = 1 - exp(-10.55 * dt)
  rx = mix(rx, vx / n * maxSpeed, factor);
  rz = mix(rz, vz / n * maxSpeed, factor)
  slideTo(b, b.u + rx * dt, b.v + rz * dt)
  b.speed = dot2(b.u - beforeX, b.v - beforeZ) / max(.001, dt)
  if (b.speed > .25) {
    idleYaw = yaw
    steer(b, atan2(b.u - beforeX, b.v - beforeZ), dt, 1)
    let last = trace[trace.length - 1];
    if (!last || dot2(b.u - last.x, b.v - last.z) > .099) trace.push({
      x: b.u,
      z: b.v
    })
    if (trace.length > 260) trace.shift()
  } else if (goal && dot2(rx, rz) > 1.68) goal = null
  const gap = dot2(b.u - f.u, b.v - f.v)
  let ahead = {
    x: b.u,
    z: b.v
  }
  if (trace.length > 5) {
    let at = trace.length - 1,
      len = 0
    while (at > 0 && len < 2.54) {
      let k = trace[at],
        p = trace[at - 1];
      len += dot2(p.x - k.x, p.z - k.z);
      at--
    }
    ahead = trace[at]
  }
  let dx = ahead.x - f.u,
    dz = ahead.z - f.v
  if (gap < 2.01 || b.speed < .21 && gap < 3.6) {
    let sign = cos(idleYaw) * (f.u - b.u) - sin(idleYaw) * (f.v - b.v) > 0 ? 1 : -1
    let pos = around(b.u, b.v, sign * 2.718, -.665, idleYaw)
    if (!deepWater(...pos) && inland(...pos)) {
      dx = pos[0] - f.u;
      dz = pos[1] - f.v
    }
  }
  if (!trace.length && gap > 2 && gap < 3.64 && b.speed < .28) dx = dz = 0
  let ll = dot2(dx, dz),
    step = min(ll, dt * min(11.85, ll * 5.58)),
    ox = f.u,
    oz = f.v
  if (ll > .15 && !f.route?.length) slideTo(f, f.u + dx * step / ll, f.v + dz * step / ll)
  if (!f.route?.length && gap > 4.3 && trace.length && dot2(f.u - ox, f.v - oz) < dt * .91) onRoute(f, trace, ahead, dt)
  regroup(f, b, dt, gap)
  f.speed = dot2(f.u - ox, f.v - oz) / max(.001, dt)
  if (f.speed > .23) steer(f, atan2(f.u - ox, f.v - oz), dt, .87)
  else if (b.speed < .12 && time - f.lastRun > .42) steer(f, b.heading, dt, .54)

  let look = reduced ? 0 : .30
  cx = mix(cx, b.u + rx * look + (f.u - b.u) * .127, 1 - exp(-dt * 6.61))
  cz = mix(cz, b.v + rz * look + (f.v - b.v) * .127, 1 - exp(-dt * 6.61))
  const district = nearestSite(b.u, b.v)
  if (lastStation !== district) {
    lastStation = district;
    $('here').textContent = (pet ? '에디' : '로이') + ' 탑승 중  ·  ' + areas[district]
  }
  nearDist = Infinity;
  let target = 0
  for (let item of exhibits) {
    const dist = dot2(b.u - item.x, b.v - item.z);
    if (dist < nearDist) {
      target = item.i;
      nearDist = dist
    }
  }
  if (focus !== target || !$('near').firstChild) {
    focus = target;
    let p = data[order[focus]]
    $('near').innerHTML = '<img alt=""><b></b> 작품 보기 ↗';
    $('near').firstChild.src = p.thumb;
    $('near').querySelector('b').textContent = p.title
  }
  $('near').hidden = nearDist > 6.75
  $('dial').style.transform = 'rotate(' + (-yaw) + 'rad)'
}

function townCamera(dt) {
  const mobile = viewport < .85,
    speed = clamp(friends[pet].speed / 9, 0, 1)
  const targetSize = max(19.72, 14.95 / viewport) * zoom
  if (!cam.userData.span) cam.userData.span = targetSize
  const height = cam.userData.span = mix(cam.userData.span, targetSize * (1 + (reduced ? 0 : .144 * speed)), 1 - exp(-dt * 3.94))
  const radius = height * 1.991
  cam.fov = 2 * Math.atan(.5 / 1.991) * 180 / PI;
  cam.updateProjectionMatrix()
  cam.position.set(cx + radius * cos(pitch) * sin(yaw), 1.34 + radius * sin(pitch), cz + radius * cos(pitch) * cos(yaw))
  cam.lookAt(cx, 1.34, cz);
  cam.updateMatrixWorld()
  if (R.shadowMap.needsUpdate || abs(yaw - (cam.userData.lastAngle ?? -3)) > .177 || dot2(cx - sun.target.position.x, cz - sun.target.position.z) > 1.29) {
    cam.userData.lastAngle = yaw;
    sun.target.position.set(cx, 0, cz);
    sun.position.copy(sun.target.position).add(V(-16, 19, 8));
    R.shadowMap.needsUpdate = true
  }
  const grid = []
  for (let p of exhibits) {
    const d = dot2(p.x - cx, p.z - cz)
    p.p.visible = d < height * (viewport + 1) * .72 + 8
    if (!p.p.visible) {
      p.btn.hidden = true;
      continue
    }
    p.p.rotation.y = yaw;
    p.face.rotation.x = -pitch * .28
    const q = p.cap.getWorldPosition(V()).project(cam)
    const x = innerWidth * (q.x + 1) / 2,
      y = innerHeight * (1 - q.y) / 2
    const isHot = focus === p.i && nearDist < 7.85
    p.btn.hidden = q.z > 1 || x < 34 || x > innerWidth - 34 || y < 75 || y > innerHeight - 136 || ((x < 202 || x > innerWidth - 201) && y < 172) || d > 18.3 || coveredView(p.art.getWorldPosition(V()), p)
    if (!p.btn.hidden) {
      p.btn.classList.toggle('hot', isHot)
      p.btn.style.transform = 'translate(-50%,-100%) translate(' + clamp(x, isHot ? 100 : 24, innerWidth - (isHot ? 100 : 24)) + 'px,' + y + 'px)'
      const tag = p.btn.getBoundingClientRect()
      const clashes = grid.filter(it => tag.left < it.right + 5 && tag.right > it.left - 5 && tag.top < it.bottom + 6 && tag.bottom > it.top - 6)
      if (clashes.length && clashes.some(it => it.hot || !isHot && it.d <= d)) p.btn.hidden = true
      else {
        for (const it of clashes) it.btn.hidden = true
        grid.push({
          left: tag.left,
          top: tag.top,
          right: tag.right,
          bottom: tag.bottom,
          hot: isHot,
          d,
          btn: p.btn
        })
      }
    }
  }
}
const stepYaw = PI / 16

function steer(d, want, dt, amount) {
  let gap = diff(want, d.heading)
  if (abs(gap) > 2.86 && abs(d.turn) > .8) gap = Math.sign(d.turn) * abs(gap)
  let maxRate = amount * 7.4
  d.turn = mix(d.turn, clamp(gap * 13, -maxRate, maxRate), 1 - exp(-dt * 23))
  let delta = d.turn * dt
  if (Math.sign(gap) === Math.sign(delta) && abs(gap) <= abs(delta)) {
    d.heading = want;
    d.turn = 0
  } else d.heading += delta
}

function placeDog(d, dt) {
  const riding = d.id === pet
  leadSpeed = followV = d.speed
  let phase = d.phase
  kinetics(d, dt, riding)
  const a = diff(d.heading, yaw)
  d.angle = a
  d.pose = abs(a) / stepYaw;
  d.bearing = mod(Math.round(a / stepYaw), 32)
  d.lastDir = d.flip = a < 0 ? -1 : 1
  const len = d.id ? 2.31 : 2.845
  const stride = clamp(d.speed / (len * 1.9), 0, 1)
  d.stride = mix(d.stride, stride, 1 - exp(-dt * (stride > d.stride ? 16 : 10)))
  if (d.stride < .005) d.stride = 0
  d.leg = d.stride > .041
  d.paws = mix(d.paws, d.leg ? 1 : 0, 1 - exp(-dt * 18))
  const hz = clamp(.57 + d.speed / len * .925, .48, 3.37)
  d.phase = mod(phase + (d.leg ? hz * dt : 0), 1)
  const bounce = (1 + sin(d.phase * TAU * 2 - .8)) * .5
  d.lift = d.hop + d.stride * (.004 + .030 * bounce)
  if (!reduced && time - d.leap < .643) d.lift += .56 * sin(PI * (time - d.leap) / .643)
  d.lean = reduced ? 0 : .008 * sin(time * 1.64 + 2 * d.id) + .013 * d.stride * sin(d.phase * TAU)
  const v = V(d.u, surface(d.u, d.v), d.v)
  let px = innerHeight / (2 * (-v.clone().applyMatrix4(cam.matrixWorldInverse).z) * Math.tan(cam.fov * PI / 360))
  v.project(cam);
  d.x = (1 + v.x) * innerWidth * .5;
  d.y = (1 - v.y) * innerHeight * .5 + px * len * .5 * (1 - cos(pitch))
  d.h = px * len
  d.seatX = -.09 * abs(sin(a))
}

function makeMap() {
  const xy = (x, z) => [x + 45, z + 42],
    pt = ([x, z]) => xy(x, z).join(',')
  let outline = Array.from({
    length: 152
  }, (_, k) => {
    let a = k / 152 * TAU;
    return pt([42 * coast(a) * cos(a), 39 * coast(a) * sin(a)])
  }).join(' ')
  panel.innerHTML = '<svg viewBox="0 0 90 84" width="100%" height="100%"><polygon points="' + outline + '" fill="#9ed180" stroke="#ffe3ac" stroke-width="2"/>' + lines.map(l => '<polyline points="' + l.map(o => pt([o.x, o.z])).join(' ') + '" fill="none" stroke="#ffe6ab" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>').join('') +
    '<ellipse cx="46" cy="20.4" rx="10" ry="5.8" fill="#65bdcc"/><polyline points="' + streams.map(pt).join(' ') + '" stroke="#65bdcc" stroke-width="4" fill="none"/>' +
    bends.map(([z]) => '<rect x="' + (river(z) + 41.6) + '" y="' + (z + 40.5) + '" width="6.8" height="3" fill="#bc764e"/>').join('') +
    exhibits.map(p => '<circle cx="' + (45 + p.x) + '" cy="' + (42 + p.z) + '" r=".82" fill="#875539" stroke="#fff" stroke-width=".34"/>').join('') +
    '<circle cx="44" cy="45" r="2" fill="#65bdcc" stroke="#fff" stroke-width=".65"/></svg>'
  places.forEach(([x, z], i) => {
    const b = document.createElement('button');
    b.textContent = areas[i];
    b.style.left = (x + 45) / .9 + '%';
    b.style.top = (z + 42) / .84 + '%'
    b.onclick = () => {
      guide.close();
      warp(i)
    }
    panel.appendChild(b)
  })
  const self = document.createElement('span');
  self.id = 'you';
  panel.appendChild(self)
}

function mapNow() {
  if (guide.open) {
    guide.close();
    return
  }
  if (atHome || dialog.open) return
  cancelMotion();
  let b = friends[pet]
  $('you').style.left = (b.u + 45) / .9 + '%';
  $('you').style.top = (b.v + 42) / .84 + '%'
  const nearLabel = places.findIndex(([x, z]) => Math.abs(x - b.u) < 8.3 && Math.abs(z - b.v) < 3.88)
  $('you').hidden = nearLabel >= 0
  Array.from(panel.querySelectorAll('button')).forEach((btn, j) => btn.classList.toggle('current', j === nearLabel))
  guide.showModal()
}
$('near').onclick = () => viewWork(order[focus])
$('mapbtn').onclick = $('mapClose').onclick = mapNow
$('north').onclick = () => {
  stopOrbit();
  az = turn0;
  tilt = .688;
  zoomTo = 1
}
$('plus').onclick = () => zoomTo = clamp(zoomTo * .833, .44, 1.83)
$('minus').onclick = () => zoomTo = clamp(zoomTo * 1.2, .44, 1.83)
$('spin').onclick = () => {
  $('spin').blur()
  if (orbit) {
    stopOrbit();
    return
  }
  if (reduced) {
    az += PI / 16;
    return
  }
  cancelMotion();
  orbit = {
    start: time,
    yaw: az
  }
  $('spin').setAttribute('aria-pressed', 'true');
  $('spin').textContent = '멈춤'
}

function aimAt(x, y) {
  ray.setFromCamera({
    x: x / innerWidth * 2 - 1,
    y: 1 - 2 * y / innerHeight
  }, cam)
  let result = ray.intersectObjects(exhibits.filter(o => o.p.visible).map(o => o.art))[0]
  const hit = result && exhibits.find(o => o.art === result.object)
  return hit && !coveredView(result.point, hit) ? hit : null
}
const surf = $('c')

function tap(x, y) {
  let i = visibleDogAt(x, y)
  if (atHome) {
    if (i !== -1) choose(i);
    return
  }
  const hit = aimAt(x, y)
  if (i !== -1) {
    sayHi(i);
    return
  }
  if (hit) {
    viewWork(hit.n);
    return
  }
  const spot = ray.ray.intersectPlane(plane, V())
  if (spot) goal = {
    x: spot.x,
    z: spot.z
  }
}

function two() {
  const [a, b] = Array.from(held.values());
  return {
    dist: max(5, dot2(a.x - b.x, a.y - b.y)),
    angle: atan2(a.y - b.y, a.x - b.x),
    x: (a.x + b.x) * .5,
    y: (a.y + b.y) * .5
  }
}
surf.onpointerdown = e => {
  if (!ready || guide.open || dialog.open) return
  stopOrbit();
  surf.setPointerCapture(e.pointerId)
  held.set(e.pointerId, {
    x: e.clientX,
    y: e.clientY,
    ox: e.clientX,
    oy: e.clientY,
    drag: false
  })
  if (held.size === 2) {
    pinch = two();
    ctrlX = ctrlZ = 0;
    for (let h of held.values()) h.skip = true
  }
}
surf.onpointermove = e => {
  if (!ready) return
  let h = held.get(e.pointerId),
    x = e.clientX,
    y = e.clientY
  if (!h) {
    let i = visibleDogAt(x, y)
    if (atHome) hoverDog(i)
    surf.style.cursor = i >= 0 || (!atHome && aimAt(x, y)) ? 'pointer' : atHome ? 'default' : 'grab'
    return
  }
  let dx = e.clientX - h.x,
    dy = e.clientY - h.y;
  h.x = x;
  h.y = y
  if (atHome) return
  if (held.size === 2) {
    let next = two();
    zoomTo = clamp(zoomTo * pinch.dist / next.dist, .44, 1.83);
    tilt = clamp(tilt + (next.y - pinch.y) * .003, .435, 1.484);
    az -= diff(next.angle, pinch.angle) + (next.x - pinch.x) * .007;
    pinch = next;
    handMove = time
  } else if (!h.skip && dot2(x - h.ox, y - h.oy) > 5) {
    h.drag = true;
    goal = null;
    surf.style.cursor = 'grabbing'
    if (e.pointerType === 'touch') {
      ctrlX = clamp((x - h.ox) / 49, -1, 1);
      ctrlZ = clamp((y - h.oy) / 49, -1, 1)
    } else {
      az -= dx * TAU / max(662, innerWidth);
      tilt = clamp(tilt + dy * .003, .435, 1.484);
      handMove = time
    }
  }
}
surf.onpointerup = e => {
  let h = held.get(e.pointerId);
  held.delete(e.pointerId);
  ctrlX = ctrlZ = 0
  if (h && !h.skip && !h.drag && dot2(e.clientX - h.ox, e.clientY - h.oy) < 10) tap(e.clientX, e.clientY)
}
surf.onpointercancel = cancelMotion;
surf.onpointerleave = () => {
  if (atHome) hoverDog(-1)
}
surf.onwheel = e => {
  if (atHome || e.ctrlKey) return;
  e.preventDefault();
  zoomTo = clamp(zoomTo * exp(clamp(e.deltaY, -230, 230) * .0013), .44, 1.83)
}
window.onkeydown = e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  let k = e.code
  if (guide.open) {
    if (k === 'KeyM') guide.close();
    return
  }
  if (dialog.open) {
    if (screen === 'work' && (k === 'ArrowRight' || k === 'ArrowLeft')) {
      e.preventDefault();
      viewWork(selected + (k === 'ArrowLeft' ? -1 : 1))
    }
    return
  }
  if (k === 'KeyI') return gallery()
  if (!ready) return
  if (k === 'KeyT' && !e.repeat) return advanceSky(true)
  if (atHome) {
    if (k === 'Digit1' || k === 'Digit2') choose(k === 'Digit2' ? 1 : 0);
    return
  }
  if (k === 'Escape') return toHome()
  if (k === 'KeyM' && !e.repeat) return mapNow()
  if (k === 'KeyR' && !e.repeat) return rideOther()
  if (k === 'KeyP' && !e.repeat) return sayHi(pet)
  if (k === 'Enter' && nearDist <= 6.75 && document.activeElement.tagName !== 'BUTTON') {
    e.preventDefault();
    if (!e.repeat) viewWork(order[focus]);
    return
  }
  if (k === 'Space' && time - jumpAt > .77 && document.activeElement.tagName !== 'BUTTON') {
    e.preventDefault();
    jumpAt = time;
    friends[pet].leap = time;
    return
  }
  if (k.startsWith('Arrow') || ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight'].includes(k)) {
    e.preventDefault();
    stopOrbit();
    if (k === 'KeyQ' || k === 'KeyE') handMove = time;
    else goal = null;
    keys[k] = 1;
    document.activeElement?.blur()
  }
}
window.onkeyup = e => delete keys[e.code];
window.onblur = cancelMotion

let resumeClock = true
document.addEventListener('visibilitychange', () => resumeClock = true)
function render(t) {
  requestAnimationFrame(render)
  const elapsed = prevT && !resumeClock ? min(2, (t - prevT) * .001) : 0
  resumeClock = false
  let dt = min(.079, max(0, elapsed));
  prevT = t
  if (!ready || document.hidden || dialog.open || guide.open) return
  time += dt
  skyTick(max(0, elapsed))
  weatherClock.value = reduced ? 0 : time
  if (atHome) {
    let mobile = viewport < .89,
      dist = mobile ? 14.46 : 10.46,
      h = max(7.15, 6.43 / viewport),
      y = mobile ? 1.83 : 1.678
    cam.fov = 2 * Math.atan(h / (dist * 2)) * 180 / PI;
    cam.updateProjectionMatrix()
    cam.position.set(0, y + sin(.055) * dist, RADIUS + cos(.055) * dist);
    cam.lookAt(0, y, RADIUS);
    cam.updateMatrixWorld()
    sun.target.position.set(0, 0, RADIUS);
    sun.position.copy(sun.target.position).add(V(-13, 16, 9))
    life(reduced ? 0 : time, 0)
    R.render(scene, cam);
    drawFriends(dt, 0)
  } else {
    walk(dt);
    townCamera(dt);
    sceneryTick(dt);
    visitorTick(dt);
    projectPets(dt)
    reflectShore()
    R.render(scene, cam)
  }
}
async function start() {
  try {
    const response = await fetch('./projects.json')
    if (!response.ok) throw Error('Portfolio unavailable')
    for (const item of await response.json()) {
      const preview = './village/previews/' + item.thumb.split('/').pop()
      data.push({
        ...item,
        original: item.thumb,
        thumb: preview
      })
    }
    setupGallery()
    await document.fonts.load('20px Jua').catch(() => {})
    sun = initRenderer();
    scene.add(sun.target);
    layout();
    window.onresize = layout;
    setClay()
    const i = scene.children.length
    intro = world();
    oldParts = scene.children.slice(i)
    for (let b of blocks) {
      b.base.visible = b.i < 3 || b.i >= 21;
      b.decor.visible = false;
      paintings[b.i].stand.visible = false
    }
    const [, flows] = await Promise.all([decoded, motionFields]);
    initCoats(flows);
    buildIsland();
    optimizeScenery();
    stagePets();
    makeMap();
    initSky();
    prepareLake();
    createVisitors();
    ready = true;
    toHome();
    render(performance.now());
    $('loading').hidden = true
  } catch (e) {
    console.error(String(e), e.stack);
    $('loadtxt').innerHTML = '3D 마을을 열 수 없어요.<br>Chrome 또는 Edge에서 열어 주세요.'
  }
}
start()
