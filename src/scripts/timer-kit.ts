// bits both timers share, the one under the wod generator and the big gym clock at /clock:
// turning milliseconds into clock text, beeps, and keeping the screen awake.

// "754000" -> "12:34", and past an hour "1:02:03". countdowns round up, so the last
// second shows 0:01, not 0:00
export function clockText(ms: number, roundUp = false) {
  const total = Math.max(0, roundUp ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}

// browsers only let a page make sound after a tap or a key press, so call this from the
// start button. after that, beep() works
let audio: AudioContext | undefined;
export function wakeSound() {
  audio ??= new AudioContext();
  audio.resume();
}

// a short beep. a higher pitch and a longer beep for "go" and "time", short ones for 3-2-1
export function beep(pitch = 660, seconds = 0.15, volume = 0.25) {
  if (!audio) return;
  const now = audio.currentTime;
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.frequency.value = pitch;
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  tone.connect(gain).connect(audio.destination);
  tone.start(now);
  tone.stop(now + seconds);
}

// keeps the screen on while a clock runs. not every browser can, and that's fine
let screenLock: WakeLockSentinel | null = null;
let wantScreenOn = false;
export async function keepScreenOn(on: boolean) {
  wantScreenOn = on;
  try {
    if (on && !screenLock && 'wakeLock' in navigator) {
      screenLock = await navigator.wakeLock.request('screen');
      screenLock.addEventListener('release', () => (screenLock = null));
    } else if (!on && screenLock) {
      await screenLock.release();
    }
  } catch {
    // the browser said no, maybe low battery. the timer still works
  }
}
// the browser drops the lock when you switch tabs or apps, so ask again on the way back
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && wantScreenOn) keepScreenOn(true);
});
