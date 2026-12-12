"use strict";
/* EMBERDEEP engine: seeded runs, the branching map, turn-based combat with
   telegraphed intents, rewards, shop, rest and events. Rendering lives in
   ui.js; the engine calls UI hooks (render, floater, log) as state changes. */

function hashSeed(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const G = {
  screen: "title",
  seed: "ember-1",
  rng: mulberry32(1),
  instant: false,          // autotest / screenshot setup: no animation waits
  hp: 72, maxHp: 72, gold: 99,
  deck: [], relics: [],
  map: [], current: null,  // current node id, or "start"
  floor: 0,
  combat: null, room: null,
  cursedWeak: false, featherUsed: false,
  stats: { kills: 0, cardsPlayed: 0, goldEarned: 0, turns: 0 },
};
let uidCounter = 1;

const rand = () => G.rng();
const randInt = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, G.instant ? 0 : ms));
const hasRelic = (id) => G.relics.includes(id);

function makeCard(id, up = false) { return { uid: uidCounter++, id, up }; }
function cardDef(card) { return CARD_BY_ID[card.id]; }
function cardFx(card) { const d = cardDef(card); return card.up && d.up ? d.up : d.fx; }
function cardCost(card) { return cardDef(card).cost; }
function cardName(card) { return cardDef(card).name + (card.up ? "+" : ""); }

function cardText(card) {
  const fx = cardFx(card);
  const parts = [];
  if (fx.power) parts.push(POWER_TEXT[fx.power]);
  if (fx.dmgFromBlock) parts.push("Deal damage equal to your <b>Block</b>.");
  if (fx.dmg) {
    let s = `Deal <b>${fx.dmg}</b> damage`;
    if (fx.hits > 1) s += ` <b>${fx.hits}</b> times`;
    if (fx.aoe) s += " to <b>ALL</b> enemies";
    if (fx.random) s += " to random enemies";
    if (fx.pierce) s += ", ignoring Block";
    parts.push(s + ".");
  }
  if (fx.bonusVsVuln) parts.push(`<b>+${fx.bonusVsVuln}</b> damage to Vulnerable enemies.`);
  if (fx.block) parts.push(`Gain <b>${fx.block} Block</b>.`);
  if (fx.doubleBlock) parts.push("<b>Double</b> your Block.");
  if (fx.poison) parts.push(`Apply <b>${fx.poison} Poison</b>.`);
  if (fx.poisonAll) parts.push(`Apply <b>${fx.poisonAll} Poison</b> to ALL enemies.`);
  if (fx.vuln) parts.push(`Apply <b>${fx.vuln} Vulnerable</b>.`);
  if (fx.weak) parts.push(`Apply <b>${fx.weak} Weak</b>.`);
  if (fx.weakAll) parts.push(`Apply <b>${fx.weakAll} Weak</b> to ALL enemies.`);
  if (fx.str) parts.push(`Gain <b>${fx.str} Strength</b>.`);
  if (fx.draw) parts.push(`Draw <b>${fx.draw}</b> card${fx.draw > 1 ? "s" : ""}.`);
  if (fx.energy) parts.push(`Gain <b>${fx.energy} Energy</b>.`);
  if (fx.heal) parts.push(`Heal <b>${fx.heal} HP</b>.`);
  if (fx.selfDmg) parts.push(`Lose <b>${fx.selfDmg} HP</b>.`);
  if (fx.exhaust) parts.push("<i>Exhaust.</i>");
  return parts.join(" ");
}

/* ---------------- run setup & map ---------------- */

const MAP_ROWS = 15; // rows 0..13 of rooms, row 14 is the boss

function newRun(seedText) {
  G.seed = String(seedText || "ember-1");
  G.rng = mulberry32(hashSeed(G.seed));
  G.hp = 80; G.maxHp = 80; G.gold = 99;
  G.deck = [
    ...Array.from({ length: 5 }, () => makeCard("ember-jab")),
    ...Array.from({ length: 4 }, () => makeCard("ash-guard")),
    makeCard("cinder-dash"),
  ];
  G.relics = [];
  G.floor = 0; G.current = "start";
  G.combat = null; G.room = null;
  G.cursedWeak = false; G.featherUsed = false;
  G.stats = { kills: 0, cardsPlayed: 0, goldEarned: 0, turns: 0 };
  G.map = generateMap();
  G.screen = "map";
}

