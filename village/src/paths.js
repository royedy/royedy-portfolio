// World-space clearance for posts and rotating panels, plus oriented house and bench footprints.
const walls = []

function boundary(x, z, w, h, angle, kind) {
  walls.push({
    x,
    z,
    w,
    h,
    c: cos(angle),
    s: sin(angle),
    kind
  })
}

function clearPath(x, z, rad, dx = 0, dz = 0) {
  if (!inland(x, z) || deepWater(x, z)) return false
  for (const [ox, oz, r] of obstacles)
    if ((ox - x) ** 2 + (oz - z) ** 2 < (r + rad - .001) ** 2) return false
  for (const o of walls) {
    const a = abs((x - o.x) * o.c - (z - o.z) * o.s) - o.w
    const b = abs((x - o.x) * o.s + (z - o.z) * o.c) - o.h
    if (max(a, 0) ** 2 + max(b, 0) ** 2 < (rad - .001) ** 2) return false
  }
  return true
}

function walkStep(b, x, z, r) {
  // Each substep is shorter than the narrowest feature of any footprint.
  for (let pass = 0; pass < 4; pass++) {
    let hit = false
    for (const [ox, oz, rr] of obstacles) {
      const vx = x - ox,
        vz = z - oz,
        s = rr + r,
        n = vx * vx + vz * vz
      if (n >= s * s) continue
      const len = sqrt(n) || 1
      x = ox + (n ? vx / len : 1) * (s + .0002);
      z = oz + vz / len * (s + .0002);
      hit = true
    }
    for (const o of walls) {
      let u = (x - o.x) * o.c - (z - o.z) * o.s,
        v = (x - o.x) * o.s + (z - o.z) * o.c
      if (abs(u) > o.w + r || abs(v) > o.h + r) continue
      const a = u - clamp(u, -o.w, o.w),
        c = v - clamp(v, -o.h, o.h),
        n = dot2(a, c)
      if (n >= r) continue
      if (n) {
        u += a * ((r + .0002) / n - 1);
        v += c * ((r + .0002) / n - 1)
      } else if (o.w - abs(u) < o.h - abs(v)) u = (u < 0 ? -1 : 1) * (o.w + r + .0002)
      else v = (v < 0 ? -1 : 1) * (o.h + r + .0002)
      x = o.x + u * o.c + v * o.s;
      z = o.z - u * o.s + v * o.c;
      hit = true
    }
    if (!hit) break
  }
  if (clearPath(x, z, r)) {
    b.u = x;
    b.v = z
  } else if (clearPath(x, b.v, r)) b.u = x
  else if (clearPath(b.u, z, r)) b.v = z
}

function slideTo(b, x, z) {
  const n = max(1, Math.ceil(dot2(x - b.u, z - b.v) / .19)),
    du = (x - b.u) / n,
    dv = (z - b.v) / n
  for (let k = 0; k < n; k++) walkStep(b, b.u + du, b.v + dv, .945)
}

function onRoute(f, trace, ahead, dt) {
  if (trace.length < 2) return
  let index = trace.indexOf(ahead)
  if (index < 0) index = trace.length - 1
  // Rejoin an earlier, reachable section of the walking trail after a tight corner.
  for (let i = index; i >= 0; i -= 2) {
    let dx = trace[i].x - f.u,
      dz = trace[i].z - f.v,
      n = dot2(dx, dz)
    if (n < .1) continue
    let open = true
    for (let t = .17; t < n; t += .22)
      if (!clearPath(f.u + dx * t / n, f.v + dz * t / n, .945)) {
        open = false;
        break
      }
    if (open) {
      let t = min(1, dt * 13 / n);
      slideTo(f, f.u + dx * t, f.v + dz * t);
      return
    }
  }
}
// The fur is rendered from its local rig, then projected into the same depth buffer as the town.
let petLayer, pairMap, flightMap, flyer

function stagePets() {
  petLayer = group(terrain)
  pairMap = new T.CanvasTexture(blendCan);
  pairMap.colorSpace = T.SRGBColorSpace
  pairMap.generateMipmaps = false;
  pairMap.minFilter = T.LinearFilter

  function panel(map) {
    const g = new T.PlaneGeometry(1, 1).translate(0, .5, 0)
    let m = mesh(petLayer, g, new T.MeshBasicMaterial({
      map,
      transparent: true,
      alphaTest: .036,
      depthWrite: true,
      depthTest: true,
      fog: false
    }), 0, 0, 0)
    m.castShadow = m.receiveShadow = false;
    m.frustumCulled = false;
    m.renderOrder = 4;
    return m
  }
  for (let d of friends) {
    d.plane = panel(pairMap)
    let uv = d.plane.geometry.attributes.uv
    for (let i = 0; i < 4; i++) uv.setX(i, (uv.getX(i) + d.id) * .5)
    d.contacts = [0, 1].map(() => {
      let q = mesh(petLayer, geos.flat, shadowMat.clone(), 0, 0, 0);
      q.rotation.x = -PI / 2;
      q.castShadow = q.receiveShadow = false;
      return q
    })
  }
  let flightCanvas = document.createElement('canvas')
  flightCanvas.width = flightCanvas.height = tile
  flightMap = new T.CanvasTexture(flightCanvas);
  flightMap.colorSpace = T.SRGBColorSpace;
  flightMap.generateMipmaps = false;
  flightMap.minFilter = T.LinearFilter
  flyer = panel(flightMap)
}

