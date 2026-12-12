"use strict";
/* EMBERDEEP data: every card, enemy, relic and event of the descent.
   Cards are pure data; engine.js interprets the effect fields:
   dmg/hits/aoe/pierce, block, draw, energy, poison, vuln, weak, str,
   heal, selfDmg, exhaust, power (a lasting combat effect), bonusVsVuln. */

const CARD_DEFS = [
  // ---- starter deck ----
  { id: "ember-jab", name: "Ember Jab", cost: 1, type: "attack", rarity: "starter", icon: "fist",
    fx: { dmg: 7 }, up: { dmg: 10 } },
  { id: "ash-guard", name: "Ash Guard", cost: 1, type: "skill", rarity: "starter", icon: "shield",
    fx: { block: 6 }, up: { block: 9 } },
  { id: "cinder-dash", name: "Cinder Dash", cost: 1, type: "attack", rarity: "starter", icon: "dash",
    fx: { dmg: 4, draw: 1 }, up: { dmg: 7, draw: 1 } },

  // ---- common attacks ----
  { id: "heavy-slag", name: "Heavy Slag", cost: 2, type: "attack", rarity: "common", icon: "hammer",
    fx: { dmg: 14 }, up: { dmg: 19 } },
  { id: "twin-fangs", name: "Twin Fangs", cost: 1, type: "attack", rarity: "common", icon: "fangs",
    fx: { dmg: 4, hits: 2 }, up: { dmg: 6, hits: 2 } },
  { id: "sweeping-arc", name: "Sweeping Arc", cost: 1, type: "attack", rarity: "common", icon: "arc",
    fx: { dmg: 7, aoe: true }, up: { dmg: 10, aoe: true } },
  { id: "piercing-lance", name: "Piercing Lance", cost: 1, type: "attack", rarity: "common", icon: "lance",
    fx: { dmg: 8, pierce: true }, up: { dmg: 12, pierce: true } },
  { id: "venom-dart", name: "Venom Dart", cost: 1, type: "attack", rarity: "common", icon: "dart",
    fx: { dmg: 3, poison: 3 }, up: { dmg: 5, poison: 5 } },
  { id: "reckless-swing", name: "Reckless Swing", cost: 0, type: "attack", rarity: "common", icon: "axe",
    fx: { dmg: 6, selfDmg: 2 }, up: { dmg: 9, selfDmg: 2 } },
  { id: "shield-bash", name: "Shield Bash", cost: 1, type: "attack", rarity: "common", icon: "bash",
    fx: { dmgFromBlock: true }, up: { dmgFromBlock: true, draw: 1 } },
  { id: "crack-armor", name: "Crack Armor", cost: 1, type: "attack", rarity: "common", icon: "crack",
    fx: { dmg: 6, vuln: 2 }, up: { dmg: 8, vuln: 3 } },
  { id: "ember-volley", name: "Ember Volley", cost: 2, type: "attack", rarity: "common", icon: "volley",
    fx: { dmg: 4, hits: 3, random: true }, up: { dmg: 5, hits: 4, random: true } },

  // ---- common skills ----
  { id: "iron-stance", name: "Iron Stance", cost: 1, type: "skill", rarity: "common", icon: "stance",
    fx: { block: 8 }, up: { block: 12 } },
  { id: "sidestep", name: "Sidestep", cost: 0, type: "skill", rarity: "common", icon: "step",
    fx: { block: 3, draw: 1, exhaust: true }, up: { block: 5, draw: 1, exhaust: true } },
  { id: "deep-breath", name: "Deep Breath", cost: 1, type: "skill", rarity: "common", icon: "breath",
    fx: { draw: 2 }, up: { draw: 3 } },
  { id: "second-wind", name: "Second Wind", cost: 1, type: "skill", rarity: "common", icon: "wind",
    fx: { heal: 5, exhaust: true }, up: { heal: 9, exhaust: true } },
  { id: "smoke-veil", name: "Smoke Veil", cost: 1, type: "skill", rarity: "common", icon: "smoke",
    fx: { block: 6, weakAll: 1 }, up: { block: 9, weakAll: 2 } },
  { id: "rally", name: "Rally", cost: 1, type: "skill", rarity: "common", icon: "banner",
    fx: { str: 1, exhaust: true }, up: { str: 2, exhaust: true } },
  { id: "kindle", name: "Kindle", cost: 0, type: "skill", rarity: "common", icon: "spark",
    fx: { energy: 1, exhaust: true }, up: { energy: 2, exhaust: true } },

  // ---- uncommon ----
  { id: "molten-core", name: "Molten Core", cost: 2, type: "power", rarity: "uncommon", icon: "core",
    fx: { power: "strength2" }, up: { power: "strength3" } },
  { id: "ash-armor", name: "Ash Armor", cost: 1, type: "power", rarity: "uncommon", icon: "armor",
    fx: { power: "armor3" }, up: { power: "armor5" } },
  { id: "poison-cloud", name: "Poison Cloud", cost: 2, type: "skill", rarity: "uncommon", icon: "cloud",
    fx: { poisonAll: 5 }, up: { poisonAll: 8 } },
  { id: "executioner", name: "Executioner", cost: 2, type: "attack", rarity: "uncommon", icon: "gallows",
    fx: { dmg: 16, bonusVsVuln: 10 }, up: { dmg: 20, bonusVsVuln: 14 } },
  { id: "bulwark", name: "Bulwark", cost: 2, type: "skill", rarity: "uncommon", icon: "wall",
    fx: { block: 16 }, up: { block: 22 } },
  { id: "adrenaline", name: "Adrenaline Rush", cost: 0, type: "skill", rarity: "uncommon", icon: "bolt",
    fx: { energy: 2, exhaust: true }, up: { energy: 3, exhaust: true } },
  { id: "mirror-guard", name: "Mirror Guard", cost: 1, type: "skill", rarity: "uncommon", icon: "mirror",
    fx: { doubleBlock: true }, up: { doubleBlock: true, draw: 1 } },
  { id: "siphon-strike", name: "Siphon Strike", cost: 1, type: "attack", rarity: "uncommon", icon: "siphon",
    fx: { dmg: 7, heal: 3 }, up: { dmg: 10, heal: 5 } },
  { id: "hex-brand", name: "Hex Brand", cost: 1, type: "skill", rarity: "uncommon", icon: "hex",
    fx: { weak: 3, vuln: 3, exhaust: true }, up: { weak: 4, vuln: 4, exhaust: false } },
  { id: "flurry", name: "Flurry of Sparks", cost: 2, type: "attack", rarity: "uncommon", icon: "flurry",
    fx: { dmg: 3, hits: 4 }, up: { dmg: 4, hits: 4 } },
  { id: "ember-ward", name: "Ember Ward", cost: 1, type: "power", rarity: "uncommon", icon: "ward",
    fx: { power: "thorns3" }, up: { power: "thorns5" } },

  // ---- rare ----
  { id: "cataclysm", name: "Cataclysm", cost: 3, type: "attack", rarity: "rare", icon: "meteor",
    fx: { dmg: 24, aoe: true }, up: { dmg: 32, aoe: true } },
  { id: "phoenix-heart", name: "Phoenix Heart", cost: 2, type: "power", rarity: "rare", icon: "phoenix",
    fx: { power: "regen4", heal: 8 }, up: { power: "regen6", heal: 12 } },
  { id: "time-shear", name: "Time Shear", cost: 2, type: "skill", rarity: "rare", icon: "hourglass",
    fx: { draw: 3, energy: 2, exhaust: true }, up: { draw: 4, energy: 2, exhaust: true } },
  { id: "dragon-breath", name: "Dragon Breath", cost: 2, type: "attack", rarity: "rare", icon: "dragon",
    fx: { dmg: 12, poisonAll: 4, aoe: true }, up: { dmg: 16, poisonAll: 6, aoe: true } },
  { id: "unbreakable", name: "Unbreakable", cost: 2, type: "skill", rarity: "rare", icon: "diamond",
    fx: { block: 24, draw: 1 }, up: { block: 30, draw: 2 } },
  { id: "soul-harvest", name: "Soul Harvest", cost: 2, type: "attack", rarity: "rare", icon: "scythe",
    fx: { dmg: 11, aoe: true, heal: 6 }, up: { dmg: 15, aoe: true, heal: 9 } },
];

