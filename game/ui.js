"use strict";
/* EMBERDEEP interface: renders every screen from engine state and turns
   clicks / keys into engine actions. Screens: title, map, combat, reward,
   shop, rest, event, victory, defeat — plus deck/help overlays. */

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

const UI = {
  transient: {},      // fighter id -> {cls, until} so re-renders keep animations
  pickCallback: null, // deck-overlay card picker (upgrade / remove)
  mapPeek: false,     // viewing the map mid-combat

  render() {
    const screen = this.mapPeek ? "map" : G.screen;
    for (const name of ["title", "map", "combat", "room", "end"]) {
      const el = $(`#screen-${name}`);
      if (el) el.hidden = true;
    }
    $("#hud").hidden = G.screen === "title";
    this.renderHud();
    if (screen === "title") { $("#screen-title").hidden = false; this.renderTitle(); }
    else if (screen === "map") { $("#screen-map").hidden = false; this.renderMap(); }
    else if (screen === "combat") { $("#screen-combat").hidden = false; this.renderCombat(); }
    else if (screen === "victory" || screen === "defeat") { $("#screen-end").hidden = false; this.renderEnd(); }
    else { $("#screen-room").hidden = false; this.renderRoom(); }
  },

  renderHud() {
    $("#hud-hp").innerHTML = `❤️ ${G.hp}<span class="dim">/${G.maxHp}</span>`;
    $("#hud-gold").innerHTML = `🪙 ${G.gold}`;
    $("#hud-floor").innerHTML = G.floor
      ? `🏔️ Floor ${G.floor}<span class="dim">/${MAP_ROWS}</span>` : "🏔️ The Deep";
    $("#hud-deck-count").textContent = G.deck.length;
    $("#hud-relics").innerHTML = G.relics.map((id) => {
      const r = RELIC_BY_ID[id];
      return `<span class="relic-chip" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</span>`;
    }).join("");
    $("#btn-sound").textContent = Sound.enabled ? "🔊" : "🔇";
  },

  /* ---------- shared pieces ---------- */

  cardHtml(card, attrs = "", extraClass = "", style = "") {
    const def = cardDef(card);
    return `<div class="card type-${def.type} rarity-${def.rarity} ${extraClass}" ${attrs} style="${style}"
        title="${esc(def.name)} — ${esc(def.rarity)} ${esc(def.type)}">
      <div class="card-cost">${def.cost}</div>
      <div class="card-name">${esc(def.name)}${card.up ? ' <span class="upgraded">+</span>' : ""}</div>
      <div class="card-art">${cardArtSvg(def)}</div>
      <div class="card-type">${def.type}</div>
      <div class="card-text">${cardText(card)}</div>
      <div class="card-rarity">${def.rarity}</div>
    </div>`;
  },

  intentHtml(enemy) {
    const m = enemy.intent;
    if (!m) return "";
    if (m.kind === "attack" || m.kind === "attackDebuff") {
      const hits = m.hits > 1 ? ` ×${m.hits}` : "";
      const hex = m.kind === "attackDebuff" ? " 🌀" : "";
      return `<div class="intent" title="This enemy will attack you">⚔️ ${intentDamage(enemy)}${hits}${hex}<span class="intent-word">INTENT</span></div>`;
    }
    if (m.kind === "block") return `<div class="intent calm" title="This enemy will gain Block">🛡️ ${m.amt}<span class="intent-word">GUARDING</span></div>`;
    if (m.kind === "buff") return `<div class="intent calm" title="This enemy will gain Strength">💪 +${m.str}<span class="intent-word">GROWING</span></div>`;
    if (m.kind === "summon") return `<div class="intent" title="This enemy will summon help">🔥<span class="intent-word">SUMMONING</span></div>`;
    const bits = [];
    if (m.weak) bits.push(`Weak ${m.weak}`);
    if (m.vuln) bits.push(`Vuln ${m.vuln}`);
    if (m.poison) bits.push(`Poison ${m.poison}`);
    return `<div class="intent calm" title="This enemy will hex you">🌀 ${bits.join(" ")}<span class="intent-word">HEXING</span></div>`;
  },

  statusChips(f) {
    const chips = [];
    if (f.str) chips.push(`<span class="status-chip good">💪 Strength ${f.str}</span>`);
    if (f.vuln) chips.push(`<span class="status-chip bad">💔 Vulnerable ${f.vuln}</span>`);
    if (f.weak) chips.push(`<span class="status-chip bad">🌀 Weak ${f.weak}</span>`);
    if (f.poison) chips.push(`<span class="status-chip poison">☠️ Poison ${f.poison}</span>`);
    return chips.join("");
  },

  toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
  },

  floaterOn(id, text, cls = "dmg") {
    const target = document.getElementById(id);
    if (!target) return;
    const r = target.getBoundingClientRect();
    const el = document.createElement("div");
    el.className = `floater ${cls}`;
    el.textContent = text;
    el.style.left = `${r.left + r.width / 2 + (Math.random() * 44 - 22)}px`;
    el.style.top = `${r.top + r.height * 0.32}px`;
    $("#floaters").appendChild(el);
    setTimeout(() => el.remove(), 1100);
  },

  shake(id) { this._transient(id, "hit", 400); },
  lunge(id) { this._transient(id, "lunge", 400); },
  _transient(id, cls, ms) {
    this.transient[id] = { cls, until: Date.now() + ms };
    const el = document.getElementById(id);
    if (el) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  },
  transientClass(id) {
    const t = this.transient[id];
    return t && t.until > Date.now() ? t.cls : "";
  },

  /* ---------- title ---------- */

  renderTitle() {
    $("#screen-title").innerHTML = `
      <div class="title-kicker">A ROGUELIKE DECKBUILDER</div>
      <h1 class="game-title">EMBERDEEP</h1>
      <p class="title-sub">Descend fifteen floors. Build a deck from the ashes.
        Read every intent — then slay Vulkhar, the Furnace King.</p>
      <div class="title-features">
        <span>🃏 31 cards to draft</span><span>🗺️ branching map</span>
        <span>⚔️ telegraphed intents</span><span>👑 14 relics</span><span>🎲 seeded runs</span>
      </div>
      <div class="seed-row">
        <label for="seed-input">Run seed</label>
        <input id="seed-input" value="${esc(G.seed)}" maxlength="24" spellcheck="false">
        <button class="hud-btn" data-action="random-seed" title="Random seed">🎲</button>
      </div>
      <button class="big-btn" data-action="start-run">▶ &nbsp;BEGIN THE DESCENT</button>
      <button class="ghost-btn" data-action="help">How to play</button>
      <p class="title-keys">Mouse or keys: <kbd>1</kbd>–<kbd>9</kbd> play a card ·
        <kbd>E</kbd> end turn · <kbd>D</kbd> deck · <kbd>M</kbd> map · <kbd>H</kbd> help</p>`;
  },

  /* ---------- map ---------- */

  renderMap() {
    const reachable = new Set(this.mapPeek ? [] : reachableNodes().map((n) => n.id));
    const pos = (n) => ({ x: 7 + n.col * (86 / 6), y: 92.5 - n.row * (88 / (MAP_ROWS - 1)) });
    let lines = "";
    for (const row of G.map) for (const node of row) {
      for (const nextId of node.next) {
        const next = nodeById(nextId);
        const a = pos(node), b = pos(next);
        const hot = node.id === G.current && reachable.has(nextId);
        const walked = node.done && next.done;
        lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
          stroke="${hot ? "#ffb066" : walked ? "#c98a4b" : "#6e5233"}"
          stroke-width="${hot ? 0.55 : 0.32}" stroke-dasharray="${walked || hot ? "0" : "1.1 0.9"}"
          opacity="${hot ? 1 : 0.75}"/>`;
      }
    }
    // entrance link
    for (const node of G.map[0]) {
      const b = pos(node);
      const hot = G.current === "start";
      lines += `<line x1="50" y1="98" x2="${b.x}" y2="${b.y}" stroke="${hot ? "#ffb066" : "#6e5233"}"
        stroke-width="0.4" stroke-dasharray="1.1 0.9" opacity="0.8"/>`;
    }
    const nodes = G.map.flat().map((node) => {
      const p = pos(node);
      const meta = NODE_META[node.type];
      const cls = ["map-node", node.type,
        node.done && node.id !== G.current ? "done" : "",
        node.id === G.current ? "current" : "",
        reachable.has(node.id) ? "reachable" : ""].join(" ");
      const attrs = reachable.has(node.id) ? `data-action="map-node" data-id="${node.id}"` : "";
      const showLabel = reachable.has(node.id) || node.id === G.current || node.type === "boss";
      return `<div class="${cls}" ${attrs} style="left:${p.x}%;top:${p.y}%"
        title="Floor ${node.row + 1} — ${meta.label}">${meta.icon}
        ${showLabel ? `<span class="node-label">${meta.label}</span>` : ""}</div>`;
    }).join("");
    const head = this.mapPeek
      ? `<h2>THE DESCENT</h2><p>Your road so far — the Furnace King waits at the top. <button class="hud-btn" data-action="close-map">Back</button></p>`
      : `<h2>CHOOSE YOUR PATH</h2><p>${G.current === "start"
          ? "Three doors breathe warm air. Pick one, delver."
          : "The deep forks ahead. Glowing rooms are within reach."}</p>`;
    $("#screen-map").innerHTML = `
      <div class="map-head">${head}</div>
      <div id="map-wrap">
        <svg id="map-svg" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>
        ${nodes}
        <div class="map-node ${G.current === "start" ? "current" : "done"}" style="left:50%;top:98%"
          title="Entrance">🚪</div>
      </div>
      <div class="map-legend">
        <span>⚔️ Battle</span><span>💀 Elite — relic loot</span><span>🪙 Shop</span>
        <span>🔥 Rest — heal or upgrade</span><span>❓ Event</span><span>👑 Boss — floor ${MAP_ROWS}</span>
      </div>`;
  },

  /* ---------- combat ---------- */

  renderCombat() {
    const C = G.combat;
    if (!C) return;
    const banner = C.kind === "boss" ? "👑 VULKHAR, THE FURNACE KING 👑"
      : C.kind === "elite" ? "💀 ELITE ENCOUNTER" : `⚔️ FLOOR ${G.floor}`;
    const sub = C.kind === "boss" ? "End the reign of embers. Watch the crown — he summons help."
      : "Enemies show their intent above their heads. Block what you cannot afford.";

    const heroChips = this.statusChips({ str: C.pStr, vuln: C.pVuln, weak: C.pWeak, poison: C.pPoison })
      + (C.powers.armor ? `<span class="status-chip good">🧱 Armor ${C.powers.armor}</span>` : "")
      + (C.powers.thorns ? `<span class="status-chip good">🌵 Thorns ${C.powers.thorns}</span>` : "")
      + (C.powers.regen ? `<span class="status-chip good">🌿 Regen ${C.powers.regen}</span>` : "");
    const hero = `
      <div class="fighter hero ${this.transientClass("hero-fighter")}" id="hero-fighter">
        <div class="art">${fighterSvg("hero", 210)}</div>
        ${C.pBlock > 0 ? `<div class="block-badge" title="Block absorbs damage">🛡️${C.pBlock}</div>` : ""}
        <div class="fighter-name">You, the Delver</div>
        <div class="hpbar hero-bar"><div class="fill" style="width:${Math.max(0, G.hp / G.maxHp * 100)}%"></div>
          <div class="hp-text">❤️ ${G.hp} / ${G.maxHp}</div></div>
        <div class="status-row">${heroChips}</div>
      </div>`;

    const selectedCard = C.selected >= 0 ? C.hand[C.selected] : null;
    const enemies = C.enemies.map((e) => {
      if (e.hp <= 0) return "";
      const targetable = selectedCard && cardNeedsTarget(selectedCard) && !C.busy;
      return `<div class="fighter ${e.def.kind === "boss" ? "boss-fighter" : ""} ${targetable ? "targetable" : ""}
          ${this.transientClass(`enemy-${e.uid}`)}" id="enemy-${e.uid}"
          ${targetable ? `data-action="enemy-target" data-uid="${e.uid}"` : ""}>
        ${this.intentHtml(e)}
        <div class="art">${fighterSvg(e.def.art, e.def.hue)}</div>
        ${e.block > 0 ? `<div class="block-badge" title="Block absorbs damage">🛡️${e.block}</div>` : ""}
        <div class="fighter-name">${esc(e.def.name)}</div>
        <div class="hpbar"><div class="fill" style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></div>
          <div class="hp-text">❤️ ${e.hp} / ${e.maxHp}</div></div>
        <div class="status-row">${this.statusChips(e)}</div>
      </div>`;
    }).join("");

    const mid = (C.hand.length - 1) / 2;
    const hand = C.hand.map((card, i) => {
      const playable = cardCost(card) <= C.energy && !C.busy;
      const rot = (i - mid) * 4.5;
      const lift = Math.abs(i - mid) * 7;
      const html = this.cardHtml(card,
        `data-action="hand-card" data-i="${i}"`,
        `${playable ? "playable" : "unplayable"} ${C.selected === i ? "selected" : ""}`,
        `transform: rotate(${rot}deg) translateY(${lift}px); z-index:${i + 1}`);
      return html.replace("</div>\n    </div>", "</div></div>")
        .replace('<div class="card-cost">',
          `${i < 9 ? `<div class="card-key">${i + 1}</div>` : ""}<div class="card-cost">`);
    }).join("");

    const pips = Array.from({ length: Math.max(C.maxEnergy, C.energy) }, (_, i) =>
      `<i class="${i < C.energy ? "" : "spent"}"></i>`).join("");
    const incoming = livingEnemies().reduce((s, e) =>
      s + intentDamage(e) * (e.intent && e.intent.hits ? e.intent.hits : 1), 0);

    $("#screen-combat").innerHTML = `
      <div class="combat-banner"><h2>${banner}</h2><p>${sub}</p></div>
      <div class="combat-log">${C.log.map((l) => `<div>${esc(l)}</div>`).join("")}</div>
      <div class="arena">${hero}<div class="enemies">${enemies}</div></div>
      <div class="combat-bottom">
        <div class="pile" title="Draw pile — your deck, shuffled">
          <div class="pile-stack">🂠<span class="pile-count">${C.drawPile.length}</span></div>
          <div class="pile-label">DECK · DRAW</div>
        </div>
        <div class="energy-orb" id="energy-orb" title="Energy: spend it to play cards">
          <div><div class="energy-num">${C.energy}<span style="font-size:20px">/${C.maxEnergy}</span></div>
          <div class="energy-word">ENERGY</div><div class="energy-pips">${pips}</div></div>
        </div>
        <div class="hand">${hand || '<p style="color:var(--ink-dim);font-style:italic;padding-bottom:90px">Hand empty — end the turn.</p>'}</div>
        <div class="pile discard" title="Discard pile — reshuffles into your deck">
          <div class="pile-stack">🗑️<span class="pile-count">${C.discard.length}</span></div>
          <div class="pile-label">DISCARD</div>
        </div>
        <div class="end-turn-wrap">
          <button id="btn-end-turn" data-action="end-turn" ${C.busy ? "disabled" : ""}>END<br>TURN ⏭️</button>
          <div class="turn-label">Turn ${C.turn}${incoming ? ` · ⚠️ ${incoming} incoming` : ""}</div>
        </div>
      </div>`;
  },

  /* ---------- rooms ---------- */

  renderRoom() {
    const R = G.room || {};
    let html = "";
    if (G.screen === "reward") {
      const relicChips = (R.relics || []).map((id) => {
        const r = RELIC_BY_ID[id];
        return `<span class="loot-chip relic" title="${esc(r.text)}">${r.icon} Relic: ${esc(r.name)}</span>`;
      }).join("");
      html = `<div class="room-panel">
        <h2>🏆 VICTORY!</h2>
        <p class="room-sub">The ashes settle. Take your spoils, then choose a card for your deck (${G.deck.length} cards).</p>
        <div class="reward-loot"><span class="loot-chip">🪙 +${R.gold} gold</span>${relicChips}</div>
        <div class="card-row">${R.cards.map((card, i) =>
          this.cardHtml(card, `data-action="reward-card" data-i="${i}"`)).join("")}</div>
        <div class="room-actions"><button class="ghost-btn" data-action="reward-skip">Skip — keep the deck lean</button></div>
      </div>`;
    } else if (G.screen === "shop") {
      const cardItems = R.cards.map((item, i) => `
        <div class="shop-item ${item.sold ? "sold" : ""}">
          ${this.cardHtml(item.card, `data-action="shop-card" data-i="${i}"`)}
          <div class="price-tag ${G.gold < item.price ? "cant" : ""}">${item.sold ? "SOLD" : `🪙 ${item.price}`}</div>
        </div>`).join("");
      const relicItems = R.relics.map((item, i) => {
        const r = RELIC_BY_ID[item.id];
        return `<div class="shop-item ${item.sold ? "sold" : ""}">
          <div class="choice-card" style="width:190px;height:224px;padding:18px 14px"
            data-action="shop-relic" data-i="${i}" title="${esc(r.text)}">
            <div class="choice-icon" style="font-size:52px">${r.icon}</div>
            <h3 style="font-size:19px">${esc(r.name)}</h3><p>${esc(r.text)}</p>
          </div>
          <div class="price-tag ${G.gold < item.price ? "cant" : ""}">${item.sold ? "SOLD" : `🪙 ${item.price}`}</div>
        </div>`;
      }).join("");
      html = `<div class="room-panel">
        <h2>🪙 THE EMBER MARKET</h2>
        <p class="room-sub">"Fine wares for a fine delver." You carry 🪙 ${G.gold}. Your deck holds ${G.deck.length} cards.</p>
        <div class="shop-grid">${cardItems}${relicItems}
          <div class="shop-item ${R.removed ? "sold" : ""}">
            <div class="shop-service" data-action="shop-remove">
              <div class="svc-icon">✂️</div><div class="svc-name">Card Removal</div>
              <div class="svc-text">The smith melts one card out of your deck forever. A lean deck is a strong deck.</div>
            </div>
            <div class="price-tag ${G.gold < R.removePrice ? "cant" : ""}">${R.removed ? "DONE" : `🪙 ${R.removePrice}`}</div>
          </div>
        </div>
        <div class="room-actions"><button class="big-btn" style="font-size:19px;padding:11px 38px" data-action="leave-room">Leave the shop →</button></div>
      </div>`;
    } else if (G.screen === "rest") {
      html = `<div class="room-panel">
        <h2>🔥 REST SITE</h2>
        <p class="room-sub">A banked fire, a flat stone, a moment of quiet. Floor ${G.floor} of ${MAP_ROWS} — ❤️ ${G.hp}/${G.maxHp}.</p>
        ${R.done ? `<p style="font-size:19px">${esc(R.done)}</p>
          <div class="room-actions"><button class="big-btn" style="font-size:19px;padding:11px 38px" data-action="leave-room">Descend deeper →</button></div>`
        : `<div class="choice-row">
          <div class="choice-card" data-action="rest-heal">
            <div class="choice-icon">🛌</div><h3>Rest</h3>
            <p>Heal <b>${restHealAmount()} HP</b> (30% of max${hasRelic("travel-cloak") ? ", boosted by your cloak" : ""}).</p>
          </div>
          <div class="choice-card" data-action="rest-upgrade">
            <div class="choice-icon">⚒️</div><h3>Smith</h3>
            <p>Upgrade one card in your deck — bigger numbers, same cost, forever.</p>
          </div>
        </div>`}
      </div>`;
    } else if (G.screen === "event") {
      const ev = R.event;
      html = `<div class="room-panel">
        <div class="event-art">${ev.icon}</div>
        <h2>${esc(ev.title)}</h2>
        <p class="room-sub" style="max-width:640px;margin-left:auto;margin-right:auto">${esc(ev.text)}</p>
        ${R.resolved ? `<p style="font-size:19px">${esc(R.resolved)}</p>
          <div class="room-actions"><button class="big-btn" style="font-size:19px;padding:11px 38px" data-action="leave-room">Descend deeper →</button></div>`
        : `<div class="choice-row">${ev.choices.map((ch, i) => {
            const cant = (ch.fx.pay && G.gold < ch.fx.pay) || (ch.fx.gamble && G.gold < ch.fx.gamble);
            return `<div class="choice-card" ${cant ? 'style="opacity:0.45"' : `data-action="event-choice" data-i="${i}"`}>
              <h3 style="font-size:21px">${esc(ch.label)}</h3><p>${esc(ch.desc)}${cant ? "<br>(not enough gold)" : ""}</p>
            </div>`;
          }).join("")}</div>`}
      </div>`;
    }
    $("#screen-room").innerHTML = html;
  },

  /* ---------- end screens & overlays ---------- */

  renderEnd() {
    const win = G.screen === "victory";
    $("#screen-end").innerHTML = `
      <div style="font-size:84px">${win ? "👑" : "💀"}</div>
      <h2 class="end-title ${win ? "win" : "lose"}">${win ? "THE DEEP IS YOURS" : "THE EMBERS CLAIM YOU"}</h2>
      <p class="title-sub">${win
        ? "Vulkhar's crown cools in your hands. The descent is complete, delver."
        : `You fell on floor ${G.floor} of ${MAP_ROWS}. The deck remembers. Run it back.`}</p>
      <div class="end-stats">
        <span>🏔️ Floor ${G.floor}/${MAP_ROWS}</span>
        <span>🃏 Deck of ${G.deck.length}</span>
        <span>💀 ${G.stats.kills} slain</span>
        <span>🂠 ${G.stats.cardsPlayed} cards played</span>
        <span>🪙 ${G.stats.goldEarned} gold earned</span>
        <span>👑 ${G.relics.length} relics</span>
        <span>🎲 Seed “${esc(G.seed)}”</span>
      </div>
      <button class="big-btn" data-action="restart-random">▶ &nbsp;NEW DESCENT</button>
      <button class="ghost-btn" data-action="restart-same">Retry seed “${esc(G.seed)}”</button>
      <button class="ghost-btn" data-action="to-title">Title screen</button>`;
  },

  openOverlay(html) {
    const el = $("#overlay");
    el.innerHTML = `<div class="overlay-panel">${html}</div>`;
    el.hidden = false;
  },
  closeOverlay() { $("#overlay").hidden = true; this.pickCallback = null; },

  showDeck(pickTitle = null, onPick = null, filter = null) {
    this.pickCallback = onPick;
    const cards = G.deck
      .map((card, i) => ({ card, i }))
      .filter(({ card }) => !filter || filter(card))
      .sort((a, b) => cardDef(a.card).cost - cardDef(b.card).cost
        || cardName(a.card).localeCompare(cardName(b.card)));
    this.openOverlay(`
      <h2>${pickTitle || `🂠 YOUR DECK — ${G.deck.length} CARDS`}</h2>
      <p class="room-sub">${pickTitle ? "Click a card to choose it." :
        "Drafted on the way down. A lean deck draws its best cards more often."}</p>
      <div class="deck-grid">${cards.map(({ card, i }) =>
        this.cardHtml(card, onPick ? `data-action="pick-card" data-i="${i}"` : "",
          onPick ? "pickable" : "")).join("") || "<p>No cards match.</p>"}</div>
      <div class="room-actions"><button class="ghost-btn" data-action="overlay-close">Close (Esc)</button></div>`);
  },

  showHelp() {
    this.openOverlay(`
      <h2>HOW TO DELVE</h2>
      <p class="room-sub">Fifteen floors down, a Furnace King waits.</p>
      <div class="help-text">
        <p>🗺️ <b>The map.</b> Each run is a branching descent: battles, elites (relic loot),
        shops, rest sites, strange events — and the boss on floor ${MAP_ROWS}. Choose your road.</p>
        <p>⚡ <b>Energy.</b> You get 3 Energy each turn. Cards cost Energy; unspent Energy is lost.
        Click a card to play it — attack cards then ask for a target: click an enemy.
        Keys <kbd>1</kbd>–<kbd>9</kbd> select cards, <kbd>E</kbd> ends the turn.</p>
        <p>⚔️ <b>Intents.</b> The badge above each enemy is exactly what it will do next:
        attack damage, guarding, growing stronger, or hexing you. Plan around it.</p>
        <p>🛡️ <b>Block</b> absorbs damage and fades at the start of your next turn.
        <b>Vulnerable</b> = +50% damage taken. <b>Weak</b> = −25% damage dealt.
        <b>Poison</b> ticks down each turn. <b>Strength</b> adds to every hit.</p>
        <p>🃏 <b>Deckbuilding.</b> After each fight, draft 1 of 3 cards (or skip — lean is strong).
        Shops sell cards and relics and melt cards out of your deck. Rest sites heal or upgrade.
        Relics bend the rules in your favour.</p>
        <p>🎲 <b>Seeds.</b> The same seed always builds the same descent. Share a seed, race a friend.</p>
      </div>
      <div class="room-actions"><button class="big-btn" style="font-size:19px;padding:11px 38px" data-action="overlay-close">Into the deep</button></div>`);
  },
};
