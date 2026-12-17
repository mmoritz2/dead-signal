const icons = {
  play: '<path fill="currentColor" stroke="none" d="M5 3Q5 1 7 2L22 11Q24 12 22 13L7 22Q5 23 5 21Z"/>',
  vr: '<path d="M2 8Q2 5 5 5H19Q22 5 22 8V16Q22 19 19 19H16L13 16H11L8 19H5Q2 19 2 16Z"/><circle cx="7.5" cy="11.5" r="2"/><circle cx="16.5" cy="11.5" r="2"/>',
  gear: '<path d="M10 2H14L15 5L17 6L20 5L22 9L20 11V13L22 15L20 19L17 18L15 19L14 22H10L9 19L7 18L4 19L2 15L4 13V11L2 9L4 5L7 6L9 5Z"/><circle cx="12" cy="12" r="3.3"/>',
  full: '<path d="M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15"/>',
  sound: '<path d="M3 9H7L12 4V20L7 15H3ZM16 9Q19 12 16 15M19 5Q25 12 19 19"/>',
  muted: '<path d="M3 9H7L12 4V20L7 15H3ZM16 9L22 15M16 15L22 9"/>',
  pin: '<path d="M12 22S4 15 4 10a8 8 0 1 1 16 0Q20 15 12 22Z"/><circle cx="12" cy="10" r="2.6"/>',
  pad: '<path d="M7 6H17Q21 6 22 16Q22 21 16 16H8Q2 21 2 16Q3 6 7 6ZM6 11H10M8 9V13M15 12H15.3M18 10H18.3"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M5 21Q5 14 12 14T19 21"/>',
  cup: '<path d="M6 3H18V8Q18 15 12 15T6 8ZM6 5H2Q2 11 6 11M18 5H22Q22 11 18 11M12 15V20M7 21H17"/>',
  next: '<path d="M9 5L16 12L9 19"/>',
  close: '<path d="M6 6L18 18M6 18L18 6"/>',
}
const svg = (n) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[n] + '</svg>'
export const $ = (id) => document.getElementById(id),
  pad = (n) => String(n).padStart(2, '0')
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = svg(el.dataset.icon)))
for (let i = 0; i < 65; i++) {
  let e = document.createElement('i')
  $('embers').append(e)
  e.style.cssText =
    'left:' +
    Math.random() * 100 +
    '%;top:' +
    Math.random() * 135 +
    '%;width:' +
    (0.5 + Math.random() * 2) +
    'px;height:2px;animation-duration:' +
    (6 + Math.random() * 9) +
    's;animation-delay:-' +
    Math.random() * 14 +
    's'
}
for (let i = 0; i < 35; i++)
  $('bars').innerHTML +=
    '<i style="height:' +
    (2 + Math.random() ** 2 * 24) +
    'px;animation-delay:-' +
    Math.random() * 3 +
    's"></i>'