function generateMap() {
  const rows = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    if (r === MAP_ROWS - 1) {
      rows.push([{ id: `n${r}-0`, row: r, col: 3, type: "boss", next: [], done: false }]);
      continue;
    }
    const count = r === 0 ? 3 : randInt(2, 4);
    const cols = shuffle([0, 1, 2, 3, 4, 5, 6]).slice(0, count).sort((a, b) => a - b);
    rows.push(cols.map((col, i) => ({
      id: `n${r}-${i}`, row: r, col, type: "battle", next: [], done: false,
    })));
  }
  // Edges: each node links forward to nearby columns; then repair orphans.
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    for (const node of rows[r]) {
      const near = rows[r + 1].filter((n) => Math.abs(n.col - node.col) <= 2);
      const targets = near.length ? near : [rows[r + 1][0]];
      shuffle(targets);
      node.next = targets.slice(0, randInt(1, Math.min(2, targets.length))).map((n) => n.id);
    }
    for (const next of rows[r + 1]) {
      if (!rows[r].some((n) => n.next.includes(next.id))) {
        const parent = rows[r].reduce((a, b) =>
          Math.abs(b.col - next.col) < Math.abs(a.col - next.col) ? b : a);
        parent.next.push(next.id);
      }
    }
  }
  // Room types: gentle start, elites and shops deeper, rest before the boss.
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    for (const node of rows[r]) {
      if (r === 0) { node.type = "battle"; continue; }
      if (r === MAP_ROWS - 2) { node.type = "rest"; continue; }
      const roll = rand();
      if (r >= 4 && roll < 0.14) node.type = "elite";
      else if (roll < 0.27) node.type = "event";
      else if (roll < 0.39) node.type = "rest";
      else if (roll < 0.5) node.type = "shop";
      else node.type = "battle";
    }
    // Never wall the player into a row of only elites or only shops.
    if (rows[r].every((n) => n.type === "elite")) rows[r][0].type = "battle";
    if (r > 0 && rows[r].every((n) => n.type === "shop")) rows[r][0].type = "event";
  }
  return rows;
}

function nodeById(id) {
  for (const row of G.map) for (const n of row) if (n.id === id) return n;
  return null;
}
function reachableNodes() {
  if (G.current === "start") return G.map[0];
  const cur = nodeById(G.current);
  return cur ? cur.next.map(nodeById).filter(Boolean) : [];
}

function gainGold(amount) {
  const total = Math.round(amount * (hasRelic("lucky-coin") ? 1.3 : 1));
  G.gold += total;
  G.stats.goldEarned += total;
  return total;
}
function heal(amount) {
  const before = G.hp;
  G.hp = Math.min(G.maxHp, G.hp + amount);
  return G.hp - before;
}
function gainRelic(id) {
  if (!hasRelic(id)) G.relics.push(id);
  if (id === "ember-heart") { G.maxHp += 8; heal(8); }
}
function randomRelicChoices(n) {
  const pool = RELIC_DEFS.filter((r) => !hasRelic(r.id)).map((r) => r.id);
  return shuffle(pool).slice(0, n);
}
function randomCardChoices(n, eliteBonus = false) {
  const out = [];
  const guard = new Set();
  while (out.length < n) {
    const roll = rand();
    const rarity = eliteBonus
      ? (roll < 0.45 ? "common" : roll < 0.85 ? "uncommon" : "rare")
      : (roll < 0.62 ? "common" : roll < 0.92 ? "uncommon" : "rare");
    const pool = CARD_DEFS.filter((c) => c.rarity === rarity);
    const def = pick(pool);
    if (guard.has(def.id) && pool.length > n) continue;
    guard.add(def.id);
    out.push(makeCard(def.id));
  }
  return out;
}

/* ---------------- entering rooms ---------------- */

