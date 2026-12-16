// Below the parcel office. The scenery, physics and hunter routes share the same openings.
export const subNames = ['Darkroom', 'Cloakroom', 'Platform Zero']
export const subIndex = (p) => (p.z <= 21 || p.x >= -7 ? -1 : p.x > -13 ? 0 : p.x > -20.5 ? 1 : 2)
export const subDoors = [
  [-7.17, 27.25, Math.PI / 2, 'DARKROOM  /  00', 'MEDICAL RECORDS'],
  [-13, 24.8, Math.PI / 2, 'CLOAKROOM', 'DARKROOM'],
  [-14.5, 21.12, 0, 'LOST PROPERTY', 'CLOAKROOM  /  00'],
  [-20.5, 29.15, Math.PI / 2, 'PLATFORM  00', 'CLOAKROOM'],
]
export const subWalls = [
  [-16.35, 21.12, 1.3, 0.26, 5],
  [-10.15, 21.12, 6.3, 0.26, 5],
  ...subDoors
    .filter(([, , rot]) => rot)
    .flatMap(([x, z]) => [
      [x, (21 + z - 1.2) / 2, 0.34, z - 22.2, 5],
      [x, (33 + z + 1.2) / 2, 0.34, 31.8 - z, 5],
    ]),
]
export const carPanels = [
  [22.04, 1.58],
  [26.56, 3.43],
  [31.61, 2.78],
]
export const subProps = [
  [-10, 32.17, 4.8, 1.57, 1.04],
  [-10.05, 21.89, 4.8, 1.18, 1.18],
  [-16.83, 32.4, 6.54, 1.2, 2.82],
  [-19.88, 24.58, 0.92, 6.4, 2.64],
  [-16.96, 26.93, 2.93, 0.69, 0.58],
  [-21.08, 24.23, 0.84, 4.97, 1.17],
  ...carPanels.map(([z, d]) => [-26.19, z, 0.24, d, 3.35]),
  [-28.61, 27.08, 0.78, 11.84, 1.34],
]
export const subIncidents = [
  { x: -10, z: 31.57, hit: 0.84, sound: 'shutter' },
  { x: -16.83, z: 31.88, hit: 0.59, sound: 'locker' },
  { x: -26.23, z: 29.19, hit: 0.97, sound: 'lastTrain' },
]
export const passes = [
  { x: -10.86, z: 29.98 },
  { x: -17.52, z: 30.29 },
  { x: -27.36, z: 25.66 },
]
export const subArrivals = [
  [-8.1, 23.61],
  [-11.94, 30.59],
  [-18.6, 22.42],
  [-14.11, 30.94],
  [-22.49, 22.46],
  [-27.38, 31.49],
]
