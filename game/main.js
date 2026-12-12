"use strict";
/* EMBERDEEP boot: input wiring (mouse + keyboard), the rising-ember
   backdrop, deterministic screenshot setups (?shot=battle|map|reward|boss)
   and a greedy auto-player (?autotest=1) used to smoke-test balance. */

const params = new URLSearchParams(location.search);

function startRun(seed) {
  Sound.unlock();
  UI.mapPeek = false;
  UI.closeOverlay();
  newRun(seed);
  UI.render();
  UI.toast(`🎲 Seed “${G.seed}” — fifteen floors down, the Furnace King waits.`);
}

function leaveRoomToMap() {
  G.room = null;
  G.screen = "map";
  UI.render();
}

async function handleAction(action, el) {
  Sound.unlock();
  const C = G.combat;
  switch (action) {
    case "start-run": {
      const input = $("#seed-input");
      startRun(input && input.value.trim() ? input.value.trim() : "ember-1");
      break;
    }
    case "random-seed": {
      const input = $("#seed-input");
      if (input) input.value = "ember-" + Math.floor(Math.random() * 100000);
      Sound.click();
      break;
    }
    case "help": UI.showHelp(); break;
    case "overlay-close": UI.closeOverlay(); break;
    case "to-title": G.screen = "title"; UI.render(); break;
    case "restart-random": startRun("ember-" + Math.floor(Math.random() * 100000)); break;
    case "restart-same": startRun(G.seed); break;
    case "map-node": {
      const node = nodeById(el.dataset.id);
      if (node && reachableNodes().includes(node)) { Sound.click(); enterNode(node); }
      break;
    }
    case "hand-card": {
      const i = Number(el.dataset.i);
      if (!C || C.busy) break;
      const card = C.hand[i];
      if (!card) break;
      if (cardCost(card) > C.energy) { Sound.warn(); UI.toast(`⚡ Not enough Energy for ${cardName(card)} (costs ${cardCost(card)}).`); break; }
      if (cardNeedsTarget(card) && livingEnemies().length > 1) {
        C.selected = C.selected === i ? -1 : i;
        Sound.click();
        UI.render();
        if (C.selected >= 0) UI.toast(`🎯 Choose a target for ${cardName(card)}.`);
      } else {
        await playCard(i, livingEnemies()[0] && livingEnemies()[0].uid);
      }
      break;
    }
    case "enemy-target": {
      if (C && C.selected >= 0) await playCard(C.selected, Number(el.dataset.uid));
      break;
    }
    case "end-turn": await endTurn(); break;
    case "reward-card": {
      const card = G.room.cards[Number(el.dataset.i)];
      G.deck.push(card);
      Sound.coin();
      UI.toast(`🃏 ${cardName(card)} added to your deck (${G.deck.length} cards).`);
      leaveRoomToMap();
      break;
    }
    case "reward-skip": leaveRoomToMap(); break;
    case "shop-card": {
      const item = G.room.cards[Number(el.dataset.i)];
      if (item.sold || G.gold < item.price) { UI.toast("🪙 Not enough gold."); break; }
      G.gold -= item.price; item.sold = true;
      G.deck.push(item.card);
      Sound.coin(); UI.render();
      UI.toast(`🃏 Bought ${cardName(item.card)}.`);
      break;
    }
    case "shop-relic": {
      const item = G.room.relics[Number(el.dataset.i)];
      if (item.sold || G.gold < item.price) { UI.toast("🪙 Not enough gold."); break; }
      G.gold -= item.price; item.sold = true;
      gainRelic(item.id);
      Sound.power(); UI.render();
      UI.toast(`${RELIC_BY_ID[item.id].icon} ${RELIC_BY_ID[item.id].name} is yours.`);
      break;
    }
    case "shop-remove": {
      if (G.room.removed || G.gold < G.room.removePrice) { UI.toast("🪙 Not enough gold."); break; }
      UI.showDeck("✂️ MELT WHICH CARD OUT OF YOUR DECK?", (deckIndex) => {
        const [gone] = G.deck.splice(deckIndex, 1);
        G.gold -= G.room.removePrice;
        G.room.removed = true;
        UI.closeOverlay(); Sound.coin(); UI.render();
        UI.toast(`✂️ ${cardName(gone)} melted away. Deck: ${G.deck.length} cards.`);
      });
      break;
    }
    case "leave-room": leaveRoomToMap(); break;
    case "rest-heal": {
      const healed = heal(restHealAmount());
      G.room.done = `🛌 You rest by the fire and heal ${healed} HP. (❤️ ${G.hp}/${G.maxHp})`;
      Sound.heal(); UI.render();
      break;
    }
    case "rest-upgrade": {
      UI.showDeck("⚒️ UPGRADE WHICH CARD?", (deckIndex) => {
        G.deck[deckIndex].up = true;
        G.room.done = `⚒️ ${cardName(G.deck[deckIndex])} reforged — stronger forever.`;
        UI.closeOverlay(); Sound.power(); UI.render();
      }, (card) => !card.up);
      break;
    }
    case "event-choice": {
      const choice = G.room.event.choices[Number(el.dataset.i)];
      const fx = choice.fx;
      if (fx.upgrade) {
        UI.showDeck("⚒️ THE SMITH UPGRADES WHICH CARD?", (deckIndex) => {
          G.gold -= fx.pay;
          G.deck[deckIndex].up = true;
          G.room.resolved = `⚒️ ${cardName(G.deck[deckIndex])} reforged for ${fx.pay} gold.`;
          UI.closeOverlay(); Sound.power(); UI.render();
        }, (card) => !card.up);
      } else if (fx.remove) {
        UI.showDeck("🔥 MELT WHICH CARD DOWN?", (deckIndex) => {
          const [gone] = G.deck.splice(deckIndex, 1);
          G.room.resolved = applyEventFx({ gold: fx.gold }) + ` ${cardName(gone)} is gone.`;
          UI.closeOverlay(); Sound.coin(); UI.render();
        });
      } else {
        G.room.resolved = applyEventFx(fx) || "You move on, deeper.";
        Sound.click(); UI.render();
      }
      break;
    }
    case "pick-card": {
      const cb = UI.pickCallback;
      if (cb) cb(Number(el.dataset.i));
      break;
    }
    case "close-map": UI.mapPeek = false; UI.render(); break;
  }
}

