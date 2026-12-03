// the confetti burst. draws on the full screen canvas in BackgroundEffects.astro,
// which loads this file. any button with a data-confetti attribute fires it on click
import { byId } from './dom';

interface Piece {
  x: number; y: number; vx: number; vy: number;
  color: string; size: number; rotation: number; rotSpeed: number;
  life: number; decay: number;
}

const canvas = byId<HTMLCanvasElement>('confetti');
const maybeCtx = canvas.getContext('2d');
if (!maybeCtx) throw new Error('cfhc: the confetti canvas has no 2d drawing context');
const ctx: CanvasRenderingContext2D = maybeCtx;

let pieces: Piece[] = [];
let animating = false;

// keep the canvas the same size as the screen
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// true when someone has asked their phone or laptop for less motion
const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function fireConfetti() {
  // no confetti for them, the button still does its normal job
  if (lessMotion.matches) return;
  const colors = ['#E87722', '#fff', '#FF2E2E', '#FFD700', '#FF6B35'];
  for (let i = 0; i < 140; i++) {
    pieces.push({
      x: Math.random() * canvas.width, y: -10,
      vx: (Math.random() - 0.5) * 7, vy: Math.random() * 4 + 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() * 9 + 4,
      rotation: Math.random() * 360, rotSpeed: (Math.random() - 0.5) * 8,
      life: 1, decay: Math.random() * 0.015 + 0.007,
    });
  }
  if (!animating) animate();
}

// one frame: move every piece, fade it a little, and drop the ones that faded out
function animate() {
  animating = true;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  pieces = pieces.filter((p) => p.life > 0);
  for (const p of pieces) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.1;
    p.rotation += p.rotSpeed; p.life -= p.decay;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.rotation * Math.PI) / 180);
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  }
  if (pieces.length > 0) requestAnimationFrame(animate);
  else animating = false;
}

// wire up every button that asks for confetti
document.querySelectorAll('[data-confetti]').forEach((el) => el.addEventListener('click', fireConfetti));
