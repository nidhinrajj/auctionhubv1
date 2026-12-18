// Artwork for the sign-in intro, drawn in code (no image files): a floodlit arena at night and by day,
// and the auctioneer's gavel that wipes the mist. All in the 1920 × 1080 comp the intro animates in.

const W = 1920, H = 1080;
const FIELD = {cx: 960, cy: 760, rx: 1080, ry: 300};   // pitch ellipse (top edge at y 460)
const RIM = {cx: 960, cy: 700, rx: 1300, ry: 420};     // top of the stands (y 280)

function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}
const f = n => Math.round(n * 10) / 10;

function crowd(night) {
  const rand = rng(11);
  const palette = night
    ? ['#1d2a47', '#26365a', '#2f4069', '#3a4a72', '#1a2440', '#4a5a82']
    : ['#c94b4b', '#e9e4d8', '#3c6fb6', '#f2c14e', '#2d2d2d', '#8a8f99', '#e07b39', '#5aa36b', '#ffffff', '#b33a7a'];
  let dots = '';
  for (let i = 0; i < 3400; i++) {
    const t = Math.PI + rand() * Math.PI * 1.06 - 0.03, u = 0.06 + rand() * 0.88;
    const rx = FIELD.rx + (RIM.rx - FIELD.rx) * u, ry = FIELD.ry + (RIM.ry - FIELD.ry) * u, cy = FIELD.cy + (RIM.cy - FIELD.cy) * u;
    const x = 960 + Math.cos(t) * rx, y = cy + Math.sin(t) * ry;
    if (x < -10 || x > W + 10 || y > H) continue;
    const r = 2 + rand() * 1.8 * (0.6 + u * 0.6);
    dots += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${palette[Math.floor(rand() * palette.length)]}"/>`;
  }
  if (night) {   // phone torches and camera flashes in the dark stands
    for (let i = 0; i < 90; i++) {
      const t = Math.PI + rand() * Math.PI, u = 0.15 + rand() * 0.8;
      const x = 960 + Math.cos(t) * (FIELD.rx + (RIM.rx - FIELD.rx) * u), y = FIELD.cy + (RIM.cy - FIELD.cy) * u + Math.sin(t) * (FIELD.ry + (RIM.ry - FIELD.ry) * u);
      if (x > 0 && x < W) dots += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.6 + rand() * 1.6)}" fill="#fff" opacity="${f(0.5 + rand() * 0.5)}"/>`;
    }
  }
  return dots;
}

function tiers(night) {
  let s = '';
  for (let k = 1; k < 6; k++) {
    const u = k / 6;
    s += `<ellipse cx="960" cy="${f(FIELD.cy + (RIM.cy - FIELD.cy) * u)}" rx="${f(FIELD.rx + (RIM.rx - FIELD.rx) * u)}" ry="${f(FIELD.ry + (RIM.ry - FIELD.ry) * u)}" fill="none" stroke="${night ? '#33456e' : '#8b97a8'}" stroke-opacity="${night ? 0.35 : 0.45}" stroke-width="3"/>`;
  }
  return s;
}

function stripes() {
  let s = '', y = 455, h = 26, k = 0;
  while (y < H) {
    s += `<rect x="0" y="${f(y)}" width="${W}" height="${f(h)}" fill="${k++ % 2 ? '#000' : '#fff'}" opacity="0.06"/>`;
    y += h; h *= 1.13;
  }
  return s;
}

function tower(x, top, base, size, night) {
  const w = 150 * size, h = 86 * size, hx = x - w / 2, hy = top;
  let lamps = '';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    const lx = hx + (c + 0.5) * (w / 5), ly = hy + (r + 0.5) * (h / 3);
    lamps += `<circle cx="${f(lx)}" cy="${f(ly)}" r="${f(9 * size)}" fill="${night ? '#ffffff' : '#c9d0d8'}"/>`;
  }
  const glow = night ? `<ellipse cx="${x}" cy="${f(hy + h / 2)}" rx="${f(w * 1.6)}" ry="${f(h * 2.4)}" fill="url(#lampGlow)"/>` : '';
  return `<rect x="${f(x - 5 * size)}" y="${f(hy + h)}" width="${f(10 * size)}" height="${f(base - hy - h)}" fill="${night ? '#0b1222' : '#5d6876'}"/>
    <path d="M${f(x - 5 * size)} ${f(hy + h + 40 * size)} L${f(x - 26 * size)} ${f(base)} M${f(x + 5 * size)} ${f(hy + h + 40 * size)} L${f(x + 26 * size)} ${f(base)}" stroke="${night ? '#0b1222' : '#5d6876'}" stroke-width="${f(4 * size)}"/>
    <rect x="${f(hx)}" y="${f(hy)}" width="${f(w)}" height="${f(h)}" rx="${f(6 * size)}" fill="${night ? '#141d33' : '#7a8594'}"/>${lamps}${glow}`;
}