function enterNode(node) {
  G.current = node.id;
  G.floor = node.row + 1;
  node.done = true;
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
    startCombat(node.type);
  } else if (node.type === "shop") {
    G.room = makeShop();
    G.screen = "shop";
  } else if (node.type === "rest") {
    G.room = {};
    G.screen = "rest";
  } else {
    G.room = { event: pick(EVENT_DEFS), resolved: null };
    G.screen = "event";
  }
  UI.render();
}

function encounterFor(kind) {
  const floor = G.floor;
  if (kind === "boss") return ["furnace-king"];
  if (kind === "elite") return [pick(["obsidian-warden", "pyre-priestess", "forge-titan"])];
  const early = ["cinder-imp", "slag-rat", "soot-bat", "ash-wraith"];
  const mid = [...early, "ember-cultist", "magma-hound"];
  const late = [...mid, "coal-golem", "rust-knight"];
  const pool = floor <= 3 ? early : floor <= 8 ? mid : late;
  const twoChance = floor <= 4 ? 0.22 : floor <= 9 ? 0.38 : 0.45;
  const count = floor <= 2 ? 1
    : rand() < twoChance ? 2
    : floor >= 9 && rand() < 0.14 ? 3 : 1;
  return Array.from({ length: count }, () => pick(pool));
}

function spawnEnemy(defId) {
  const def = ENEMY_BY_ID[defId];
  const scale = def.kind === "boss" ? 1 : 1 + Math.max(0, G.floor - 3) * 0.028;
  const hp = Math.round(randInt(def.hp[0], def.hp[1]) * scale);
  const enemy = {
    uid: uidCounter++, def, hp, maxHp: hp, block: 0,
    str: 0, vuln: 0, weak: 0, poison: hasRelic("venom-sac") ? 3 : 0,
    intent: null, lastMoves: [], enraged: false,
  };
  rollIntent(enemy);
  return enemy;
}

function rollIntent(enemy) {
  const moves = enemy.def.moves.filter((m) => {
    if (m.kind === "summon" && G.combat && G.combat.enemies.filter((e) => e.hp > 0).length >= 3) return false;
    const last = enemy.lastMoves;
    return !(last.length >= 2 && last[last.length - 1] === m && last[last.length - 2] === m);
  });
  const total = moves.reduce((s, m) => s + (m.w || 1), 0);
  let roll = rand() * total;
  let chosen = moves[0];
  for (const m of moves) { roll -= m.w || 1; if (roll <= 0) { chosen = m; break; } }
  enemy.intent = chosen;
  enemy.lastMoves.push(chosen);
}

/* Damage an enemy intends to deal, after Strength / Weak / your Vulnerable. */
function intentDamage(enemy) {
  const m = enemy.intent;
  if (!m || !m.dmg) return 0;
  const depthBonus = enemy.def.kind === "boss" ? 0
    : Math.max(0, G.floor - 5) * (enemy.def.kind === "normal" ? 0.22 : 0.35);
  let dmg = m.dmg + enemy.str + depthBonus;
  if (enemy.weak > 0) dmg *= 0.75;
  if (G.combat && G.combat.pVuln > 0) dmg *= 1.5;
  return Math.max(0, Math.floor(dmg));
}

function startCombat(kind) {
  const enemies = encounterFor(kind).map(spawnEnemy);
  G.combat = {
    kind, enemies, turn: 0, busy: false, over: false,
    hand: [], drawPile: shuffle(G.deck.map((c) => ({ ...c }))),
    discard: [], exhausted: [],
    energy: 0, maxEnergy: 3 + (hasRelic("cinder-crown") ? 1 : 0),
    pBlock: hasRelic("iron-plating") ? 7 : 0,
    pStr: hasRelic("whetstone") ? 1 : 0,
    pWeak: G.cursedWeak ? 2 : 0, pVuln: 0, pPoison: 0,
    powers: { armor: 0, thorns: hasRelic("thorn-mail") ? 2 : 0, regen: 0 },
    selected: -1, log: [],
  };
  G.cursedWeak = false;
  G.screen = "combat";
  beginPlayerTurn(true);
}

