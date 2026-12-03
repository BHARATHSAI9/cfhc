// the timer under a rolled workout. it counts in 3-2-1, then runs as a stopwatch, an
// amrap countdown or an emom (a new minute every 60 seconds), beeping as it goes.
// time is worked out from the real clock, not by counting ticks, so it stays right
// even if the phone puts the page to sleep for a bit.
import { byId } from './dom';
import type { WodTimer } from '../data/wods';

const GET_READY = 3000;

type State = 'idle' | 'running' | 'paused' | 'done';

const panel = byId('wodTimer');
const clock = byId('timerClock');
const label = byId('timerLabel');
const startBtn = byId('timerStart');
const resetBtn = byId('timerReset');

let timer: WodTimer = { kind: 'up' };
let state: State = 'idle';
// time already run before the last pause, and when the current run started
let banked = 0;
let runningSince = 0;
let ticker: number | undefined;
let lastMinute = 0;
let lastReadySecond = 0;

// "754000" -> "12:34". countdowns round up, so the last second shows 0:01, not 0:00
function mmss(ms: number, roundUp = false) {
  const total = Math.max(0, roundUp ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

// a short beep. the sound needs a tap to get going, which the start button gives it
let audio: AudioContext | undefined;
function beep(pitch = 660, seconds = 0.15) {
  if (!audio) return;
  const now = audio.currentTime;
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.frequency.value = pitch;
  volume.gain.setValueAtTime(0.25, now);
  volume.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  tone.connect(volume).connect(audio.destination);
  tone.start(now);
  tone.stop(now + seconds);
}

// keeps the phone screen on while the clock runs. not every browser can, and that's fine
let screenLock: WakeLockSentinel | null = null;
async function keepScreenOn(on: boolean) {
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
// the browser drops the lock when you switch apps, so ask again on the way back
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state === 'running') keepScreenOn(true);
});

const elapsed = () => banked + (state === 'running' ? performance.now() - runningSince : 0);

function idleText() {
  if (timer.kind === 'amrap') return { clock: mmss(timer.minutes * 60000), label: `AMRAP ${timer.minutes}: counts down` };
  if (timer.kind === 'emom') return { clock: '1:00', label: timer.minutes ? `EMOM ${timer.minutes}: a new minute every 60 seconds` : 'EMOM: a new minute every 60 seconds' };
  return { clock: '0:00', label: 'For time: counts up' };
}

function setLabel(text: string) {
  if (label.textContent !== text) label.textContent = text;
}

function finish(text: string) {
  stopTicking();
  state = 'done';
  banked = 0;
  setLabel(text);
  startBtn.textContent = '▶ Go again';
  beep(880, 0.8);
  keepScreenOn(false);
}

function tick() {
  const ms = elapsed();

  // the 3-2-1 before the workout
  if (ms < GET_READY) {
    const secondsLeft = Math.ceil((GET_READY - ms) / 1000);
    clock.textContent = String(secondsLeft);
    setLabel('Get ready');
    if (state === 'running' && secondsLeft !== lastReadySecond) {
      lastReadySecond = secondsLeft;
      beep(520);
    }
    return;
  }

  const workout = ms - GET_READY;
  const minute = Math.floor(workout / 60000) + 1;
  // the last emom minute is over. checked before the beep below, so there's no extra
  // beep for a minute that never happens
  if (timer.kind === 'emom' && timer.minutes && minute > timer.minutes) {
    clock.textContent = '0:00';
    return finish(`Time! All ${timer.minutes} minutes done`);
  }
  // a long high beep on go, and on every new emom minute
  if (state === 'running' && minute !== lastMinute) {
    if (lastMinute === 0 || timer.kind === 'emom') beep(880, 0.4);
    lastMinute = minute;
  }

  if (timer.kind === 'up') {
    clock.textContent = mmss(workout);
    setLabel(state === 'paused' ? 'Paused' : 'Go! Counting up');
  } else if (timer.kind === 'amrap') {
    const left = timer.minutes * 60000 - workout;
    if (left <= 0) {
      clock.textContent = '0:00';
      return finish('Time! Count your rounds');
    }
    clock.textContent = mmss(left, true);
    setLabel(state === 'paused' ? 'Paused' : 'Time left');
  } else {
    clock.textContent = mmss(60000 - (workout % 60000), true);
    const of = timer.minutes ? ` of ${timer.minutes}` : '';
    setLabel(state === 'paused' ? `Paused, minute ${minute}${of}` : `Minute ${minute}${of}`);
  }
}

function stopTicking() {
  window.clearInterval(ticker);
  ticker = undefined;
}

function start() {
  audio ??= new AudioContext();
  audio.resume();
  if (state === 'done' || state === 'idle') {
    banked = 0;
    lastMinute = 0;
    lastReadySecond = 0;
  }
  state = 'running';
  runningSince = performance.now();
  startBtn.textContent = '❚❚ Pause';
  keepScreenOn(true);
  tick();
  ticker = window.setInterval(tick, 200);
}

function pause() {
  banked = elapsed();
  state = 'paused';
  stopTicking();
  startBtn.textContent = '▶ Resume';
  keepScreenOn(false);
  tick();
}

function reset() {
  stopTicking();
  state = 'idle';
  banked = 0;
  const text = idleText();
  clock.textContent = text.clock;
  setLabel(text.label);
  startBtn.textContent = '▶ Start';
  keepScreenOn(false);
}

startBtn.addEventListener('click', () => (state === 'running' ? pause() : start()));
resetBtn.addEventListener('click', reset);

// called each time a workout is rolled: shows the panel, set up for that workout
export function loadTimer(next: WodTimer) {
  timer = next;
  panel.hidden = false;
  reset();
}
