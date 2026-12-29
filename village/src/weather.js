// Day, night, flurries and showers form the first cycle. After that no two neighbours repeat.
const forecast = [{
  name: '햇살',
  sky: '#a7caff',
  ground: '#ffad98',
  sun: '#fff1cd',
  rim: '#ffdb85',
  h: 1.17,
  key: 2.98,
  back: .74,
  fog: '#c4edff',
  snow: 0,
  rain: 0,
  night: 0
}, {
  name: '달밤',
  sky: '#6579ee',
  ground: '#a458c7',
  sun: '#85b8ff',
  rim: '#fb75dc',
  h: .862,
  key: 1.64,
  back: 1.23,
  fog: '#5742ad',
  snow: 0,
  rain: 0,
  night: 1
}, {
  name: '눈',
  sky: '#e7fbff',
  ground: '#c9dcff',
  sun: '#e5f9ff',
  rim: '#eed7ff',
  h: 1.58,
  key: 1.43,
  back: .85,
  fog: '#9ccef9',
  snow: 1,
  rain: 0,
  night: 0
}, {
  name: '비',
  sky: '#b9d1fa',
  ground: '#9d99bc',
  sun: '#d9ecff',
  rim: '#9cb6ff',
  h: 1.34,
  key: 1.4,
  back: .99,
  fog: '#6487c7',
  snow: 0,
  rain: 1,
  night: 0
}]
let skyFast = false, skyIndex = 0,
  skyRound = 0,
  skyTimer = 0,
  skyPhase = 1,
  skyFrom, hemi, bounce, lamps = [],
  drops, flakes, rainSpots
const climate = {
  ...forecast[0]
}
const skyGlyph = [
  '<circle cx="12" cy="12" r="5.4" fill="#ffb00e"/><path stroke="#f59012" stroke-width="2.5" stroke-linecap="round" d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.6 1.6M17.4 17.4 19 19M5 19l1.6-1.6M17.4 6.6 19 5"/>',
  '<path fill="#665bba" d="M17 16A9 9 0 0 1 8 3a10 10 0 1 0 13 12z"/><path fill="#ffbd32" d="M17 1l1.7 4.3L23 7l-4.3 1.7L17 13l-1.7-4.3L11 7l4.3-1.7z"/>',
  '<path stroke="#348ecd" stroke-width="2" stroke-linecap="round" d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4m13 9-4 1 1 4M4 14l4 1-1 4M20 10l-4-1 1-4"/>',
  '<path fill="#6186bc" d="M5 14A4 4 0 0 1 5 6a6 6 0 0 1 12 1 3.5 3.5 0 1 1 1 7Z"/><path stroke="#229cc7" stroke-width="2.4" stroke-linecap="round" d="M7 17l-1 3m6-3-1 4m6-4-1 3"/>'
]

function skyLabel() {
  let b = $('weather')
  b.innerHTML = '<svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true">' + skyGlyph[skyIndex] + '</svg><span>' + forecast[skyIndex].name + '</span>'
  b.setAttribute('aria-label', forecast[skyIndex].name + ' · 날씨 바꾸기')
}

function advanceSky(manual = false) {
  skyFrom = {
    ...climate
  }
  skyRound++
  if (skyRound < 4 || manual) skyIndex = (skyIndex + 1) % 4
  else skyIndex = (skyIndex + 1 + Math.floor(Math.random() * 3)) % 4
  skyPhase = skyTimer = 0;
  skyFast = manual;
  skyLabel()
  if (manual) $('weather').blur()
}