function beam(x, y, tx1, tx2, ty) {
  return `<polygon points="${x},${y} ${tx1},${ty} ${tx2},${ty}" fill="url(#beam)"/>`;
}

function screen(night) {
  // the stadium's big screen, shown at night only: by day the sign-in card covers that corner
  const x = 1430, y = 196, w = 330, h = 128;
  const body = night
    ? `<text x="${x + w / 2}" y="${y + 66}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="54" fill="#FFCF5A" letter-spacing="2">LOT 07</text>
       <text x="${x + w / 2}" y="${y + 104}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="22" fill="#8EC5FF" letter-spacing="5">ON THE BLOCK</text>`
    : `<text x="${x + w / 2}" y="${y + 66}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="58" fill="#7DDBA8" letter-spacing="4">SOLD</text>
       <text x="${x + w / 2}" y="${y + 104}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="26" fill="#ffffff" letter-spacing="2">£12,500</text>`;
  return `<rect x="${x - 14}" y="${y - 14}" width="${w + 28}" height="${h + 28}" rx="10" fill="${night ? '#0a1020' : '#3a4352'}"/>
    <rect x="${x + 40}" y="${y + h + 14}" width="12" height="${RIM.cy - RIM.ry + 60 - (y + h + 14)}" fill="${night ? '#0a1020' : '#3a4352'}"/>
    <rect x="${x + w - 52}" y="${y + h + 14}" width="12" height="${RIM.cy - RIM.ry + 60 - (y + h + 14)}" fill="${night ? '#0a1020' : '#3a4352'}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${night ? '#050814' : '#0d1424'}"/>${body}
    ${night ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="url(#screenGlow)"/>` : ''}`;
}

function clouds() {
  const rand = rng(5);
  let s = '';
  for (let i = 0; i < 7; i++) {
    const x = rand() * W, y = 40 + rand() * 180, rx = 160 + rand() * 260, ry = 26 + rand() * 30;
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="#fff" opacity="${f(0.35 + rand() * 0.3)}"/>`;
  }
  return `<g filter="url(#soft)">${s}</g>`;
}

function stars() {
  const rand = rng(23);
  let s = '';
  for (let i = 0; i < 140; i++) s += `<circle cx="${f(rand() * W)}" cy="${f(rand() * 300)}" r="${f(0.6 + rand() * 1.3)}" fill="#fff" opacity="${f(0.25 + rand() * 0.6)}"/>`;
  return s;
}

