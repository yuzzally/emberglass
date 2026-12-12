// Keyboard and mouse: click cards then foes, or drive everything from keys.
import { BIG_BUTTON, END_TURN, cardRect, choiceRect, foeRect, nodeRect } from "./render.js";
import { alive, buyCard, canPlay, endTurn, enterNode, eventChoice, leaveShop, needsTarget, playCard, reachableNodes, restChoice, skipReward, takeReward } from "./state.js";
import { toggleMute } from "./audio.js";

const inside = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

export function attachInput(canvas, g, hooks) {
  const pos = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return { x: (ev.clientX - rect.left) * (1280 / rect.width), y: (ev.clientY - rect.top) * (720 / rect.height) };
  };
  function tryPlay(idx, foe = null) {
    const inst = g.combat?.hand[idx];
    if (!inst || !canPlay(g, idx)) return;
    if (needsTarget(inst) && !foe && alive(g).length > 1) { g.selected = idx; return; }
    playCard(g, idx, foe || alive(g)[0]);
  }
  canvas.addEventListener("mousemove", (ev) => {
    const { x, y } = pos(ev);
    g.hoverCard = -1; g.hoverNode = null;
    if (g.screen === "combat" && g.combat) {
      g.combat.hand.forEach((_, i) => {
        if (inside(x, y, cardRect(i, g.combat.hand.length, g.hoverCard, g.selected))) g.hoverCard = i;
      });
    }
    if (g.screen === "map") for (const node of reachableNodes(g)) if (inside(x, y, nodeRect(node))) g.hoverNode = node;
  });
  canvas.addEventListener("click", (ev) => {
    const { x, y } = pos(ev);
    if (g.showDeck) { g.showDeck = false; return; }
    if (g.screen === "title" || g.screen === "victory" || g.screen === "defeat") {
      if (inside(x, y, BIG_BUTTON)) hooks.startRun(g.screen !== "title");
      return;
    }
    if (g.screen === "map") {
      for (const node of reachableNodes(g)) if (inside(x, y, nodeRect(node))) { enterNode(g, node); return; }
      return;
    }
    if (g.screen === "combat" && g.combat) {
      if (inside(x, y, END_TURN)) { endTurn(g); return; }
      const foes = alive(g);
      for (let i = 0; i < foes.length; i++) {
        if (inside(x, y, foeRect(i, foes.length)) && g.selected >= 0) { tryPlay(g.selected, foes[i]); return; }
      }
      for (let i = g.combat.hand.length - 1; i >= 0; i--) {
        if (inside(x, y, cardRect(i, g.combat.hand.length, g.hoverCard, g.selected))) {
          if (g.selected === i) { g.selected = -1; return; }
          tryPlay(i);
          return;
        }
      }
      g.selected = -1;
      return;
    }
    if (g.screen === "reward") {
      if (inside(x, y, { x: 520, y: 578, w: 240, h: 48 })) { skipReward(g); return; }
      g.choices.forEach((_, i) => { if (inside(x, y, choiceRect(i, g.choices.length))) takeReward(g, i); });
      return;
    }
    if (g.screen === "event") {
      g.choices.forEach((_, i) => { if (inside(x, y, choiceRect(i, g.choices.length))) eventChoice(g, i); });
      return;
    }
    if (g.screen === "rest") {
      if (inside(x, y, choiceRect(0, 2))) restChoice(g, "heal");
      else if (inside(x, y, choiceRect(1, 2))) restChoice(g, "forge");
      return;
    }
    if (g.screen === "shop") {
      if (inside(x, y, BIG_BUTTON)) { leaveShop(g); return; }
      g.shopStock.forEach((_, i) => { if (inside(x, y, choiceRect(i, 3))) buyCard(g, i); });
    }
  });
  window.addEventListener("keydown", (ev) => {
    const key = ev.key.toLowerCase();
    if (key === "m") { toggleMute(); return; }
    if (key === "d") { g.showDeck = !g.showDeck; return; }
    if (key === "r" && g.screen !== "title") { hooks.startRun(true); return; }
    if (g.showDeck) { if (key === "escape") g.showDeck = false; return; }
    if (key === "enter" || key === " ") {
      if (g.screen === "title") hooks.startRun(false);
      else if (g.screen === "victory" || g.screen === "defeat") hooks.startRun(true);
      else if (g.screen === "combat") endTurn(g);
      ev.preventDefault(); return;
    }
    if (key === "e" && g.screen === "combat") { endTurn(g); return; }
    if (key === "escape") { g.selected = -1; return; }
    if (key === "s" && g.screen === "reward") { skipReward(g); return; }
    const num = parseInt(key, 10);
    if (num >= 1 && num <= 9) {
      const idx = num - 1;
      if (g.screen === "combat") tryPlay(idx);
      else if (g.screen === "reward" && g.choices[idx]) takeReward(g, idx);
      else if (g.screen === "event" && g.choices[idx]) eventChoice(g, idx);
      else if (g.screen === "rest") restChoice(g, idx === 0 ? "heal" : "forge");
      else if (g.screen === "shop" && g.shopStock[idx]) buyCard(g, idx);
      else if (g.screen === "map") { const nodes = reachableNodes(g); if (nodes[idx]) enterNode(g, nodes[idx]); }
    }
    if ((key === "arrowleft" || key === "arrowright") && g.screen === "combat" && g.selected >= 0) {
      const foes = alive(g);
      tryPlay(g.selected, key === "arrowleft" ? foes[0] : foes[foes.length - 1]);
    }
  });
}