document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (el) { handleAction(el.dataset.action, el); return; }
  if (event.target.id === "overlay") UI.closeOverlay();
  if (G.screen === "combat" && G.combat && G.combat.selected >= 0
      && !event.target.closest(".card")) {
    G.combat.selected = -1;
    UI.render();
  }
});

$("#btn-deck").addEventListener("click", () => { Sound.unlock(); UI.showDeck(); });
$("#btn-map").addEventListener("click", () => {
  if (G.screen === "title") return;
  UI.mapPeek = !UI.mapPeek;
  UI.render();
});
$("#btn-sound").addEventListener("click", () => {
  Sound.enabled = !Sound.enabled;
  UI.renderHud();
  if (Sound.enabled) { Sound.unlock(); Sound.click(); }
});
$("#btn-help").addEventListener("click", () => UI.showHelp());

document.addEventListener("keydown", async (event) => {
  if (event.target && event.target.tagName === "INPUT") {
    if (event.key === "Enter") handleAction("start-run", event.target);
    return;
  }
  const key = event.key.toLowerCase();
  if (key === "escape") {
    if (!$("#overlay").hidden) UI.closeOverlay();
    else if (UI.mapPeek) { UI.mapPeek = false; UI.render(); }
    else if (G.combat) { G.combat.selected = -1; UI.render(); }
    return;
  }
  if (key === "d" && G.screen !== "title") { UI.showDeck(); return; }
  if (key === "m" && G.screen !== "title") { UI.mapPeek = !UI.mapPeek; UI.render(); return; }
  if (key === "h") { UI.showHelp(); return; }
  if (G.screen === "title" && (key === "enter" || key === " ")) {
    event.preventDefault(); handleAction("start-run", document.body); return;
  }
  if (G.screen !== "combat" || !G.combat || G.combat.busy) return;
  if (key === "e" || key === " ") { event.preventDefault(); await endTurn(); return; }
  const n = Number(key);
  if (n >= 1 && n <= 9 && G.combat.hand[n - 1]) {
    const fake = { dataset: { i: String(n - 1) } };
    await handleAction("hand-card", fake);
  }
});

