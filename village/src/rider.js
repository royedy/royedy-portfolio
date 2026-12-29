// Little traveller built in the same local units as the two dogs.
let riderRoot, torso, neck, hatRig, scarfEnd, bootRig = [],
  pupilRig = []

function initRider() {
  const tan = '#ffbc86',
    coat = '#e57429',
    hair = '#583324',
    boot = '#95441f',
    rim = '#ffce57',
    gold = '#ffdc83',
    belt = '#a4532a',
    shirt = '#fc8b31',
    pants = '#345260',
    pack = '#277366',
    flap = '#58a584'
  riderRoot = group(room)
  torso = group(riderRoot)
  sphere(torso, coat, 0, .115, -.012, .146, .185, .116, 22)
  pole(torso, '#bc4421', 0, .013, .002, .149, .046, .146, 22)
  round(torso, pack, 0, .128, -.151, .251, .216, .146, .049)
  round(torso, flap, 0, .175, -.185, .254, .092, .102, .035)
  round(torso, '#e49c3a', 0, .134, -.239, .044, .065, .028, .01)
  sphere(torso, gold, 0, .132, -.253, .011)
  for (const side of [-1, 1]) {
    const x = side
    line(torso, pack, [
      [x * .093, .189, -.182],
      [x * .086, .246, .004],
      [x * .083, .182, .082],
      [x * .088, .059, .092]
    ], .016)
    line(torso, shirt, [
      [x * .109, .186, .001],
      [x * .158, .134, .078],
      [x * .132, .108, .171]
    ], .042)
    sphere(torso, '#ffe89d', x * .131, .104, .172, .041, .044, .041)
    sphere(torso, tan, x * .128, .104, .204, .04, .038, .043)
    let knee = group(riderRoot, x * .153, .006, .01);
    bootRig.push(knee)
    line(knee, pants, [
      [-x * .08, .009, .003],
      [0, 0, 0],
      [x * .041, -.038, .066],
      [x * .055, -.127, .048]
    ], .049)
    round(knee, boot, x * .059, -.156, .076, .107, .109, .144, .048)
    round(knee, '#f6b65a', x * .059, -.209, .074, .111, .022, .163, .01)
    pole(knee, '#d27738', x * .059, -.115, .047, .061, .026, .06)
  }
  sphere(torso, '#e54825', 0, .242, 0, .168, .056, .15)
  scarfEnd = group(torso, .075, .228, -.096)
  line(scarfEnd, '#e4522a', [
    [0, 0, 0],
    [.059, .014, -.082],
    [.086, .014, -.18],
    [.074, .051, -.252]
  ], .028)
  neck = group(torso, 0, .369, 0)
  sphere(neck, hair, 0, .002, -.034, .174, .171, .152, 26)
  sphere(neck, tan, 0, .005, .026, .159, .142, .15, 32)
  for (const s of [-1, 1]) {
    sphere(neck, tan, s * .154, -.003, .022, .034, .043, .032, 18)
    sphere(neck, hair, s * .135, .052, .072, .03, .063, .033)
    sphere(neck, '#f49171', s * .093, -.033, .143, .025, .011, .01)
    const eye = group(neck, s * .065, .012, .165);
    pupilRig.push(eye)
    sphere(eye, '#39261d', 0, 0, 0, .013, .019, .011)
    sphere(eye, '#fff6c7', -.002, .007, .011, .0041)
  }
  line(neck, '#a94b2d', [
    [-.027, -.039, .168],
    [0, -.052, .169],
    [.027, -.039, .168]
  ], .005)
  sphere(neck, hair, -.069, .096, .12, .076, .034, .037).rotation.z = .26
  sphere(neck, hair, .079, .096, .119, .068, .034, .04).rotation.z = -.35
  hatRig = group(neck, 0, .105, -.008);
  hatRig.rotation.x = -.059
  sphere(hatRig, '#ea9a35', 0, -.01, 0, .261, .026, .258, 36)
  sphere(hatRig, rim, 0, 0, 0, .26, .029, .258, 36)
  sphere(hatRig, rim, 0, .031, 0, .174, .124, .176, 32)
  pole(hatRig, belt, 0, .043, 0, .18, .038, .175, 40)
  pole(hatRig, gold, 0, .02, 0, .184, .014, .184, 40)
  for (let j = 0; j < 18; j++) sphere(hatRig, '#e19c39', .155 * sin(j * TAU / 18), .088, .156 * cos(j * TAU / 18), .007, .007, .007, 8)
}

function updateRider(d, on) {
  riderRoot.visible = on
  if (!on) return
  let a = d.angle,
    g = d.stride,
    t = d.phase * TAU,
    w = .101 + .071 * cos(a)
  riderRoot.rotation.y = a
  let mount = reduced ? 0 : max(0, 1 - (time - started) / .46)
  const h = .696 + .049 * cos(a) + .013 * g * cos(t * 2) + .143 * mount * mount
  riderRoot.position.set(-w * sin(a), h, -w * cos(a) + .091)
  riderRoot.scale.setScalar(d.id ? 1.102 : 1)
  torso.rotation.x = .067 + .114 * g + .018 * g * sin(2 * t)
  torso.rotation.z = -.026 * sin(t) * g
  neck.rotation.y = reduced ? 0 : .132 * sin(.94 * time)
  neck.rotation.x = .033 * g * cos(t)
  hatRig.rotation.z = .043 * sin(.657 * time)
  scarfEnd.rotation.x = .17 + .35 * g + .218 * sin(time * 7) * g
  for (let k = 0; k < 2; k++) {
    bootRig[k].rotation.x = .052 + (k ? 1 : -1) * .136 * g * cos(t)
    pupilRig[k].scale.y = !reduced && time % 4.419 < .13 ? .114 : 1
  }
}
