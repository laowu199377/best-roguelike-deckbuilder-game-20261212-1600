"use strict";
/* EMBERDEEP art: every picture is inline SVG drawn by these functions.
   No image files, no web fonts, nothing fetched. Card scenes are small
   gradient dioramas; fighters are layered geometric silhouettes. */

const CARD_SCENES = {
  attack: ["#5a1f12", "#2a0f08", "#ff8a3c"],
  skill: ["#173d2c", "#0b2015", "#7fe0a8"],
  power: ["#37255c", "#1a1030", "#c9a7ff"],
};

/* Simple bold glyphs on a 100x72 stage, drawn with strokes and fills. */
const CARD_GLYPHS = {
  fist: '<circle cx="50" cy="38" r="17"/><rect x="36" y="16" width="9" height="16" rx="4"/><rect x="47" y="13" width="9" height="17" rx="4"/><rect x="58" y="16" width="9" height="15" rx="4"/>',
  shield: '<path d="M50 10 L76 19 V40 C76 56 64 65 50 70 C36 65 24 56 24 40 V19 Z"/><path d="M50 18 V62" stroke="#0006" stroke-width="4"/>',
  dash: '<path d="M14 26 H58 M8 38 H66 M16 50 H52" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M64 22 L88 38 L64 54 Z"/>',
  hammer: '<rect x="26" y="12" width="48" height="20" rx="5"/><rect x="45" y="30" width="10" height="36" rx="4" transform="rotate(14 50 48)"/>',
  fangs: '<path d="M30 12 L40 12 L35 44 Z"/><path d="M60 12 L70 12 L65 44 Z"/><path d="M22 56 Q50 44 78 56" stroke-width="6" fill="none" stroke-linecap="round"/>',
  arc: '<path d="M16 58 A44 44 0 0 1 84 58" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M84 42 L88 62 L68 58 Z"/>',
  lance: '<path d="M50 4 L58 30 L50 66 L42 30 Z"/><rect x="34" y="30" width="32" height="7" rx="3"/>',
  dart: '<path d="M18 58 L66 18 L58 44 L74 30 L60 62 L44 48 Z"/><circle cx="80" cy="58" r="6"/>',
  axe: '<path d="M38 8 A30 30 0 0 1 38 52 L50 30 Z"/><rect x="46" y="6" width="9" height="60" rx="4" transform="rotate(10 50 36)"/>',
  bash: '<path d="M34 8 L62 15 V38 C62 54 52 62 34 68 C20 60 14 50 14 36 V16 Z"/><path d="M66 20 L88 30 M70 38 L90 40 M64 54 L84 62" stroke-width="6" stroke-linecap="round" fill="none"/>',
  crack: '<path d="M50 6 L44 26 L58 34 L42 48 L52 68" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M44 26 L26 20 M58 34 L76 28 M42 48 L24 54" stroke-width="5" fill="none" stroke-linecap="round"/>',
  volley: '<circle cx="28" cy="24" r="9"/><circle cx="52" cy="14" r="11"/><circle cx="76" cy="26" r="9"/><path d="M20 44 L28 34 M46 40 L52 26 M70 44 L76 36" stroke-width="5" stroke-linecap="round" fill="none"/>',
  stance: '<path d="M50 8 L70 20 V44 C70 58 61 66 50 70 C39 66 30 58 30 44 V20 Z"/><circle cx="50" cy="38" r="9" fill="#0007"/>',
  step: '<path d="M22 60 Q40 30 62 34" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M62 18 L82 36 L58 50 Z"/><circle cx="24" cy="62" r="6"/>',
  breath: '<path d="M18 28 Q44 14 66 28 Q82 38 66 48" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M14 48 Q36 38 54 46" stroke-width="6" fill="none" stroke-linecap="round"/>',
  wind: '<path d="M14 24 H62 A10 10 0 1 0 52 12" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M10 42 H76 A10 10 0 1 1 66 54" stroke-width="7" fill="none" stroke-linecap="round"/>',
  smoke: '<circle cx="36" cy="46" r="16"/><circle cx="58" cy="36" r="19"/><circle cx="74" cy="50" r="13"/>',
  banner: '<rect x="30" y="6" width="7" height="62" rx="3"/><path d="M37 10 H82 L70 24 L82 38 H37 Z"/>',
  spark: '<path d="M52 4 L30 40 H48 L40 68 L72 30 H53 Z"/>',
  core: '<circle cx="50" cy="38" r="24"/><circle cx="50" cy="38" r="12" fill="#fff3"/><path d="M50 6 V16 M50 60 V70 M18 38 H28 M72 38 H82" stroke-width="6" stroke-linecap="round" fill="none"/>',
  armor: '<path d="M34 14 Q50 6 66 14 L74 34 L64 40 V64 H36 V40 L26 34 Z"/><path d="M50 22 V58" stroke="#0006" stroke-width="4"/>',
  cloud: '<circle cx="34" cy="42" r="15"/><circle cx="56" cy="32" r="18"/><circle cx="74" cy="44" r="12"/><circle cx="42" cy="62" r="4"/><circle cx="62" cy="64" r="4"/>',
  gallows: '<path d="M28 68 V10 H74" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M66 10 V30" stroke-width="5" fill="none"/><circle cx="66" cy="42" r="12" fill="none" stroke-width="6"/>',
  wall: '<rect x="14" y="18" width="72" height="46" rx="4"/><path d="M14 33 H86 M14 49 H86 M38 18 V33 M62 18 V33 M50 33 V49 M26 49 V64 M74 49 V64" stroke="#0007" stroke-width="4" fill="none"/>',
  bolt: '<path d="M56 2 L24 42 H46 L36 70 L76 28 H53 Z"/>',
  mirror: '<ellipse cx="50" cy="34" rx="24" ry="28"/><ellipse cx="50" cy="34" rx="16" ry="20" fill="#ffffff55"/><rect x="45" y="60" width="10" height="10" rx="3"/>',
  siphon: '<path d="M50 6 C50 6 26 36 26 50 A24 20 0 0 0 74 50 C74 36 50 6 50 6 Z"/><circle cx="42" cy="50" r="6" fill="#fff8"/>',
  hex: '<path d="M50 6 L82 24 V52 L50 70 L18 52 V24 Z" fill="none" stroke-width="6"/><circle cx="50" cy="38" r="10"/>',
  flurry: '<path d="M20 14 L44 34 M44 8 L58 34 M70 12 L64 38 M16 44 L42 50 M58 48 L84 40" stroke-width="7" stroke-linecap="round" fill="none"/>',
  ward: '<path d="M50 6 L78 16 V40 C78 56 65 66 50 71 C35 66 22 56 22 40 V16 Z"/><path d="M50 20 C58 32 58 40 50 50 C42 40 42 32 50 20Z" fill="#fff7"/>',
  meteor: '<circle cx="64" cy="46" r="20"/><path d="M50 32 L18 8 M58 26 L34 4 M44 44 L12 30" stroke-width="7" stroke-linecap="round" fill="none"/>',
  phoenix: '<path d="M50 66 C30 52 22 34 30 14 C38 28 44 30 50 22 C56 30 62 28 70 14 C78 34 70 52 50 66Z"/><circle cx="50" cy="40" r="7" fill="#fff8"/>',
  hourglass: '<path d="M32 8 H68 L54 36 L68 64 H32 L46 36 Z"/><path d="M38 56 H62 L52 42 H48 Z" fill="#0006"/>',
  dragon: '<path d="M24 58 Q20 30 44 22 L70 8 L64 26 L84 22 L70 40 Q76 58 58 64 L44 52 L36 66 Z"/><circle cx="58" cy="30" r="4" fill="#000a"/>',
  diamond: '<path d="M28 14 H72 L88 34 L50 68 L12 34 Z"/><path d="M12 34 H88 M28 14 L40 34 L50 68 M72 14 L60 34 L50 68" stroke="#0006" stroke-width="3.5" fill="none"/>',
  scythe: '<path d="M30 70 Q34 34 62 16" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M62 16 Q88 12 90 34 Q74 24 58 26 Z"/>',
};

