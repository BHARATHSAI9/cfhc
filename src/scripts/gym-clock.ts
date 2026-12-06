// the big gym clock at /clock, made for the tv at the box. pick the workout type, set the
// minutes, hit start: 10 seconds to get ready, then it runs with beeps. like the wod timer,
// time comes from the real clock, not from counting ticks, so it never drifts.
import { byId } from './dom';
import { clockText, wakeSound, beep, keepScreenOn } from './timer-kit';

const GET_READY = 10_000;
const MINUTE = 60_000;

type Kind = 'fortime' | 'amrap';
type State = 'idle' | 'running' | 'paused' | 'done';

// each workout type: how low its minutes can go, and how the minutes read.
// for time can go down to 0, which means no time cap
const KINDS: Record<Kind, { least: number; minutes: (m: number) => string }> = {
  fortime: { least: 0, minutes: (m) => (m ? `${m} min cap` : 'No time cap') },
  amrap: { least: 1, minutes: (m) => `${m} min` },
};
const MOST_MINUTES = 99;

// what the clock shows at a moment of the workout. "left" is how long until the next
// thing worth a 3-2-1 (the end of an amrap, or a time cap). done is set once it's over
type Frame = { show: number; down: boolean; label: string; left: number; done?: string };

const root = byId('clock');
const digits = byId('clockDigits');
const label = byId('clockLabel');
const startBtn = byId<HTMLButtonElement>('clockStart');
const resetBtn = byId<HTMLButtonElement>('clockReset');
const fewerBtn = byId<HTMLButtonElement>('clockFewer');
const moreBtn = byId<HTMLButtonElement>('clockMore');
const minutesText = byId('clockMinutes');
const kindBtns = [...document.querySelectorAll<HTMLButtonElement>('[data-kind]')];

let kind: Kind = 'fortime';
// the minutes for each type, kept separately so switching back and forth keeps them
const minutes: Record<Kind, number> = { fortime: 0, amrap: 12 };
let state: State = 'idle';
// time already run before the last pause, and when the current run started
let banked = 0;
let runningSince = 0;
let ticker: number | undefined;
// so each beep only plays once: whether "go" has beeped, and the last 3-2-1 number beeped
let wentGo = false;
let lastCount = 0;

const elapsed = () => banked + (state === 'running' ? performance.now() - runningSince : 0);

function frame(ms: number): Frame {
  const m = minutes[kind];
  if (kind === 'amrap') {
    const left = m * MINUTE - ms;
    return { show: left, down: true, label: `AMRAP ${m}`, left, done: left <= 0 ? 'Time! Count your rounds' : undefined };
  }
  // for time: counts up, and stops at the cap if there is one
  const cap = m * MINUTE;
  if (m && ms >= cap) return { show: cap, down: false, label: 'For time', left: 0, done: 'Time cap!' };
  return { show: ms, down: false, label: m ? `For time, ${m} min cap` : 'For time', left: m ? cap - ms : Infinity };
}

// each character gets its own fixed width box, so the digits don't wobble as they change
function showDigits(text: string) {
  if (digits.dataset.text === text) return;
  digits.dataset.text = text;
  digits.setAttribute('aria-label', text);
  digits.replaceChildren(
    ...[...text].map((ch) => {
      const box = document.createElement('span');
      box.className = ch === ':' ? 'colon' : 'num';
      box.textContent = ch;
      return box;
    }),
  );
  // past an hour the time gets longer, so the digits shrink to fit
  root.classList.toggle('long', text.length > 5);
}

function setLabel(text: string) {
  if (label.textContent !== text) label.textContent = text;
}

// 3-2-1 beeps before go and before the end, a long high beep on go
function countdownBeeps(left: number) {
  const count = Math.ceil(left / 1000);
  if (count >= 1 && count <= 3 && count !== lastCount) {
    lastCount = count;
    beep(520, 0.15, 0.5);
  }
}

function tick() {
  const ms = elapsed();
  const running = state === 'running';

  // the 10 second get ready
  if (ms < GET_READY) {
    const left = GET_READY - ms;
    root.dataset.phase = 'ready';
    showDigits(String(Math.ceil(left / 1000)));
    setLabel(running ? 'Get ready' : 'Paused');
    if (running) countdownBeeps(left);
    return;
  }

  const now = frame(ms - GET_READY);
  if (now.done) return finish(now);
  if (running && !wentGo) {
    wentGo = true;
    lastCount = 0;
    beep(880, 0.6, 0.5);
  }
  root.dataset.phase = 'work';
  showDigits(clockText(now.show, now.down));
  setLabel(running ? now.label : 'Paused');
  if (running) countdownBeeps(now.left);
}

function finish(last: Frame) {
  stopTicking();
  state = 'done';
  root.dataset.state = state;
  root.dataset.phase = 'done';
  showDigits(clockText(last.show, last.down));
  setLabel(last.done ?? 'Time!');
  beep(880, 1, 0.5);
  startBtn.textContent = '▶ Go again';
  keepScreenOn(false);
  lockSettings();
}

function stopTicking() {
  window.clearInterval(ticker);
  ticker = undefined;
}

function start() {
  wakeSound();
  if (state === 'idle' || state === 'done') {
    banked = 0;
    wentGo = false;
    lastCount = 0;
  }
  state = 'running';
  root.dataset.state = state;
  runningSince = performance.now();
  startBtn.textContent = '❚❚ Pause';
  keepScreenOn(true);
  lockSettings();
  tick();
  ticker = window.setInterval(tick, 100);
}

function pause() {
  banked = elapsed();
  state = 'paused';
  root.dataset.state = state;
  stopTicking();
  startBtn.textContent = '▶ Resume';
  keepScreenOn(false);
  tick();
}

// back to the start, showing what the chosen workout will begin at
function reset() {
  stopTicking();
  state = 'idle';
  root.dataset.state = state;
  root.dataset.phase = 'idle';
  banked = 0;
  const m = minutes[kind];
  showDigits(kind === 'amrap' ? clockText(m * MINUTE) : '0:00');
  setLabel(kind === 'amrap' ? `AMRAP ${m}` : m ? `For time, ${m} min cap` : 'For time');
  startBtn.textContent = '▶ Start';
  keepScreenOn(false);
  lockSettings();
}

// the workout type and minutes can't change mid-workout, only before it or after it ends
function lockSettings() {
  const busy = state === 'running' || state === 'paused';
  kindBtns.forEach((btn) => {
    btn.disabled = busy;
    btn.setAttribute('aria-pressed', String(btn.dataset.kind === kind));
  });
  minutesText.textContent = KINDS[kind].minutes(minutes[kind]);
  fewerBtn.disabled = busy || minutes[kind] <= KINDS[kind].least;
  moreBtn.disabled = busy || minutes[kind] >= MOST_MINUTES;
}

function changeMinutes(by: number) {
  minutes[kind] = Math.min(MOST_MINUTES, Math.max(KINDS[kind].least, minutes[kind] + by));
  reset();
}

kindBtns.forEach((btn) =>
  btn.addEventListener('click', () => {
    kind = btn.dataset.kind as Kind;
    reset();
  }),
);
fewerBtn.addEventListener('click', () => changeMinutes(-1));
moreBtn.addEventListener('click', () => changeMinutes(1));
startBtn.addEventListener('click', () => (state === 'running' ? pause() : start()));
resetBtn.addEventListener('click', reset);

reset();
