// the big gym clock at /clock, made for the tv at the box. pick the workout type, set it
// up, hit start: 10 seconds to get ready, then it runs with beeps. like the wod timer,
// time comes from the real clock, not from counting ticks, so it never drifts.
// made to be left alone on a screen: the buttons fade away while it runs, it works from
// the keyboard (space, r, f), and it remembers the last setup for next time.
import { byId } from './dom';
import { clockText, wakeSound, play, setVolume, keepScreenOn } from './timer-kit';

const GET_READY = 10_000;
// how long the buttons stay up once nobody is moving the mouse or touching anything
const QUIET_AFTER = 3000;
// where the last setup is kept in the browser
const SAVED_SETUP = 'cfhc-clock-setup';
// the three sound levels. normal is what we picked on the sound test, loud is as loud as
// it goes without distorting
const VOLUMES = { quiet: 0.3, normal: 0.55, loud: 0.95 };
type Loudness = keyof typeof VOLUMES;
const SECOND = 1000;
const MINUTE = 60_000;

type Kind = 'fortime' | 'amrap' | 'emom' | 'tabata' | 'intervals';
type State = 'idle' | 'running' | 'paused' | 'done';
type Values = Record<string, number>;

// what the clock shows at a moment of the workout
type Frame = {
  // the time on the clock, and whether it's counting down (those round up, so the last
  // second shows 0:01, not 0:00)
  show: number;
  down: boolean;
  // the line above the digits, and the line under them, like "Round 3 of 8"
  label: string;
  round?: string;
  phase: 'work' | 'rest';
  // which stretch of work or rest this is, so each one beeps once as it starts
  segment: number;
  // time until this stretch ends, for the 3-2-1 beeps
  left: number;
  // set once the workout is over, with what to say
  done?: string;
};

// one setting, shown as minus, the value, plus. "seconds" ones step in 5s, then 15s past a
// minute, then 30s past five minutes, so long times don't take forever to set
type Field = { key: string; name: string; start: number; least: number; most: number; seconds?: boolean; show?: (v: number) => string };

type KindSetup = {
  // what the workout is called, shown above the digits before it starts
  title: (v: Values) => string;
  // a line under the digits before it starts, like "8 rounds, 3:50 total"
  summary?: (v: Values) => string;
  fields: Field[];
  frame: (ms: number, v: Values) => Frame;
};

const secondsText = (s: number) => clockText(s * SECOND);
const minutesText = (m: number) => `${m} min`;

// work, rest, work, rest... for a set number of rounds. it ends right after the last
// work, there's no rest hanging at the very end
function inRounds(ms: number, work: number, rest: number, rounds: number, title: string): Frame {
  const cycle = work + rest;
  if (ms >= rounds * cycle - rest) {
    return { show: 0, down: true, label: title, round: `Round ${rounds} of ${rounds}`, phase: 'work', segment: rounds * 2, left: 0, done: `Time! All ${rounds} rounds done` };
  }
  const round = Math.floor(ms / cycle) + 1;
  const into = ms - (round - 1) * cycle;
  const working = into < work;
  const left = working ? work - into : cycle - into;
  return {
    show: left,
    down: true,
    // with rest in between, the big news is work or rest. an emom has no rest, so it
    // keeps its name up there
    label: rest ? (working ? 'Work' : 'Rest') : title,
    round: `Round ${round} of ${rounds}`,
    phase: working ? 'work' : 'rest',
    segment: (round - 1) * 2 + (working ? 0 : 1),
    left,
  };
}

// how long a rounds workout takes, last rest left off
const roundsTotal = (work: number, rest: number, rounds: number) => rounds * (work + rest) - rest;

