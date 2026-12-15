export const clinicNames = ['Medical Records', 'Theatre 9', 'Hydrotherapy']
export const clinicIndex = (p) => (p.z <= 21 ? -1 : p.x < 2 ? 0 : p.x < 11 ? 1 : 2)
export const entryWalls = [
  [-4.34, 21.16, 5.32, 0.32, 5],
  [9.06, 21.16, 15.76, 0.32, 5],
  [19.86, 21.16, 0.28, 0.32, 5],
]
export const partitions = [
  [2, 24.35, 0.34, 6.7, 5],
  [2, 31.65, 0.34, 2.7, 5],
  [11, 22.275, 0.34, 2.55, 5],
  [11, 29.575, 0.34, 6.85, 5],
]
export const shelves = [
  [-3.78, 25.36],
  [-3.78, 29.2],
  [-3.78, 32.48],
]
export const baths = [
  [14, 28.5],
  [17.7, 28.5],
]
export const equipment = [
  ...shelves.map(([x, z]) => [x, z, 3.43, 0.8, 2.98]),
  [-0.5, 30.68, 2.14, 0.82, 1.21],
  [6.64, 28.7, 2.34, 0.94, 1.04],
  [6.6, 32.49, 5, 0.9, 1.12],
  ...baths.map(([x, z]) => [x, z, 1.86, 3.5, 1.05]),
]
export const incidents = [
  { x: -0.5, z: 30.68, hit: 0.75, sound: 'scatter' },
  { x: 6.64, z: 28.7, hit: 1.06, sound: 'revive' },
  { x: 17.7, z: 28.17, hit: 0.61, sound: 'surface' },
]
export const files = [
  { x: -2.12, z: 28.23 },
  { x: 5.52, z: 31.46 },
  { x: 13.15, z: 26.18 },
]
