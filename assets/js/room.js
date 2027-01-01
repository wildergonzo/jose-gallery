/* The 3D gallery room, drawn with plain WebGL. Uses WORKS, work(), calm and openViewer() from gallery.js. */
{
  const W = 2600, H = 1300, L = 7800;                 // room size; x right, y down, -z into the room
  const DEEP = 44;                                    // how far frames stand out from the wall
  const $ = id => document.getElementById(id);
  const view = $('view'), canvas = $('room'), plan = $('plan');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rad = d => d * Math.PI / 180;

  // ---------- What hangs where: down the left wall, the far wall, back up the right wall, the doorway wall.
  const zAt = i => -1150 - i * 1375;
  const portrait = { id: 'artista', title: 'El artista', ratio: 447 / 472, mid: 'images/profile.jpg', href: 'acerca.html' };
  const hang = [
    ...['01', '05', '11', '03', '08'].map((id, i) => ({ id, x: -W / 2, z: zAt(i), turn: 90 })),
    { id: '06', x: -325, z: -L, turn: 0, size: 1.3 },
    { id: 'artista', x: 661, z: -L, turn: 0, size: .7 },
    ...['10', '04', '07', '02', '09'].map((id, i) => ({ id, x: W / 2, z: zAt(4 - i), turn: -90 })),
    { id: '12', x: 0, z: 0, turn: 180, size: 1.2 },
  ];
  const paper = ['07', '08', '09', '10', '12'];       // watercolours get a white mat
  const list = hang.map(h => work(h.id) || portrait);
  const works = list.filter(w => w !== portrait);
  hang.forEach((p, i) => {
    const w = list[i];
    p.paper = paper.includes(p.id);
    const h = (w.ratio < 1 && w !== portrait ? 800 : 590) * (p.size || 1), edge = p.paper ? 140 : 40;
    p.w = h * w.ratio + edge; p.h = h + edge; p.y = -50;
    p.out = [Math.sin(rad(p.turn)), 0, Math.cos(rad(p.turn))];       // away from the wall
    p.along = [Math.cos(rad(p.turn)), 0, -Math.sin(rad(p.turn))];    // to the right, seen from the room
    const b = document.createElement('button');
    b.dataset.i = i; b.setAttribute('aria-label', `Ir a ${w.title}`);
    b.className = p.turn % 180 ? '' : 'up';
    b.style.left = -p.z / L * 100 + '%'; b.style.top = (p.x / W + .5) * 100 + '%';
    plan.append(b);
  });

  // ---------- Drawing
  const DOOR = { x: 0, y: -20, z: -260, yaw: 0, pitch: 0 };
  const cam = { ...DOOR }, aim = { ...DOOR }, peek = { x: 0, y: 0 }, drawn = { x: 0, y: 0 };
  let lens = 1000, gl, scene = null;
  const small = Math.min(screen.width, screen.height) < 700;
  const photos = list.map(w => { const i = new Image(); i.src = w.mid; return i; });

  const paint = (w, h, draw) => {                     // a texture drawn with 2D canvas; sides are powers of two
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h); return c;
  };
  const fade = (g, x1, y1, stops) => { const f = g.createLinearGradient(0, 0, x1, y1); stops.forEach(([at, c]) => f.addColorStop(at, c)); return f; };
  const wallArt = c => paint(8, 1024, (g, w, h) => {
    g.fillStyle = fade(g, 0, h, [[0, c[0]], [.22, c[1]], [.72, c[2]], [.94, c[3]], [1, c[3]]]); g.fillRect(0, 0, w, h);
    g.fillStyle = '#4a2d23'; g.fillRect(0, h * .94, w, h);
    g.fillStyle = '#2f1b17'; g.fillRect(0, h * .94, w, 5);
  });
  const floorArt = () => paint(2048, 8, (g, w, h) => {
    g.fillStyle = '#7d4a4c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#351a2599'; for (let x = 0; x < w; x += w / 20) g.fillRect(x, 0, 2.5, h);
    g.fillStyle = fade(g, w, 0, [[0, '#2b142066'], [.22, '#2b142000'], [.78, '#2b142000'], [1, '#2b142066']]); g.fillRect(0, 0, w, h);
  });
  const ceilArt = () => paint(1024, 8, (g, w, h) => {
    g.fillStyle = '#8d6232'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5c3c2a'; g.fillRect(w * .3, 0, w * .4, h);
    g.fillStyle = '#fff6dd'; g.fillRect(w * .306, 0, w * .388, h);
  });
  const lightArt = (rgb, a) => paint(256, 256, (g, w) => {
    const f = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    f.addColorStop(0, `rgba(${rgb},${a})`); f.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = f; g.fillRect(0, 0, w, w);
  });
  const shadeArt = () => paint(256, 256, (g, w) => {
    g.shadowColor = '#2b1c33a0'; g.shadowBlur = 20; g.shadowOffsetX = 1000; g.fillRect(24 - 1000, 24, w - 48, w - 48);
  });
  const frameArt = (p, photo) => paint(small ? 1024 : 2048, 1024, (g, w, h) => {
    g.scale(w / p.w, h / p.h);
    if (p.paper) {
      g.fillStyle = '#33212c'; g.fillRect(0, 0, p.w, p.h);
      g.fillStyle = '#fbf7ee'; g.fillRect(12, 12, p.w - 24, p.h - 24);
      g.fillStyle = '#c9bda7'; g.fillRect(68, 68, p.w - 136, p.h - 136);
    } else {
      g.fillStyle = fade(g, p.w, p.h, [[0, '#5a3828'], [.45, '#2a1816'], [1, '#3f2620']]); g.fillRect(0, 0, p.w, p.h);
      g.fillStyle = '#e9c27c'; g.fillRect(16, 16, p.w - 32, p.h - 32);
    }
    const e = p.paper ? 70 : 20;
    g.fillStyle = '#8d7a6a'; g.fillRect(e, e, p.w - 2 * e, p.h - 2 * e);
    if (photo) { g.imageSmoothingQuality = 'high'; g.drawImage(photo, e, e, p.w - 2 * e, p.h - 2 * e); }
  });
  const cardArt = (p, title) => paint(1024, 128, (g, w, h) => {
    const font = '700 30px "Alegreya Sans",Candara,sans-serif';
    g.font = font; p.cardW = g.measureText(title).width + 36;
    g.scale(w / p.cardW, h / 60);
    g.fillStyle = '#fdf6e6'; g.fillRect(0, 0, p.cardW, 60);
    g.font = font; g.fillStyle = '#2b1c33'; g.textBaseline = 'middle'; g.fillText(title, 18, 31);
  });

  const build = () => {
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, `attribute vec3 p;attribute vec2 t;uniform mat4 m;varying vec2 v;
      void main(){v=t;gl_Position=m*vec4(p,1.);}`));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `precision mediump float;uniform sampler2D s;uniform vec4 c;varying vec2 v;
      void main(){gl_FragColor=texture2D(s,v)*c;}`));
    gl.bindAttribLocation(prog, 0, 'p'); gl.bindAttribLocation(prog, 1, 't');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const fill = (tex, art) => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
      gl.generateMipmap(gl.TEXTURE_2D);
      art.width = art.height = 0;                     // give the canvas memory back; phones are short of it
    };
    const texture = art => {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      fill(tex, art); return tex;
    };
    const verts = [], flat = [], solid = [];
    const white = texture(paint(1, 1, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 1, 1); }));
    // A rectangle from its centre, its "right" and "down" directions, and its size.
    const quad = (into, tex, c, r, d, w, h, tint = [1, 1, 1]) => {
      into.push({ tex, tint, at: verts.length / 5 });
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
        verts.push(...[0, 1, 2].map(k => c[k] + r[k] * a * w / 2 + d[k] * b * h / 2), (a + 1) / 2, (b + 1) / 2);
    };
    const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
    const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
    const shift = (c, v, n) => c.map((a, k) => a + v[k] * n);
    // A box without its back (and front, when `front` is null), r × d × out being its axes.
    const box = (c, r, d, out, w, h, deep, { front, side, top, bottom }) => {
      const mid = shift(c, out, deep / 2);
      if (front) quad(solid, white, shift(c, out, deep), r, d, w, h, hex(front));
      quad(solid, white, shift(mid, r, -w / 2), out, d, deep, h, hex(side));
      quad(solid, white, shift(mid, r, w / 2), out, d, deep, h, hex(side));
      quad(solid, white, shift(mid, d, -h / 2), r, out, w, deep, hex(top));
      quad(solid, white, shift(mid, d, h / 2), r, out, w, deep, hex(bottom));
    };

    // The shell, then light and shadow on it. Seen from inside, nothing in this group can hide anything
    // else, so it is drawn in order with no depth test; everything that stands out comes after, with one.
    const side = texture(wallArt(['#b48a4e', '#e0bb7c', '#ddb674', '#c79a5a']));
    const end = texture(wallArt(['#c0955a', '#ebc88c', '#e6c081', '#cfa365']));
    quad(flat, side, [-W / 2, 0, -L / 2], [0, 0, -1], Y, L, H);
    quad(flat, side, [W / 2, 0, -L / 2], Z, Y, L, H);
    quad(flat, end, [0, 0, -L], X, Y, W, H);
    quad(flat, end, [0, 0, 0], [-1, 0, 0], Y, W, H);
    quad(flat, texture(floorArt()), [0, H / 2, -L / 2], X, Z, W, L);
    quad(flat, texture(ceilArt()), [0, -H / 2, -L / 2], X, Z, W, L);
    const sun = texture(lightArt('255,231,176', .44)), glow = texture(lightArt('255,240,196', .75)), shade = texture(shadeArt());
    for (let i = 0; i < 5; i++) quad(flat, sun, [0, H / 2, zAt(i)], X, Z, 1500, 1000);
    for (const p of hang) quad(flat, glow, [p.x, p.y, p.z], p.along, Y, p.w * 1.55, H * .9);
    hang.forEach((p, i) => {
      quad(flat, shade, [p.x, p.y + 26, p.z], p.along, Y, p.w * 256 / 208, p.h * 256 / 208);
      const art = cardArt(p, list[i].title);
      quad(flat, texture(art), shift([p.x, p.y + p.h / 2 + 76, p.z], p.along, (p.cardW - p.w) / 2), p.along, Y, p.cardW, 60);
    });

    hang.forEach((p, i) => {
      const c = [p.x, p.y, p.z], photo = photos[i], ready = () => photo.complete && photo.naturalWidth;
      box(c, p.along, Y, p.out, p.w, p.h, DEEP, { side: '#2a1719', top: '#4a2d23', bottom: '#1b0f10' });
      const tex = texture(frameArt(p, ready() && photo));
      quad(solid, tex, shift(c, p.out, DEEP), p.along, Y, p.w, p.h);
      if (!ready()) photo.addEventListener('load', () => { if (scene === me) { fill(tex, frameArt(p, photo)); wake(); } }, { once: true });
    });
    for (let i = 0; i < 5; i++) box([0, -H / 2 + 35, zAt(i) - 740], X, Y, Z, W, 70, 50, { front: '#704728', side: '#704728', top: '#704728', bottom: '#5f3b21' });
    for (let i = 0; i < 5; i++) quad(solid, white, [0, -H / 2 + 35, zAt(i) - 740], X, Y, W, 70, hex('#704728'));
    for (const z of [-3000, -5750]) {
      box([0, H / 2 - 60, z], X, Y, Z, 330, 120, 900, { front: '#2a1716', side: '#331c1a', top: '#6b4330', bottom: '#2a1716' });
      quad(solid, white, [0, H / 2 - 60, z], X, Y, 330, 120, hex('#2a1716'));
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const me = { flat, solid, m: gl.getUniformLocation(prog, 'm'), c: gl.getUniformLocation(prog, 'c') };
    return me;
  };

  const draw = () => {
    $('you').style.cssText = `left:${-cam.z / L * 100}%;top:${(cam.x / W + .5) * 100}%;transform:rotate(${cam.yaw}deg)`;
    if (!scene || gl.isContextLost()) return;
    const a = rad(cam.yaw + drawn.x), b = rad(cam.pitch + drawn.y), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const rows = [[ca, 0, sa], [sa * sb, cb, -ca * sb], [-sa * cb, sb, ca * cb]]         // turn by yaw, then tilt by pitch
      .map(r => [...r, -(r[0] * cam.x + r[1] * cam.y + r[2] * cam.z)]);
    const fx = lens / (view.clientWidth / 2), fy = lens / (view.clientHeight / 2), n = 30, f = 12000;
    const [x, y, z] = rows, m = [];
    for (let k = 0; k < 4; k++) m.push(x[k] * fx, -y[k] * fy, z[k] * (f + n) / (n - f) + (k === 3 ? 2 * f * n / (n - f) : 0), -z[k]);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(.75, .58, .35, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(scene.m, false, m);
    const all = quads => quads.forEach(q => {
      gl.bindTexture(gl.TEXTURE_2D, q.tex); gl.uniform4f(scene.c, ...q.tint, 1); gl.drawArrays(gl.TRIANGLE_STRIP, q.at, 4);
    });
    gl.disable(gl.DEPTH_TEST); all(scene.flat);
    gl.enable(gl.DEPTH_TEST); all(scene.solid);
  };

  // What is under a point on the screen: a hung picture, or a spot on the floor.
  const pick = (px, py) => {
    const box = view.getBoundingClientRect();
    const vx = (px - box.left - box.width / 2) / lens, vy = (py - box.top - box.height / 2) / lens;
    const a = rad(cam.yaw + drawn.x), b = rad(cam.pitch + drawn.y);
    const y = vy * Math.cos(b) - Math.sin(b), z = -vy * Math.sin(b) - Math.cos(b);
    const dir = [vx * Math.cos(a) - z * Math.sin(a), y, vx * Math.sin(a) + z * Math.cos(a)], from = [cam.x, cam.y, cam.z];
    const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    let best = Infinity, hit = {};
    hang.forEach((p, i) => {
      const c = [p.x + p.out[0] * DEEP, p.y, p.z + p.out[2] * DEEP], facing = dot(dir, p.out);
      const t = dot(c.map((v, k) => v - from[k]), p.out) / facing;
      if (facing >= 0 || t <= 0 || t >= best) return;
      const at = dir.map((v, k) => from[k] + v * t - c[k]);
      if (Math.abs(dot(at, p.along)) < p.w / 2 && Math.abs(at[1]) < p.h / 2) { best = t; hit = { i }; }
    });
    if (hit.i == null && dir[1] > 0) {
      const t = (H / 2 - from[1]) / dir[1], x = from[0] + dir[0] * t, zz = from[2] + dir[2] * t;
      if (Math.abs(x) < W / 2 && zz < 0 && zz > -L) hit = { x, z: zz };
    }
    return hit;
  };

  // ---------- Moving around. `cam` is what is drawn, `aim` is where it is heading.
  let focus = -1, raf = 0, last = 0;
  const near = (yaw, from) => yaw + 360 * Math.round((from - yaw) / 360);   // turn the short way
  const tick = t => {
    const k = calm ? 1 : 1 - Math.exp(-clamp(t - last, 1, 100) / 300);
    last = t;
    let moving = 0;
    const ease = (o, to, key) => { const d = to[key] - o[key]; o[key] += d * k; moving = Math.max(moving, Math.abs(d)); };
    for (const key in cam) ease(cam, aim, key);
    ease(drawn, peek, 'x'); ease(drawn, peek, 'y');
    draw();
    raf = moving > .02 ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

  const say = () => {
    const w = list[focus], [b, s] = $('say').children;
    const touch = matchMedia('(pointer: coarse)').matches;
    b.textContent = w ? w.title : 'Recorre la galería';
    s.textContent = w === portrait ? (touch ? 'Toca el retrato para conocer su historia' : 'Haz clic en el retrato para conocer su historia')
      : w ? (touch ? 'Toca el cuadro otra vez para verlo completo' : 'Haz clic otra vez en el cuadro para verlo completo')
      : touch ? 'Desliza hacia arriba para caminar y hacia los lados para mirar. Toca un cuadro para acercarte.'
      : 'Usa la rueda para caminar, arrastra para mirar y haz clic en un cuadro para acercarte.';
    $('open').hidden = !w;
    $('open').textContent = w === portrait ? 'Conocer' : 'Ampliar';
    plan.querySelectorAll('button').forEach((e, i) => i === focus ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current'));
  };
  const open = i => { if (list[i].href) location.href = list[i].href; else openViewer(list[i].id, works); };
  const visit = i => {
    focus = (i + hang.length) % hang.length;
    say();                                            // first, as it can change the height of the bar
    const p = hang[focus], vh = view.clientHeight, free = vh - $('bar').offsetHeight;
    const d = Math.min(W - 120, lens * Math.max(p.w / (view.clientWidth * .84), (p.h + 110) / (free * .84))) + DEEP;
    aim.x = p.x + p.out[0] * d;
    aim.z = p.z + p.out[2] * d;
    aim.y = p.y + 34 + (vh - free) / 2 * d / lens;    // lift the painting clear of the bar
    aim.yaw = near(-p.turn, aim.yaw); aim.pitch = 0;
    document.body.classList.add('moved');
    wake();
  };
  const walk = (x, z, yaw) => {
    focus = -1;
    aim.x = clamp(x, -W / 2 + 500, W / 2 - 500); aim.z = clamp(z, -L + 1000, DOOR.z); aim.y = DOOR.y; aim.pitch = 0;
    if (yaw != null) aim.yaw = near(yaw, aim.yaw);
    document.body.classList.toggle('moved', aim.z < DOOR.z - 20);
    say(); wake();
  };
  // Walk the way you are facing; after visiting a painting, turn back to the room first.
  const stride = d => focus < 0
    ? walk(aim.x + Math.sin(rad(aim.yaw)) * d, aim.z - Math.cos(rad(aim.yaw)) * d)
    : walk(0, aim.z - d, 0);
  const fit = () => {
    const w = view.clientWidth, h = view.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    lens = Math.max(w, h) * .72;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    if (focus >= 0) visit(focus);
    draw();
  };

  const controls = () => {
    // Drag looks around; by touch, a vertical swipe walks. A press that hardly moved is a click.
    let grab = null, dragged = false;
    view.addEventListener('pointerdown', e => {
      if (!e.isPrimary) return;
      grab = { x: e.clientX, y: e.clientY, yaw: aim.yaw, pitch: aim.pitch, touch: e.pointerType === 'touch' }; dragged = false;
    });
    addEventListener('pointermove', e => {
      if (!e.isPrimary) return;
      if (grab) {
        const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
        if (!dragged && Math.hypot(dx, dy) < 7) return;
        if (!dragged) { grab.walk = grab.touch && Math.abs(dy) > Math.abs(dx); grab.last = e.clientY; }
        dragged = true; view.classList.add('drag');
        if (grab.walk) { stride((grab.last - e.clientY) * 2600 / innerHeight); grab.last = e.clientY; return; }
        aim.yaw = grab.yaw - dx * 90 / Math.max(500, innerWidth * .7);
        if (!grab.touch) aim.pitch = clamp(grab.pitch + dy * .08, -22, 22);
      } else if (e.pointerType === 'mouse') {
        if (!calm) { peek.x = (e.clientX / innerWidth - .5) * 5; peek.y = -(e.clientY / innerHeight - .5) * 3; }
        const on = e.target === canvas ? pick(e.clientX, e.clientY) : {};
        view.style.cursor = on.i != null || on.z != null ? 'pointer' : '';
      }
      wake();
    });
    const drop = () => { grab = null; view.classList.remove('drag'); };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    view.addEventListener('click', e => {
      if (dragged) return;
      const on = pick(e.clientX, e.clientY);
      if (on.i != null) return on.i === focus || list[on.i] === portrait ? open(on.i) : visit(on.i);
      if (on.z != null) walk(on.x, on.z);
    });
    view.addEventListener('wheel', e => { e.preventDefault(); stride(e.deltaY * (e.deltaMode === 1 ? 50 : 2.4)); }, { passive: false });
    plan.addEventListener('click', e => { if (e.target.dataset.i) visit(+e.target.dataset.i); });
    $('next').onclick = () => visit(focus + 1);
    $('back').onclick = () => visit(focus < 0 ? hang.length - 1 : focus - 1);
    $('open').onclick = () => open(focus);
    addEventListener('keydown', e => {
      if (document.querySelector('dialog[open]')) return;
      const act = { ArrowRight: () => $('next').click(), ArrowLeft: () => $('back').click(), ArrowUp: () => stride(500), ArrowDown: () => stride(-500), Escape: () => walk(0, DOOR.z, 0) }[e.key];
      if (act) { e.preventDefault(); act(); }
    });
    new ResizeObserver(fit).observe(view);
    // Phones drop the graphics memory of pages in the background; rebuild the room on return.
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); scene = null; });
    canvas.addEventListener('webglcontextrestored', () => { scene = build(); draw(); });
  };

  // Without WebGL, show the collection as a simple grid of pictures.
  const grid = () => {
    document.body.classList.add('plain');
    $('grid').innerHTML = list.map((w, i) => `<button data-i="${i}"><img src="${w.mid}" alt="" loading="lazy">${w.title}</button>`).join('');
    $('grid').onclick = e => { const b = e.target.closest('button'); if (b) open(+b.dataset.i); };
  };

  const start = async () => {
    gl = canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) return grid();
    say();
    // The labels are drawn into the scene, so give their typeface a moment to arrive.
    await Promise.race([document.fonts?.load('700 30px "Alegreya Sans"').catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
    try { scene = build(); } catch (e) { console.error(e); return grid(); }
    controls(); fit();
    const i = list.findIndex(w => '#' + w.id === location.hash);
    if (i >= 0) visit(i);
  };
  start();
}
