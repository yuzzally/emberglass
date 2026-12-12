// Boot: canvas, run lifecycle, animation loop, floaters and decay timers.
import { VIEW } from "./config.js";
import { newRun } from "./state.js";
import { render } from "./render.js";
import { attachInput } from "./input.js";
import { seedFromQuery } from "./random.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("game");
canvas.width = VIEW.w; canvas.height = VIEW.h;
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
let g = newRun(seedFromQuery());

function startRun(fresh) {
  const seed = fresh ? Math.floor(Math.random() * 1e9) : g.seed;
  Object.assign(g, newRun(seed)); // one identity: input closures keep working
  g.screen = "map";
  g.message = "Choose a room. Every road ends at the Kilnheart.";
  window.__game = g;
}
attachInput(canvas, g, { startRun });
window.__game = g;
if (params.get("shot")) stageShot(g, params.get("shot"));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  g.time += dt;
  g.shake = Math.max(0, g.shake - dt * 26);
  g.flash = Math.max(0, g.flash - dt * 1.6);
  for (const f of g.floaters) f.t += dt;
  g.floaters = g.floaters.filter((f) => f.t < 1.15);
  if (g.combat) for (const foe of g.combat.foes) foe.hitFlash = Math.max(0, foe.hitFlash - dt * 3);
  render(ctx, g);
  const status = document.getElementById("status");
  if (status) status.textContent = `${g.screen}. HP ${g.hp} of ${g.maxHp}. ${g.message}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
