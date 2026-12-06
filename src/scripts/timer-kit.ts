// bits both timers share, the one under the wod generator and the big gym clock at /clock:
// turning milliseconds into clock text, the sounds, and keeping the screen awake.

// "754000" -> "12:34", and past an hour "1:02:03". countdowns round up, so the last
// second shows 0:01, not 0:00
export function clockText(ms: number, roundUp = false) {
  const total = Math.max(0, roundUp ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}

// the sounds. browsers only let a page make sound after a tap or a key press, so
// wakeSound() is called from the start button. after that, play() works.
// every sound is a square wave beep held flat, with a quick fade in and out so it doesn't
// click. square waves sound much louder than pure tones, and these pitches are ones that
// laptop and tv speakers play well. a limiter at the end stops two sounds at once from
// crackling.
let audio: AudioContext | undefined;
let master: GainNode | undefined;
let volume = 0.55;

export function wakeSound() {
  if (!audio) {
    audio = new AudioContext();
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -1;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.05;
    master = audio.createGain();
    master.gain.value = volume;
    master.connect(limiter).connect(audio.destination);
  }
  audio.resume();
}

// how loud, from 0 to 1. 0.55 is normal, 0.95 is as loud as it goes without distorting
export function setVolume(level: number) {
  volume = level;
  if (master) master.gain.value = level;
}

function tone(at: number, seconds: number, pitch: number) {
  if (!audio || !master) return;
  const wave = audio.createOscillator();
  const level = audio.createGain();
  wave.type = 'square';
  wave.frequency.value = pitch;
  level.gain.setValueAtTime(0, at);
  level.gain.linearRampToValueAtTime(1, at + 0.008);
  level.gain.setValueAtTime(1, at + seconds - 0.04);
  level.gain.linearRampToValueAtTime(0, at + seconds);
  wave.connect(level).connect(master);
  wave.start(at);
  wave.stop(at + seconds + 0.02);
}

// count: the short 3-2-1 beeps. go: work starts, a long high beep. rest: two quick low
// beeps, so it's easy to tell from go without looking. end: a longer high beep for time.
// "after" plays it that many seconds from now
export type Sound = 'count' | 'go' | 'rest' | 'end';
export function play(sound: Sound, after = 0) {
  if (!audio) return;
  const at = audio.currentTime + after;
  if (sound === 'count') tone(at, 0.22, 1000);
  else if (sound === 'go') tone(at, 0.8, 1500);
  else if (sound === 'rest') {
    tone(at, 0.18, 750);
    tone(at + 0.28, 0.18, 750);
  } else tone(at, 1.4, 1500);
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