const KINDS: Record<Kind, KindSetup> = {
  // counts up, and stops at the time cap if there is one (0 means no cap)
  fortime: {
    title: (v) => (v.cap ? `For time, ${v.cap} min cap` : 'For time'),
    fields: [{ key: 'cap', name: 'Time cap', start: 0, least: 0, most: 99, show: (m) => (m ? minutesText(m) : 'None') }],
    frame: (ms, v) => {
      const cap = v.cap * MINUTE;
      const label = KINDS.fortime.title(v);
      if (cap && ms >= cap) return { show: cap, down: false, label, phase: 'work', segment: 0, left: 0, done: 'Time cap!' };
      return { show: ms, down: false, label, phase: 'work', segment: 0, left: cap ? cap - ms : Infinity };
    },
  },
  // counts down from the minutes
  amrap: {
    title: (v) => `AMRAP ${v.minutes}`,
    fields: [{ key: 'minutes', name: 'Minutes', start: 12, least: 1, most: 99, show: minutesText }],
    frame: (ms, v) => {
      const left = v.minutes * MINUTE - ms;
      return { show: left, down: true, label: `AMRAP ${v.minutes}`, phase: 'work', segment: 0, left, done: left <= 0 ? 'Time! Count your rounds' : undefined };
    },
  },
  // a new round every so many minutes, no rest in between
  emom: {
    title: (v) => (v.every === 1 ? `EMOM ${v.rounds}` : `Every ${v.every} min x ${v.rounds}`),
    summary: (v) => `${v.rounds} rounds, ${clockText(v.every * v.rounds * MINUTE)} total`,
    fields: [
      { key: 'every', name: 'Every', start: 1, least: 1, most: 10, show: minutesText },
      { key: 'rounds', name: 'Rounds', start: 10, least: 1, most: 99 },
    ],
    frame: (ms, v) => inRounds(ms, v.every * MINUTE, 0, v.rounds, KINDS.emom.title(v)),
  },
  // classic tabata is 20 seconds on, 10 off, 8 rounds
  tabata: {
    title: () => 'Tabata',
    summary: (v) => `${v.rounds} rounds, ${clockText(roundsTotal(v.work, v.rest, v.rounds) * SECOND)} total`,
    fields: [
      { key: 'work', name: 'Work', start: 20, least: 5, most: 300, seconds: true },
      { key: 'rest', name: 'Rest', start: 10, least: 5, most: 300, seconds: true },
      { key: 'rounds', name: 'Rounds', start: 8, least: 1, most: 50 },
    ],
    frame: (ms, v) => inRounds(ms, v.work * SECOND, v.rest * SECOND, v.rounds, 'Tabata'),
  },
  // your own work and rest. rest can be 0 for back to back work
  intervals: {
    title: () => 'Intervals',
    summary: (v) => `${v.rounds} rounds, ${clockText(roundsTotal(v.work, v.rest, v.rounds) * SECOND)} total`,
    fields: [
      { key: 'work', name: 'Work', start: 60, least: 5, most: 1200, seconds: true },
      { key: 'rest', name: 'Rest', start: 30, least: 0, most: 600, seconds: true },
      { key: 'rounds', name: 'Rounds', start: 5, least: 1, most: 99 },
    ],
    frame: (ms, v) => inRounds(ms, v.work * SECOND, v.rest * SECOND, v.rounds, 'Intervals'),
  },
};

// the next value up or down for a setting
function stepped(field: Field, value: number, dir: 1 | -1) {
  let step = 1;
  if (field.seconds) {
    // going down from exactly 60 uses the small step, so 1:00 goes to 0:55
    const at = dir > 0 ? value : value - 1;
    step = at < 60 ? 5 : at < 300 ? 15 : 30;
  }
  return Math.min(field.most, Math.max(field.least, value + dir * step));
}

const root = byId('clock');
const digits = byId('clockDigits');
const label = byId('clockLabel');
const roundLine = byId('clockRound');
const settingsBox = byId('clockSettings');
const startBtn = byId<HTMLButtonElement>('clockStart');
const resetBtn = byId<HTMLButtonElement>('clockReset');
const fullBtn = byId<HTMLButtonElement>('clockFull');
const testBtn = byId<HTMLButtonElement>('clockTest');
const volumeBtns = [...document.querySelectorAll<HTMLButtonElement>('[data-volume]')];
const kindBtns = [...document.querySelectorAll<HTMLButtonElement>('[data-kind]')];

let kind: Kind = 'fortime';
let loudness: Loudness = 'normal';
// every type keeps its own settings, so switching back and forth doesn't lose them
const values = Object.fromEntries(
  Object.entries(KINDS).map(([k, setup]) => [k, Object.fromEntries(setup.fields.map((f) => [f.key, f.start]))]),
) as Record<Kind, Values>;
let state: State = 'idle';
// time already run before the last pause, and when the current run started
let banked = 0;
let runningSince = 0;
let ticker: number | undefined;
// so each beep only plays once: the stretch that last beeped, and the last 3-2-1 number
let lastSegment = -1;
let lastCount = 0;