function particles(type, n) {
  let rain = type === 'rain',
    pos = new Float32Array((rain ? 6 : 3) * n),
    g = new T.BufferGeometry()
  let attr = new T.BufferAttribute(pos, 3);
  attr.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position', attr)
  let seeds = Array.from({
    length: n
  }, () => [Math.random(), Math.random(), Math.random(), Math.random()])
  let mist
  if (rain) mist = new T.LineSegments(g, new T.LineBasicMaterial({
    color: 0xe2f6ff,
    transparent: true,
    depthWrite: false,
    opacity: .74
  }))
  else mist = new T.Points(g, new T.PointsMaterial({
    map: canvasTex(32, 32, q => {
      q.fillStyle = '#fff';
      q.beginPath();
      q.arc(16, 16, 14, 0, TAU);
      q.fill()
    }),
    color: 0xffffff,
    size: .279,
    transparent: true,
    depthWrite: false
  }))
  mist.frustumCulled = false;
  mist.renderOrder = 9;
  scene.add(mist)
  return intensity => {
    mist.visible = intensity > .025;
    if (!mist.visible) return
    mist.material.opacity = intensity * (rain ? .73 : .957)
    const span = atHome ? clamp(viewport * 12, 21, 42) : min(63, max(26, (cam.userData.span || 20) * (viewport + .62))),
      ox = atHome ? 0 : cx, oz = atHome ? RADIUS - 3 : cz,
      a = time * (reduced ? .11 : 1)
    for (let j = 0; j < n; j++) {
      const [u, v, w, s] = seeds[j], i = j * (rain ? 6 : 3), h = mod(w * 16 - a * (rain ? 13 + s * 4 : 1.19 + s * 1.7), 16)
      pos[i] = ox + mod(u * span - ox + span / 2, span) - span * .5 + (rain ? h * .28 : 1.26 * sin(a * 1.47 + j) + .16 * h)
      pos[i + 1] = h;
      pos[i + 2] = oz + mod(v * span - oz + span / 2, span) - span * .5 + (rain ? 0 : .88 * cos(j + a * .7))
      if (atHome && pos[i + 2] > RADIUS + 1) pos[i + 2] -= 15
      if (rain) {
        pos[i + 3] = pos[i] + (atHome ? .08 : .169);
        pos[i + 4] = h + (atHome ? .28 + s * .2 : .6 + s * .39);
        pos[i + 5] = pos[i + 2] + .034
      }
    }
    if (!rain) mist.material.size = atHome ? .189 : .378
    attr.needsUpdate = true
  }
}

function initSky() {
  hemi = scene.children.find(x => x.isHemisphereLight)
  bounce = scene.children.find(x => x.isDirectionalLight && x !== sun)
  for (let k of ['sky', 'ground', 'sun', 'rim', 'fog'])
    for (let s of forecast) s[k] = C(s[k])
  Object.assign(climate, forecast[0]);
  skyFrom = {
    ...climate
  }
  const glow = canvasTex(128, 128, g => {
    let t = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    t.addColorStop(0, '#fff2b5');
    t.addColorStop(.12, '#ffdb82d9');
    t.addColorStop(.41, '#ffae3666');
    t.addColorStop(1, '#ffb02600')
    g.fillStyle = t;
    g.fillRect(0, 0, 128, 128)
  })
  for (let [x, z] of lightPosts) {
    let halo = new T.Sprite(new T.SpriteMaterial({
      map: glow,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      fog: false
    }));
    halo.position.set(x, 2.53, z);
    halo.material.depthTest = true;
    halo.renderOrder = 7;
    halo.scale.setScalar(3.18)
    let pool = mesh(objects, geos.flat, new T.MeshBasicMaterial({
      map: glow,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    }), x, .075, z, 6.79, 6.79)
    pool.rotation.x = -PI / 2;
    pool.castShadow = false;
    objects.add(halo);
    lamps.push(halo, pool)
  }
  drops = particles('rain', 1040);
  flakes = particles('snow', 1090)
  rainSpots = new T.InstancedMesh(new T.RingGeometry(.87, 1, 12), new T.MeshBasicMaterial({
    color: '#dbfaff',
    transparent: true,
    depthWrite: false
  }), 74)
  rainSpots.frustumCulled = false;
  objects.add(rainSpots)
  $('weather').onclick = () => advanceSky(true);
  skyLabel()
}

