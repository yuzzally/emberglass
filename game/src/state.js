// Run state and rules: branching room map, turn-based card combat, rewards.
// Screens: title -> map -> combat -> reward/rest/shop/event -> map ... -> boss -> victory/defeat.
import { CARDS, FOES, HERO, RELICS, REWARD_POOL, STARTER_DECK } from "./config.js";
import { makeRng } from "./random.js";
import { sfx } from "./audio.js";

export const FLOORS = 8; // floor 8 is the boss; clearing it ends the run
let uid = 1;
const cardInst = (id) => ({ uid: uid++, id });

export function newRun(seed) {
  const rng = makeRng(seed);
  const g = {
    seed, rng, screen: "title", floor: 0, gold: 60, kills: 0, turns: 0,
    hp: HERO.maxHp, maxHp: HERO.maxHp, deck: STARTER_DECK.map(cardInst),
    relics: [], map: buildMap(rng), node: null, combat: null, choices: [],
    message: "", log: [], floaters: [], shake: 0, flash: 0, time: 0,
    selected: -1, hoverCard: -1, hoverNode: null, showDeck: false, won: false,
    shopStock: [], eventText: "",
  };
  return g;
}

// 8 floors, 3 columns, edges to same/adjacent column next floor. Floor 8: one boss room.
export function buildMap(rng) {
  const rows = [];
  const kinds = ["fight", "fight", "fight", "elite", "rest", "shop", "event"];
  for (let f = 1; f < FLOORS; f++) {
    const row = [];
    for (let c = 0; c < 3; c++) {
      let kind = f === 1 ? "fight" : rng.pick(kinds);
      if (f === FLOORS - 1 && c === 1) kind = "rest"; // a breather before the boss
      row.push({ floor: f, col: c, kind, done: false, next: [] });
    }
    rows.push(row);
  }
  rows.push([{ floor: FLOORS, col: 1, kind: "boss", done: false, next: [] }]);
  for (let f = 0; f < rows.length - 1; f++) {
    for (const node of rows[f]) {
      const targets = rows[f + 1].filter((n) => Math.abs(n.col - node.col) <= 1);
      node.next = targets.map((n) => n.col);
      if (!node.next.length) node.next = [rows[f + 1][0].col];
    }
  }
  return rows;
}
export function reachableNodes(g) {
  if (!g.node) return g.map[0];
  const nextRow = g.map[g.node.floor]; // floor is 1-based; next row index = floor
  if (!nextRow) return [];
  return nextRow.filter((n) => g.node.next.includes(n.col));
}

function spawnFoe(g, id, scale = 1) {
  const base = FOES[id];
  const hp = Math.round(g.rng.int(base.hp[0], base.hp[1]) * scale);
  const foe = { id, name: base.name, color: base.color, shape: base.shape, hp, maxHp: hp,
    block: 0, strength: 0, burn: 0, vuln: 0, weak: 0, intent: null, hitFlash: 0 };
  rollIntent(g, foe);
  return foe;
}
function rollIntent(g, foe) {
  const [kind, amount] = g.rng.weighted(FOES[foe.id].moves);
  foe.intent = { kind, amount };
}
export function intentLabel(foe) {
  const i = foe.intent; if (!i) return "";
  if (i.kind === "attack") return `⚔ ${Math.max(0, i.amount + foe.strength - (foe.weak > 0 ? 2 : 0))}`;
  if (i.kind === "block") return `⬢ ${i.amount}`;
  if (i.kind === "buff") return `▲ +${i.amount} STR`;
  if (i.kind === "debuff") return "▼ WEAKEN";
  if (i.kind === "burn") return `♨ BURN ${i.amount}`;
  return i.kind;
}