const CARD_BY_ID = {};
for (const c of CARD_DEFS) CARD_BY_ID[c.id] = c;

const POWER_TEXT = {
  strength2: "Gain <b>2 Strength</b>.", strength3: "Gain <b>3 Strength</b>.",
  armor3: "At the start of your turn, gain <b>3 Block</b>.",
  armor5: "At the start of your turn, gain <b>5 Block</b>.",
  thorns3: "Attackers take <b>3</b> damage.", thorns5: "Attackers take <b>5</b> damage.",
  regen4: "Heal <b>4 HP</b> at the end of your turn.",
  regen6: "Heal <b>6 HP</b> at the end of your turn.",
};

/* Enemy move kinds: attack (dmg x hits), block, buff (strength), debuff (weak/vuln/poison on you),
   attackDebuff, summon (boss only). Weights steer the intent dice; no move repeats 3x in a row. */
const ENEMY_DEFS = [
  { id: "cinder-imp", name: "Cinder Imp", kind: "normal", hp: [26, 32], art: "imp", hue: 18,
    moves: [ { kind: "attack", dmg: 6, w: 3 }, { kind: "attack", dmg: 4, hits: 2, w: 2 },
             { kind: "debuff", weak: 1, w: 1 } ] },
  { id: "slag-rat", name: "Slag Rat", kind: "normal", hp: [22, 28], art: "rat", hue: 32,
    moves: [ { kind: "attack", dmg: 5, w: 3 }, { kind: "attack", dmg: 3, hits: 3, w: 2 } ] },
  { id: "ash-wraith", name: "Ash Wraith", kind: "normal", hp: [30, 38], art: "wraith", hue: 265,
    moves: [ { kind: "attack", dmg: 8, w: 3 }, { kind: "debuff", vuln: 2, w: 2 },
             { kind: "attackDebuff", dmg: 5, weak: 1, w: 2 } ] },
  { id: "coal-golem", name: "Coal Golem", kind: "normal", hp: [48, 58], art: "golem", hue: 12,
    moves: [ { kind: "attack", dmg: 11, w: 3 }, { kind: "block", amt: 12, w: 2 },
             { kind: "buff", str: 2, w: 1 } ] },
  { id: "ember-cultist", name: "Ember Cultist", kind: "normal", hp: [34, 42], art: "cultist", hue: 350,
    moves: [ { kind: "buff", str: 2, w: 2 }, { kind: "attack", dmg: 7, w: 3 },
             { kind: "attack", dmg: 5, hits: 2, w: 2 } ] },
  { id: "soot-bat", name: "Soot Bat", kind: "normal", hp: [20, 26], art: "bat", hue: 220,
    moves: [ { kind: "attack", dmg: 3, hits: 2, w: 3 }, { kind: "attack", dmg: 6, w: 2 },
             { kind: "debuff", weak: 1, w: 1 } ] },
  { id: "magma-hound", name: "Magma Hound", kind: "normal", hp: [38, 46], art: "hound", hue: 8,
    moves: [ { kind: "attack", dmg: 9, w: 3 }, { kind: "attackDebuff", dmg: 6, vuln: 1, w: 2 } ] },
  { id: "rust-knight", name: "Rust Knight", kind: "normal", hp: [44, 54], art: "knight", hue: 24,
    moves: [ { kind: "attack", dmg: 10, w: 3 }, { kind: "block", amt: 14, w: 2 },
             { kind: "attack", dmg: 6, hits: 2, w: 2 } ] },
  { id: "obsidian-warden", name: "Obsidian Warden", kind: "elite", hp: [92, 104], art: "warden", hue: 280,
    moves: [ { kind: "attack", dmg: 13, w: 3 }, { kind: "attack", dmg: 7, hits: 2, w: 2 },
             { kind: "block", amt: 18, w: 2 }, { kind: "buff", str: 2, w: 1 } ] },
  { id: "pyre-priestess", name: "Pyre Priestess", kind: "elite", hp: [78, 88], art: "priestess", hue: 330,
    moves: [ { kind: "attackDebuff", dmg: 8, weak: 2, w: 2 }, { kind: "attack", dmg: 6, hits: 3, w: 2 },
             { kind: "debuff", vuln: 3, w: 2 }, { kind: "buff", str: 3, w: 1 } ] },
  { id: "forge-titan", name: "Forge Titan", kind: "elite", hp: [118, 132], art: "titan", hue: 20,
    moves: [ { kind: "attack", dmg: 17, w: 3 }, { kind: "block", amt: 22, w: 2 },
             { kind: "attack", dmg: 9, hits: 2, w: 2 } ] },
  { id: "furnace-king", name: "Vulkhar, the Furnace King", kind: "boss", hp: [192, 192], art: "king", hue: 14,
    moves: [ { kind: "attack", dmg: 14, w: 3 }, { kind: "attack", dmg: 7, hits: 3, w: 2 },
             { kind: "summon", w: 1 }, { kind: "buff", str: 3, w: 1 },
             { kind: "attackDebuff", dmg: 11, weak: 2, w: 2 }, { kind: "block", amt: 26, w: 1 } ] },
];
const ENEMY_BY_ID = {};
for (const e of ENEMY_DEFS) ENEMY_BY_ID[e.id] = e;

