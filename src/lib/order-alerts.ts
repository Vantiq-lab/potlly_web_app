/**
 * New-order alerts for the chef console (web-only: there's no web push yet, so
 * chefs keep a tab open). A per-browser switch in localStorage, the Notification
 * API, and a short chime synthesised with Web Audio (no sound file needed).
 * Also gated by profiles.notification_prefs.newOrders, checked by the caller.
 */
const KEY = 'potlly.orderAlerts'

export function orderAlertsEnabled(): boolean {
  try {
    return window.localStorage.getItem(KEY) === 'on'
  } catch {
    return false
  }
}

/** Turns alerts on (asking for notification permission) or off. Returns the new state. */
export async function setOrderAlerts(on: boolean): Promise<boolean> {
  if (on && 'Notification' in window && Notification.permission === 'default') {
    await Notification.requestPermission()
  }
  try {
    window.localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    // Storage blocked: alerts last for this page only.
  }
  return on
}

function chime() {
  try {
    const ctx = new AudioContext()
    const now = ctx.currentTime
    ;[880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, now + i * 0.18)
      gain.gain.exponentialRampToValueAtTime(0.25, now + i * 0.18 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.18 + 0.35)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + i * 0.18)
      osc.stop(now + i * 0.18 + 0.4)
    })
    setTimeout(() => void ctx.close(), 1000)
  } catch {
    // Autoplay blocked until the chef interacts with the page; the toast still shows.
  }
}

export function alertNewOrder(title: string, body: string, url: string) {
  if (!orderAlertsEnabled()) return
  chime()
  if ('Notification' in window && Notification.permission === 'granted') {
    const n = new Notification(title, { body, tag: url })
    n.onclick = () => {
      window.focus()
      window.location.assign(url)
    }
  }
}
