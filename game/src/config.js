// EMBERGLASS tuning: cards, foes, relics, palette. One job: data the rules read.
export const VIEW = { w: 1280, h: 720 };
export const HERO = { name: "Pell, Glassblower", maxHp: 72, energy: 3, handSize: 5 };
export const COLORS = {
  ink: "#171019", panel: "#241722", panel2: "#32202e", cream: "#f6e7c8", dim: "#c9a98a",
  ember: "#ff7a33", gold: "#ffc857", teal: "#43d9c3", rose: "#ff5d7a", violet: "#a78bfa",
  green: "#8fe388", blue: "#62b6ff", red: "#ff4d4d",
};
// kind: attack | skill | power. fx keys are read by applyCard in state.js.
export const CARDS = {
  shard:    { name: "Glass Shard", cost: 1, kind: "attack", rarity: "starter", icon: "◆", color: "#62b6ff", text: "Deal 6 damage.", fx: { dmg: 6 } },
  guard:    { name: "Kiln Guard", cost: 1, kind: "skill", rarity: "starter", icon: "⬢", color: "#43d9c3", text: "Gain 5 Block.", fx: { block: 5 } },
  kindle:   { name: "Kindle", cost: 1, kind: "attack", rarity: "common", icon: "♨", color: "#ff7a33", text: "Deal 4 damage. Apply 3 Burn.", fx: { dmg: 4, burn: 3 } },
  fan:      { name: "Bellows Fan", cost: 0, kind: "skill", rarity: "common", icon: "≋", color: "#ffc857", text: "Draw 1 card. Gain 1 Energy.", fx: { draw: 1, energy: 1 }, exhaust: true },
  anneal:   { name: "Anneal", cost: 1, kind: "skill", rarity: "common", icon: "◐", color: "#43d9c3", text: "Gain 8 Block. Draw 1.", fx: { block: 8, draw: 1 } },
  volley:   { name: "Shard Volley", cost: 1, kind: "attack", rarity: "common", icon: "✦", color: "#62b6ff", text: "Deal 3 damage 3 times.", fx: { dmg: 3, hits: 3 } },
  crack:    { name: "Stress Crack", cost: 1, kind: "skill", rarity: "common", icon: "⚡", color: "#a78bfa", text: "Apply 2 Vulnerable. Draw 1.", fx: { vuln: 2, draw: 1 } },
  quench:   { name: "Quench", cost: 1, kind: "skill", rarity: "common", icon: "💧", color: "#62b6ff", text: "Apply 2 Weak. Gain 6 Block.", fx: { weak: 2, block: 6 } },
  temper:   { name: "Temper", cost: 1, kind: "power", rarity: "uncommon", icon: "▲", color: "#ff7a33", text: "Gain 2 Strength.", fx: { strength: 2 } },
  furnace:  { name: "Pocket Furnace", cost: 1, kind: "power", rarity: "uncommon", icon: "♜", color: "#ffc857", text: "At turn start, apply 2 Burn to ALL foes.", fx: { furnace: 2 } },
  flare:    { name: "Flare Bloom", cost: 2, kind: "attack", rarity: "uncommon", icon: "✿", color: "#ff5d7a", text: "Deal 7 damage to ALL foes. Apply 2 Burn to ALL.", fx: { dmgAll: 7, burnAll: 2 } },
  mirror:   { name: "Mirror Pane", cost: 2, kind: "skill", rarity: "uncommon", icon: "▦", color: "#43d9c3", text: "Gain 14 Block. Gain 3 Thorns.", fx: { block: 14, thorns: 3 } },
  siphon:   { name: "Heat Siphon", cost: 1, kind: "attack", rarity: "uncommon", icon: "↺", color: "#ff7a33", text: "Deal damage equal to foe's Burn x2. Heal 3.", fx: { burnDmg: 2, heal: 3 } },
  prism:    { name: "Prism Split", cost: 1, kind: "skill", rarity: "uncommon", icon: "△", color: "#a78bfa", text: "Draw 3 cards.", fx: { draw: 3 } },
  overfire: { name: "Overfire", cost: 0, kind: "skill", rarity: "rare", icon: "☀", color: "#ffc857", text: "Gain 2 Energy. Take 3 damage.", fx: { energy: 2, selfDmg: 3 }, exhaust: true },
  crucible: { name: "Crucible Slam", cost: 3, kind: "attack", rarity: "rare", icon: "⬣", color: "#ff4d4d", text: "Deal 24 damage. Apply 4 Burn.", fx: { dmg: 24, burn: 4 } },
  cathedral:{ name: "Glass Cathedral", cost: 2, kind: "power", rarity: "rare", icon: "♱", color: "#43d9c3", text: "Gain 6 Block at each turn start.", fx: { cathedral: 6 } },
  phoenix:  { name: "Phoenix Molt", cost: 2, kind: "skill", rarity: "rare", icon: "🪶", color: "#ff5d7a", text: "Heal 12. Draw 2. Exhaust.", fx: { heal: 12, draw: 2 }, exhaust: true },
};
export const STARTER_DECK = ["shard","shard","shard","shard","guard","guard","guard","guard","kindle","fan"];
export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== "starter");
// moves: [intent, amount, weight]; intent attack|block|buff|debuff|burn
export const FOES = {
  imp:    { name: "Cinder Imp", hp: [24, 30], color: "#ff7a33", shape: "imp", moves: [["attack", 7, 5], ["attack", 5, 2], ["buff", 2, 2]] },
  mite:   { name: "Soot Mite", hp: [16, 20], color: "#a78bfa", shape: "mite", moves: [["attack", 4, 4], ["debuff", 1, 2], ["attack", 6, 2]] },
  golem:  { name: "Slag Golem", hp: [38, 46], color: "#c9a98a", shape: "golem", moves: [["attack", 10, 3], ["block", 12, 3], ["attack", 13, 2]] },
  wraith: { name: "Ash Wraith", hp: [28, 34], color: "#62b6ff", shape: "wraith", moves: [["attack", 8, 3], ["burn", 2, 2], ["debuff", 1, 2]] },
  hound:  { name: "Magma Hound", hp: [30, 36], color: "#ff5d7a", shape: "hound", moves: [["attack", 6, 3], ["attack", 11, 2], ["buff", 2, 1]] },
  kilnheart: { name: "THE KILNHEART", hp: [118, 118], color: "#ff4d4d", shape: "boss", moves: [["attack", 14, 3], ["burn", 3, 2], ["block", 18, 2], ["buff", 3, 1], ["attack", 20, 1]] },
};
export const RELICS = [
  { id: "tongs", name: "Brass Tongs", icon: "⚒", text: "Start each fight with 6 Block." },
  { id: "lens", name: "Ember Lens", icon: "◎", text: "Burn ticks for +2 damage." },
  { id: "gloves", name: "Asbestos Gloves", icon: "✋", text: "Heal 4 after each fight." },
  { id: "bellows", name: "Grand Bellows", icon: "≋", text: "Draw 6 cards on turn 1." },
  { id: "heart", name: "Glass Heart", icon: "♥", text: "+12 Max HP, heal 12." },
];
export const NODE_META = {
  fight: { label: "FIGHT", icon: "⚔", color: "#ff7a33" },
  elite: { label: "ELITE", icon: "♛", color: "#ff4d4d" },
  rest:  { label: "REST", icon: "☾", color: "#43d9c3" },
  shop:  { label: "SHOP", icon: "⚖", color: "#ffc857" },
  event: { label: "OMEN", icon: "?", color: "#a78bfa" },
  boss:  { label: "KILNHEART", icon: "♜", color: "#ff4d4d" },
};