const RELIC_DEFS = [
  { id: "ember-heart", name: "Ember Heart", icon: "❤️", text: "Gain 8 max HP and heal 8." },
  { id: "brass-lantern", name: "Brass Lantern", icon: "🏮", text: "Gain 1 extra Energy on the first turn of each combat." },
  { id: "whetstone", name: "Whetstone", icon: "🪨", text: "Start each combat with 1 Strength." },
  { id: "iron-plating", name: "Iron Plating", icon: "🛡️", text: "Start each combat with 7 Block." },
  { id: "lucky-coin", name: "Lucky Coin", icon: "🪙", text: "Gain 30% more gold." },
  { id: "thorn-mail", name: "Thorn Mail", icon: "🌵", text: "Attackers take 2 damage." },
  { id: "swift-boots", name: "Swift Boots", icon: "🥾", text: "Draw 1 extra card on the first turn of each combat." },
  { id: "merchant-seal", name: "Merchant's Seal", icon: "🧾", text: "Shop prices are 20% lower." },
  { id: "blood-vial", name: "Blood Vial", icon: "🧪", text: "Heal 3 HP after each combat." },
  { id: "magnet-stone", name: "Magnet Stone", icon: "🧲", text: "Card rewards offer 4 choices instead of 3." },
  { id: "cinder-crown", name: "Cinder Crown", icon: "👑", text: "Gain 1 extra Energy every turn." },
  { id: "phoenix-feather", name: "Phoenix Feather", icon: "🪶", text: "The first time you would die, revive at 30% HP instead." },
  { id: "travel-cloak", name: "Travel Cloak", icon: "🧥", text: "Resting heals 50% more." },
  { id: "venom-sac", name: "Venom Sac", icon: "☠️", text: "Enemies start each combat with 3 Poison." },
];
const RELIC_BY_ID = {};
for (const r of RELIC_DEFS) RELIC_BY_ID[r.id] = r;

