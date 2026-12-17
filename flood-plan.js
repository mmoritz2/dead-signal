// The intake occupies the blind corner beyond the autopsy tables and washers.
// All doorway positions are shared by collision, wayfinding and the scenery.
export const floodNames = ['Decon', 'Pump Hall', 'Intake']
export const floodIndex = ({ x, z }) => (x >= -7.2 || z >= -10 ? -1 : x > -15.8 ? 0 : x > -22 ? 1 : 2)
export const floodDoors = [
  [-14, -10.12, 0, 'DECON  /  PUMPS', 'POSTMORTEM'],
  [-18.64, -10.12, 0, 'PUMP HALL', 'LAUNDRY'],
  [-15.8, -14.38, Math.PI / 2, 'PUMP HALL', 'DECON'],
  [-22, -12.62, Math.PI / 2, 'INTAKE', 'PUMP HALL'],
]
export const floodWalls = [
  [-24.4, -10.12, 9.2, 0.24, 5],
  [-16.32, -10.12, 2.32, 0.24, 5],
  [-10, -10.12, 5.68, 0.24, 5],
  ...floodDoors.slice(2).flatMap(([x, z]) => [
    [x, (z - 19.16) / 2, 0.31, z + 16.84, 5],
    [x, (z - 8.84) / 2, 0.31, -11.16 - z, 5],
  ]),
]
export const equipment = [
  [-11.42, -17.27, 4.93, 1.46, 2.64],
  [-8.01, -12.41, 1.14, 3.92, 1.09],
  [-20.87, -16.34, 1.57, 2.8, 2.9],
  [-16.82, -16.74, 1.36, 1.91, 1.53],
  [-25.56, -17.46, 5.04, 1.09, 3.61],
  [-27.75, -10.76, 2.1, 1.22, 1.06],
]
export const valves = [
  { x: -8.69, z: -12.6 },
  { x: -20.87, z: -14.75 },
  { x: -27.61, z: -16.69 },
]
export const floodIncidents = [
  { x: -11.42, z: -16.39, hit: 0.81, sound: 'ripCurtain', follow: 0.29, release: 'clothRush' },
  { x: -18.68, z: -15.29, hit: 0.63, sound: 'grateDrop', follow: 0.426, release: 'splashDown' },
  { x: -25.46, z: -16.55, hit: 0.91, sound: 'floodgate', follow: 0.61, release: 'undertowRush' },
]
export const floodSpawns = [
  [-14.53, -16.66],
  [-9.68, -11.14],
  [-16.77, -11.46],
  [-19.23, -16.68],
  [-23.34, -15.46],
  [-28.17, -13.47],
]