export function enterNode(g, node) {
  g.node = node; g.floor = node.floor; g.selected = -1;
  if (node.kind === "fight" || node.kind === "elite" || node.kind === "boss") startCombat(g, node.kind);
  else if (node.kind === "rest") { g.screen = "rest"; g.message = "A quiet alcove. The kilns cool here."; }
  else if (node.kind === "shop") openShop(g);
  else if (node.kind === "event") openEvent(g);
}
function encounterFor(g, kind) {
  const f = g.floor;
  if (kind === "boss") return [spawnFoe(g, "kilnheart")];
  if (kind === "elite") return [spawnFoe(g, g.rng.pick(["golem", "hound"]), 1.25), spawnFoe(g, "mite")];
  const pool = f <= 2 ? [["imp"], ["mite", "mite"], ["imp", "mite"]]
    : f <= 4 ? [["imp", "imp"], ["wraith"], ["hound"], ["mite", "imp", "mite"]]
    : [["wraith", "imp"], ["golem"], ["hound", "mite"], ["wraith", "hound"]];
  return g.rng.pick(pool).map((id) => spawnFoe(g, id, 1 + f * 0.04));
}
export function startCombat(g, kind) {
  const c = {
    kind, foes: encounterFor(g, kind), turn: 0, energy: HERO.energy, block: 0,
    strength: 0, thorns: 0, furnace: 0, cathedral: 0, weak: 0, burn: 0,
    drawPile: g.rng.shuffle(g.deck.map((d) => cardInst(d.id))), hand: [], discard: [], exhaust: [],
    busy: false,
  };
  g.combat = c; g.screen = "combat"; g.selected = -1;
  if (g.relics.includes("tongs")) c.block += 6;
  log(g, kind === "boss" ? "The Kilnheart wakes. End the run, or it ends you." : `Floor ${g.floor}: ${c.foes.map((f) => f.name).join(" + ")}`);
  startTurn(g, true);
}
function drawCards(g, n) {
  const c = g.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = g.rng.shuffle(c.discard); c.discard = [];
      log(g, "Discard shuffled back into the deck.");
    }
    c.hand.push(c.drawPile.pop());
  }
}
function startTurn(g, first = false) {
  const c = g.combat;
  c.turn++; g.turns++;
  c.energy = HERO.energy;
  if (!first) c.block = 0;
  if (c.cathedral) c.block += c.cathedral;
  if (c.furnace) for (const f of alive(g)) { f.burn += c.furnace; floater(g, f, `♨${c.furnace}`, "#ff7a33"); }
  drawCards(g, HERO.handSize + (first && g.relics.includes("bellows") ? 1 : 0));
  g.selected = -1;
  sfx.turn();
}
export const alive = (g) => g.combat.foes.filter((f) => f.hp > 0);
export function log(g, text) { g.log.push(text); if (g.log.length > 6) g.log.shift(); g.message = text; }
export function floater(g, target, text, color) {
  g.floaters.push({ target, text, color, t: 0, x: (target && target._x) || 640, y: (target && target._y) || 300 });
}