const EVENT_DEFS = [
  { id: "ember-shrine", icon: "⛩️", title: "Shrine of Embers",
    text: "A stone shrine glows with banked coals. An offering bowl waits, warm to the touch.",
    choices: [
      { label: "Pray for mending", desc: "Heal 18 HP.", fx: { heal: 18 } },
      { label: "Feed the flame", desc: "Lose 6 HP. Gain 8 max HP.", fx: { selfDmg: 6, maxHp: 8 } },
      { label: "Walk away", desc: "Nothing happens.", fx: {} },
    ] },
  { id: "wandering-smith", icon: "⚒️", title: "The Wandering Smith",
    text: "\"Your blade looks tired, delver. I can wake one of your cards — for a price.\"",
    choices: [
      { label: "Pay 55 gold", desc: "Upgrade a card in your deck.", fx: { pay: 55, upgrade: true } },
      { label: "Decline", desc: "Keep your gold.", fx: {} },
    ] },
  { id: "gamblers-den", icon: "🎲", title: "Gambler's Den",
    text: "A hooded figure rattles bone dice. \"Double or nothing, deep-walker?\"",
    choices: [
      { label: "Bet 40 gold", desc: "50%: gain 90 gold. Otherwise lose the bet.", fx: { gamble: 40, win: 90 } },
      { label: "Keep walking", desc: "Nothing happens.", fx: {} },
    ] },
  { id: "cursed-forge", icon: "🔥", title: "Cursed Forge",
    text: "The forge whispers. It will temper your deck — but it always takes a bite first.",
    choices: [
      { label: "Temper the deck", desc: "Lose 8 HP. Upgrade 2 random cards.", fx: { selfDmg: 8, upgradeRandom: 2 } },
      { label: "Melt a card down", desc: "Remove a card from your deck, gain 45 gold.", fx: { remove: true, gold: 45 } },
      { label: "Leave it cold", desc: "Nothing happens.", fx: {} },
    ] },
  { id: "ember-well", icon: "🕳️", title: "The Ember Well",
    text: "Far below, something glints. A rope, a bucket, and a smell of hot iron.",
    choices: [
      { label: "Lower the bucket", desc: "Gain a random relic.", fx: { relic: true } },
      { label: "Drink deep", desc: "Heal to full. Gain a Weak start next combat.", fx: { healFull: true, cursed: true } },
      { label: "Move on", desc: "Nothing happens.", fx: {} },
    ] },
];

const NODE_META = {
  battle: { icon: "⚔️", label: "Battle" },
  elite:  { icon: "💀", label: "Elite" },
  shop:   { icon: "🪙", label: "Shop" },
  rest:   { icon: "🔥", label: "Rest" },
  event:  { icon: "❓", label: "Event" },
  boss:   { icon: "👑", label: "BOSS" },
  start:  { icon: "🚪", label: "Entrance" },
};
