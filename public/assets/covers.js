const SVG_NS = 'http://www.w3.org/2000/svg';

const PLATFORM_THEMES = {
  pc:  ['#231042', '#110a24', '#c084fc', '#38bdf8'],
  ps5: ['#0b2442', '#0a0f24', '#38bdf8', '#a78bfa'],
  ps4: ['#102247', '#0b0e20', '#60a5fa', '#818cf8'],
  ps3: ['#1e2230', '#0c0d16', '#cbd5e1', '#8b5cf6'],
  ps2: ['#181640', '#0a091d', '#818cf8', '#d946ef']
};

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Generates a unique, crisp geometric SVG cover using pure DOM APIs.
 */
export function buildVectorCover(game) {
  const platform = PLATFORM_THEMES[game.primary_platform] ? game.primary_platform : 'pc';
  const [c1, c2, accent1, accent2] = PLATFORM_THEMES[platform];
  const seed = hashSeed(String(game.slug || game.title || 'nexora'));
  const gid = `nx-${seed.toString(16)}`;
  const cx = 100 + (seed % 280);
  const cy = 60 + ((seed >> 5) % 140);
  const r = 68 + ((seed >> 9) % 52);

  const svg = svgEl('svg', {
    viewBox: '0 0 480 270',
    preserveAspectRatio: 'xMidYMid slice',
    role: 'img',
    'aria-label': `${game.title} (${platform.toUpperCase()})`
  });

  const defs = svgEl('defs');
  const bgGrad = svgEl('linearGradient', { id: `${gid}-bg`, x1: '0', y1: '0', x2: '1', y2: '1' });
  bgGrad.append(
    svgEl('stop', { offset: '0%', 'stop-color': c1 }),
    svgEl('stop', { offset: '100%', 'stop-color': c2 })
  );

  const orbGrad = svgEl('radialGradient', { id: `${gid}-orb`, cx: '50%', cy: '50%', r: '50%' });
  orbGrad.append(
    svgEl('stop', { offset: '0%', 'stop-color': accent1, 'stop-opacity': '0.52' }),
    svgEl('stop', { offset: '100%', 'stop-color': accent2, 'stop-opacity': '0' })
  );

  const lineGrad = svgEl('linearGradient', { id: `${gid}-ln`, x1: '0', y1: '0', x2: '1', y2: '0' });
  lineGrad.append(
    svgEl('stop', { offset: '0%', 'stop-color': accent1, 'stop-opacity': '0.7' }),
    svgEl('stop', { offset: '100%', 'stop-color': accent2, 'stop-opacity': '0.1' })
  );

  defs.append(bgGrad, orbGrad, lineGrad);
  svg.append(defs);

  // Background
  svg.append(svgEl('rect', { width: 480, height: 270, fill: `url(#${gid}-bg)` }));

  // Subtle architectural grid
  for (let x = 40; x < 480; x += 40) {
    svg.append(svgEl('line', {
      x1: x, y1: 0, x2: x, y2: 270,
      stroke: 'rgba(255,255,255,0.045)', 'stroke-width': 1
    }));
  }
  for (let y = 45; y < 270; y += 45) {
    svg.append(svgEl('line', {
      x1: 0, y1: y, x2: 480, y2: y,
      stroke: 'rgba(255,255,255,0.045)', 'stroke-width': 1
    }));
  }

  // Glow orb & geometric motif
  svg.append(svgEl('circle', { cx, cy, r: r * 1.9, fill: `url(#${gid}-orb)` }));
  svg.append(svgEl('circle', {
    cx: 380 - (seed % 90), cy: 135, r: 58,
    fill: 'none', stroke: accent1, 'stroke-opacity': '0.26', 'stroke-width': 1.5
  }));
  svg.append(svgEl('polygon', {
    points: `310,48 446,48 416,222 280,222`,
    fill: 'rgba(255,255,255,0.025)',
    stroke: `url(#${gid}-ln)`,
    'stroke-width': 1.2
  }));

  // Diagonal light bar
  svg.append(svgEl('line', {
    x1: 0, y1: 230, x2: 480, y2: 195,
    stroke: `url(#${gid}-ln)`, 'stroke-width': 2
  }));

  // Platform watermark
  const wm = svgEl('text', {
    x: 452,
    y: 238,
    'text-anchor': 'end',
    fill: 'rgba(255,255,255,0.075)',
    'font-family': 'Orbitron, Inter, sans-serif',
    'font-size': '64',
    'font-weight': '800'
  });
  wm.textContent = platform.toUpperCase();
  svg.append(wm);

  // Title centerpiece
  const rawTitle = String(game.title || 'NEXORA').trim();
  const displayTitle = rawTitle.length > 22 ? rawTitle.slice(0, 21) + '…' : rawTitle;
  const label = svgEl('text', {
    x: 26,
    y: 148,
    fill: '#f7f5ff',
    'font-family': 'Orbitron, Inter, sans-serif',
    'font-size': displayTitle.length > 16 ? '21' : '25',
    'font-weight': '700'
  });
  label.textContent = displayTitle;
  svg.append(label);

  const sub = svgEl('text', {
    x: 27,
    y: 174,
    fill: accent1,
    'font-family': 'Inter, sans-serif',
    'font-size': '11',
    'font-weight': '700',
    'letter-spacing': '2'
  });
  sub.textContent = String(game.genre || 'GAME').toUpperCase();
  svg.append(sub);

  return svg;
}