function damageFoe(g, foe, raw) {
  let dmg = Math.max(0, raw + (g.combat.strength || 0) - (g.combat.weak > 0 ? 2 : 0));
  if (foe.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked; dmg -= blocked;
  foe.hp -= dmg; foe.hitFlash = 1;
  floater(g, foe, blocked && !dmg ? `⬢${blocked}` : `-${dmg}`, dmg ? "#ffd166" : "#9ad1ff");
  if (foe.hp <= 0) { g.kills++; log(g, `${foe.name} shatters into cooling shards.`); }
  return dmg;
}
export function canPlay(g, idx) {
  const c = g.combat; if (!c || g.screen !== "combat") return false;
  const inst = c.hand[idx]; if (!inst) return false;
  return CARDS[inst.id].cost <= c.energy;
}
export function needsTarget(inst) {
  const fx = CARDS[inst.id].fx;
  return Boolean(fx.dmg || fx.burn || fx.vuln || fx.weak || fx.burnDmg);
}
// Play hand[idx] at foe (foe may be null for untargeted cards). Returns true if played.
export function playCard(g, idx, foe = null) {
  const c = g.combat; if (!c || !canPlay(g, idx)) return false;
  const inst = c.hand[idx], card = CARDS[inst.id], fx = card.fx;
  if (needsTarget(inst) && (!foe || foe.hp <= 0)) foe = alive(g)[0];
  c.energy -= card.cost;
  c.hand.splice(idx, 1);
  (card.exhaust || card.kind === "power" ? c.exhaust : c.discard).push(inst);
  g.selected = -1; sfx.card();
  if (fx.dmg) { for (let h = 0; h < (fx.hits || 1); h++) damageFoe(g, foe, fx.dmg); sfx.hit(); g.shake = Math.max(g.shake, 4); }
  if (fx.dmgAll) { for (const f of alive(g)) damageFoe(g, f, fx.dmgAll); sfx.hit(); g.shake = 7; }
  if (fx.burnDmg && foe) { damageFoe(g, foe, foe.burn * fx.burnDmg); sfx.burn(); }
  if (fx.burn && foe) { foe.burn += fx.burn; floater(g, foe, `♨${fx.burn}`, "#ff7a33"); sfx.burn(); }
  if (fx.burnAll) for (const f of alive(g)) f.burn += fx.burnAll;
  if (fx.vuln && foe) { foe.vuln += fx.vuln; floater(g, foe, "VULNERABLE", "#a78bfa"); }
  if (fx.weak && foe) { foe.weak += fx.weak; floater(g, foe, "WEAK", "#62b6ff"); }
  if (fx.block) { c.block += fx.block; sfx.block(); floater(g, null, `⬢ +${fx.block}`, "#43d9c3"); }
  if (fx.thorns) c.thorns += fx.thorns;
  if (fx.strength) c.strength += fx.strength;
  if (fx.furnace) c.furnace += fx.furnace;
  if (fx.cathedral) c.cathedral += fx.cathedral;
  if (fx.energy) c.energy += fx.energy;
  if (fx.heal) { g.hp = Math.min(g.maxHp, g.hp + fx.heal); floater(g, null, `♥ +${fx.heal}`, "#8fe388"); }
  if (fx.selfDmg) { g.hp -= fx.selfDmg; g.flash = 0.6; sfx.hurt(); }
  if (fx.draw) drawCards(g, fx.draw);
  log(g, `Played ${card.name}.`);
  afterAction(g);
  return true;
}
function afterAction(g) {
  if (g.hp <= 0) return defeat(g);
  if (g.combat && !alive(g).length) winCombat(g);
}
export function endTurn(g) {
  const c = g.combat; if (!c || g.screen !== "combat") return;
  c.discard.push(...c.hand); c.hand = []; g.selected = -1;
  // Burn ticks before foes act; then each foe performs its shown intent.
  for (const foe of alive(g)) {
    if (foe.burn > 0) {
      const tick = foe.burn + (g.relics.includes("lens") ? 2 : 0);
      foe.hp -= tick; foe.hitFlash = 1;
      floater(g, foe, `♨ -${tick}`, "#ff7a33"); sfx.burn();
      foe.burn = Math.max(0, foe.burn - 1);
      if (foe.hp <= 0) { g.kills++; log(g, `${foe.name} melts down.`); }
    }
  }
  if (!alive(g).length) return winCombat(g);
  if (c.burn > 0) { g.hp -= c.burn; c.burn = Math.max(0, c.burn - 1); g.flash = 0.6; }
  for (const foe of alive(g)) {
    const i = foe.intent;
    if (i.kind === "attack") {
      let dmg = Math.max(0, i.amount + foe.strength - (foe.weak > 0 ? 2 : 0) - (c.weak > 0 ? 0 : 0));
      const blocked = Math.min(c.block, dmg);
      c.block -= blocked; dmg -= blocked; g.hp -= dmg;
      floater(g, null, dmg ? `-${dmg} HP` : `⬢ blocked`, dmg ? "#ff5d7a" : "#9ad1ff");
      if (dmg) { g.flash = 0.8; g.shake = 6; sfx.hurt(); } else sfx.block();
      if (c.thorns) damageFoe(g, foe, c.thorns);
      log(g, `${foe.name} attacks for ${i.amount + foe.strength}${blocked ? ` (${blocked} blocked)` : ""}.`);
    } else if (i.kind === "block") { foe.block += i.amount; log(g, `${foe.name} hardens (+${i.amount} Block).`); }
    else if (i.kind === "buff") { foe.strength += i.amount; log(g, `${foe.name} stokes itself (+${i.amount} Strength).`); }
    else if (i.kind === "debuff") { c.weak += 1; log(g, `${foe.name} chokes you with ash. Weak: your attacks deal 2 less.`); }
    else if (i.kind === "burn") { c.burn += i.amount; log(g, `${foe.name} sets you smouldering (Burn ${c.burn}).`); sfx.burn(); }
    if (foe.vuln > 0) foe.vuln--;
    if (foe.weak > 0) foe.weak--;
    rollIntent(g, foe);
    if (g.hp <= 0) return defeat(g);
  }
  if (c.weak > 0) c.weak--;
  if (!alive(g).length) return winCombat(g);
  startTurn(g);
}
function winCombat(g) {
  const kind = g.combat.kind;
  g.node.done = true;
  if (g.relics.includes("gloves")) g.hp = Math.min(g.maxHp, g.hp + 4);
  if (kind === "boss") {
    g.won = true; g.screen = "victory"; sfx.win();
    log(g, "The Kilnheart cracks, cools, and goes dark. The run ends in victory.");
    return;
  }
  const gold = kind === "elite" ? g.rng.int(35, 55) : g.rng.int(14, 26);
  g.gold += gold;
  const pool = g.rng.shuffle(REWARD_POOL);
  g.choices = pool.slice(0, 3).map((id) => ({ type: "card", id }));
  if (kind === "elite") {
    const unowned = RELICS.filter((r) => !g.relics.includes(r.id));
    if (unowned.length) g.choices.push({ type: "relic", relic: g.rng.pick(unowned) });
  }
  g.screen = "reward";
  log(g, `Victory. +${gold} gold. Choose a card for your deck${kind === "elite" ? " and claim a relic" : ""}.`);
  sfx.coin();
}
export function takeReward(g, idx) {
  const choice = g.choices[idx];
  if (choice && choice.type === "card") { g.deck.push(cardInst(choice.id)); log(g, `${CARDS[choice.id].name} added to your deck (${g.deck.length} cards).`); }
  if (choice && choice.type === "relic") gainRelic(g, choice.relic);
  // Elite: card first, then relic remains claimable; simple flow: take both screens in sequence.
  if (g.combat && g.combat.kind === "elite" && choice && choice.type === "card") {
    const relicChoice = g.choices.find((c) => c.type === "relic");
    if (relicChoice) { g.choices = [relicChoice]; return; }
  }
  g.choices = []; g.screen = "map";
}
export function skipReward(g) {
  const relicChoice = g.choices.find((c) => c.type === "relic");
  if (relicChoice && g.combat && g.combat.kind === "elite") { g.choices = [relicChoice]; return; }
  g.choices = []; g.screen = "map"; log(g, "You leave the shards where they fell.");
}
function gainRelic(g, relic) {
  g.relics.push(relic.id);
  if (relic.id === "heart") { g.maxHp += 12; g.hp = Math.min(g.maxHp, g.hp + 12); }
  log(g, `Relic claimed: ${relic.name}. ${relic.text}`); sfx.coin();
}
export function restChoice(g, what) {
  if (what === "heal") { const n = Math.round(g.maxHp * 0.3); g.hp = Math.min(g.maxHp, g.hp + n); log(g, `You rest and mend (+${n} HP).`); }
  if (what === "forge") {
    const unowned = RELICS.filter((r) => !g.relics.includes(r.id));
    if (unowned.length) gainRelic(g, g.rng.pick(unowned)); else { g.gold += 40; log(g, "No relics left to forge; you pocket 40 gold."); }
  }
  g.node.done = true; g.screen = "map";
}
function openShop(g) {
  g.screen = "shop";
  g.shopStock = g.rng.shuffle(REWARD_POOL).slice(0, 3).map((id) => ({
    id, price: CARDS[id].rarity === "rare" ? 95 : CARDS[id].rarity === "uncommon" ? 65 : 45, sold: false,
  }));
  g.message = "A mole in smoked-glass goggles tends the stall. \"Fine shards, fair prices.\"";
}
export function buyCard(g, idx) {
  const item = g.shopStock[idx];
  if (!item || item.sold || g.gold < item.price) return false;
  g.gold -= item.price; item.sold = true;
  g.deck.push(cardInst(item.id)); sfx.coin();
  log(g, `Bought ${CARDS[item.id].name} for ${item.price} gold. Deck: ${g.deck.length} cards.`);
  return true;
}
export function leaveShop(g) { g.node.done = true; g.screen = "map"; }
function openEvent(g) {
  g.screen = "event";
  g.eventText = g.rng.pick([
    "A cracked mirror shows Pell older, scarred, and smiling. It offers a trade.",
    "A vent breathes sweet, hot air. Something glints inside the ash.",
    "An old glassblower's bench, still warm. Tools laid out in a careful row.",
  ]);
  g.choices = [
    { type: "event", id: "blood", label: "Offer 8 HP", sub: "Gain a random rare card" },
    { type: "event", id: "dig", label: "Dig in the ash", sub: "Gain 45 gold, take 4 damage" },
    { type: "event", id: "leave", label: "Walk on", sub: "Heal 6 HP" },
  ];
}
export function eventChoice(g, idx) {
  const c = g.choices[idx]; if (!c) return;
  if (c.id === "blood") {
    g.hp -= 8;
    const rares = REWARD_POOL.filter((id) => CARDS[id].rarity === "rare");
    const id = g.rng.pick(rares); g.deck.push(cardInst(id));
    log(g, `The mirror takes its price. ${CARDS[id].name} joins your deck.`);
  } else if (c.id === "dig") { g.gold += 45; g.hp -= 4; log(g, "Ash bites, but the glint was gold (+45)."); sfx.coin(); }
  else { g.hp = Math.min(g.maxHp, g.hp + 6); log(g, "You walk on, breathing easier (+6 HP)."); }
  g.node.done = true; g.choices = [];
  if (g.hp <= 0) return defeat(g);
  g.screen = "map";
}
function defeat(g) {
  g.won = false; g.screen = "defeat"; sfx.lose();
  log(g, "Pell shatters. The kilns keep burning without you.");
}
export function deckCounts(g) {
  const counts = {};
  for (const d of g.deck) counts[d.id] = (counts[d.id] || 0) + 1;
  return Object.entries(counts).sort((a, b) => CARDS[a[0]].name.localeCompare(CARDS[b[0]].name));
}