function illuminate(s) {
  hemi.color.copy(s.sky);
  hemi.groundColor.copy(s.ground);
  hemi.intensity = s.h
  sun.color.copy(s.sun);
  sun.intensity = s.key
  bounce.color.copy(s.rim);
  bounce.intensity = s.back
  scene.fog.color.copy(s.fog)
  winter.value = s.snow;
  nightMix.value = s.night;
  wetness.value = s.rain
}

function resetLight(home) {
  illustrateWeather(climate)
}

function illustrateWeather(s) {
  illuminate(s)
  document.body.classList.toggle('dark', s.night > .49)
  const skyTop = C('#46c5ff').lerp(C('#87c9f8'),s.snow).lerp(C('#345487'),s.rain).lerp(C('#1d165e'),s.night).lerp(C('#ff668d'),sunset.value)
  document.body.style.background = 'linear-gradient(#' + skyTop.getHexString() + ',#' + s.fog.getHexString() + ' 48%,#61ce83)'
  for (let i = 0; i < lamps.length; i++) {
    let l = lamps[i],
      v = s.night + .28 * s.rain + .16 * s.snow
    l.visible = v > .03;
    l.material.opacity = (i % 2 ? .48 : .754) * v
  }
  for (let m of glowingGlass) m.opacity = .94 * s.night + .18 * s.snow + .26 * s.rain
  const v = s.night
  for (const d of friends)
    if (d.plane) d.plane.material.color.setRGB(1 - .31 * v - .085 * s.rain, 1 - .268 * v - .066 * s.rain, 1 - .059 * v)
}

function skyTick(dt) {
  skyTimer += dt
  if (skyTimer > [26, 23, 23, 23][skyIndex]) advanceSky()
  const s = forecast[skyIndex]
  if (skyPhase < 1) {
    skyPhase = min(1, skyPhase + dt / (reduced ? .35 : skyFast ? .96 : skyIndex === 1 ? 6.7 : 2.6))
    let f = smooth(0, 1, skyPhase)
    for (let key of ['h', 'key', 'back', 'rain', 'snow', 'night']) climate[key] = mix(skyFrom[key], s[key], f)
    for (let key of ['sun', 'sky', 'fog', 'ground', 'rim']) climate[key] = skyFrom[key].clone().lerp(s[key], f)
    // A warm band of light between blue sky and moonlight.
    sunset.value = skyIndex === 1 && skyRound && !skyFast ? sin(PI * skyPhase) ** 2 : 0
    if (sunset.value > 0) {
      const k = sunset.value
      for (const [key, col] of Object.entries({sun:'#ff875d',sky:'#aa71fa',ground:'#ec5571',fog:'#ff7d99',rim:'#ff5f43'})) {
        climate[key].lerp(C(col), k)
      }
      climate.key += k * 1.43
      climate.back += k * 1.14
    }
    illustrateWeather(climate)
  }
  scene.fog.density = (atHome ? .014 : .0046) + .008 * climate.rain + .0058 * climate.night + .007 * climate.snow
  for (let j = 0; j < lightPosts.length; j++) {
    const [x, z] = lightPosts[j]
    lamps[2 * j].position.set(x + .47 * sin(yaw), 2.59 + .35 * sin(pitch), z + .47 * cos(yaw))
  }
  drops(climate.rain);
  flakes(climate.snow)
  rainSpots.visible = climate.rain > .02
  if (rainSpots.visible) {
    const stamp = new T.Object3D();
    stamp.rotation.x = -PI / 2
    rainSpots.material.opacity = .52 * climate.rain
    for (let i = 0; i < 74; i++) {
      let r = mod(time * 1.119 + i * .735, 1),
        x = Math.floor(cx / 12) * 12 + mod(i * 13.12, 33) - 11,
        z = Math.floor(cz / 12) * 12 + mod(i * 56.01, 35) - 11
      stamp.position.set(x, deepWater(x, z) ? .154 : .069, z);
      stamp.scale.setScalar(.29 * r);
      stamp.updateMatrix();
      rainSpots.setMatrixAt(i, stamp.matrix)
    }
    rainSpots.instanceMatrix.needsUpdate = true
  }
}