const c = document.createElement('canvas')
c.width = 600
c.height = 240
const ctx = c.getContext('2d')
ctx.fillRect(0, 0, 600, 240)
ctx.globalCompositeOperation = 'destination-out'
for (let i = 0; i < 16500; i++) {
  ctx.globalAlpha = Math.random() * 0.94
  const x = Math.random() * 600,
    y = Math.random() * 240
  ctx.fillRect(x, y, Math.random() * 1.4, Math.random() * 1.9)
  if (i % 30 === 0)
    for (let j = 0; j < 25; j++)
      ctx.fillRect(x + Math.random() * 5, y + Math.random() * 3, Math.random() * 2, 1)
}
$('menu').style.setProperty('--wear', 'url(' + c.toDataURL() + ')')
export const prefs = {
  high: 0,
  best: 0,
  sound: true,
  jumps: true,
  bodycam: true,
  volume: 85,
  speed: 100,
  sensitivity: 100,
  snap: 30,
  comfort: true,
}
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem('deadSignal')))
} catch {}
export function save() {
  $('best').textContent = pad(prefs.best)
  $('high').textContent = prefs.high.toLocaleString('en-US')
  $('sound').innerHTML = svg(prefs.sound ? 'sound' : 'muted')
  $('sound').ariaLabel = prefs.sound ? 'Mute audio' : 'Enable audio'
  try {
    localStorage.setItem('deadSignal', JSON.stringify(prefs))
  } catch {}
}
save()
export function show(title, body, actions = [], close = true) {
  $('inside').innerHTML = '<h2>' + title + '</h2>' + body
  $('close').hidden = !close
  $('close').style.display = close ? '' : 'none'
  actions.forEach(([label, fn], i) => {
    const b = document.createElement('button')
    b.className = 'wide' + (i ? '' : ' primary')
    b.textContent = label
    b.onclick = () => {
      $('panel').close()
      fn()
    }
    $('inside').append(b)
  })
  $('panel').showModal()
}
$('panel').oncancel = (e) => {
  if ($('close').hidden) e.preventDefault()
}
$('close').onclick = () => $('panel').close()
const row = (a, b) => '<div class="row">' + a + '<b>' + b + '</b></div>'
$('help').onclick = () =>
  show(
    'Controls',
    '<p>Survive the infected. Spend scrap to open the north gate, restore power and call the last train after three rounds.</p><small>Desktop</small>' +
      row('Move / Look', 'WASD / Left or right drag') +
      row('Flashlight / Body camera', 'L / C') +
      row('Turn / 180°', '← → / Q') +
      row('Fire / Reload', 'Left click / R') +
      row('Shockwave / Use / Swap', 'Space / E / X') +
      row('Choose a perk', '1 / 2 or click a ticket') +
      row('Call next round early', 'Enter') +
      row('Pause / Fullscreen', 'Esc or P / F') +
      '<small>VR controllers</small>' +
      row('Move / Snap turn', 'Left / Right stick') +
      row('Aim light', 'Point left controller') +
      row('Wrist / Head / Off', 'Click right stick') +
      row('Aim & fire', 'Right trigger') +
      row('Shockwave', 'Left trigger') +
      row('Two hands', 'Hold left grip at front') +
      row('Magazine', 'Left grip to grab') +
      '<p>Grab the magazine under the game model, pull it away and release. Hold left grip at your left hip to grab a spare. Bring it to the dashed marker until it clicks. Press A for assisted reload.</p>' +
      row('Assist / Swap / Use', 'A / X / Right grip') +
      row('Choose a perk', 'Left / Right trigger') +
      row('Call next round early', 'Y') +
      row('Pause / Resume', 'B / Right trigger') +
      '<p>Shoot the blue arc traps to shock nearby infected. Catch two kills in one blast for 75 extra scrap. Traps recharge in 15 seconds. Between rounds, choose a ticket to keep its perk until the end of your run. Waiting or calling the next round early takes the first ticket.</p>' +
      '<p>Hold your flashlight on a wall or ceiling crawler until it loses its grip. When you hear a snarl, move away from its landing spot. Turn around at spawn for the Ticket Hall. Collect gold fuses there and in Cold Storage to unlock Siphon in the Boiler Room. Watch for runners.</p><p>Beyond Ticket Hall, follow Medical Records through Theatre 9 to Hydrotherapy. Walk up to each amber patient file for 600 scrap in total. In VR the dial on your left cuff shows your health.</p><p>Open the gold Mystery Box ahead on your left with E or right grip. Your first draw is free. In VR, reach for the floating ring with either controller. Squeeze grip to inspect your prize and release to equip it. Later draws cost 200 scrap.</p><p>Follow the west train through the amber doorway into Postmortem, or use the Lost Property entrance in Ticket Hall. Past Postmortem, enter Laundry. Follow the service signs through Isolation and Dispatch. Use E or right grip at all three amber breakers to earn 400 scrap and a 12-second time stop. If a porcelain mask tilts, break line of sight before the rush. Collect all three gold bells in the west wing for 300 scrap and a 15-second shield.</p><p>Keep the masked Passenger in the center of your view to stop it. Turning away lets it close the gap. You can turn off jump scares in Settings. Face the ghost in a blackout for a time stop and 100 scrap. Chain three kills to recharge your shockwave. Pick up glowing drops for temporary powers and collect three film reels in the cinema wing for an extra life.</p>',
  )
$('settings').onclick = () => {
  show(
    'Settings',
    ['sensitivity', 'speed', 'snap', 'volume', 'comfort', 'sound', 'jumps', 'bodycam']
      .map((key, i) => {
        const value = prefs[key],
          name = [
            'Mouse sensitivity',
            'Move speed',
            'Snap turn',
            'Volume',
            'VR comfort vignette',
            'Sound',
            'Jump scares',
            'Desktop body camera',
          ][i]
        return (
          '<label class="row">' +
          name +
          ' <output></output><input id="opt-' +
          key +
          '" ' +
          (i > 3
            ? 'type="checkbox" ' + (value ? 'checked' : '')
            : 'type="range" min="' +
              [25, 50, 15, 0][i] +
              '" max="' +
              [200, 130, 60, 100][i] +
              '" step="' +
              [5, 5, 15, 5][i] +
              '" value="' +
              value +
              '"') +
          '></label>'
        )
      })
      .join(''),
  )
  $('inside')
    .querySelectorAll('input')
    .forEach((el) => {
      const k = el.id.slice(4),
        check = el.type === 'checkbox'
      function update() {
        el.previousElementSibling.textContent = check ? '' : el.value + (k === 'snap' ? '°' : '%')
      }
      el.oninput = () => {
        prefs[k] = check ? el.checked : +el.value
        save()
        update()
      }
      update()
    })
}
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    show('Fullscreen', '<p>Fullscreen is unavailable in this browser.</p>')
  }
}
