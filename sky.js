/* 焰语 · 纯时间驱动的烟花画布。所有长度以 1080 × 1920 为基准。 */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const unit = x => Math.max(0, Math.min(1, x));
  function ease(x) { x = unit(x); return x * x * (3 - 2 * x); }
  function rng(seed) {
    return () => {
      seed = Math.imul(seed, 1664525) + 1013904223 | 0;
      return (seed >>> 0) / 4294967296;
    };
  }
  function layer(w, h) {
    const el = document.createElement('canvas');
    el.width = w; el.height = h;
    return el;
  }
  // 小型辉光贴图，一次绘制后反复使用。
  function sprite(hex, kind) {
    const n = kind === 'haze' ? 196 : 72;
    const el = layer(n, n), c = el.getContext('2d');
    c.translate(n / 2, n / 2);
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, n / 2);
    if (kind === 'grain') {
      grad.addColorStop(0, '#fffefe'); grad.addColorStop(.52, '#fffbeedc');
      grad.addColorStop(.84, hex + '29');
    } else if (kind === 'haze') {
      grad.addColorStop(0, hex + 'f0');
      grad.addColorStop(.38, hex + '7c');
      grad.addColorStop(.73, hex + '18');
    } else {
      grad.addColorStop(0, '#fffff7');
      grad.addColorStop(.08, '#ffffeeef');
      grad.addColorStop(.17, hex + 'a5');
      grad.addColorStop(.35, hex + '37');
      grad.addColorStop(.69, hex + '0b');
    }
    grad.addColorStop(1, hex + '00');
    c.fillStyle = grad; c.fillRect(-n / 2, -n / 2, n, n);
    if (kind === 'star') {
      c.fillStyle = '#fffbe9da';
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2); c.beginPath();
        c.moveTo(-1.6, 0); c.quadraticCurveTo(0, -4, 0, -n / 2);
        c.quadraticCurveTo(0, -4, 1.6, 0); c.fill();
      }
    }
    return el;
  }
  const inks = {};
  function ink(hex) {
    if (!inks[hex]) inks[hex] = {
      hex, dot: sprite(hex, 'dot'), star: sprite(hex, 'star'), haze: sprite(hex, 'haze')
    };
    return inks[hex];
  }
  const palettes = {
    gold: ['#ffab44', '#ffd784', '#ff7b37', '#ffadb0', '#fff1ca'],
    rose: ['#ff598d', '#ffbfd3', '#ed407d', '#b884ff', '#ffe0bc'],
    ice: ['#4ecbff', '#abeaff', '#557dff', '#b091ff', '#ddfffb'],
    rainbow: ['#ff6198', '#ffce73', '#3ae4fb', '#a077ff', '#64ffd4']
  };
  const dot = (c, image, x, y, size) =>
    c.drawImage(image, x - size * .5, y - size * .5, size, size);
  const grain = sprite('#fff5d3', 'grain');

  const stars = (() => {
    const r = rng(164);
    return Array.from({length: 238}, () => ({
      x:r() * 1080, y:r() * 1410, a:r() * TAU, size:1.9 + 21 * r() ** 6, speed:1 + (r() * 6 | 0)
    }));
  })();
  function twinkle(c, t, colors) {
    const light = ink('#f9e9c8');
    for (const p of stars) {
      const a = .47 + .43 * Math.sin(p.a + p.speed * t * TAU / 10);
      c.globalAlpha = a;
      dot(c, p.size > 17 ? light.star : light.dot, p.x, p.y, p.size);
    }
    for (let i = 0; i < 3; i++) {
      const age = (t + i * 3.34 + 9.5) % 10;
      if (age > 1.2) continue;
      const x = 850 + 100 * i - 740 * age, y = 60 + i * 53 + age * 432;
      c.globalAlpha = Math.sin(age * Math.PI / 1.2) * .75;
      const g = c.createLinearGradient(x, y, x + 326, y - 190);
      g.addColorStop(0, '#fff8e5'); g.addColorStop(1, colors[1].hex + '00');
      c.strokeStyle = g; c.lineWidth = 1.7;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 326, y - 190); c.stroke();
      dot(c, light.star, x, y, 49);
    }
  }

  // 每颗火花都按初速度、空气阻力和重力单独计算位置。用同一组参数
  // 回溯若干时刻形成拖尾，任意跳转进度或逐帧导出时效果保持一致。
  const shells = new Map();
  function shell(seed, shape, count) {
    const key = seed + '/' + shape + '/' + count;
    if (shells.has(key)) return shells.get(key);
    const r = rng(seed * 1873 + 2371), points = [];
    const tilt = (r() - .5) * .8, arc = .68 + r() * .27;
    for (let i = 0; i < count; i++) {
      const phase = (i + r() * .72) / count;
      let a = phase * TAU, dx, dy;
      if (shape === 'heart') {
        dx = Math.sin(a) ** 3;
        dy = -(13 * Math.cos(a) - 5 * Math.cos(2*a) - 2 * Math.cos(3*a) - Math.cos(4*a) + 2) / 16;
      } else if (shape === 'ring') {
        const x = Math.cos(a), y = Math.sin(a) * arc;
        dx = x * Math.cos(tilt) - y * Math.sin(tilt);
        dy = y * Math.cos(tilt) + x * Math.sin(tilt);
      } else {
        // 黄金角分布在球面上，投影后外密内疏。
        a = i * 2.399963 + r() * .075;
        const d = Math.sqrt(1 - Math.pow(2 * phase - 1, 2)) * (.84 + r() * .25);
        dx = Math.cos(a) * d; dy = Math.sin(a) * d;
      }
      const s = .957 + r() * .086, intensity = r();
      points.push({
        dx:dx*s, dy:dy*s, g:.067 + r() * .049, life:1.37 + r() * 1.03,
        intensity, rate:6 + r() * 21, phase:r() * TAU, jitter:r() * 35,
        ember:r() * .22, width:.68 + intensity * 1.35, spread:.08 + .41 * r()
      });
    }
    shells.set(key, points);
    return points;
  }
  function launch(c, t, x, y, r, color, id) {
    const age = 1 + t / .87;
    if (age <= 0) return;
    // 大焰火的升空轨迹沿贺词两侧划弧，尽量留出文字区域。
    const left = x < 540;
    const ox = (left ? 77 : 1003) + 49 * Math.sin(id * 47.51), oy = 1470;
    const dx = x - ox, dy = y - oy;
    let u = age;
    for (let i = 0; i < 37 && u > 0; i++) {
      const q = u * (1.5 - .5 * u);
      const px = ox + (y < 650 ? u ** 3.4 : u) * dx + 13 * Math.sin(Math.PI * u);
      const py = oy + q * dy;
      if (i === 0) {
        c.globalAlpha = .9;
        dot(c, color.haze, px, py, 49);
        dot(c, color.star, px, py, 46);
        c.beginPath(); c.moveTo(px, py);
      } else {
        c.globalAlpha = (1 - i / 38) ** 2 * .9;
        const off = .5 * i * Math.sin(63.755 * Math.floor(u * 93));
        dot(c, color.dot, px + off, py, 4 + (37 - i) * .45);
        if (i === 11) {
          c.lineTo(px, py); c.lineWidth = 1.5 + r / 250;
          c.strokeStyle = color.hex; c.stroke();
        }
      }
      u -= .009;
    }
  }
  function spray(c, id, age, x, y, r, color, shape, alpha, amount) {
    const points = shell(id, shape, amount);
    const v = 1 - Math.exp(-2.36 * age), d = r * v;
    const g = r * age * age;
    const tw = shape === 'bloom' ? 1 : 1.25;
    const bright = alpha * (1 - ease((age - .54) / 1.27));
    const scale = .68 + Math.min(r / 350, 1.2) * .49;
    if (bright > .012) {
      // 一次批量描画数百条轨迹的同一段，减少状态切换。
      c.strokeStyle = color.hex;
      const span = Math.min(age, (.18 + age * .65) / tw);
      for (let step = 0; step < 7; step++) {
        const a = Math.max(0, age - span * step / 7);
        const b = Math.max(0, age - span * (step + 1) / 7);
        const da = r * (1 - Math.exp(-2.36 * a)), ga = r * a * a;
        const db = r * (1 - Math.exp(-2.36 * b)), gb = r * b * b;
        c.beginPath();
        for (const p of points) {
          if (p.life < age || (step > 2 && p.intensity < step * .065)) continue;
          c.moveTo(x + p.dx * da, y + p.dy * da + p.g * ga);
          c.lineTo(x + p.dx * db, y + p.dy * db + p.g * gb);
        }
        c.lineWidth = scale * (2.19 - step * .24);
        c.globalAlpha = bright * (.98 - step * .151);
        c.stroke();
        if (step < 3) {
          c.lineWidth *= 3.3; c.globalAlpha *= .153; c.stroke();
        }
      }
    }
    for (const p of points) {
      if (age > p.life) continue;
      const a = alpha * (1 - ease((age - p.life * .49) / (p.life * .51)));
      const flicker = .76 + .24 * Math.sin(p.phase + age * p.rate);
      const light = flicker * (.57 + p.intensity * .43);
      const px = x + p.dx * d, py = y + p.dy * d + p.g * g;
      c.globalAlpha = a * light;
      const size = scale * (14 + p.width * 7) * tw * flicker;
      dot(c, p.intensity > .945 ? color.star : color.dot, px, py, size * (p.intensity > .945 ? 1.8 : 1));
      if (age > .16 && p.intensity > .27) {
        // 炽热火花在拖尾里散落并逐渐熄灭。
        const n = p.intensity > .68 ? 8 : 4;
        for (let i = 1; i <= n; i++) {
          const lag = (i - .72 + p.ember * 3) / n;
          const z = Math.max(0, age - (.09 + age * p.spread) * lag);
          const length = r * (1 - Math.exp(-2.36 * z));
          const shake = Math.sin(i * 12.99 + p.jitter) * 14 * lag;
          const spark = .5 + .49 * Math.sin(i * 133 + p.phase + age * p.rate);
          c.globalAlpha = a * spark * (1 - lag * .55);
          dot(c, color.dot, x + p.dx * length + shake, y + p.dy * length + p.g * r * z * z - shake, size * (.54 + .26 * spark));
        }
      }
    }
  }

  function burst(c, id, age, x, y, r, color, accent, shape, local = false) {
    if (age < -.87 || age > 2.42) return;
    if (age < 0) {
      if (!local) launch(c, age, x, y, r, color, id);
      return;
    }
    const flame = Math.exp(-age * 7.4), cloud = 1 - ease((age - .08) / 2.2);
    const glow = 1 - Math.exp(-3.3 * age);
    c.globalAlpha = .74 * flame + .237 * cloud;
    dot(c, color.haze, x, y + age * age * r * .066, r * (.8 + 1.88 * glow));
    c.globalAlpha = .8 * flame;
    dot(c, color.star, x, y, r * 1.2);
    if (r > 210) {
      c.globalAlpha = .11 * cloud;
      dot(c, accent.haze, x + r * .39 * glow, y - r * .2 * glow, r * 1.24);
      c.globalAlpha = .16 * cloud;
      dot(c, color.haze, x - r * .29 * glow, y + r * .13 * glow, r * 1.62);
    }
    const full = shape === 'bloom';
    const count = Math.max(38, Math.round((r * (full ? .63 : .46)) / 2) * 2);
    spray(c, id, age, x, y, r, color, shape, 1, count);
    if (r > 180) {
      spray(c, id + 300, age * 1.23, x, y + 5, r * (full ? .55 : .78), accent, full ? 'bloom' : shape,
        full ? .96 : .77, Math.round(count * .45));
    }
  }
  // 时间、水平位置、垂直位置、半径、色号、使用所选造型。
  const sequence = [
    [.18, 172, 527, 198, 0, 0], [1.14, 870, 453, 212, 2, 0], [2.01, 285, 1043, 124, 1, 0],
    [3.01, 507, 350, 310, 1, 1], [3.16, 56, 647, 210, 2, 0], [3.26, 965, 676, 214, 3, 0],
    [3.62, 816, 231, 196, 0, 0], [3.83, 200, 302, 170, 1, 0],
    [4.13, 58, 505, 246, 2, 0], [4.29, 537, 312, 322, 0, 1], [4.42, 971, 485, 234, 3, 0],
    [4.59, 155, 181, 126, 3, 0], [4.72, 16, 1067, 195, 1, 0],
    [4.85, 1010, 1141, 184, 2, 0], [5.36, 836, 166, 155, 1, 0],
    [5.69, 291, 447, 248, 3, 1], [5.91, 784, 409, 259, 1, 1],
    [6.34, 80, 747, 183, 0, 0], [6.53, 971, 819, 177, 2, 0],
    [6.92, 475, 263, 237, 2, 1], [7.22, 184, 213, 154, 0, 0],
    [7.33, 877, 367, 218, 3, 0], [7.53, 127, 533, 207, 1, 0],
    [7.81, 586, 426, 236, 0, 1], [8.11, 78, 1030, 171, 3, 0],
    [8.18, 1016, 1012, 187, 1, 0], [8.46, 476, 308, 305, 0, 1],
    [8.71, 232, 240, 204, 2, 0], [8.88, 928, 540, 232, 1, 0]
  ];

  // 文字轮廓只在内容变化时取样，动画中的每个粒子拥有固定的相位和聚拢轨迹。
  const titles = new Map();
  const serif = '"Times New Roman", "STSong", "Songti SC", "SimSun", serif';
  const chinese = '"STKaiti", "KaiTi", "Kaiti SC", "Microsoft YaHei", serif';
  function setText(c, text, font, max, width, spacing, weight = '') {
    let size = max;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.letterSpacing = spacing + 'px';
    c.font = weight + ' ' + size + 'px ' + font;
    if (c.measureText(text).width > width) {
      size *= width / c.measureText(text).width;
      c.font = weight + ' ' + size + 'px ' + font;
    }
    const m = c.measureText(text);
    return {dx: (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
      dy:(m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, size, width:m.width};
  }
  function titleMap(text, color, count) {
    const k = JSON.stringify([text, color.hex, count]);
    if (titles.has(k)) return titles.get(k);
    const el = layer(1080, 480), c = el.getContext('2d', {willReadFrequently:true});
    const numeric = /^[0-9]+$/.test(text);
    const m = setText(c, text, numeric ? serif : chinese, count ? 428 : numeric ? 342 : 238,
      850, numeric ? 14 : 7);
    c.fillStyle = c.strokeStyle = '#fff';
    c.lineWidth = count ? 3 : numeric ? 2.2 : 4;
    c.lineJoin = 'round';
    c.fillText(text, 540 + m.dx, 240 + m.dy);
    c.strokeText(text, 540 + m.dx, 240 + m.dy);
    const mask = c.getImageData(0, 0, 1080, 480).data;
    const r = rng(52714), dots = [], stride = Math.max(2.2, Math.min(4.1, Math.sqrt(m.size) * .25));
    for (let y = 0; y < 480 - stride; y += stride) {
      for (let x = 0; x < 1080 - stride; x += stride) {
        const a = x + r() * stride, b = y + r() * stride;
        if (mask[4 * (Math.floor(a) + Math.floor(b) * 1080) + 3] < 64) continue;
        const phi = TAU * r(), radius = 210 + r() * 560;
        dots.push({x:a - 540, y:b - 240, u:Math.cos(phi) * radius, v:Math.sin(phi) * radius,
          size:(.35 + r() ** 2 * .81) * stride, phi, w:2 + r() * 12, order:r(), star:r() < .008});
      }
    }
    const light = layer(1080, 480), l = light.getContext('2d');
    l.shadowColor = color.hex;
    for (const blur of [51, 18, 7]) {
      l.shadowBlur = blur;
      l.drawImage(el, 0, 0);
    }
    l.globalCompositeOperation = 'source-atop';
    l.shadowBlur = 0; l.fillStyle = color.hex;
    l.fillRect(0, 0, 1080, 480);
    const result = {dots, light};
    if (titles.size >= 6) titles.delete(titles.keys().next().value);
    titles.set(k, result);
    return result;
  }
  function lettering(c, t, name, color, age, out, count) {
    const {dots, light} = titleMap(name, color, count);
    const duration = count ? .23 : .76;
    const progress = count ? 1 : unit(age / duration);
    const q = ease((progress - .4) / .6) * (1 - out);
    const y = count ? 769 : 807;
    if (q > 0) {
      c.globalAlpha = q * .65;
      c.drawImage(light, 0, y - 240);
    }
    c.fillStyle = '#fff9dc';
    for (const p of dots) {
      const f = (1 - unit((progress - p.order * .3) / .7)) ** 2 - out * out;
      const shine = Math.sin(t * p.w + p.phi);
      const px = 540 + p.x + p.u * f + .85 * shine;
      const py = y + p.y + p.v * f + .95 * Math.cos(p.phi + t * 1.7);
      const s = p.size * (1 + shine * .15);
      c.globalAlpha = (.75 + .245 * shine) * (1 - out) * ease((progress + .13 - p.order * .34) * 4);
      dot(c, grain, px, py, s * 1.86);
      if (p.star || (Math.abs(f) > .015 && p.order < .35)) {
        dot(c, p.star ? color.star : color.dot, px, py, p.star ? (3 + shine * 2) * 11 : s * 5);
      }
    }
    c.globalAlpha = q;
    if (count) {
      c.strokeStyle = color.hex;
      c.lineWidth = 1.7;
      c.beginPath(); c.arc(540, y, 237, -TAU / 4, -TAU / 4 + TAU * age); c.stroke();
      c.globalAlpha = 1 - out;
      dot(c, color.star, 540 + 237 * Math.sin(TAU * age), y - 237 * Math.cos(TAU * age), 72);
    }
  }
  function dedication(c, t, cfg, age, out, color) {
    const title = cfg.title || '', wish = cfg.wish || '', sig = cfg.signature || '';
    const alpha = (1 - out) * ease((age - .42) / .64);
    if (title) lettering(c, t, title, color, age, out, false);
    if (alpha <= 0) return;
    c.globalCompositeOperation = 'source-over';
    c.save(); c.translate(540, 18 * (1 - alpha));
    c.globalAlpha = alpha; c.shadowColor = '#08041b'; c.shadowBlur = 8;
    c.fillStyle = '#fff6dd';
    let last = title ? 1038 : 839;
    if (wish) {
      const a = Array.from(wish);
      let split = Math.ceil(a.length / 2);
      if (a.length > 12) {
        const punct = n => /[，。！？、；：,.!?;: ]/.test(a[n - 1]);
        split = [split, split - 1, split + 1, split - 2, split + 2].find(punct) || split;
      }
      const lines = a.length > 12 ? [a.slice(0, split).join(''), a.slice(split).join('')] : [wish];
      if (lines.length > 1) last -= 33;
      for (const line of lines) {
        const m = setText(c, line, chinese, lines.length === 1 ? 70 : 57, 762, a.length <= 8 ? 10 : 4);
        c.fillText(line, m.dx, last + m.dy); last += 74;
      }
    } else last += 10;
    if (sig) {
      const y = last + 25, s = '来自 ' + sig;
      const m = setText(c, s, '"Microsoft YaHei", "PingFang SC", sans-serif', 35, 620, 4);
      c.globalAlpha = alpha * .95 * ease((age - .84) / .5);
      c.fillText(s, m.dx, y + m.dy);
      c.shadowBlur = 0;
      for (const sign of [1, -1]) {
        const x = sign * (m.width / 2 + 32);
        const g = c.createLinearGradient(x, y, x + sign * 88, y);
        g.addColorStop(0, color.hex); g.addColorStop(1, color.hex + '00');
        c.fillStyle = g; c.fillRect(x, y - 1, sign * 88, 2);
        dot(c, color.star, x, y, 34);
      }
    }
    c.restore();
  }
  function draw(ctx, w, h, t, cfg, extra = []) {
    const colors = (palettes[cfg.palette] || palettes.gold).map(ink);
    const shape = cfg.shape === 'heart' || cfg.shape === 'ring' ? cfg.shape : 'bloom';
    ctx.save(); ctx.scale(w / 1080, h / 1920);
    ctx.globalCompositeOperation = 'lighter';
    twinkle(ctx, t, colors);
    if (!cfg.countdown) {
      burst(ctx, 70, t, 524, 331, 310, colors[0], colors[1], shape);
      burst(ctx, 71, t - 1.37, 366, 330, 230, colors[3], colors[4], shape);
    }
    for (let i = 0; i < sequence.length; i++) {
      const [start, x, y, r, ci, primary] = sequence[i];
      const age = (t - start + 10.87) % 10 - .87;
      burst(ctx, i + 13, age, x, y, r, colors[ci], colors[ci === 1 ? 0 : 4], primary ? shape : 'bloom');
    }
    for (const p of extra) {
      const seed = (p.x * 127 + p.y * 137 | 0) % 20;
      burst(ctx, 50 + seed, p.age, p.x * 1080, p.y * 1920, 236,
        colors[seed % 4] || colors[0], colors[4], shape, true);
    }
    const counting = cfg.countdown && t < 3;
    const age = counting ? t % 1 : cfg.countdown ? t - 3 : t;
    if (counting) {
      lettering(ctx, t, String(3 - Math.floor(t)), colors[0], age, ease((age - .77) / .23), true);
    } else {
      dedication(ctx, t, cfg, age, ease((t - 9.45) / .55), colors[0]);
    }
    ctx.restore();
  }
  window.Sky = {draw};
})();