/* Rising embers backdrop. */
function startEmbers() {
  const canvas = $("#embers");
  const ctx = canvas.getContext("2d");
  let w, h, sparks;
  const resize = () => {
    w = canvas.width = innerWidth;
    h = canvas.height = innerHeight;
    sparks = Array.from({ length: 70 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 0.8 + Math.random() * 2.2, vy: 0.25 + Math.random() * 0.8,
      sway: Math.random() * Math.PI * 2,
    }));
  };
  resize();
  addEventListener("resize", resize);
  (function frame(t) {
    ctx.clearRect(0, 0, w, h);
    for (const s of sparks) {
      s.y -= s.vy;
      s.x += Math.sin(t / 900 + s.sway) * 0.35;
      if (s.y < -6) { s.y = h + 6; s.x = Math.random() * w; }
      const flicker = 0.45 + 0.55 * Math.abs(Math.sin(t / 500 + s.sway * 3));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,${140 + Math.floor(60 * flicker)},60,${0.5 * flicker})`;
      ctx.shadowColor = "rgba(255,120,40,0.9)";
      ctx.shadowBlur = 8;
      ctx.fill();
    }
    requestAnimationFrame(frame);
  })(0);
}

/* ---------- deterministic screenshot setups ---------- */

function midRunDeck() {
  return [
    ...Array.from({ length: 4 }, () => makeCard("ember-jab")),
    makeCard("ember-jab", true),
    ...Array.from({ length: 3 }, () => makeCard("ash-guard")),
    makeCard("cinder-dash"), makeCard("heavy-slag", true), makeCard("twin-fangs"),
    makeCard("sweeping-arc"), makeCard("iron-stance"), makeCard("venom-dart"),
    makeCard("crack-armor"), makeCard("deep-breath"), makeCard("kindle"),
  ];
}

function walkMapTo(row) {
  let node = G.map[0][1] || G.map[0][0];
  node.done = true;
  while (node.row < row) {
    const next = node.next.map(nodeById).filter(Boolean);
    node = next[Math.floor(next.length / 2)] || next[0];
    node.done = true;
  }
  G.current = node.id;
  G.floor = node.row + 1;
  return node;
}

function shotBattle() {
  newRun("ember-7");
  G.deck = midRunDeck();
  G.maxHp = 80; G.hp = 54; G.gold = 164;
  ["ember-heart", "brass-lantern", "iron-plating", "lucky-coin"].forEach((id) => G.relics.push(id));
  walkMapTo(6);
  G.floor = 7;
  startCombat("battle");
  const C = G.combat;
  C.enemies = [spawnEnemy("rust-knight"), spawnEnemy("ember-cultist")];
  C.enemies[0].hp = 38; C.enemies[0].maxHp = 49; C.enemies[0].vuln = 2;
  C.enemies[0].intent = { kind: "attack", dmg: 12 };
  C.enemies[1].hp = 27; C.enemies[1].maxHp = 38; C.enemies[1].poison = 3; C.enemies[1].str = 2;
  C.enemies[1].intent = { kind: "attack", dmg: 5, hits: 2 };
  C.hand = [makeCard("heavy-slag", true), makeCard("sweeping-arc"), makeCard("iron-stance"),
    makeCard("venom-dart"), makeCard("kindle")];
  C.drawPile = G.deck.slice(0, 9).map((c) => ({ ...c }));
  C.discard = G.deck.slice(9, 13).map((c) => ({ ...c }));
  C.energy = 3; C.maxEnergy = 3; C.pBlock = 8; C.turn = 3;
  C.log = ["Rust Knight is Vulnerable — strike now!", "Ember Cultist grows stronger (+2 Strength).", "— Turn 3 —"];
  G.screen = "combat";
  UI.render();
}

function shotMap() {
  newRun("ember-7");
  G.deck = midRunDeck();
  G.maxHp = 80; G.hp = 61; G.gold = 203;
  ["ember-heart", "swift-boots", "blood-vial"].forEach((id) => G.relics.push(id));
  walkMapTo(5);
  G.screen = "map";
  UI.render();
}

function shotReward() {
  newRun("ember-7");
  G.deck = midRunDeck();
  G.maxHp = 80; G.hp = 47; G.gold = 211;
  ["ember-heart", "iron-plating", "magnet-stone"].forEach((id) => G.relics.push(id));
  walkMapTo(8);
  G.room = {
    gold: 68,
    cards: [makeCard("cataclysm"), makeCard("molten-core"), makeCard("twin-fangs", true), makeCard("bulwark")],
    relics: ["cinder-crown"],
    picked: false,
  };
  G.screen = "reward";
  UI.render();
}

function shotBoss() {
  newRun("ember-7");
  G.deck = [...midRunDeck(), makeCard("cataclysm"), makeCard("adrenaline"),
    makeCard("molten-core"), makeCard("unbreakable")];
  G.maxHp = 88; G.hp = 41; G.gold = 96;
  ["ember-heart", "cinder-crown", "thorn-mail", "blood-vial", "whetstone"]
    .forEach((id) => G.relics.push(id));
  walkMapTo(13);
  G.floor = 15;
  startCombat("boss");
  const C = G.combat;
  C.enemies = [spawnEnemy("furnace-king"), spawnEnemy("cinder-imp")];
  C.enemies[0].hp = 118; C.enemies[0].str = 3; C.enemies[0].enraged = true;
  C.enemies[0].intent = { kind: "attack", dmg: 14 };
  C.enemies[1].hp = 19; C.enemies[1].maxHp = 29;
  C.enemies[1].intent = { kind: "attack", dmg: 4, hits: 2 };
  C.hand = [makeCard("cataclysm"), makeCard("heavy-slag", true), makeCard("unbreakable"),
    makeCard("adrenaline"), makeCard("siphon-strike")];
  C.drawPile = G.deck.slice(0, 11).map((c) => ({ ...c }));
  C.discard = G.deck.slice(11, 17).map((c) => ({ ...c }));
  C.maxEnergy = 4; C.energy = 4; C.pBlock = 12; C.pStr = 3; C.turn = 6;
  C.log = ["Vulkhar ENRAGES! +3 Strength.", "Vulkhar summons a Cinder Imp!", "— Turn 6 —"];
  G.screen = "combat";
  UI.render();
}

/* ---------- greedy auto-player for balance smoke tests ---------- */

async function autoPlayRun(seed) {
  G.instant = true;
  newRun(seed);
  let steps = 0;
  while (G.screen !== "victory" && G.screen !== "defeat" && steps++ < 4000) {
    if (G.screen === "map") {
      const options = reachableNodes();
      if (!options.length) break;
      const lowHp = G.hp < G.maxHp * 0.6;
      let node = options.find((n) => lowHp && n.type === "rest")
        || options.find((n) => G.gold > 170 && n.type === "shop")
        || options.find((n) => G.hp > G.maxHp * 0.75 && n.type === "elite")
        || options.filter((n) => n.type !== "elite")[0]
        || options[0];
      enterNode(node);
    } else if (G.screen === "combat") {
      const C = G.combat;
      let plays = 0;
      while (G.screen === "combat" && plays++ < 30) {
        const incoming = livingEnemies().reduce((s, e) =>
          s + intentDamage(e) * (e.intent && e.intent.hits ? e.intent.hits : 1), 0);
        const affordable = C.hand
          .map((card, i) => ({ card, i, fx: cardFx(card) }))
          .filter(({ card }) => cardCost(card) <= C.energy);
        if (!affordable.length) break;
        const score = ({ fx }) =>
          (fx.dmg || 0) * (fx.hits || 1) * (fx.aoe ? 1.8 : 1)
          + (incoming > C.pBlock ? Math.min(fx.block || 0, incoming - C.pBlock) * 1.25
             : (fx.block || 0) * 0.25)
          + (fx.energy || 0) * 6 + (fx.draw || 0) * 3 + (fx.str || 0) * 7
          + (fx.poison || fx.poisonAll || 0) * 1.4 + (fx.power ? 9 : 0)
          + (fx.heal || 0) * (G.hp < G.maxHp * 0.6 ? 1 : 0.2);
        affordable.sort((a, b) => score(b) - score(a));
        const best = affordable[0];
        if (score(best) <= 0) break;
        const target = livingEnemies().sort((a, b) => a.hp - b.hp)[0];
        await playCard(best.i, target && target.uid);
      }
      if (G.screen === "combat") await endTurn();
    } else if (G.screen === "reward") {
      const best = G.room.cards.slice().sort((a, b) =>
        ({ rare: 3, uncommon: 2, common: 1 }[cardDef(b).rarity] || 0)
        - ({ rare: 3, uncommon: 2, common: 1 }[cardDef(a).rarity] || 0))[0];
      if (best && (G.deck.length < 24 || cardDef(best).rarity !== "common")) G.deck.push(best);
      leaveRoomToMap();
    } else if (G.screen === "shop") {
      for (const item of G.room.cards) {
        if (G.gold >= item.price + 40 && cardDef(item.card).rarity !== "common") {
          G.gold -= item.price; item.sold = true; G.deck.push(item.card);
        }
      }
      for (const item of G.room.relics) {
        if (G.gold >= item.price) { G.gold -= item.price; item.sold = true; gainRelic(item.id); }
      }
      leaveRoomToMap();
    } else if (G.screen === "rest") {
      if (G.hp < G.maxHp * 0.65) heal(restHealAmount());
      else {
        const pool = G.deck.filter((c) => !c.up);
        if (pool.length) pool[0].up = true;
        else heal(restHealAmount());
      }
      leaveRoomToMap();
    } else if (G.screen === "event") {
      const choices = G.room.event.choices;
      const safe = choices.find((ch) => ch.fx.heal || ch.fx.relic)
        || choices[choices.length - 1];
      if (safe.fx.upgrade || safe.fx.remove) { /* bot declines pickers */ }
      else applyEventFx(safe.fx);
      leaveRoomToMap();
    } else break;
  }
  return { seed, result: G.screen, floor: G.floor, hp: G.hp, deck: G.deck.length, steps };
}

async function runAutotest() {
  const results = [];
  for (let i = 1; i <= 24; i++) results.push(await autoPlayRun("auto-" + i));
  const wins = results.filter((r) => r.result === "victory").length;
  const avgFloor = (results.reduce((s, r) => s + r.floor, 0) / results.length).toFixed(1);
  const summary = { wins, runs: results.length, avgFloor, results };
  const el = document.createElement("pre");
  el.id = "autotest-result";
  el.textContent = "AUTOTEST " + JSON.stringify(summary);
  document.body.appendChild(el);
  document.title = `AUTOTEST wins=${wins}/${results.length} avgFloor=${avgFloor}`;
}

/* Click-path smoke test (?clicktest=1): drives the real buttons a player
   would — start, pick a map room, play a card, end the turn, open the deck. */
async function runClickTest() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const click = (sel) => { const el = document.querySelector(sel); if (el) el.click(); return Boolean(el); };
  const log = [];
  click('[data-action="start-run"]');
  log.push("after-start:" + G.screen);
  click('[data-action="map-node"]');
  await wait(150);
  log.push("after-node:" + G.screen);
  if (G.screen === "combat") {
    const energyBefore = G.combat.energy;
    click('[data-action="hand-card"]');
    await wait(700);
    if (G.combat.selected >= 0) { click('[data-action="enemy-target"]'); await wait(900); }
    log.push(`played:energy ${energyBefore}->${G.combat.energy}`);
    click('[data-action="end-turn"]');
    await wait(3200);
    log.push("after-end-turn:" + G.screen + ":turn" + (G.combat ? G.combat.turn : "-"));
  }
  click("#btn-deck");
  log.push("deck-overlay:" + (!$("#overlay").hidden));
  click('[data-action="overlay-close"]');
  const el = document.createElement("pre");
  el.id = "clicktest-result";
  el.textContent = "CLICKTEST " + log.join(" ");
  document.body.appendChild(el);
}

/* ---------- boot ---------- */

window.__EMBER = { G, newRun, enterNode, playCard, endTurn, autoPlayRun };
window.addEventListener("error", (e) => {
  const el = document.createElement("pre");
  el.id = "js-error";
  el.textContent = "JSERROR " + e.message;
  document.body.appendChild(el);
});

G.seed = params.get("seed") || "ember-1";
if (!params.get("autotest")) startEmbers();
const shot = params.get("shot");
if (shot === "battle") shotBattle();
else if (shot === "map") shotMap();
else if (shot === "reward") shotReward();
else if (shot === "boss") shotBoss();
else { G.screen = "title"; UI.render(); }
if (params.get("autotest")) runAutotest();
if (params.get("clicktest")) runClickTest();