function combatLog(text) {
  const C = G.combat;
  if (!C) return;
  C.log.push(text);
  if (C.log.length > 5) C.log.shift();
}

function drawCards(n) {
  const C = G.combat;
  for (let i = 0; i < n; i++) {
    if (C.hand.length >= 10) return;
    if (C.drawPile.length === 0) {
      if (C.discard.length === 0) return;
      C.drawPile = shuffle(C.discard);
      C.discard = [];
      combatLog("Discard pile reshuffled into the deck.");
    }
    C.hand.push(C.drawPile.pop());
  }
}

function beginPlayerTurn(first = false) {
  const C = G.combat;
  C.turn++;
  G.stats.turns++;
  C.pBlock = first ? C.pBlock : 0;
  if (C.powers.armor) C.pBlock += C.powers.armor;
  C.energy = C.maxEnergy
    + (first && hasRelic("brass-lantern") ? 1 : 0);
  if (C.pPoison > 0) {
    damagePlayer(C.pPoison, true);
    combatLog(`Poison bites you for ${C.pPoison}.`);
    C.pPoison = Math.max(0, C.pPoison - 1);
    if (checkPlayerDeath()) return;
  }
  drawCards(5 + (first && hasRelic("swift-boots") ? 1 : 0));
  C.selected = -1;
  combatLog(first ? "The fight begins. Read their intents!" : `— Turn ${C.turn} —`);
  UI.render();
}

/* ---------------- damage ---------------- */

function damageEnemy(enemy, amount, pierce = false) {
  let dmg = amount;
  if (!pierce && enemy.block > 0) {
    const blocked = Math.min(enemy.block, dmg);
    enemy.block -= blocked;
    dmg -= blocked;
    if (blocked > 0) UI.floaterOn(`enemy-${enemy.uid}`, `🛡 ${blocked}`, "block");
  }
  enemy.hp -= dmg;
  UI.floaterOn(`enemy-${enemy.uid}`, dmg > 0 ? `-${dmg}` : "0", dmg >= 16 ? "dmg big" : "dmg");
  UI.shake(`enemy-${enemy.uid}`);
  if (enemy.def.kind === "boss" && !enemy.enraged && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.str += 3;
    combatLog("Vulkhar ENRAGES! +3 Strength.");
    UI.toast("🔥 Vulkhar enrages! +3 Strength");
  }
  if (enemy.hp <= 0 && !enemy.counted) {
    enemy.counted = true;
    G.stats.kills++;
    Sound.death();
  }
  return dmg;
}

function damagePlayer(amount, ignoreBlock = false) {
  const C = G.combat;
  let dmg = amount;
  if (!ignoreBlock && C && C.pBlock > 0) {
    const blocked = Math.min(C.pBlock, dmg);
    C.pBlock -= blocked;
    dmg -= blocked;
    if (blocked > 0) UI.floaterOn("hero-fighter", `🛡 ${blocked}`, "block");
  }
  G.hp -= dmg;
  if (dmg > 0) {
    UI.floaterOn("hero-fighter", `-${dmg}`, dmg >= 14 ? "dmg big" : "dmg");
    UI.shake("hero-fighter");
  }
  return dmg;
}

function checkPlayerDeath() {
  if (G.hp > 0) return false;
  if (hasRelic("phoenix-feather") && !G.featherUsed) {
    G.featherUsed = true;
    G.hp = Math.max(1, Math.floor(G.maxHp * 0.3));
    UI.toast("🪶 The Phoenix Feather burns — you rise again!");
    combatLog("The Phoenix Feather revives you!");
    Sound.heal();
    return false;
  }
  G.hp = 0;
  if (G.combat) G.combat.over = true;
  G.screen = "defeat";
  Sound.defeat();
  UI.render();
  return true;
}

function livingEnemies() { return G.combat.enemies.filter((e) => e.hp > 0); }