export function stadiumSVG(mode) {
  const night = mode === 'night';
  const sky = night
    ? '<stop offset="0" stop-color="#030716"/><stop offset=".55" stop-color="#0a1633"/><stop offset="1" stop-color="#1b2f5c"/>'
    : '<stop offset="0" stop-color="#4f8fd0"/><stop offset=".6" stop-color="#94c2ea"/><stop offset="1" stop-color="#dcebf5"/>';
  const grass = night
    ? '<stop offset="0" stop-color="#1d7a45"/><stop offset=".55" stop-color="#13583a"/><stop offset="1" stop-color="#0b3a26"/>'
    : '<stop offset="0" stop-color="#5fbf5c"/><stop offset=".55" stop-color="#3f9e48"/><stop offset="1" stop-color="#2c7d39"/>';
  const lines = night ? '#e8fff0' : '#ffffff';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${sky}</linearGradient>
    <radialGradient id="grass" cx="50%" cy="25%" r="80%">${grass}</radialGradient>
    <linearGradient id="stands" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${night ? '#0c1428' : '#4d5a6c'}"/><stop offset="1" stop-color="${night ? '#16213d' : '#6b788b'}"/></linearGradient>
    <radialGradient id="lampGlow"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".25" stop-color="#d8ebff" stop-opacity=".35"/><stop offset="1" stop-color="#d8ebff" stop-opacity="0"/></radialGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6f2ff" stop-opacity=".32"/><stop offset="1" stop-color="#e6f2ff" stop-opacity="0"/></linearGradient>
    <radialGradient id="pitchLight" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity="${night ? 0.16 : 0.1}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="sun" cx="78%" cy="8%" r="45%"><stop offset="0" stop-color="#fff8e6" stop-opacity=".95"/><stop offset=".3" stop-color="#fff1cc" stop-opacity=".45"/><stop offset="1" stop-color="#fff1cc" stop-opacity="0"/></radialGradient>
    <linearGradient id="screenGlow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8EC5FF" stop-opacity=".18"/><stop offset="1" stop-color="#8EC5FF" stop-opacity="0"/></linearGradient>
    <clipPath id="field"><ellipse cx="${FIELD.cx}" cy="${FIELD.cy}" rx="${FIELD.rx}" ry="${FIELD.ry}"/></clipPath>
    <filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  ${night ? stars() : `<rect width="${W}" height="${H}" fill="url(#sun)"/>${clouds()}`}
  ${tower(560, 190, 330, 0.55, night)}${tower(1360, 190, 330, 0.55, night)}
  ${night ? screen(true) : ''}
  <ellipse cx="${RIM.cx}" cy="${RIM.cy}" rx="${RIM.rx}" ry="${RIM.ry}" fill="url(#stands)"/>
  <ellipse cx="${RIM.cx}" cy="${RIM.cy}" rx="${RIM.rx}" ry="${RIM.ry}" fill="none" stroke="${night ? '#060b18' : '#2f3846'}" stroke-width="44"/>
  ${tiers(night)}
  ${crowd(night)}
  <ellipse cx="${FIELD.cx}" cy="${FIELD.cy - 6}" rx="${FIELD.rx + 14}" ry="${FIELD.ry + 10}" fill="${night ? '#1a2440' : '#9aa4b0'}"/>
  <ellipse cx="${FIELD.cx}" cy="${FIELD.cy}" rx="${FIELD.rx}" ry="${FIELD.ry}" fill="url(#grass)"/>
  <g clip-path="url(#field)">${stripes()}<rect width="${W}" height="${H}" fill="url(#pitchLight)"/></g>
  <g fill="none" stroke="${lines}" stroke-opacity=".6" stroke-width="4">
    <path d="M640 500 L1280 500 L1640 1040 L280 1040 Z"/>
    <path d="M960 500 L960 1040"/>
    <ellipse cx="960" cy="700" rx="190" ry="62"/>
    <path d="M780 500 L760 560 L1160 560 L1140 500"/>
  </g>
  <circle cx="960" cy="700" r="6" fill="${lines}" opacity=".7"/>
  ${tower(150, 110, 560, 1, night)}${tower(1770, 110, 560, 1, night)}
  ${night ? beam(150, 196, 380, 1100, 1080) + beam(1770, 196, 820, 1540, 1080) + beam(560, 238, 700, 1150, 900) + beam(1360, 238, 780, 1220, 900) : ''}
  ${night ? `<rect width="${W}" height="${H}" fill="#020716" opacity=".18"/>` : ''}
</svg>`;
}

// The gavel, in a 900 × 540 box. CONTACT is the centre of the striking face, the point that follows the wipe.
export const GAVEL = {w: 900, h: 540, contact: {x: 180, y: 427.5}, pivot: {x: 734, y: 139}};

export function gavelSVG() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="540" viewBox="0 0 800 480">
  <defs>
    <linearGradient id="wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3e1d0c"/><stop offset=".22" stop-color="#8a4a20"/><stop offset=".48" stop-color="#d08a4a"/><stop offset=".7" stop-color="#a85f2c"/><stop offset="1" stop-color="#3e1d0c"/></linearGradient>
    <linearGradient id="handle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b3818"/><stop offset=".4" stop-color="#c27a3d"/><stop offset="1" stop-color="#4f270f"/></linearGradient>
    <linearGradient id="brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a5a18"/><stop offset=".45" stop-color="#f3d68a"/><stop offset="1" stop-color="#8c6a22"/></linearGradient>
    <linearGradient id="brassV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d68a"/><stop offset="1" stop-color="#7a5a18"/></linearGradient>
  </defs>
  <g transform="rotate(-14 160 380)">
    <path d="M226 234 L684 240 Q706 241 712 250 Q706 259 684 260 L226 266 Z" fill="url(#handle)"/>
    <ellipse cx="712" cy="250" rx="20" ry="24" fill="url(#handle)"/>
    <path d="M300 244 L660 247" stroke="#fff" stroke-opacity=".18" stroke-width="4" stroke-linecap="round"/>
    <rect x="224" y="226" width="26" height="48" rx="6" fill="url(#brassV)"/>
    <rect x="90" y="120" width="140" height="260" rx="12" fill="url(#wood)"/>
    <rect x="90" y="150" width="140" height="22" fill="url(#brass)"/>
    <rect x="90" y="328" width="140" height="22" fill="url(#brass)"/>
    <ellipse cx="160" cy="120" rx="70" ry="16" fill="#c98a4c" stroke="#6b3818" stroke-width="2"/>
    <rect x="132" y="128" width="9" height="244" rx="4" fill="#fff" opacity=".2"/>
    <ellipse cx="160" cy="380" rx="70" ry="14" fill="#4a230d"/>
  </g>
</svg>`;
}
