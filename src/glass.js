// Ribbed glass pane. Fluted-glass shader: Paper Shaders (Apache-2.0), https://shaders.paper.design
// Modified: the ribs are anchored to the pane (u_paneX) so they travel with it.
import { ShaderMount, flutedGlassFragmentShader, grainGradientFragmentShader, getShaderNoiseTexture } from '@paper-design/shaders';

const frag = flutedGlassFragmentShader
  .replace('uniform float u_size;', 'uniform float u_size;\nuniform float u_paneX;')
  .replace('uv -= .5;\n  uv *= patternSize;', 'uv -= .5;\n  uv.x -= u_paneX;\n  uv *= patternSize;')
  .replace('uv += vec2(.5);', 'uv += vec2(.5);\n  uv.x += u_paneX;');

const still = matchMedia('(prefers-reduced-motion: reduce)');
const hover = matchMedia('(hover: hover) and (pointer: fine)');

function drawText(ctx, el, box, fill) {
  const cs = getComputedStyle(el);
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  ctx.fillStyle = fill; ctx.textBaseline = 'alphabetic';
  const asc = ctx.measureText('P').fontBoundingBoxAscent;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange();
  for (let n; (n = walk.nextNode());) for (let i = 0; i < n.length; i++) {
    if (!n.data[i].trim()) continue;
    r.setStart(n, i); r.setEnd(n, i + 1);
    const q = r.getBoundingClientRect();
    ctx.fillText(n.data[i], q.left - box.left, q.top - box.top + asc);
  }
}