function cardArtSvg(card) {
  const [top, bottom, glow] = CARD_SCENES[card.type] || CARD_SCENES.attack;
  const glyph = CARD_GLYPHS[card.icon] || CARD_GLYPHS.spark;
  const gid = "g" + card.id.replace(/[^a-z0-9]/g, "");
  return `<svg viewBox="0 0 100 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>
    </linearGradient></defs>
    <rect width="100" height="72" fill="url(#${gid})"/>
    <circle cx="50" cy="38" r="27" fill="${glow}" opacity="0.22"/>
    <path d="M0 62 L22 48 L40 60 L62 44 L82 58 L100 48 V72 H0 Z" fill="#000" opacity="0.35"/>
    <g fill="${glow}" stroke="${glow}">${glyph}</g>
    <circle cx="18" cy="16" r="2" fill="#ffd9a0"/><circle cx="84" cy="12" r="1.6" fill="#ffd9a0"/>
    <circle cx="72" cy="60" r="1.8" fill="#ffb066"/><circle cx="26" cy="64" r="1.4" fill="#ffb066"/>
  </svg>`;
}

/* Fighter figures: one silhouette recipe per creature, tinted by hue. */
function fighterSvg(art, hue, boss) {
  const c = (l, s = 62) => `hsl(${hue} ${s}% ${l}%)`;
  const dark = c(16, 45), mid = c(34), lite = c(55), glow = `hsl(${hue} 95% 68%)`;
  const eyes = (x1, x2, y, r = 4) =>
    `<circle cx="${x1}" cy="${y}" r="${r}" fill="#ffe9a8"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#ffe9a8"/>`;
  const bodies = {
    hero: `
      <path d="M100 30 C74 30 62 54 64 84 L58 196 L84 196 L92 128 L100 196 L128 196 L136 84 C138 54 126 30 100 30Z" fill="#2e4a5e"/>
      <path d="M100 30 C78 30 66 50 66 76 L134 76 C134 50 122 30 100 30Z" fill="#3d647f"/>
      <circle cx="100" cy="66" r="21" fill="#f0c297"/>
      <path d="M78 62 Q100 34 122 62 L122 52 Q100 26 78 52Z" fill="#22384a"/>
      ${eyes(92, 108, 66, 3)}
      <path d="M92 78 Q100 83 108 78" stroke="#8a5a3b" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M80 88 Q100 98 120 88 L116 102 Q100 108 84 102Z" fill="#c9572e"/>
      <path d="M64 92 L30 140 L44 150 L70 116Z" fill="#2e4a5e"/>
      <path d="M136 92 L168 62 L180 74 L146 116Z" fill="#2e4a5e"/>
      <path d="M172 30 L186 78 L172 84 L160 42Z" fill="#d9e6ee"/>
      <rect x="22" y="140" width="26" height="34" rx="5" fill="#6b4423"/>
      <circle cx="35" cy="157" r="10" fill="#ffc46b"/><circle cx="35" cy="157" r="19" fill="#ffb347" opacity="0.3"/>
      <path d="M84 110 H116 L112 140 H88Z" fill="#8a5a2b"/>
      <path d="M92 84 Q100 96 108 84 L104 108 H96Z" fill="#ff8a3c"/>`,
    imp: `
      <path d="M100 70 C66 70 52 104 58 140 L52 196 L82 196 L94 156 L106 156 L118 196 L148 196 L142 140 C148 104 134 70 100 70Z" fill="${mid}"/>
      <path d="M66 78 L38 34 L82 58Z" fill="${dark}"/><path d="M134 78 L162 34 L118 58Z" fill="${dark}"/>
      ${eyes(84, 116, 104, 6)}
      <path d="M78 130 Q100 146 122 130 L114 142 L104 132 L96 142 L86 132Z" fill="#fff2d8"/>
      <path d="M58 120 L18 162 L34 174 L64 144Z" fill="${dark}"/><path d="M142 120 L182 162 L166 174 L136 144Z" fill="${dark}"/>
      <path d="M100 150 C88 166 88 180 100 192 C112 180 112 166 100 150Z" fill="${glow}"/>`,
    rat: `
      <ellipse cx="100" cy="150" rx="66" ry="44" fill="${mid}"/>
      <circle cx="152" cy="118" r="30" fill="${mid}"/>
      <circle cx="136" cy="92" r="14" fill="${dark}"/><circle cx="136" cy="92" r="7" fill="#e8a0a0"/>
      <path d="M172 128 L198 138 L172 148Z" fill="${lite}"/>
      ${eyes(158, 158, 112, 5)}
      <path d="M40 160 Q2 150 8 112" stroke="${lite}" stroke-width="9" fill="none" stroke-linecap="round"/>
      <path d="M62 188 L58 202 M132 188 L136 202" stroke="${dark}" stroke-width="11" stroke-linecap="round"/>
      <path d="M70 116 L84 96 L96 118 L110 96 L120 120" stroke="${glow}" stroke-width="6" fill="none"/>`,
    wraith: `
      <path d="M100 22 C64 22 50 60 54 104 L46 198 L70 176 L86 200 L100 178 L114 200 L130 176 L154 198 L146 104 C150 60 136 22 100 22Z" fill="${mid}" opacity="0.92"/>
      <ellipse cx="100" cy="74" rx="30" ry="36" fill="${dark}"/>
      ${eyes(88, 112, 70, 5.5)}
      <ellipse cx="100" cy="96" rx="8" ry="13" fill="#0a0614"/>
      <path d="M56 118 L14 150 L26 164 L60 140Z" fill="${dark}"/><path d="M144 118 L186 150 L174 164 L140 140Z" fill="${dark}"/>
      <circle cx="100" cy="140" r="13" fill="${glow}" opacity="0.75"/>`,
    golem: `
      <path d="M58 62 L142 62 L156 120 L146 198 L112 198 L104 150 L96 150 L88 198 L54 198 L44 120Z" fill="${mid}"/>
      <path d="M66 62 L78 26 L122 26 L134 62Z" fill="${dark}"/>
      ${eyes(88, 112, 46, 5)}
      <path d="M44 84 L10 150 L32 162 L54 116Z" fill="${dark}"/><path d="M156 84 L190 150 L168 162 L146 116Z" fill="${dark}"/>
      <path d="M70 92 L92 108 L78 128 M124 88 L108 112 L128 130" stroke="${glow}" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="100" cy="140" r="11" fill="${glow}"/>`,
    cultist: `
      <path d="M100 26 C72 26 60 52 62 86 L54 198 L146 198 L138 86 C140 52 128 26 100 26Z" fill="${mid}"/>
      <path d="M100 26 C78 26 66 46 66 72 L134 72 C134 46 122 26 100 26Z" fill="${dark}"/>
      <ellipse cx="100" cy="68" rx="19" ry="23" fill="#140a10"/>
      ${eyes(93, 107, 66, 3.4)}
      <path d="M62 104 L24 142 L38 154 L68 126Z" fill="${dark}"/><path d="M138 104 L172 128 L160 142 L132 126Z" fill="${dark}"/>
      <circle cx="176" cy="122" r="15" fill="${glow}"/><circle cx="176" cy="122" r="26" fill="${glow}" opacity="0.25"/>
      <path d="M100 104 C90 120 90 134 100 146 C110 134 110 120 100 104Z" fill="${glow}"/>`,
    bat: `
      <path d="M86 96 Q30 40 6 78 Q34 84 30 108 Q54 100 62 126Z" fill="${dark}"/>
      <path d="M114 96 Q170 40 194 78 Q166 84 170 108 Q146 100 138 126Z" fill="${dark}"/>
      <ellipse cx="100" cy="124" rx="34" ry="44" fill="${mid}"/>
      <path d="M76 92 L70 58 L94 80Z" fill="${dark}"/><path d="M124 92 L130 58 L106 80Z" fill="${dark}"/>
      ${eyes(88, 112, 112, 5)}
      <path d="M86 138 L94 138 L90 152Z M106 138 L114 138 L110 152Z" fill="#fff2d8"/>
      <circle cx="100" cy="158" r="9" fill="${glow}" opacity="0.8"/>`,
    hound: `
      <ellipse cx="96" cy="146" rx="62" ry="38" fill="${mid}"/>
      <path d="M140 118 L186 96 L192 128 L156 148Z" fill="${mid}"/>
      <path d="M148 104 L138 72 L166 92Z" fill="${dark}"/>
      ${eyes(168, 168, 112, 5)}
      <path d="M182 128 L196 134 L180 142Z" fill="#fff2d8"/>
      <path d="M40 128 Q8 116 14 84" stroke="${dark}" stroke-width="12" fill="none" stroke-linecap="round"/>
      <path d="M58 176 L52 202 M128 176 L134 202" stroke="${dark}" stroke-width="12" stroke-linecap="round"/>
      <path d="M64 118 L84 100 L96 122 L114 100 L124 124" stroke="${glow}" stroke-width="7" fill="none"/>`,
    knight: `
      <path d="M62 84 L138 84 L146 198 L110 198 L102 146 L98 146 L90 198 L54 198Z" fill="${mid}"/>
      <path d="M72 84 L76 38 Q100 20 124 38 L128 84Z" fill="${lite}"/>
      <path d="M76 38 Q100 24 124 38 L122 52 Q100 40 78 52Z" fill="${dark}"/>
      <rect x="82" y="56" width="36" height="8" rx="4" fill="#140c08"/>
      ${eyes(92, 108, 60, 3)}
      <path d="M92 74 H108 M96 74 V82 M104 74 V82" stroke="${dark}" stroke-width="3.5"/>
      <path d="M100 16 Q126 -2 146 14 Q120 20 108 36Z" fill="${glow}"/>
      <circle cx="100" cy="112" r="10" fill="${glow}" opacity="0.8"/>
      <path d="M138 96 L178 66 L188 80 L150 120Z" fill="${dark}"/>
      <path d="M182 30 L194 78 L182 84 L170 44Z" fill="#cfd8de"/>
      <path d="M62 96 L26 120 L34 176 L66 160Z" fill="${dark}"/>
      <path d="M34 128 L60 118 L58 156 L38 164Z" fill="${glow}" opacity="0.55"/>`,
    warden: `
      <path d="M52 74 L148 74 L162 198 L116 198 L106 142 L94 142 L84 198 L38 198Z" fill="${dark}"/>
      <path d="M64 74 L76 22 L100 44 L124 22 L136 74Z" fill="${mid}"/>
      ${eyes(86, 114, 58, 5)}
      <path d="M52 92 L8 146 L30 160 L60 122Z" fill="${dark}"/><path d="M148 92 L192 146 L170 160 L140 122Z" fill="${dark}"/>
      <path d="M100 92 L124 122 L100 168 L76 122Z" fill="${glow}" opacity="0.85"/>
      <path d="M62 160 H138" stroke="${glow}" stroke-width="5"/>`,
    priestess: `
      <path d="M100 30 C70 30 58 58 62 94 L48 198 L152 198 L138 94 C142 58 130 30 100 30Z" fill="${mid}"/>
      <circle cx="100" cy="66" r="24" fill="#e8b48f"/>
      <path d="M74 62 Q76 30 100 28 Q124 30 126 62 Q112 44 100 46 Q88 44 74 62Z" fill="${dark}"/>
      ${eyes(91, 109, 66, 3.2)}
      <path d="M100 6 L110 26 L100 20 L90 26Z" fill="${glow}"/>
      <path d="M62 106 L22 88 L16 106 L58 130Z" fill="${dark}"/><path d="M138 106 L178 88 L184 106 L142 130Z" fill="${dark}"/>
      <circle cx="18" cy="84" r="13" fill="${glow}"/><circle cx="182" cy="84" r="13" fill="${glow}"/>
      <path d="M100 112 C88 130 88 146 100 160 C112 146 112 130 100 112Z" fill="${glow}"/>`,
    titan: `
      <path d="M44 66 L156 66 L170 128 L158 198 L118 198 L108 148 L92 148 L82 198 L42 198 L30 128Z" fill="${mid}"/>
      <path d="M66 66 L74 24 L126 24 L134 66Z" fill="${dark}"/>
      ${eyes(88, 112, 46, 5.5)}
      <path d="M32 88 L2 158 L28 170 L48 118Z" fill="${dark}"/><path d="M168 88 L198 158 L172 170 L152 118Z" fill="${dark}"/>
      <rect x="66" y="92" width="68" height="52" rx="10" fill="#1c0d06"/>
      <path d="M78 132 Q88 106 100 124 Q112 104 122 132Z" fill="${glow}"/>
      <path d="M44 66 L24 40 L58 48Z M156 66 L176 40 L142 48Z" fill="${dark}"/>`,
    king: `
      <path d="M100 58 C58 58 40 96 46 140 L38 202 L82 202 L94 158 L106 158 L118 202 L162 202 L154 140 C160 96 142 58 100 58Z" fill="${mid}"/>
      <path d="M58 66 L48 14 L80 44 L100 8 L120 44 L152 14 L142 66Z" fill="#e8a83c"/>
      <circle cx="100" cy="52" r="9" fill="#e5484d"/>
      ${eyes(80, 120, 96, 7)}
      <path d="M70 84 L92 92 M130 84 L108 92" stroke="${dark}" stroke-width="7" stroke-linecap="round"/>
      <path d="M72 128 Q100 148 128 128 L118 144 L106 132 L94 144 L82 132Z" fill="#fff2d8"/>
      <path d="M46 116 L4 164 L26 178 L54 140Z" fill="${dark}"/><path d="M154 116 L196 164 L174 178 L146 140Z" fill="${dark}"/>
      <circle cx="100" cy="172" r="17" fill="${glow}"/><circle cx="100" cy="172" r="29" fill="${glow}" opacity="0.28"/>`,
  };
  const body = bodies[art] || bodies.imp;
  return `<svg viewBox="0 0 200 208" aria-hidden="true">${body}</svg>`;
}