const elapsed = () => banked + (state === 'running' ? performance.now() - runningSince : 0);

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

function setText(el: HTMLElement, text: string) {
  if (el.textContent !== text) el.textContent = text;
}

// 3-2-1 beeps before go, before every change between work and rest, and before the end
function countdownBeeps(left: number) {
  const count = Math.ceil(left / 1000);
  if (count >= 1 && count <= 3 && count !== lastCount) {
    lastCount = count;
    play('count');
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
    setText(label, running ? 'Get ready' : 'Paused');
    if (running) countdownBeeps(left);
    return;
  }

  const now = KINDS[kind].frame(ms - GET_READY, values[kind]);
  if (now.done) return finish(now);
  // the go beep when work starts, two low beeps when rest starts
  if (running && now.segment !== lastSegment) {
    lastSegment = now.segment;
    lastCount = 0;
    play(now.phase === 'work' ? 'go' : 'rest');
  }
  root.dataset.phase = now.phase;
  showDigits(clockText(now.show, now.down));
  setText(label, running ? now.label : 'Paused');
  setText(roundLine, now.round ?? '');
  if (running) countdownBeeps(now.left);
}

function finish(last: Frame) {
  stopTicking();
  state = 'done';
  root.dataset.state = state;
  root.dataset.phase = 'done';
  showDigits(clockText(last.show, last.down));
  setText(label, last.done ?? 'Time!');
  setText(roundLine, last.round ?? '');
  play('end');
  startBtn.textContent = '▶ Go again';
  keepScreenOn(false);
  updateSettings();
  wake();
}

function stopTicking() {
  window.clearInterval(ticker);
  ticker = undefined;
}

function start() {
  wakeSound();
  if (state === 'idle' || state === 'done') {
    banked = 0;
    lastSegment = -1;
    lastCount = 0;
  }
  state = 'running';
  root.dataset.state = state;
  runningSince = performance.now();
  startBtn.textContent = '❚❚ Pause';
  keepScreenOn(true);
  updateSettings();
  wake();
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
  wake();
  tick();
}

// back to the start, showing what the chosen workout will begin at
function reset() {
  stopTicking();
  state = 'idle';
  root.dataset.state = state;
  root.dataset.phase = 'idle';
  banked = 0;
  const setup = KINDS[kind];
  const first = setup.frame(0, values[kind]);
  showDigits(clockText(first.show, first.down));
  setText(label, setup.title(values[kind]));
  setText(roundLine, setup.summary?.(values[kind]) ?? '');
  startBtn.textContent = '▶ Start';
  keepScreenOn(false);
  updateSettings();
  wake();
}

// the settings for the chosen type: a minus, the value and a plus for each one
type Stepper = { field: Field; box: HTMLElement; value: HTMLElement; fewer: HTMLButtonElement; more: HTMLButtonElement };
let steppers: Stepper[] = [];
function buildSettings() {
  steppers = KINDS[kind].fields.map((field): Stepper => {
    const button = (text: string, name: string, dir: 1 | -1) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'step-btn';
      btn.textContent = text;
      btn.setAttribute('aria-label', `${name} ${field.name.toLowerCase()}`);
      btn.addEventListener('click', () => {
        values[kind][field.key] = stepped(field, values[kind][field.key], dir);
        saveSetup();
        reset();
      });
      return btn;
    };
    const fewer = button('−', 'Less', -1);
    const more = button('+', 'More', 1);
    const name = document.createElement('span');
    name.className = 'step-name';
    name.textContent = field.name;
    const value = document.createElement('span');
    value.className = 'step-value';
    value.setAttribute('aria-live', 'polite');
    const middle = document.createElement('span');
    middle.className = 'step-middle';
    middle.append(name, value);
    const box = document.createElement('div');
    box.className = 'clock-stepper';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', field.name);
    box.append(fewer, middle, more);
    return { field, box, value, fewer, more };
  });
  settingsBox.replaceChildren(...steppers.map((s) => s.box));
}