function checkCombatWon() {
  const C = G.combat;
  if (!C || C.over || livingEnemies().length > 0) return false;
  C.over = true;
  if (hasRelic("blood-vial")) heal(3);
  if (C.kind === "boss") {
    G.screen = "victory";
    Sound.victory();
  } else {
    const gold = gainGold(C.kind === "elite" ? randInt(55, 80) : randInt(18, 34));
    const relics = C.kind === "elite" ? randomRelicChoices(1) : [];
    relics.forEach(gainRelic);
    G.room = {
      gold,
      cards: randomCardChoices(hasRelic("magnet-stone") ? 4 : 3, C.kind === "elite"),
      relics,
      picked: false,
    };
    G.screen = "reward";
    Sound.coin();
  }
  UI.render();
  return true;
}

/* ---------------- playing cards ---------------- */

function cardNeedsTarget(card) {
  const fx = cardFx(card);
  return Boolean(fx.dmg || fx.poison || fx.vuln || fx.weak || fx.dmgFromBlock)
    && !fx.aoe && !fx.random;
}

async function playCard(handIndex, targetUid = null) {
  const C = G.combat;
  if (!C || C.busy || C.over) return false;
  const card = C.hand[handIndex];
  if (!card || cardCost(card) > C.energy) return false;
  const fx = cardFx(card);
  let targets = livingEnemies();
  if (cardNeedsTarget(card)) {
    const chosen = targets.find((e) => e.uid === targetUid) || targets[0];
    if (!chosen) return false;
    targets = [chosen];
  } else if (!fx.aoe && !fx.random && !fx.poisonAll && !fx.weakAll) {
    targets = [];
  }

  C.busy = true;
  C.energy -= cardCost(card);
  C.hand.splice(handIndex, 1);
  C.selected = -1;
  G.stats.cardsPlayed++;
  Sound.card();
  UI.lunge("hero-fighter");
  combatLog(`You play ${cardName(card)}.`);
  UI.render();
  await sleep(240);

  if (fx.power) applyPower(fx.power);
  if (fx.str) { C.pStr += fx.str; UI.floaterOn("hero-fighter", `💪 +${fx.str}`, "heal"); }
  if (fx.block) { C.pBlock += fx.block; Sound.block(); UI.floaterOn("hero-fighter", `🛡 +${fx.block}`, "block"); }
  if (fx.doubleBlock) { C.pBlock *= 2; Sound.block(); UI.floaterOn("hero-fighter", `🛡 ${C.pBlock}`, "block"); }
  if (fx.energy) { C.energy += fx.energy; UI.floaterOn("energy-orb", `+${fx.energy} ⚡`, "gold"); }
  if (fx.heal) { const h = heal(fx.heal); Sound.heal(); UI.floaterOn("hero-fighter", `+${h} ❤️`, "heal"); }
  if (fx.selfDmg) { damagePlayer(fx.selfDmg, true); if (checkPlayerDeath()) { C.busy = false; return true; } }

  const hitOnce = async (enemy, base) => {
    let dmg = base + C.pStr;
    if (fx.bonusVsVuln && enemy.vuln > 0) dmg += fx.bonusVsVuln;
    if (C.pWeak > 0) dmg = Math.floor(dmg * 0.75);
    if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
    Sound.hit(dmg >= 16);
    damageEnemy(enemy, Math.max(0, dmg), fx.pierce);
    UI.render();
    await sleep(300);
  };

  if (fx.dmgFromBlock !== undefined && fx.dmgFromBlock) {
    for (const enemy of targets) await hitOnce(enemy, C.pBlock);
  }
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) {
      const pool = fx.random ? livingEnemies() : targets.filter((e) => e.hp > 0);
      if (pool.length === 0) break;
      if (fx.random) await hitOnce(pick(pool), fx.dmg);
      else for (const enemy of pool) await hitOnce(enemy, fx.dmg);
    }
  }
  for (const enemy of livingEnemies()) {
    const hit = fx.aoe || fx.poisonAll || fx.weakAll || targets.includes(enemy);
    if (!hit) continue;
    if (fx.poison && targets.includes(enemy)) enemy.poison += fx.poison;
    if (fx.poisonAll) enemy.poison += fx.poisonAll;
    if (fx.vuln && targets.includes(enemy)) enemy.vuln += fx.vuln;
    if (fx.weak && targets.includes(enemy)) enemy.weak += fx.weak;
    if (fx.weakAll) enemy.weak += fx.weakAll;
  }
  if (fx.poison || fx.poisonAll) Sound.poison();
  if (fx.draw) { drawCards(fx.draw); Sound.draw(); }

  if (cardDef(card).type === "power" || fx.exhaust) C.exhausted.push(card);
  else C.discard.push(card);
  C.busy = false;
  UI.render();
  checkCombatWon();
  return true;
}

