import * as T from './assets/three.module.min.js'
export const V = (...v) => new T.Vector3(...v)
export function texture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  return t
}
export async function atlas(name) {
  const image = new Image()
  image.src = './assets/' + name + '.webp'
  await image.decode()
  return [0, 1, 2, 3].map((i) => {
    const b = image.width / 2
    const t = texture(512, 512, (c) =>
      c.drawImage(image, (i % 2) * b + 3, Math.floor(i / 2) * b + 3, b - 6, b - 6, 0, 0, 512, 512),
    )
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 4
    return t
  })
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export const lit = (map = null, extra = {}) =>
  new T.MeshPhongMaterial({ map, vertexColors: true, shininess: 21, specular: 0x202323, ...extra })
export const neon = (map = null, extra = {}) => new T.MeshBasicMaterial({ map, vertexColors: true, ...extra })
// Combine static primitives per material, including their local transforms and UV scales.
export class Batch {
  data = new Map()
  add(mat, color, geo, x, y, z, rx = 0, ry = 0, rz = 0, scale = 0) {
    if (!this.data.has(mat)) this.data.set(mat, { position: [], normal: [], uv: [], color: [], indices: [] })
    const a = this.data.get(mat),
      c = new T.Color(color),
      offset = a.position.length / 3
    const { position: p, normal: n, uv } = geo.attributes
    if (scale)
      for (let i = 0; i < p.count; i++) {
        const nx = Math.abs(n.getX(i)),
          ny = Math.abs(n.getY(i))
        uv.setXY(
          i,
          (nx > 0.7 ? p.getZ(i) : p.getX(i)) / scale + 0.5,
          (ny > 0.7 ? p.getZ(i) : p.getY(i)) / scale + 0.5,
        )
      }
    geo.rotateX(rx)
    geo.rotateY(ry)
    geo.rotateZ(rz)
    geo.translate(x, y, z)
    for (let i = 0; i < p.count; i++) a.color.push(c.r, c.g, c.b)
    for (const key of ['position', 'normal', 'uv']) for (const v of geo.attributes[key].array) a[key].push(v)
    for (const v of geo.index.array) a.indices.push(v + offset)
    geo.dispose()
  }
  box(m, c, x, y, z, w, h, d, ry = 0, scale = 0, rz = 0, rx = 0) {
    this.add(m, c, new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz, scale)
  }
  cyl(m, c, x, y, z, r, h, rx = 0, rz = 0, n = 14) {
    this.add(m, c, new T.CylinderGeometry(r, r, h, n), x, y, z, rx, 0, rz)
  }
  ball(m, c, x, y, z, w, h, d, n = 10) {
    this.add(m, c, new T.SphereGeometry(1, n, 7).scale(w, h, d), x, y, z)
  }
  build(parent) {
    for (const [mat, a] of this.data) {
      const geo = new T.BufferGeometry()
      for (const k of ['position', 'normal', 'uv', 'color'])
        geo.setAttribute(k, new T.Float32BufferAttribute(a[k], k === 'uv' ? 2 : 3))
      geo.setIndex(a.indices)
      mesh(parent, geo, mat)
    }
    this.data.clear()
  }
}
export function gradient() {
  return texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [p, o] of [
      [0, 1],
      [0.13, 0.7],
      [0.36, 0.25],
      [1, 0],
    ])
      g.addColorStop(p, 'rgba(255,255,255,' + o + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
