// The two exits lead to Postmortem and Lost Property. Both stay open.
export const wingNames = ['Laundry', 'Isolation', 'Dispatch']
export const wingIndex = (p) => (p.x < -17 ? (p.z < 0 ? 0 : p.z < 10 ? 1 : 2) : -1)
export const separators = [
  [-17, -6.45, 0.34, 7.1, 5],
  [-17, 5, 0.34, 10.72, 5],
  [-17, 16.89, 0.34, 8.22, 5],
  [-25.4, 0, 7.2, 0.34, 5],
  [-18.1, 0, 2.2, 0.34, 5],
  [-26.925, 10, 4.15, 0.34, 5],
  [-19.625, 10, 5.25, 0.34, 5],
]
export const entrances = [
  [-17, -1.63, Math.PI / 2, 'LAUNDRY', 'POSTMORTEM'],
  [-17, 11.57, Math.PI / 2, 'DISPATCH', 'LOST PROPERTY'],
  [-20.5, 0, 0, 'LAUNDRY', 'ISOLATION'],
  [-23.55, 10, 0, 'ISOLATION', 'DISPATCH'],
]
export const circuits = [
  { x: -28.69, z: -3.6, angle: Math.PI / 2 },
  { x: -24.18, z: 0.38, angle: 0 },
  { x: -19.32, z: 20.71, angle: Math.PI },
]
export const fixtures = [
  [-23.85, -9.1, 7.25, 1.8, 2.6],
  [-25.91, -4.39, 1.65, 1.13, 1.05],
  [-21.08, -5.17, 2.26, 1.02, 1.12],
  [-27.46, 5, 3.08, 9.8, 4.95],
  [-20.5, 4.92, 1.09, 1.21, 1.39],
  [-24.2, 20.56, 6.8, 0.88, 3.62],
  [-24.54, 15.68, 3.12, 1.36, 1.2],
  [-24.52, 17.11, 0.78, 0.77, 1.32],
  [-18.91, 15.87, 0.97, 3.15, 2.95],
]
export const thresholds = [
  { x: -23.85, z: -8.16, hit: 0.73, sound: 'drum' },
  { x: -26, z: 5, hit: 0.81, sound: 'rattleBars' },
  { x: -24.52, z: 17.11, hit: 1.03, sound: 'deadAir' },
]
export const arrivals = [
  [-26.8, -7.01],
  [-18.45, -8.74],
  [-24.65, 2.32],
  [-18.6, 8.7],
  [-27.83, 18.77],
  [-20.16, 14.05],
]