// shows the current values. nothing can change mid-workout, only before it or after it ends
function updateSettings() {
  const busy = state === 'running' || state === 'paused';
  // the test beeps could be mistaken for the real thing mid-workout
  testBtn.disabled = busy;
  kindBtns.forEach((btn) => {
    btn.disabled = busy;
    btn.setAttribute('aria-pressed', String(btn.dataset.kind === kind));
  });
  for (const { field, value, fewer, more } of steppers) {
    const v = values[kind][field.key];
    setText(value, field.show ? field.show(v) : field.seconds ? secondsText(v) : String(v));
    fewer.disabled = busy || v <= field.least;
    more.disabled = busy || v >= field.most;
  }
}

// the last type and settings used, kept in this browser so the box's laptop opens the
// clock ready to go tomorrow. anything odd in there (an old version, a hand edit) is skipped
function loadSetup() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED_SETUP) ?? 'null');
    if (saved && Object.hasOwn(VOLUMES, saved.loudness)) loudness = saved.loudness;
    if (!saved || !Object.hasOwn(KINDS, saved.kind)) return;
    kind = saved.kind;
    for (const [k, setup] of Object.entries(KINDS) as [Kind, KindSetup][]) {
      for (const field of setup.fields) {
        const v = saved.values?.[k]?.[field.key];
        if (Number.isInteger(v) && v >= field.least && v <= field.most) values[k][field.key] = v;
      }
    }
  } catch {
    // storage blocked or the saved setup isn't readable. the clock just starts fresh
  }
}
function saveSetup() {
  try {
    localStorage.setItem(SAVED_SETUP, JSON.stringify({ kind, values, loudness }));
  } catch {
    // storage blocked, nothing to remember with
  }
}

// the sound level buttons. picking one before a workout plays a beep at the new level.
// it can change mid-workout too, but then quietly, so nobody takes it for the real beep
function setLoudness(next: Loudness) {
  loudness = next;
  setVolume(VOLUMES[next]);
  volumeBtns.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.volume === next)));
}
volumeBtns.forEach((btn) =>
  btn.addEventListener('click', () => {
    setLoudness(btn.dataset.volume as Loudness);
    saveSetup();
    if (state !== 'running' && state !== 'paused') {
      wakeSound();
      play('go');
    }
  }),
);
// test sound plays a quick 3-2-1 and go, so the coach can set the volume before class
testBtn.addEventListener('click', () => {
  wakeSound();
  [0, 0.7, 1.4].forEach((after) => play('count', after));
  play('go', 2.1);
});

// while the clock runs, the buttons (and the mouse pointer) fade away after a few quiet
// seconds, leaving just the clock. any mouse move, tap, key or tab brings them back
let quietTimer: number | undefined;
function wake() {
  root.classList.remove('quiet');
  window.clearTimeout(quietTimer);
  if (state === 'running') quietTimer = window.setTimeout(() => root.classList.add('quiet'), QUIET_AFTER);
}
for (const event of ['pointermove', 'pointerdown', 'keydown', 'focusin']) document.addEventListener(event, wake);

// full screen hides the browser's own bars. iphones can't do it for a page, so the
// button only shows where it works
const canFullscreen = document.fullscreenEnabled;
fullBtn.hidden = !canFullscreen;
function toggleFullscreen() {
  if (!canFullscreen) return;
  const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  change.catch(() => {});
}
document.addEventListener('fullscreenchange', () => {
  fullBtn.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
});

// space starts and pauses, r resets, f goes full screen. ctrl, cmd and alt are left alone so
// shortcuts like cmd+r still refresh
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === ' ') {
    // stops the page scrolling, and stops space pressing whatever button was clicked last
    e.preventDefault();
    if (!e.repeat) (state === 'running' ? pause() : start());
  } else if (!e.repeat && (e.key === 'r' || e.key === 'R')) {
    reset();
  } else if (!e.repeat && (e.key === 'f' || e.key === 'F')) {
    toggleFullscreen();
  }
});
// a focused button presses itself when space comes back up, so that's stopped too
document.addEventListener('keyup', (e) => {
  if (e.key === ' ') e.preventDefault();
});

kindBtns.forEach((btn) =>
  btn.addEventListener('click', () => {
    kind = btn.dataset.kind as Kind;
    saveSetup();
    buildSettings();
    reset();
  }),
);
startBtn.addEventListener('click', () => (state === 'running' ? pause() : start()));
resetBtn.addEventListener('click', reset);
fullBtn.addEventListener('click', toggleFullscreen);

loadSetup();
setLoudness(loudness);
buildSettings();
reset();