function applyPower(power) {
  const C = G.combat;
  Sound.power();
  if (power === "strength2") C.pStr += 2;
  if (power === "strength3") C.pStr += 3;
  if (power === "armor3") C.powers.armor += 3;
  if (power === "armor5") C.powers.armor += 5;
  if (power === "thorns3") C.powers.thorns += 3;
  if (power === "thorns5") C.powers.thorns += 5;
  if (power === "regen4") C.powers.regen += 4;
  if (power === "regen6") C.powers.regen += 6;
  UI.floaterOn("hero-fighter", "✨ Power!", "gold");
}

/* ---------------- enemy turn ---------------- */

async function endTurn() {
  const C = G.combat;
  if (!C || C.busy || C.over) return;
  C.busy = true;
  C.selected = -1;
  C.discard.push(...C.hand);
  C.hand = [];
  if (C.powers.regen) { const h = heal(C.powers.regen); if (h) UI.floaterOn("hero-fighter", `+${h} ❤️`, "heal"); }
  combatLog("Enemies act…");
  UI.render();
  await sleep(420);

  for (const enemy of livingEnemies()) {
    await enemyAct(enemy);
    if (G.screen === "defeat") { C.busy = false; return; }
    if (checkCombatWon()) { C.busy = false; return; }
  }

  // Statuses tick down at the end of the round.
  for (const e of G.combat.enemies) {
    e.vuln = Math.max(0, e.vuln - 1);
    e.weak = Math.max(0, e.weak - 1);
    if (e.hp > 0) rollIntent(e);
  }
  C.pWeak = Math.max(0, C.pWeak - 1);
  C.pVuln = Math.max(0, C.pVuln - 1);
  C.busy = false;
  Sound.turn();
  beginPlayerTurn();
}

async function enemyAct(enemy) {
  const C = G.combat;
  enemy.block = 0; // last round's Block protected it through your turn; now it fades
  if (enemy.poison > 0) {
    Sound.poison();
    enemy.hp -= enemy.poison;
    UI.floaterOn(`enemy-${enemy.uid}`, `☠️ -${enemy.poison}`, "poison");
    combatLog(`${enemy.def.name} takes ${enemy.poison} poison.`);
    enemy.poison = Math.max(0, enemy.poison - 1);
    if (enemy.hp <= 0 && !enemy.counted) { enemy.counted = true; G.stats.kills++; Sound.death(); }
    UI.render();
    await sleep(380);
    if (enemy.hp <= 0) return;
  }
  const m = enemy.intent;
  if (!m) return;
  UI.lunge(`enemy-${enemy.uid}`);
  await sleep(240);

  if (m.kind === "attack" || m.kind === "attackDebuff") {
    const hits = m.hits || 1;
    for (let h = 0; h < hits; h++) {
      const dmg = intentDamage(enemy);
      const dealt = damagePlayer(dmg);
      Sound.hit(dmg >= 14);
      if (dealt > 0) Sound.hurt();
      combatLog(`${enemy.def.name} hits you for ${dealt}.`);
      if (C.powers.thorns > 0 && enemy.hp > 0) {
        enemy.hp -= C.powers.thorns;
        UI.floaterOn(`enemy-${enemy.uid}`, `🌵 -${C.powers.thorns}`, "poison");
        if (enemy.hp <= 0 && !enemy.counted) { enemy.counted = true; G.stats.kills++; }
      }
      UI.render();
      await sleep(340);
      if (checkPlayerDeath()) return;
      if (enemy.hp <= 0) return;
    }
  }
  if (m.kind === "block") {
    enemy.block += m.amt;
    Sound.block();
    UI.floaterOn(`enemy-${enemy.uid}`, `🛡 +${m.amt}`, "block");
    combatLog(`${enemy.def.name} gains ${m.amt} Block.`);
  }
  if (m.kind === "buff") {
    enemy.str += m.str;
    Sound.power();
    UI.floaterOn(`enemy-${enemy.uid}`, `💪 +${m.str}`, "gold");
    combatLog(`${enemy.def.name} grows stronger (+${m.str} Strength).`);
  }
  if (m.kind === "debuff" || m.kind === "attackDebuff") {
    if (m.weak) { C.pWeak += m.weak; UI.floaterOn("hero-fighter", `🌀 Weak ${m.weak}`, "dmg"); }
    if (m.vuln) { C.pVuln += m.vuln; UI.floaterOn("hero-fighter", `💔 Vuln ${m.vuln}`, "dmg"); }
    if (m.poison) { C.pPoison += m.poison; UI.floaterOn("hero-fighter", `☠️ +${m.poison}`, "poison"); }
    combatLog(`${enemy.def.name} hexes you.`);
  }
  if (m.kind === "summon") {
    const imp = spawnEnemy("cinder-imp");
    C.enemies.push(imp);
    UI.toast("🔥 Vulkhar summons a Cinder Imp!");
    combatLog("Vulkhar summons a Cinder Imp!");
    Sound.power();
  }
  UI.render();
  await sleep(320);
}

