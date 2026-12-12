// Canvas rendering: kiln backdrop, combat table, hand of cards, room map, screens.
// Layout helpers are exported so input.js hit-tests exactly what is drawn.
import { CARDS, COLORS, NODE_META, RELICS, VIEW } from "./config.js";
import { alive, deckCounts, intentLabel, reachableNodes } from "./state.js";

const W = VIEW.w, H = VIEW.h;
export const END_TURN = { x: 1086, y: 468, w: 164, h: 54 };
export function cardRect(i, n, hover = -1, selected = -1) {
  const cw = 148, ch = 204, gap = Math.min(158, (900 - cw) / Math.max(1, n - 1 || 1));
  const total = cw + gap * (n - 1), x0 = 668 - total / 2;
  const lift = i === hover || i === selected ? 26 : 0;
  const tilt = n > 1 ? (i - (n - 1) / 2) * 0.035 : 0;
  return { x: x0 + i * gap, y: 500 - lift + Math.abs(i - (n - 1) / 2) * 5, w: cw, h: ch, tilt };
}
export function foeRect(i, n) {
  const spacing = n === 1 ? 0 : n === 2 ? 250 : 215;
  const cx = 735 + (i - (n - 1) / 2) * spacing;
  return { x: cx - 92, y: 128, w: 184, h: 252, cx };
}
export function nodeRect(node) {
  // Map screen: floors bottom (1) to top (boss 8), columns spread wide.
  return { x: 430 + node.col * 210 - 52, y: 652 - node.floor * 58 - 26, w: 104, h: 52, cx: 430 + node.col * 210, cy: 652 - node.floor * 58 };
}
export function miniNodePos(node) {
  return { x: 58 + node.col * 34, y: 452 - node.floor * 44 };
}
export function choiceRect(i, n) {
  const cw = 210, gap = 236, x0 = 640 - (cw + gap * (n - 1)) / 2;
  return { x: x0 + i * gap, y: 250, w: cw, h: 290 };
}
export const BIG_BUTTON = { x: 490, y: 560, w: 300, h: 62 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = "center", weight = 700, font = "Georgia, serif") {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size, color, lh = 19) {
  ctx.font = `600 ${size}px Georgia, serif`; ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const words = s.split(" "); let line = "", yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line.trim(), x, yy); yy += lh; line = ""; }
    line += word + " ";
  }
  if (line.trim()) ctx.fillText(line.trim(), x, yy);
  return yy;
}
function backdrop(ctx, g) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#1c0f1e"); grad.addColorStop(0.55, "#2b1420"); grad.addColorStop(1, "#170d14");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // Kiln arches with ember glow.
  for (let i = 0; i < 5; i++) {
    const x = 150 + i * 250;
    const glow = ctx.createRadialGradient(x, 430, 10, x, 430, 190);
    glow.addColorStop(0, "rgba(255,110,40,0.34)"); glow.addColorStop(1, "rgba(255,110,40,0)");
    ctx.fillStyle = glow; ctx.fillRect(x - 190, 220, 380, 320);
    ctx.strokeStyle = "rgba(246,231,200,0.13)"; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(x, 430, 118, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 118, 430); ctx.lineTo(x - 118, 560); ctx.moveTo(x + 118, 430); ctx.lineTo(x + 118, 560); ctx.stroke();
  }
  // Drifting embers (deterministic in g.time).
  for (let i = 0; i < 46; i++) {
    const x = (i * 173 + Math.sin(g.time * 0.7 + i) * 18) % W;
    const y = H - ((i * 97 + g.time * (14 + (i % 5) * 5)) % H);
    ctx.fillStyle = `rgba(255,${140 + (i % 4) * 24},60,${0.25 + (i % 3) * 0.18})`;
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, 7); ctx.fill();
  }
  ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(0, 470, W, 250);
}
function topBar(ctx, g) {
  ctx.fillStyle = "rgba(10,6,12,0.82)"; ctx.fillRect(0, 0, W, 52);
  text(ctx, "EMBERGLASS", 24, 27, 24, COLORS.gold, "left", 900);
  text(ctx, `♥ ${Math.max(0, g.hp)}/${g.maxHp}`, 252, 27, 21, g.hp <= 18 ? COLORS.rose : COLORS.cream, "left");
  text(ctx, `⬢ ${g.gold} gold`, 392, 27, 20, COLORS.gold, "left");
  text(ctx, `Floor ${Math.max(1, g.floor)}/8`, 540, 27, 20, COLORS.cream, "left");
  text(ctx, `Deck ${g.deck.length} cards`, 680, 27, 20, COLORS.teal, "left");
  const relicText = g.relics.map((id) => RELICS.find((r) => r.id === id)?.icon || "").join(" ");
  if (relicText) text(ctx, relicText, 880, 27, 22, COLORS.violet, "left");
  text(ctx, "D deck · M mute · R new run", 1256, 27, 15, COLORS.dim, "right", 600);
}
function drawCard(ctx, id, rect, opts = {}) {
  const card = CARDS[id];
  ctx.save();
  ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.rotate(rect.tilt || 0);
  ctx.translate(-rect.w / 2, -rect.h / 2);
  const { w, h } = rect;
  ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
  rr(ctx, 0, 0, w, h, 14);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#3a2436"); grad.addColorStop(1, "#20131f");
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? COLORS.gold : card.color; ctx.lineWidth = opts.selected ? 5 : 3; ctx.stroke();
  // Art window.
  rr(ctx, 10, 34, w - 20, h * 0.36, 10);
  const art = ctx.createRadialGradient(w / 2, 34 + h * 0.18, 6, w / 2, 34 + h * 0.18, w * 0.62);
  art.addColorStop(0, card.color); art.addColorStop(1, "#170d14");
  ctx.fillStyle = art; ctx.fill();
  text(ctx, card.icon, w / 2, 36 + h * 0.18, h * 0.24, "#fff7e0");
  // Cost orb.
  ctx.beginPath(); ctx.arc(24, 24, 19, 0, 7);
  ctx.fillStyle = opts.unplayable ? "#5a4a52" : COLORS.ember; ctx.fill();
  ctx.strokeStyle = COLORS.cream; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(card.cost), 24, 25, 24, "#fff", "center", 900);
  text(ctx, card.name, w / 2 + 12, 20, Math.min(17, w / 8.6), COLORS.cream);
  text(ctx, `${card.kind.toUpperCase()} · ${card.rarity}`, w / 2, 44 + h * 0.36, 11, card.color, "center", 800);
  wrap(ctx, card.text + (card.exhaust ? " Exhaust." : ""), w / 2, 66 + h * 0.36, w - 22, 14.5, COLORS.cream, 18);
  if (opts.key) text(ctx, opts.key, w - 16, h - 14, 13, COLORS.dim);
  if (opts.unplayable) { rr(ctx, 0, 0, w, h, 14); ctx.fillStyle = "rgba(10,6,10,0.45)"; ctx.fill(); }
  ctx.restore();
}
function drawFoe(ctx, g, foe, rect) {
  const bob = Math.sin(g.time * 2.2 + rect.cx) * 5;
  foe._x = rect.cx; foe._y = rect.y + 96 + bob;
  // Intent banner: readable before the hit.
  const intentColor = foe.intent?.kind === "attack" ? COLORS.rose : foe.intent?.kind === "block" ? COLORS.blue : COLORS.violet;
  rr(ctx, rect.cx - 74, rect.y - 6, 148, 40, 20);
  ctx.fillStyle = "rgba(10,6,12,0.88)"; ctx.fill();
  ctx.strokeStyle = intentColor; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, intentLabel(foe), rect.cx, rect.y + 15, 21, intentColor, "center", 900);
  // Body: original kiln-creature shapes.
  ctx.save(); ctx.translate(rect.cx, rect.y + 150 + bob);
  if (foe.hitFlash > 0) { ctx.shadowColor = "#fff"; ctx.shadowBlur = 34; }
  const s = foe.shape === "boss" ? 1.35 : foe.shape === "golem" ? 1.15 : 1;
  ctx.scale(s, s);
  const body = ctx.createRadialGradient(-18, -34, 8, 0, 0, 96);
  body.addColorStop(0, foe.color); body.addColorStop(1, "#24101c");
  ctx.fillStyle = body; ctx.strokeStyle = "rgba(246,231,200,0.5)"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (foe.shape === "imp" || foe.shape === "boss") { // horned blob
    ctx.moveTo(-58, 62); ctx.quadraticCurveTo(-70, -30, -34, -58); ctx.lineTo(-58, -96); ctx.lineTo(-18, -70);
    ctx.quadraticCurveTo(0, -82, 18, -70); ctx.lineTo(58, -96); ctx.lineTo(34, -58);
    ctx.quadraticCurveTo(70, -30, 58, 62); ctx.quadraticCurveTo(0, 82, -58, 62);
  } else if (foe.shape === "mite") {
    ctx.ellipse(0, 6, 62, 52, 0, 0, 7);
    for (let i = -1; i <= 1; i++) { ctx.moveTo(i * 36 - 10, 44); ctx.lineTo(i * 46, 78); }
  } else if (foe.shape === "golem") {
    ctx.moveTo(-62, 66); ctx.lineTo(-70, -38); ctx.lineTo(-34, -72); ctx.lineTo(34, -72); ctx.lineTo(70, -38); ctx.lineTo(62, 66); ctx.closePath();
  } else if (foe.shape === "wraith") {
    ctx.moveTo(-52, 70); ctx.quadraticCurveTo(-62, -60, 0, -84); ctx.quadraticCurveTo(62, -60, 52, 70);
    ctx.lineTo(30, 44); ctx.lineTo(10, 72); ctx.lineTo(-12, 44); ctx.lineTo(-32, 72); ctx.closePath();
  } else { // hound
    ctx.ellipse(0, 16, 72, 44, 0, 0, 7);
    ctx.moveTo(38, -6); ctx.quadraticCurveTo(88, -44, 96, -8); ctx.quadraticCurveTo(80, 22, 46, 20);
  }
  ctx.fill(); ctx.stroke();
  // Eyes + molten mouth.
  ctx.shadowBlur = 0;
  for (const ex of [-24, 24]) {
    ctx.beginPath(); ctx.arc(ex, -22, 10, 0, 7); ctx.fillStyle = "#fff3c4"; ctx.fill();
    ctx.beginPath(); ctx.arc(ex, -22, 4.5, 0, 7); ctx.fillStyle = "#171019"; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 22, 22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 5; ctx.stroke();
  // Cracks of light.
  ctx.strokeStyle = "rgba(255,209,102,0.75)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-40, 40); ctx.lineTo(-18, 18); ctx.lineTo(-26, -2);
  ctx.moveTo(42, 44); ctx.lineTo(22, 24); ctx.stroke();
  ctx.restore();
  text(ctx, foe.name, rect.cx, rect.y + 238, 19, COLORS.cream);
  // HP bar.
  const bw = 168, bx = rect.cx - bw / 2, by = rect.y + 254;
  rr(ctx, bx, by, bw, 20, 10); ctx.fillStyle = "rgba(0,0,0,0.65)"; ctx.fill();
  rr(ctx, bx + 2, by + 2, (bw - 4) * Math.max(0, foe.hp / foe.maxHp), 16, 8);
  ctx.fillStyle = foe.hp / foe.maxHp > 0.35 ? COLORS.rose : "#ff2222"; ctx.fill();
  text(ctx, `${Math.max(0, foe.hp)}/${foe.maxHp}`, rect.cx, by + 11, 14, "#fff", "center", 900);
  const tags = [];
  if (foe.block) tags.push(`⬢${foe.block}`);
  if (foe.burn) tags.push(`♨Burn ${foe.burn}`);
  if (foe.vuln) tags.push(`Vuln ${foe.vuln}`);
  if (foe.weak) tags.push(`Weak ${foe.weak}`);
  if (foe.strength) tags.push(`▲STR ${foe.strength}`);
  if (tags.length) text(ctx, tags.join("   "), rect.cx, by + 36, 15, COLORS.gold);
}
function drawHero(ctx, g) {
  const x = 300, y = 318 + Math.sin(g.time * 2) * 3;
  ctx.save(); ctx.translate(x, y);
  // Cloak.
  const cloak = ctx.createLinearGradient(0, -90, 0, 90);
  cloak.addColorStop(0, "#14665e"); cloak.addColorStop(1, "#0b2e33");
  ctx.fillStyle = cloak; ctx.strokeStyle = COLORS.teal; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -92); ctx.quadraticCurveTo(56, -60, 48, 84);
  ctx.quadraticCurveTo(0, 102, -48, 84); ctx.quadraticCurveTo(-56, -60, 0, -92); ctx.fill(); ctx.stroke();
  // Hood + face.
  ctx.beginPath(); ctx.arc(0, -58, 34, 0, 7); ctx.fillStyle = "#f2c99a"; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -66, 38, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(30, -34); ctx.lineTo(-30, -34); ctx.closePath();
  ctx.fillStyle = "#0f4a44"; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -50, 25, 0, 7); ctx.fillStyle = "#f2c99a"; ctx.fill();
  for (const ex of [-10, 10]) { ctx.beginPath(); ctx.arc(ex, -52, 4, 0, 7); ctx.fillStyle = "#171019"; ctx.fill(); }
  ctx.beginPath(); ctx.arc(0, -38, 9, 0.1 * Math.PI, 0.9 * Math.PI); ctx.strokeStyle = "#8a5a3a"; ctx.lineWidth = 2.5; ctx.stroke();
  // Blowpipe with molten glass blob.
  ctx.strokeStyle = "#c9a98a"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(30, 6); ctx.lineTo(112, -34); ctx.stroke();
  const blob = ctx.createRadialGradient(124, -40, 3, 124, -40, 30);
  blob.addColorStop(0, "#fff3c4"); blob.addColorStop(0.5, COLORS.ember); blob.addColorStop(1, "rgba(255,77,77,0)");
  ctx.fillStyle = blob; ctx.beginPath(); ctx.arc(124, -40, 30, 0, 7); ctx.fill();
  ctx.restore();
  text(ctx, "Pell, Glassblower", x, y + 122, 18, COLORS.cream);
  const c = g.combat;
  const tags = [];
  if (c?.block) tags.push(`⬢ Block ${c.block}`);
  if (c?.strength) tags.push(`▲ STR ${c.strength}`);
  if (c?.thorns) tags.push(`Thorns ${c.thorns}`);
  if (c?.furnace) tags.push(`♜ Furnace ${c.furnace}`);
  if (c?.burn) tags.push(`♨ Burn ${c.burn}`);
  if (c?.weak) tags.push(`Weak ${c.weak}`);
  if (tags.length) text(ctx, tags.join("   "), x, y + 148, 16, COLORS.teal);
}
function drawMiniMap(ctx, g) {
  rr(ctx, 14, 62, 142, 404, 14);
  ctx.fillStyle = "rgba(10,6,12,0.78)"; ctx.fill();
  ctx.strokeStyle = "rgba(246,231,200,0.35)"; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, "MAP OF ROOMS", 85, 82, 14, COLORS.gold, "center", 900);
  const reach = new Set(reachableNodes(g));
  for (const row of g.map) for (const node of row) {
    const p = miniNodePos(node);
    for (const col of node.next) {
      const target = g.map[node.floor]?.find((n) => n.col === col);
      if (!target) continue;
      const q = miniNodePos(target);
      ctx.strokeStyle = "rgba(246,231,200,0.28)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    }
  }
  for (const row of g.map) for (const node of row) {
    const p = miniNodePos(node), meta = NODE_META[node.kind];
    ctx.beginPath(); ctx.arc(p.x, p.y, node.kind === "boss" ? 15 : 12, 0, 7);
    ctx.fillStyle = node.done ? "#3d5a4a" : g.node === node ? COLORS.gold : reach.has(node) ? meta.color : "#4a3042";
    ctx.fill(); ctx.strokeStyle = COLORS.cream; ctx.lineWidth = g.node === node ? 3 : 1.5; ctx.stroke();
    text(ctx, node.done ? "✓" : meta.icon, p.x, p.y + 1, 13, "#171019", "center", 900);
  }
  text(ctx, "boss ends run", 85, 452, 12.5, COLORS.rose, "center", 800);
}
function pile(ctx, x, y, label, count, color) {
  for (let i = 2; i >= 0; i--) {
    rr(ctx, x + i * 3, y - i * 3, 74, 102, 10);
    ctx.fillStyle = i === 0 ? "#32202e" : "#241722"; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  }
  text(ctx, "◆", x + 40, y + 38, 30, color);
  text(ctx, label, x + 40, y + 74, 14, COLORS.cream, "center", 900);
  text(ctx, String(count), x + 40, y + 94, 17, COLORS.gold, "center", 900);
}
function drawCombat(ctx, g) {
  const c = g.combat;
  drawMiniMap(ctx, g);
  drawHero(ctx, g);
  const foes = alive(g);
  foes.forEach((foe, i) => drawFoe(ctx, g, foe, foeRect(i, foes.length)));
  text(ctx, c.kind === "boss" ? "FINAL ROOM" : c.kind === "elite" ? "ELITE ROOM" : `ROOM ${g.floor}`, 735, 82, 20, COLORS.rose, "center", 900);
  text(ctx, `Turn ${c.turn}`, 735, 108, 16, COLORS.dim);
  // Message log.
  rr(ctx, 176, 62, 430, 58, 12); ctx.fillStyle = "rgba(10,6,12,0.66)"; ctx.fill();
  wrap(ctx, g.message, 391, 91, 404, 16, COLORS.cream, 20);
  // Energy orb.
  ctx.beginPath(); ctx.arc(226, 618, 52, 0, 7);
  const orb = ctx.createRadialGradient(208, 596, 6, 226, 618, 56);
  orb.addColorStop(0, "#fff3c4"); orb.addColorStop(0.55, COLORS.ember); orb.addColorStop(1, "#8a2408");
  ctx.fillStyle = orb; ctx.fill(); ctx.strokeStyle = COLORS.cream; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `${c.energy}/3`, 226, 612, 34, "#fff", "center", 900);
  text(ctx, "ENERGY", 226, 642, 13, "#fff", "center", 900);
  pile(ctx, 42, 572, "DECK", c.drawPile.length, COLORS.teal);
  pile(ctx, 1168, 592, "DISCARD", c.discard.length, COLORS.dim);
  // Hand.
  c.hand.forEach((inst, i) => {
    const rect = cardRect(i, c.hand.length, g.hoverCard, g.selected);
    drawCard(ctx, inst.id, rect, { key: String(i + 1), selected: g.selected === i, unplayable: CARDS[inst.id].cost > c.energy });
  });
  if (g.selected >= 0 && c.hand[g.selected]) {
    text(ctx, "Click a foe to strike, or press 1-5 / Esc", 640, 478, 18, COLORS.gold, "center", 900);
  }
  // End turn.
  rr(ctx, END_TURN.x, END_TURN.y, END_TURN.w, END_TURN.h, 16);
  ctx.fillStyle = COLORS.ember; ctx.fill(); ctx.strokeStyle = COLORS.cream; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, "END TURN ⏎", END_TURN.x + END_TURN.w / 2, END_TURN.y + 28, 21, "#fff", "center", 900);
}
function drawMapScreen(ctx, g) {
  text(ctx, "CHOOSE YOUR NEXT ROOM", 640, 88, 36, COLORS.cream, "center", 900);
  text(ctx, "Eight floors of kilns. The Kilnheart waits at the top and ends the run.", 640, 124, 18, COLORS.dim);
  const reach = new Set(reachableNodes(g));
  for (const row of g.map) for (const node of row) {
    const p = nodeRect(node);
    for (const col of node.next) {
      const target = g.map[node.floor]?.find((n) => n.col === col);
      if (!target) continue;
      const q = nodeRect(target);
      ctx.strokeStyle = reach.has(target) && g.node === node ? COLORS.gold : "rgba(246,231,200,0.3)";
      ctx.lineWidth = 3; ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.moveTo(p.cx, p.cy); ctx.lineTo(q.cx, q.cy); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  for (const row of g.map) for (const node of row) {
    const p = nodeRect(node), meta = NODE_META[node.kind];
    const isReach = reach.has(node), hover = g.hoverNode === node;
    rr(ctx, p.x, p.y, p.w, p.h, 16);
    ctx.fillStyle = node.done ? "#24402f" : isReach ? meta.color : "#2a1a28"; ctx.fill();
    ctx.strokeStyle = hover && isReach ? "#fff" : COLORS.cream; ctx.lineWidth = hover && isReach ? 4 : 2; ctx.stroke();
    text(ctx, node.done ? "✓" : meta.icon, p.cx, p.cy - 12, 26, node.done || isReach ? "#171019" : COLORS.dim, "center", 900);
    text(ctx, meta.label, p.cx, p.cy + 16, 13, node.done || isReach ? "#171019" : COLORS.dim, "center", 900);
  }
  text(ctx, `Deck ${g.deck.length} cards · ♥ ${g.hp}/${g.maxHp} · ${g.gold} gold`, 640, 692, 18, COLORS.teal);
}
function drawChoices(ctx, g, title, sub) {
  text(ctx, title, 640, 110, 40, COLORS.cream, "center", 900);
  wrap(ctx, sub, 640, 158, 900, 19, COLORS.dim, 24);
  g.choices.forEach((choice, i) => {
    const rect = choiceRect(i, g.choices.length);
    if (choice.type === "card") drawCard(ctx, choice.id, { ...rect, h: 290 }, { key: String(i + 1) });
    else if (choice.type === "relic") {
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 16); ctx.fillStyle = "#2e2140"; ctx.fill();
      ctx.strokeStyle = COLORS.violet; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, choice.relic.icon, rect.x + rect.w / 2, rect.y + 80, 72, COLORS.violet);
      text(ctx, choice.relic.name, rect.x + rect.w / 2, rect.y + 150, 23, COLORS.cream);
      wrap(ctx, choice.relic.text, rect.x + rect.w / 2, rect.y + 196, rect.w - 30, 17, COLORS.dim, 22);
      text(ctx, "RELIC — click to claim", rect.x + rect.w / 2, rect.y + 258, 14, COLORS.violet, "center", 900);
    } else {
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 16); ctx.fillStyle = "#2a1a28"; ctx.fill();
      ctx.strokeStyle = COLORS.violet; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, "?", rect.x + rect.w / 2, rect.y + 74, 64, COLORS.violet);
      wrap(ctx, choice.label, rect.x + rect.w / 2, rect.y + 146, rect.w - 28, 22, COLORS.cream, 26);
      wrap(ctx, choice.sub, rect.x + rect.w / 2, rect.y + 206, rect.w - 28, 16, COLORS.dim, 21);
    }
  });
}
function bigButton(ctx, label) {
  rr(ctx, BIG_BUTTON.x, BIG_BUTTON.y, BIG_BUTTON.w, BIG_BUTTON.h, 18);
  ctx.fillStyle = COLORS.ember; ctx.fill(); ctx.strokeStyle = COLORS.cream; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, label, 640, BIG_BUTTON.y + 32, 24, "#fff", "center", 900);
}
function drawTitle(ctx, g) {
  text(ctx, "EMBERGLASS", 640, 150, 96, COLORS.gold, "center", 900);
  text(ctx, "a roguelike deckbuilder in eight kiln rooms", 640, 216, 26, COLORS.cream);
  wrap(ctx, "Pell the glassblower climbs a burning glasshouse. Build a deck from shards and embers, read each foe's intent before it strikes, choose your road room by room, and crack the Kilnheart to end the run.", 640, 282, 820, 20, COLORS.dim, 27);
  // Preview fan of starter cards.
  ["kindle", "shard", "guard", "fan"].forEach((id, i) => {
    drawCard(ctx, id, { x: 352 + i * 150, y: 348, w: 138, h: 190, tilt: (i - 1.5) * 0.05 }, {});
  });
  bigButton(ctx, "BEGIN THE RUN ⏎");
  text(ctx, "Click cards or press 1-5 · E ends turn · D views deck", 640, 664, 17, COLORS.dim);
}
function drawEnd(ctx, g) {
  text(ctx, g.won ? "THE KILN GOES DARK" : "SHATTERED", 640, 170, 72, g.won ? COLORS.gold : COLORS.rose, "center", 900);
  wrap(ctx, g.won
    ? "The Kilnheart cracks into a thousand cooling panes. Pell walks out under a quiet sky, deck heavy with glass that will never burn again."
    : "The kilns keep burning. Somewhere in the ash, a new deck is already being shuffled.", 640, 252, 800, 21, COLORS.cream, 28);
  const stats = [
    [`Floors cleared`, `${g.won ? 8 : Math.max(0, g.floor - 1)}/8`],
    [`Foes shattered`, String(g.kills)],
    [`Turns played`, String(g.turns)],
    [`Deck size`, `${g.deck.length} cards`],
    [`Gold`, String(g.gold)],
    [`Relics`, g.relics.length ? g.relics.map((id) => RELICS.find((r) => r.id === id)?.name).join(", ") : "none"],
  ];
  stats.forEach(([k, v], i) => {
    const y = 330 + i * 38;
    text(ctx, k, 520, y, 20, COLORS.dim, "right");
    text(ctx, v, 545, y, 20, COLORS.cream, "left", 900);
  });
  bigButton(ctx, "NEW RUN ⏎");
}
function drawDeckOverlay(ctx, g) {
  ctx.fillStyle = "rgba(8,4,10,0.88)"; ctx.fillRect(0, 0, W, H);
  text(ctx, `YOUR DECK — ${g.deck.length} CARDS`, 640, 78, 36, COLORS.gold, "center", 900);
  const counts = deckCounts(g);
  counts.forEach(([id, n], i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 150 + col * 255, y = 130 + row * 64;
    const card = CARDS[id];
    rr(ctx, x, y, 238, 54, 12); ctx.fillStyle = "#2a1a28"; ctx.fill();
    ctx.strokeStyle = card.color; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, `${card.icon} ${card.name}`, x + 14, y + 20, 17, COLORS.cream, "left");
    text(ctx, `cost ${card.cost} · ${card.kind}`, x + 14, y + 40, 13, COLORS.dim, "left", 600);
    text(ctx, `x${n}`, x + 220, y + 28, 22, COLORS.gold, "right", 900);
  });
  text(ctx, "Press D or click to close", 640, 678, 17, COLORS.dim);
}
export function render(ctx, g) {
  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  backdrop(ctx, g);
  if (g.screen === "title") drawTitle(ctx, g);
  else {
    topBar(ctx, g);
    if (g.screen === "combat") drawCombat(ctx, g);
    else if (g.screen === "map") drawMapScreen(ctx, g);
    else if (g.screen === "reward") {
      drawChoices(ctx, g, "CHOOSE A CARD", g.message);
      text(ctx, "Press S or click here to skip", 640, 606, 18, COLORS.dim);
      rr(ctx, 520, 578, 240, 48, 14); ctx.strokeStyle = COLORS.dim; ctx.lineWidth = 2; ctx.stroke();
    } else if (g.screen === "event") drawChoices(ctx, g, "AN OMEN", g.eventText);
    else if (g.screen === "rest") {
      text(ctx, "REST ALCOVE", 640, 130, 44, COLORS.teal, "center", 900);
      wrap(ctx, g.message + " Heal deeply, or forge a relic from cooling glass.", 640, 190, 800, 20, COLORS.dim, 26);
      g.choices = [];
      [["☾  REST", `Heal ${Math.round(g.maxHp * 0.3)} HP (30%)`, COLORS.teal],
       ["⚒  FORGE", "Gain a random relic", COLORS.violet]].forEach(([label, sub, color], i) => {
        const rect = choiceRect(i, 2);
        rr(ctx, rect.x, rect.y, rect.w, rect.h, 16); ctx.fillStyle = "#241722"; ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
        text(ctx, label, rect.x + rect.w / 2, rect.y + 100, 34, color, "center", 900);
        wrap(ctx, sub, rect.x + rect.w / 2, rect.y + 170, rect.w - 30, 19, COLORS.cream, 24);
        text(ctx, `press ${i + 1}`, rect.x + rect.w / 2, rect.y + 248, 15, COLORS.dim);
      });
    } else if (g.screen === "shop") {
      text(ctx, "THE MOLE'S STALL", 640, 104, 42, COLORS.gold, "center", 900);
      wrap(ctx, g.message, 640, 150, 900, 18, COLORS.dim, 23);
      g.shopStock.forEach((item, i) => {
        const rect = choiceRect(i, 3);
        drawCard(ctx, item.id, { ...rect, h: 260 }, { key: String(i + 1), unplayable: item.sold || g.gold < item.price });
        text(ctx, item.sold ? "SOLD" : `${item.price} gold`, rect.x + rect.w / 2, rect.y + 286, 21,
          item.sold ? COLORS.dim : g.gold >= item.price ? COLORS.gold : COLORS.rose, "center", 900);
      });
      bigButton(ctx, "LEAVE SHOP");
    } else if (g.screen === "victory" || g.screen === "defeat") drawEnd(ctx, g);
  }
  // Floaters.
  for (const f of g.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.15);
    text(ctx, f.text, f.x, f.y - f.t * 56, 26, f.color, "center", 900);
    ctx.globalAlpha = 1;
  }
  if (g.flash > 0) { ctx.fillStyle = `rgba(255,40,60,${g.flash * 0.22})`; ctx.fillRect(0, 0, W, H); }
  if (g.showDeck) drawDeckOverlay(ctx, g);
  ctx.restore();
}
