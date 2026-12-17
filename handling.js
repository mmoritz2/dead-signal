import * as T from './assets/three.module.min.js'
import { V, group, Batch, lit, neon } from './geometry.js'
import { glove } from './gloves.js'
import { braceZ, magazine, magPose } from './arsenal.js'
import { seatMagazine, takeMagazine, boxes, releasePrize } from './survival.js'

function buzz(hand, amount, time = 55) {
  hand?.source.gamepad?.hapticActuators?.[0]?.pulse(amount, time)
}
const tracked = (h) => (h?.grip?.visible ? h.grip : h?.hand)
const aimAxis = V(0, 0, -1)
export function handling(scene, device, alloy) {
  const xr = group(scene),
    left = glove(xr, alloy, true)
  const spare = magazine(xr, alloy),
    flying = magazine(xr, alloy)
  const { installed } = device
  const holder = group(xr),
    b = new Batch(),
    canvas = lit(alloy[2]),
    binding = lit(alloy[3])
  b.box(canvas, 0x84765a, 0, -0.055, 0, 0.082, 0.088, 0.084)
  for (const side of [-1, 1]) b.box(binding, 0x9a7752, side * 0.028, -0.054, 0, 0.012, 0.095, 0.089)
  b.box(binding, 0xcfb987, 0, -0.019, 0, 0.085, 0.014, 0.091)
  b.build(holder)
  // A small dashed UI target appears only while a magazine is in reach.
  const marker = group(device.root),
    outline = neon()
  for (const x of [-0.036, 0.036])
    for (const z of [-0.055, 0.055]) {
      for (let i = -2; i <= 2; i++) b.box(outline, 0xffffff, x, i * 0.046, z, 0.003, 0.025, 0.003)
      b.box(outline, 0xffffff, x, -0.116, z * 0.8, 0.003, 0.003, 0.025)
      b.box(outline, 0xffffff, x * 0.7, -0.116, z, 0.023, 0.003, 0.003)
    }
  b.build(marker)
  const pose = V(),
    localPull = V(),
    inverse = new T.Quaternion()
  const lp = V(),
    rp = V(),
    anchor = V(),
    belt = V(),
    port = V(),
    delta = V(),
    flat = V(0, 0, -1)
  const basis = new T.Quaternion(),
    rotation = new T.Quaternion(),
    adjust = new T.Quaternion()
  const handQ = new T.Quaternion(),
    grabQ = new T.Quaternion(),
    snapQ = new T.Quaternion()
  const start = V(),
    pickup = V(),
    velocity = V(),
    offset = V(),
    world = V(),
    reach = V()
  const braceTurn = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -0.62)
  const releaseQ = new T.Quaternion(),
    releasePos = V()
  let releasing = 0
  const free = left.root
  let stowed = false
  const gripPose = V(),
    approach = V(),
    handRotation = new T.Quaternion()
  // This target is shared with the actual rendered prize. A remote squeeze never
  // claims it. Both controllers use gripSpace rather than the pointing ray.
  function updateOffer(s, hands, eye, dt) {
    stowed = false
    const r = s.roll
    if (r?.phase === 'held') {
      const hand = hands[r.side],
        joint = tracked(hand)
      if (!joint?.visible || !hand.squeeze) {
        releasePrize(s)
      } else {
        joint.getWorldPosition(gripPose)
        joint.getWorldQuaternion(handRotation)
        r.offer.copy(gripPose)
        r.pose.copy(handRotation)
      }
    }
    if (r?.phase === 'ready') {
      const [x, z] = boxes[r.key]
      const d = Math.hypot(x - eye.x, z - eye.z) || 1
      const span = Math.min(0.51, d * 0.64)
      approach.set(
        eye.x + ((x - eye.x) * span) / d,
        Math.max(0.46, eye.y - 0.235) + 0.015 * Math.sin(3 * s.time),
        eye.z + ((z - eye.z) * span) / d,
      )
      if (!r.offer) {
        r.offer = V(x, 1.53, z + 0.18)
        r.pose = new T.Quaternion()
        r.near = { left: false, right: false }
      }
      // Close to the lid this is a short lift. At spawn the prize travels
      // across the gap, leaving it reachable without room-scale walking.
      const rise = T.MathUtils.smoothstep(r.age, 0.42, 1.28)
      r.offer.set(x, 1.53, z + 0.18).lerp(approach, rise)
      r.offer.y += 0.15 * Math.sin(rise * Math.PI)
      for (const side of ['left', 'right']) {
        const joint = tracked(hands[side])
        const old = r.near[side]
        r.near[side] =
          !!joint?.visible && joint.getWorldPosition(gripPose).distanceTo(r.offer) < (old ? 0.195 : 0.16)
        if (!old && r.near[side]) buzz(hands[side], 0.19, 30)
      }
    }
    stowed = !!((r?.phase === 'ready' && r.near?.right) || r?.side === 'right')
  }
  let mode = 'free',
    lastGun,
    contents = 0,
    nearMag = false,
    blend = 0,
    locked = false,
    drop = 0,
    latch = 0,
    age = 0,
    available = false,
    canHold = false,
    atBelt = false,
    seenBrace = false,
    lastTime = 0
  function reset(s) {
    stowed = false
    mode = 'free'
    lastGun = s.gun
    pose.copy(magPose(s.gun))
    drop = latch = blend = age = lastTime = 0
    locked = seenBrace = false
    releasing = 0
    available = atBelt = canHold = false
    xr.visible = s.manualMagazines
    marker.visible = false
    flying.visible = false
    installed.visible = true
    free.visible = false
    device.right.animate(1, 1, 0.45, 1)
  }
  function dropMagazine(position, quat) {
    flying.position.copy(position)
    flying.quaternion.copy(quat)
    velocity.set(-0.24, -0.38, -0.15).applyQuaternion(quat)
    drop = 1.14
  }
  function cancel() {
    mode = 'free'
    locked = true
    latch = blend = releasing = 0
  }
  function aim(hands, origin, ray) {
    const r = hands.right?.hand
    if (!r?.visible) return
    r.getWorldQuaternion(basis)
    tracked(hands.right).getWorldPosition(rp)
    rotation.copy(basis)
    const l = tracked(hands.left)
    if (blend > 0) {
      // On release, ease out from the last held direction. A hand reaching
      // for a magazine should no longer pull the prop along with it.
      if (mode === 'braced' && hands.left?.squeeze && l?.visible) {
        l.getWorldPosition(lp)
        delta.subVectors(lp, rp)
        if (delta.lengthSq() >= 0.064 ** 2 && delta.lengthSq() <= 0.47 ** 2) {
          adjust.setFromUnitVectors(ray, delta.normalize()).multiply(basis)
        }
      }
      rotation.slerp(adjust, blend)
      ray.copy(aimAxis).applyQuaternion(rotation)
    }
    // The group origin is the sight reference. The glove itself tracks gripSpace.
    origin
      .set(0, 0.119 * 0.66 + 0.063, -0.061 * 0.66)
      .applyQuaternion(rotation)
      .add(rp)
  }
  function measure(s, hands, eye, forward) {
    const l = tracked(hands.left),
      r = tracked(hands.right)
    available = !!(l?.visible && r?.visible && hands.right?.hand.visible)
    if (!available) return
    l.getWorldPosition(lp)
    r.getWorldPosition(rp)
    // Anchor the spare below and to the left of the viewer, including seated play.
    if (Math.hypot(forward.x, forward.z) > 0.25) flat.set(forward.x, 0, forward.z).normalize()
    belt.copy(eye).addScaledVector(flat, 0.255)
    belt.x += flat.z * 0.235
    belt.z -= flat.x * 0.235
    belt.y = Math.max(0.16, eye.y - 0.425)
    anchor
      .set(0, 0.005 * 0.66, 0.66 * (braceZ(s.gun) - 0.061))
      .applyQuaternion(rotation)
      .add(rp)
    port
      .copy(pose)
      .sub(world.set(0, -0.119, 0.061))
      .multiplyScalar(0.66)
      .applyQuaternion(rotation)
      .add(rp)
    localPull.subVectors(lp, port).applyQuaternion(inverse.copy(rotation).invert())
    nearMag =
      s.magazine &&
      lp.distanceTo(port) < 0.112 &&
      lp.distanceTo(anchor) > 0.066 &&
      !s.reload &&
      !s.effects.surge
    atBelt =
      lp.distanceTo(belt) < 0.205 && lp.y < eye.y - 0.205 && !s.magazine && !s.reload && !s.effects.surge
    const ahead = delta.subVectors(lp, rp).dot(world.copy(aimAxis).applyQuaternion(basis))
    canHold = lp.distanceTo(anchor) < 0.18 && ahead > 0.085 && rp.distanceTo(lp) > 0.115
  }
  function update(s, hands, eye, forward, dt) {
    if (!s.manualMagazines) return
    const playing = s.mode === 'playing'
    const down = !!hands.left?.squeeze
    measure(s, hands, eye, forward)
    if (playing) updateOffer(s, hands, eye, dt)
    if (s.roll?.phase === 'held' || s.roll?.side) {
      cancel()
      return
    }
    if (!playing || !available || lastGun !== s.gun) {
      cancel()
      pose.copy(magPose(s.gun))
      lastGun = s.gun
      return
    }
    if (!down) locked = false
    if (
      (s.reload || s.effects.surge || (s.magazine && mode !== 'removing')) &&
      ['carrying', 'seating', 'removing'].includes(mode)
    )
      cancel()
    if (mode === 'free' && down && !locked && !s.roll?.near?.left) {
      if (atBelt && (!canHold || lp.distanceTo(belt) < lp.distanceTo(anchor))) {
        mode = 'carrying'
        contents = s.capacity
        age = 0
        pickup.copy(lp).sub(belt)
        s.emit('magazine')
        buzz(hands.left, 0.35)
      } else if (nearMag && (!canHold || lp.distanceTo(port) < lp.distanceTo(anchor))) {
        mode = 'removing'
        pickup.copy(localPull)
        buzz(hands.left, 0.22)
      } else if (canHold) {
        mode = 'braced'
        seenBrace = true
        adjust.copy(basis)
        s.emit('grasp')
        buzz(hands.left, 0.22)
      }
    }
    if (mode === 'braced' && (!down || lp.distanceTo(rp) > 0.47 || lp.distanceTo(rp) < 0.064)) {
      releaseQ.copy(free.quaternion)
      releasePos.copy(free.position)
      releasing = 0.115
      mode = 'free'
      locked = down
    }
    if (mode !== 'free') releasing = 0
    if (mode === 'removing') {
      // Compare relative poses so walking or snap turning cannot detach a magazine.
      if (!down) mode = 'free'
      else if (localPull.distanceTo(pickup) > 0.082 && lp.distanceTo(port) > 0.095) {
        contents = takeMagazine(s)
        if (contents === null) cancel()
        else {
          mode = 'carrying'
          age = 0
          pickup.copy(lp).sub(belt)
          buzz(hands.left, 0.34)
          buzz(hands.right, 0.21)
        }
      }
    }
    if (mode === 'carrying') {
      age += dt
      if (!down) {
        dropMagazine(lp, free.quaternion)
        mode = 'free'
      } else if (
        contents > 0 &&
        lp.distanceTo(port) < 0.123 &&
        age > 0.09 &&
        reach.subVectors(lp, belt).distanceTo(pickup) > 0.085
      ) {
        mode = 'seating'
        latch = 0
        start.copy(lp)
        snapQ.copy(free.quaternion)
        buzz(hands.left, 0.24)
      }
    }
    if (mode === 'seating') {
      latch += dt
      if (latch >= 0.175) {
        if (seatMagazine(s, contents)) {
          buzz(hands.left, 0.44, 72)
          buzz(hands.right, 0.36, 80)
        }
        mode = 'free'
        locked = down
      }
    }
    blend = T.MathUtils.damp(blend, mode === 'braced' ? 1 : 0, 26, dt)
    if (blend < 0.001) blend = 0
    if (drop > 0) {
      drop = Math.max(0, drop - dt)
      if (flying.position.y > 0.035) {
        velocity.y -= dt * 9.3
        flying.position.addScaledVector(velocity, dt)
        flying.rotateZ(dt * 7)
        flying.rotateX(dt * 3.5)
        if (flying.position.y <= 0.035) {
          flying.position.y = 0.03
          flying.rotation.set(0, 0.44, Math.PI / 2)
          s.emit('clatter', flying.position)
        }
      }
      flying.scale.setScalar(Math.min(1, drop * 6))
    }
  }
  function draw(s, hands, trigger, eye, forward) {
    device.right.sleeve(eye, forward)
    device.right.root.localToWorld(alloy.palms[0].set(0.012, 0, 0.013))
    alloy.palms[1].setScalar(100)
    const dt = Math.min(0.09, Math.max(0, s.time - lastTime))
    lastTime = s.time
    const press = hands.right?.source.gamepad?.buttons[0]?.value || 0
    const gripping = s.roll?.phase === 'held'
    device.stow(stowed)
    if (stowed) device.right.animate(dt, gripping ? 1 : 0.12, gripping ? 0.93 : 0.12, gripping ? 1 : 0)
    else device.right.animate(dt, 1, 0.48 + 0.52 * Math.max(press, trigger ? 1 : 0), 1)
    if (!s.manualMagazines) return
    const l = tracked(hands.left)
    const carrying = mode === 'carrying' || mode === 'seating'
    const show = s.mode === 'playing' && !!l?.visible
    free.visible = show
    flying.visible = drop > 0
    holder.visible =
      show && available && !gripping && !stowed && !s.magazine && !s.reload && !s.effects.surge && !carrying
    spare.visible = carrying || holder.visible
    marker.visible =
      show &&
      ((mode === 'carrying' && contents > 0) ||
        (mode === 'free' && !s.ammo && s.magazine) ||
        mode === 'removing')
    marker.position.copy(pose)
    outline.color.setHex(mode === 'removing' || nearMag ? 0xffcf73 : 0xdbcda5)
    if (!show) return
    holder.position.copy(belt)
    holder.rotation.y = Math.atan2(-flat.x, -flat.z)
    holder.rotation.x = -0.14
    holder.rotation.order = 'YXZ'
    l.getWorldPosition(lp)
    l.getWorldQuaternion(handQ)
    free.position.copy(lp)
    free.quaternion.copy(handQ)
    // Keep the palm planted on the model as the weight of the pose blends in.
    offset.set(0, -0.114, braceZ(s.gun))
    device.root.localToWorld(offset)
    free.position.lerp(offset, blend)
    device.root.getWorldQuaternion(grabQ)
    free.quaternion.slerp(grabQ.multiply(braceTurn), blend)
    if (releasing > 0) {
      releasing = Math.max(0, releasing - dt)
      const u = T.MathUtils.smoothstep(releasing, 0, 0.115)
      free.position.lerpVectors(lp, releasePos, u)
      free.quaternion.slerpQuaternions(handQ, releaseQ, u)
    }
    const grip = hands.left.source.gamepad?.buttons[1]?.value || 0
    const pull = hands.left.source.gamepad?.buttons[0]?.value || 0
    const curl =
      (gripping && s.roll.side === 'left') || carrying || mode === 'removing'
        ? 0.95
        : Math.max(blend, grip * 0.88)
    const ambush = s.roomShock?.index >= 12 ? s.roomShock : null
    const impact = ambush
      ? ambush.age - ambush.hit - ambush.follow - 0.079
      : s.fright?.burst && s.fright.kind >= 10
        ? s.fright.charge - 0.414
        : 10
    const flinch = mode === 'free' && !gripping && !curl ? Math.exp(-(impact ** 2) * 71) : 0
    left.animate(
      dt,
      curl,
      Math.max(curl, pull),
      hands.left.source.gamepad?.buttons[4]?.touched ? 1 : 0,
      flinch,
    )
    spare.position.copy(carrying ? lp : belt)
    spare.quaternion.copy(carrying ? handQ : holder.quaternion)
    if (mode === 'removing') {
      const u = Math.min(1, localPull.distanceTo(pickup) / 0.09)
      installed.position.y -= 0.071 * u
      installed.getWorldPosition(world)
      free.position.lerp(world, 1 - u)
      installed.getWorldQuaternion(grabQ)
      free.quaternion.slerp(grabQ, 1 - u)
    }
    if (mode === 'seating') {
      const u = T.MathUtils.smoothstep(latch, 0, 0.175)
      installed.getWorldPosition(port)
      installed.getWorldQuaternion(grabQ)
      spare.position.lerpVectors(start, port, u)
      spare.quaternion.slerpQuaternions(snapQ, grabQ, u)
      free.position.copy(spare.position)
      free.quaternion.copy(spare.quaternion)
    }
    left.sleeve(eye, forward)
    left.root.localToWorld(alloy.palms[1].set(-0.012, 0, 0.013))
    left.vitals(s)
  }
  function hint(s) {
    if (s.reload || s.effects.surge) return ''
    if (!available) return s.ammo ? '' : 'A • Assisted reload'
    if (mode === 'braced' && !s.ammo) return 'Release left grip to reload'
    if (mode === 'removing') return 'Pull the magazine away'
    if (mode === 'carrying')
      return contents ? 'Bring magazine to dashed marker' : 'Release grip to drop empty mag'
    if (mode === 'seating') return 'Magazine locked'
    if (!s.magazine) return 'Left grip at hip   /   A • Assist'
    if (!s.ammo) return 'Left grip • Pull mag   /   A • Assist'
    if (nearMag && mode === 'free' && !canHold) return 'Left grip • Remove magazine'
    if (!seenBrace && mode === 'free' && (canHold || s.time < 5))
      return 'Hold left grip near the front • B to pause'
    return ''
  }
  return {
    reset,
    cancel,
    aim,
    rotation,
    update,
    draw,
    hint,
    get stowed() {
      return stowed
    },
    get mode() {
      return mode
    },
    get blend() {
      return blend
    },
    status: () => ({
      mode,
      blend,
      available,
      atBelt,
      canHold,
      nearMag,
      stowed,
      carriedAmmo: mode === 'carrying' ? contents : null,
      installed: installed.visible,
      belt,
      port,
      anchor,
      left: lp,
      right: rp,
      leftCurl: left.curls[0],
      rightCurl: device.right.curls[0],
    }),
  }
}