/* ---------------- shop / rest / events / rewards ---------------- */

function shopPrice(base) {
  return Math.round(base * (hasRelic("merchant-seal") ? 0.8 : 1));
}
function makeShop() {
  const cards = randomCardChoices(5).map((card) => ({
    card, sold: false,
    price: shopPrice(cardDef(card).rarity === "rare" ? randInt(140, 175)
      : cardDef(card).rarity === "uncommon" ? randInt(80, 110) : randInt(45, 70)),
  }));
  const relics = randomRelicChoices(2).map((id) => ({ id, sold: false, price: shopPrice(randInt(130, 170)) }));
  return { cards, relics, removePrice: shopPrice(75), removed: false };
}

function restHealAmount() {
  return Math.floor(G.maxHp * 0.3 * (hasRelic("travel-cloak") ? 1.5 : 1));
}

function applyEventFx(fx) {
  const notes = [];
  if (fx.pay) { G.gold -= fx.pay; notes.push(`Paid ${fx.pay} gold.`); }
  if (fx.gold) notes.push(`Gained ${gainGold(fx.gold)} gold.`);
  if (fx.heal) notes.push(`Healed ${heal(fx.heal)} HP.`);
  if (fx.healFull) { heal(G.maxHp); notes.push("Healed to full."); }
  if (fx.cursed) { G.cursedWeak = true; notes.push("A bitter taste: start next combat Weak."); }
  if (fx.selfDmg) { G.hp -= fx.selfDmg; notes.push(`Lost ${fx.selfDmg} HP.`); }
  if (fx.maxHp) { G.maxHp += fx.maxHp; heal(fx.maxHp); notes.push(`Max HP +${fx.maxHp}.`); }
  if (fx.gamble) {
    if (rand() < 0.5) { G.gold += fx.win - fx.gamble; G.stats.goldEarned += fx.win; notes.push(`The dice love you! +${fx.win - fx.gamble} gold.`); Sound.coin(); }
    else { G.gold -= fx.gamble; notes.push(`Snake eyes. Lost ${fx.gamble} gold.`); }
  }
  if (fx.relic) {
    const [id] = randomRelicChoices(1);
    if (id) { gainRelic(id); notes.push(`Gained relic: ${RELIC_BY_ID[id].icon} ${RELIC_BY_ID[id].name}.`); }
    else { notes.push(`Gained ${gainGold(60)} gold instead.`); }
  }
  if (fx.upgradeRandom) {
    const pool = shuffle(G.deck.filter((c) => !c.up));
    pool.slice(0, fx.upgradeRandom).forEach((c) => { c.up = true; notes.push(`Upgraded ${cardName(c)}.`); });
  }
  if (G.hp <= 0) { G.hp = 1; notes.push("You stagger on with 1 HP."); }
  return notes.join(" ");
}
