import * as T from './assets/three.module.min.js'
import { mesh, texture, V } from './geometry.js'
import { tickets } from './survival.js'

function stamp(c, id) {
  c.save()
  c.translate(92, 155)
  c.strokeStyle = c.fillStyle = '#132021'
  c.lineWidth = 9
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const ring = (r, start = 0, end = 2 * Math.PI) => {
    c.beginPath()
    c.arc(0, 0, r, start, end)
    c.stroke()
  }
  const line = (...p) => {
    c.beginPath()
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
    c.stroke()
  }
  ring(59)
  if (id === 'deadeye') {
    ring(28)
    ring(6)
    for (let j = 0; j < 4; j++) {
      line(41, 0, 24, 0)
      c.rotate(Math.PI / 2)
    }
  } else if (id === 'rebound') {
    line(-33, 31, 0, -29, 31, 23)
    line(2, 16, 31, 23, 34, -5)
    line(-31, -32, 28, -32)
  } else if (id === 'aftershock') {
    ring(7)
    for (let i = 0; i < 2; i++) {
      for (const r of [24, 41]) ring(r, -0.77, 0.77)
      c.rotate(Math.PI)
    }
  } else if (id === 'medic') {
    c.fillRect(-13, -37, 26, 74)
    c.fillRect(-37, -13, 74, 26)
  } else if (id === 'payday') {
    for (let i = -1; i <= 1; i++) line(-20 - i * 6, i * 22, 20 - i * 6, i * 22)
  } else {
    c.beginPath()
    for (const [x, y] of [
      [9, -46],
      [-34, 8],
      [-6, 8],
      [-14, 46],
      [33, -11],
      [7, -11],
    ])
      c.lineTo(x, y)
    c.fill()
  }
  c.restore()
}

function card(c, id, index, xr, round) {
  const perk = tickets[id],
    ink = '#102122',
    paper = index ? '#a9e3d8' : '#ffcc76'
  c.save()
  c.translate(12 + 738 * index, 80)
  c.fillStyle = paper
  c.fillRect(0, 0, 714, 252)
  c.fillStyle = ink
  c.font = 'bold 26px monospace'
  c.fillText('ASHFORD  /  ' + String(round).padStart(2, '0'), 26, 40)
  c.textAlign = 'right'
  c.fillRect(287, 0, 345, 57)
  c.fillStyle = '#ffffff'
  c.font = 'bold 30px Inter, sans-serif'
  c.fillText(xr ? (index ? 'RIGHT TRIGGER' : 'LEFT TRIGGER') : 'PRESS   [ ' + (index + 1) + ' ]', 607, 40)
  c.textAlign = 'left'
  c.fillStyle = ink
  c.fillRect(22, 55, 610, 3)
  c.font = '70px Anton, sans-serif'
  c.fillText(perk.name.toUpperCase(), 178, 147, 446)
  c.font = 'bold 36px Inter, sans-serif'
  c.fillText(perk.detail, 178, 209, 439)
  stamp(c, id)
  for (let i = 0; i < 15; i++) c.fillRect(646, i * 18, 3, 9)
  for (let i = 0; i < 33; i++) c.fillRect(661, 28 + 6 * i, i % 5 === 0 ? 39 : 33, ((i * 13) % 4) + 1)
  // The punched semicircles cut through to the scene.
  c.globalCompositeOperation = 'destination-out'
  for (const [x, y] of [
    [0, 126],
    [714, 126],
    [648, 0],
    [648, 252],
  ]) {
    c.beginPath()
    c.arc(x, y, 15, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}

// The same artwork serves the desktop buttons and the stereo panel. It only
// updates on a new offer or on a whole-second change in the countdown.
export function ticketPanel(scene, hud, pick) {
  const w = 1476,
    h = 360
  const map = texture(w, h, () => {})
  const canvas = map.image,
    ctx = canvas.getContext('2d')
  const holder = document.createElement('div')
  holder.id = 'tickets'
  holder.hidden = true
  hud.append(holder)
  holder.append(canvas)
  const buttons = [0, 1].map((i) => {
    const b = document.createElement('button')
    b.onclick = () => pick(i)
    holder.append(b)
    return b
  })
  const face = mesh(
    scene,
    new T.PlaneGeometry(2.13, (2.13 * h) / w),
    new T.MeshBasicMaterial({ map, depthTest: false, depthWrite: false, transparent: true }),
  )
  face.renderOrder = 11
  face.visible = false
  const up = V()
  let last = ''
  return (s, xr, cam, eye, forward, visible) => {
    face.visible = visible && xr
    holder.hidden = !visible || xr
    if (!visible) return
    if (xr) {
      cam.getWorldQuaternion(face.quaternion)
      up.set(0, 1, 0).applyQuaternion(face.quaternion)
      face.position.copy(eye).addScaledVector(forward, 1.55).addScaledVector(up, 0.407)
    }
    const sec = Math.ceil(s.rest),
      key = [xr, s.round, ...s.choice, sec].join('/')
    if (key === last) return
    last = key
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#061110ed'
    ctx.fillRect(12, 0, 1452, 80)
    ctx.fillStyle = '#f5f6ee'
    ctx.textAlign = 'center'
    ctx.font = 'bold 34px Inter, sans-serif'
    ctx.fillText(
      'PICK A PERK FOR THIS RUN     /     ' + tickets[s.choice[0]].name.toUpperCase() + ' IN ' + sec + 's',
      w / 2,
      53,
      w - 80,
    )
    ctx.textAlign = 'left'
    s.choice.forEach((id, i) => {
      card(ctx, id, i, xr, s.round)
      buttons[i].ariaLabel = tickets[id].name + ' • ' + tickets[id].detail
    })
    map.needsUpdate = true
  }
}