function projectPets(dt) {
  friends.forEach(d => placeDog(d, dt))
  paintAngles(dt);
  pairMap.needsUpdate = true

  function stand(m, x, z, len, lift, lean = 0) {
    // Keep the rendered tile parallel to the screen, anchored at the paws.
    const k = len * halfSpan * 2
    m.scale.set(k, k, 1)
    m.quaternion.copy(cam.quaternion)
    m.position.set(x, surface(x, z) + len * .567, z)
    m.translateY(len * (lift * .83 - .067) * cos(pitch))
    m.rotateZ(-lean)
    m.translateY(-len * .68) // pivot about the center of the coat
  }
  for (const d of friends) {
    let len = d.id ? 2.31 : 2.845
    stand(d.plane, d.u, d.v, len, d.lift, d.lean)
    for (let j = 0; j < 2; j++) {
      let f = d.contacts[j]
      f.position.set(d.u, surface(d.u, d.v) + .02 + j * .004, d.v)
      f.scale.set(len * (j ? .81 : 1.27), len * (j ? .27 + .24 * sin(pitchView()) : .64 + .23 * sin(pitchView())), 1);
      f.rotation.order = 'YXZ';
      f.rotation.y = yaw + sin(pitchView()) * (d.angle - PI * .5)
      f.material.opacity = clamp((j ? .65 : .84) - d.lift * 1.39, 0, 1)
    }
  }
  const t = (time - visitorTime) / .61
  flyer.visible = t >= 0 && t < 1
  if (flyer.visible) {
    const q = flightMap.image.getContext('2d');
    q.clearRect(0, 0, tile, tile);
    q.drawImage(output, 0, 0, tile, tile, 0, 0, tile, tile);
    flightMap.needsUpdate = true
    let a = friends[jumpFrom],
      b = friends[pet],
      k = smooth(.023, .979, t)
    stand(flyer, mix(a.u, b.u, k), mix(a.v, b.v, k), mix(a.id ? 2.31 : 2.845, b.id ? 2.31 : 2.845, k), .45 * 4 * t * (1 - t))
  }
}

// A short detour when a follower is separated by an obstacle or river.
// Search the same walkable ground the player uses. Never snap across a wall.
function detour(f, b) {
  let sx = f.u,
    sz = f.v
  const q = [
      [sx, sz, -1]
    ],
    seen = new Set([0]),
    dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1]
    ]
  for (let k = 0; k < q.length && k < 15000; k++) {
    let [x, z, parent] = q[k]
    if (dot2(x - b.u, z - b.v) < 1.74) {
      let route = []
      for (let a = k; a > 0; a = q[a][2]) route.push(q[a])
      return route
    }
    for (let [dx, dz] of dirs) {
      let u = x + dx * .5,
        v = z + dz * .5,
        i = Math.round((u - sx) * 2) * 256 + Math.round((v - sz) * 2)
      if (seen.has(i) || !clearPath(u, v, .945)) continue
      if (!clearPath((u + x) * .5, (v + z) * .5, .945)) continue
      seen.add(i);
      q.push([u, v, k])
    }
  }
  return []
}

function regroup(f, b, dt, gap) {
  if (gap < 3.42) {
    f.delay = 0;
    f.route = null;
    return
  }
  if (!f.route?.length) {
    if (gap < 4.9 && f.speed > .4) f.delay = 0
    else f.delay = (f.delay || 0) + dt
    if (f.delay > .67) {
      f.route = detour(f, b);
      f.delay = 0
    }
  }
  if (f.route?.length) {
    const [x, z] = f.route.at(-1), n = dot2(x - f.u, z - f.v)
    if (n < .12) {
      f.route.pop();
      return
    }
    const d = min(dt * 10.81 / n, 1)
    slideTo(f, mix(f.u, x, d), mix(f.v, z, d))
  }
}


// Screen-space controls and greeting clicks must agree with the camera depth buffer.
const sight = new T.Raycaster()
function coveredView(point, ignore) {
  const eye = cam.position
  const toward = point.clone().sub(eye)
  const distance = toward.length()
  if (!distance) return false
  sight.set(eye, toward.normalize())
  sight.far = distance - .03
  for (const o of walls) {
    if (o.kind !== 'house') continue
    // Clip a ray segment against the walls and two sloping planes of the gable.
    const x = (eye.x - o.x) * o.c - (eye.z - o.z) * o.s
    const z = (eye.x - o.x) * o.s + (eye.z - o.z) * o.c
    const dx = toward.x * o.c - toward.z * o.s
    const dz = toward.x * o.s + toward.z * o.c
    let lo = 0, hi = sight.far
    function clip(d, v) {
      if (abs(v) < .000001) return d >= 0
      if (v > 0) hi = min(hi, d / v)
      else lo = max(lo, d / v)
      return hi > lo
    }
    if (clip(2.98 - x, dx) && clip(2.98 + x, -dx) &&
        clip(2.19 - z, dz) && clip(2.19 + z, -dz) &&
        clip(6.06 - eye.y - .704 * x, toward.y + .704 * dx) &&
        clip(6.06 - eye.y + .704 * x, toward.y - .704 * dx)) return true
  }
  for (const p of exhibits) {
    if (p !== ignore && p.p.visible && sight.intersectObject(p.art, false).length) return true
  }
  return false
}

function visibleDogAt(x, y) {
  const i = findDog(x, y)
  if (atHome || i < 0) return i
  sight.setFromCamera({x: x * 2 / innerWidth - 1, y: 1 - y * 2 / innerHeight}, cam)
  sight.far = Infinity
  const hit = sight.intersectObject(friends[i].plane, false)[0]
  if (!hit || coveredView(hit.point)) return -1
  return i
}