async function glass(host, { paint, rest, width, ribs, behind = [] }) {
  const layer = document.createElement('div');
  layer.className = 'glass'; layer.setAttribute('aria-hidden', 'true');
  let cut = [], mount, x = null, target, raf = 0, last = 0;

  const snapshot = async () => {
    const box = layer.getBoundingClientRect(), k = Math.min(2, Math.max(1.5, devicePixelRatio));
    const c = document.createElement('canvas');
    c.width = Math.round(box.width * k); c.height = Math.round(box.height * k);
    const ctx = c.getContext('2d'); ctx.scale(k, k);
    if (!behind.length) { ctx.fillStyle = '#E3E3E1'; ctx.fillRect(0, 0, box.width, box.height); }
    paint(ctx, box, k);
    // The pane is see-through where nothing is drawn, so the real elements under it are cut away
    cut = behind.map(el => { const q = el.getBoundingClientRect(); return [el, box.left - q.left, box.top - q.top, box.width, box.height]; });
    const url = URL.createObjectURL(await new Promise(r => c.toBlob(r)));
    const img = new Image(); img.src = url; await img.decode(); URL.revokeObjectURL(url);
    return img;
  };
  const place = () => {
    const w = width(), l = x - w / 2, r = 1 - (x + w / 2);
    mount.setUniforms({ u_marginLeft: l, u_marginRight: r, u_paneX: l - 0.5 });
    const a = l + 0.0055, b = 1 - r - 0.0055;
    layer.style.clipPath = `inset(0 ${(1 - b) * 100}% 0 ${a * 100}%)`;
    for (const [el, dx, dy, w, h] of cut) {
      const x0 = dx + a * w, x1 = dx + b * w, y0 = dy - 9, y1 = dy + h + 9, o = 9999;
      el.style.clipPath = `polygon(evenodd, ${-o}px ${-o}px, ${o}px ${-o}px, ${o}px ${o}px, ${-o}px ${o}px, ${-o}px ${-o}px, ${x0}px ${y0}px, ${x1}px ${y0}px, ${x1}px ${y1}px, ${x0}px ${y1}px, ${x0}px ${y0}px)`;
    }
  };
  const tick = t => {
    const dt = Math.min(50, t - last || 16); last = t;
    x += (target - x) * (1 - Math.exp(-dt / 260));
    if (Math.abs(target - x) < 0.0004) { x = target; raf = 0; } else raf = requestAnimationFrame(tick);
    place();
  };
  const go = to => { target = to; if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const size = () => 1 - (layer.clientWidth / ribs() - 5) / 195;

  host.append(layer);
  const img = await snapshot();
  mount = new ShaderMount(layer, frag, {
    u_image: img, u_fit: 2, u_scale: 1, u_rotation: 0, u_offsetX: 0, u_offsetY: 0, u_originX: .5, u_originY: .5, u_worldWidth: 0, u_worldHeight: 0,
    u_colorBack: behind.length ? [0, 0, 0, 0] : [.89, .89, .882, 1], u_colorShadow: [.1, .1, .1, 1], u_colorHighlight: [1, 1, 1, 1],
    u_shadows: .3, u_highlights: .16, u_size: size(), u_angle: 0, u_shape: 1, u_distortionShape: 1,
    u_distortion: .2, u_shift: 0, u_stretch: 0, u_blur: 0, u_edges: 0,
    u_marginLeft: 2, u_marginRight: -1, u_marginTop: 0, u_marginBottom: 0, u_paneX: 0, u_grainMixer: 0, u_grainOverlay: 0,
  }, undefined, 0, 0, 1.5, 2560 * 1440);

  if (still.matches) { x = rest(); place(); }
  else { x = -width(); place(); go(rest()); }

  if (!still.matches && hover.matches) {
    host.addEventListener('pointermove', e => { const b = layer.getBoundingClientRect(); go((e.clientX - b.left) / b.width); });
    host.addEventListener('pointerleave', () => go(rest()));
  } else if (!still.matches) {
    // Touch: the pane slides across as you scroll
    addEventListener('scroll', () => {
      const b = host.getBoundingClientRect();
      if (b.bottom > 0 && b.top < innerHeight) go(rest() - (rest() - .15) * Math.min(1, Math.max(0, -b.top / (b.height * .7))));
    }, { passive: true });
  }
  let timer, w0 = layer.clientWidth;
  new ResizeObserver(() => {
    if (layer.clientWidth === w0) return; w0 = layer.clientWidth;
    clearTimeout(timer); timer = setTimeout(async () => {
      mount.setUniforms({ u_image: await snapshot(), u_size: size() }); x = target = rest(); place();
    }, 200);
  }).observe(layer);
}

// Slow grain gradient behind the hero. The library pauses it when it is off screen.
// Greys stay above 0.68 so the name, drawn as the inverse of its backdrop, stays readable.
async function grain(host) {
  const layer = document.createElement('div');
  layer.className = 'grain'; layer.setAttribute('aria-hidden', 'true');
  const noise = getShaderNoiseTexture(); await noise.decode();
  host.prepend(layer);
  const g = v => [v, v, v, 1];
  new ShaderMount(layer, grainGradientFragmentShader, {
    u_noiseTexture: noise, u_fit: 2, u_scale: 1, u_rotation: 0, u_offsetX: 0, u_offsetY: 0, u_originX: .5, u_originY: .5, u_worldWidth: 0, u_worldHeight: 0,
    u_colorBack: [.89, .89, .882, 1], u_colors: [g(.83), g(.76), g(.69), g(.98)], u_colorsCount: 4,
    u_softness: .6, u_intensity: .45, u_noise: .3, u_shape: 4,
  }, undefined, still.matches ? 0 : .6, 12000, 1, 1600 * 900);
  requestAnimationFrame(() => layer.classList.add('on'));
}

async function start() {
  const hero = document.querySelector('.hero'), photo = hero.querySelector('.photo'), name = hero.querySelector('.name');
  const sign = document.querySelector('.sign');
  await Promise.all([document.fonts.load('500 100px "Inter Tight"'), photo.decode()]);
  await Promise.all([photo, ...name.children].flatMap(e => e.getAnimations()).map(a => a.finished));
  const phone = () => innerWidth <= 700;
  glass(hero, {
    rest: () => phone() ? .85 : .705, width: () => phone() ? .3 : .2, ribs: () => phone() ? 15 : 26,
    behind: [photo, name],
    paint(ctx, box, k) {
      const p = photo.getBoundingClientRect(), at = [p.left - box.left, p.top - box.top, p.width, p.height];
      drawText(ctx, name, box, '#232323');
      // Portrait with the name inverted over it, trimmed to the portrait's outline
      const c = document.createElement('canvas'); c.width = ctx.canvas.width; c.height = ctx.canvas.height;
      const q = c.getContext('2d'); q.scale(k, k);
      q.fillStyle = '#E3E3E1'; q.fillRect(0, 0, box.width, box.height); q.drawImage(photo, ...at);
      q.globalCompositeOperation = 'difference'; drawText(q, name, box, '#fff');
      q.globalCompositeOperation = 'destination-in'; q.drawImage(photo, ...at);
      ctx.drawImage(c, 0, 0, box.width, box.height);
    },
  }).catch(() => {}).then(() => grain(hero)).catch(() => {});
  new IntersectionObserver((es, io) => {
    if (!es.some(e => e.isIntersecting)) return; io.disconnect();
    glass(sign, {
      rest: () => .27, width: () => phone() ? .3 : .2, ribs: () => phone() ? 11 : 26,
      paint: (ctx, box) => drawText(ctx, sign, box, '#1A1A1A'),
    }).catch(() => {});
  }, { threshold: .3 }).observe(sign);
}
// Runs only once the page has finished loading, so it never delays it
const run = () => (window.requestIdleCallback || setTimeout)(() => start().catch(() => {}));
document.readyState === 'complete' ? run() : addEventListener('load', run); // no WebGL2 or fonts: the page simply stays as it was
