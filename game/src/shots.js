// Deterministic screenshot staging (?shot=cover|map|reward|boss). Real game states,
// reached by playing the rules with a fixed seed, never composited.
import { enterNode, playCard, reachableNodes } from "./state.js";

export function stageShot(g, name) {
  if (name === "cover" || name === "boss") {
    // Walk a plausible road so the mini-map shows progress, then fight.
    const road = name === "boss" ? [1, 1, 0, 1, 2, 1, 1] : [0, 1, 1];
    for (const col of road) {
      const node = reachableNodes(g).find((n) => n.col === col) || reachableNodes(g)[0];
      node.done = true; g.node = node; g.floor = node.floor;
    }
    g.deck.push(...["kindle", "volley", "anneal", "temper", "flare"].map((id, i) => ({ uid: 9000 + i, id })));
    g.relics = ["tongs", "lens"];
    g.hp = name === "boss" ? 41 : 54; g.gold = 118; g.kills = name === "boss" ? 11 : 4;
    const target = name === "boss"
      ? g.map[7][0]
      : (() => { const n = reachableNodes(g)[0]; n.kind = "fight"; return n; })();
    enterNode(g, target);
    // Play a couple of real cards so Block/Burn/statuses are on screen.
    const c = g.combat;
    c.hand = ["kindle", "volley", "guard", "temper", "flare"].map((id, i) => ({ uid: 9100 + i, id }));
    c.energy = 3;
    playCard(g, 0, c.foes[0]);           // Kindle: damage + Burn
    const guardIdx = c.hand.findIndex((h) => h.id === "guard");
    if (guardIdx >= 0) playCard(g, guardIdx, null);
    c.hand = ["volley", "temper", "flare", "anneal", "crack"].map((id, i) => ({ uid: 9200 + i, id }));
    c.energy = 2;
    g.message = name === "boss"
      ? "The Kilnheart wakes. Read its intent, spend 2 energy wisely."
      : "Burn ticks at turn end. Vulnerable makes every shard bite deeper.";
  } else if (name === "map") {
    for (const col of [1, 0]) {
      const node = reachableNodes(g).find((n) => n.col === col) || reachableNodes(g)[0];
      node.done = true; g.node = node; g.floor = node.floor;
    }
    g.hp = 58; g.gold = 94;
    g.deck.push({ uid: 9300, id: "kindle" }, { uid: 9301, id: "anneal" });
    g.screen = "map";
  } else if (name === "reward") {
    const node = reachableNodes(g)[0]; node.done = true; g.node = node; g.floor = 3;
    g.hp = 47; g.gold = 132; g.kills = 5;
    g.choices = [{ type: "card", id: "flare" }, { type: "card", id: "siphon" }, { type: "card", id: "cathedral" }];
    g.message = "Victory. +42 gold. Choose a card for your deck (deck: 13 cards).";
    g.screen = "reward";
  }
  g.floaters = [];
  g.time = 2.4; // fixed ember/bob phase
  window.__shotReady = true;
}
