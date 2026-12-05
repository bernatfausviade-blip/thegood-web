(() => {
const { ZONES, DECO, FACADE } = window.TG_DATA;

const S = 30; // px del plano por unidad de escena (~1 m)
const CX = 601;
const CZ = 362;
const wx = (px) => (px - CX) / S;
const wz = (py) => (py - CZ) / S;
const FLOOR_H = 0.14;
const WALL_H = 1.25;
const WALL_T = 0.08;
const FACADE_H = 3.2;

function rectInfo([x1, y1, x2, y2]) {
  return { cx: wx((x1 + x2) / 2), cz: wz((y1 + y2) / 2), w: (x2 - x1) / S, d: (y2 - y1) / S };
}

window.initClinic3D = async function initClinic3D({ host, pinsHost, onSelect }) {
  const THREE = await import('three');
  const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 250);

  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x8a8178, 1.0));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.0);
  sun.position.set(-14, 26, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = 1.35;
  controls.minDistance = 8;
  controls.maxDistance = 120;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.55;

  const isNarrow = () => host.clientWidth / Math.max(host.clientHeight, 1) < 0.9;
  const overviewPos = () => (isNarrow() ? new THREE.Vector3(26, 46, 44) : new THREE.Vector3(18, 34, 34));
  camera.position.copy(overviewPos().multiplyScalar(2.6));
  controls.target.set(0, 0, 0);

  // ---------- Utilidades ----------
  const matCache = new Map();
  const mat = (color, opts = {}) => {
    const key = color + JSON.stringify(opts);
    if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.02, ...opts }));
    return matCache.get(key);
  };
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0, depthWrite: false });
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };

  function addBox(parent, cx, cy, cz, w, h, d, material, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(cx, cy, cz);
    m.castShadow = shadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function roundedGeo(w, d, h, r) {
    const s = new THREE.Shape();
    const x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 });
    g.rotateX(-Math.PI / 2);
    return g;
  }

  // Texturas de suelo según "Acabados suelos": tarima de madera (general) y terrazo (baños)
  const plankBase = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const rows = 8, ph = h / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 90;
      for (let k = -1; k < 3; k++) {
        const sh = 232 + Math.floor(Math.random() * 20);
        g.fillStyle = `rgb(${sh},${sh - 4},${sh - 10})`;
        g.fillRect(off + k * 180, r * ph, 178, ph - 1.5);
      }
    }
  });
  const terrazzoBase = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f4efe6'; g.fillRect(0, 0, w, h);
    const cols = ['#b9a98f', '#8c7b66', '#d3c5ae', '#6f6254', '#e6dccb'];
    for (let i = 0; i < 260; i++) {
      g.fillStyle = cols[i % cols.length];
      g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2, Math.random() * 3, 0, 7); g.fill();
    }
  });
  const floorTex = (kind, w, d) => {
    const t = (kind === 'terrazzo' ? terrazzoBase : plankBase).clone();
    t.repeat.set(Math.max(w / 2.4, 0.5), Math.max(d / 2.4, 0.5));
    t.needsUpdate = true;
    return t;
  };

  // ---------- Base (solo bajo las zonas de la clínica) ----------
  const base = new THREE.Group();
  const slabRects = [...ZONES.filter((z) => !z.facade).flatMap((z) => z.rects), ...DECO.circulation.rects, ...((DECO.closed && DECO.closed.rects) || [])];
  slabRects.forEach((r) => {
    const i = rectInfo(r);
    addBox(base, i.cx, -0.2, i.cz, i.w + 0.1, 0.4, i.d + 0.1, mat(0x9b9186));
  });
  DECO.circulation.rects.forEach((r) => {
    const c = rectInfo(r);
    addBox(base, c.cx, FLOOR_H / 2 - 0.01, c.cz, c.w, FLOOR_H, c.d, new THREE.MeshStandardMaterial({ color: DECO.circulation.color, roughness: 0.8, map: floorTex('plank', c.w, c.d) }));
  });
  ((DECO.closed && DECO.closed.rects) || []).forEach((r) => {
    const c = rectInfo(r);
    addBox(base, c.cx, FLOOR_H / 2 - 0.01, c.cz, c.w, FLOOR_H, c.d, new THREE.MeshStandardMaterial({ color: DECO.closed.color, roughness: 0.8, map: floorTex('plank', c.w, c.d) }));
    const wy = FLOOR_H + WALL_H / 2, wm = mat(0xf4efe7);
    addBox(base, c.cx, wy, c.cz - c.d / 2, c.w, WALL_H, WALL_T, wm);
    addBox(base, c.cx, wy, c.cz + c.d / 2, c.w, WALL_H, WALL_T, wm);
    addBox(base, c.cx - c.w / 2, wy, c.cz, WALL_T, WALL_H, c.d, wm);
    addBox(base, c.cx + c.w / 2, wy, c.cz, WALL_T, WALL_H, c.d, wm);
  });
  scene.add(base);

  // ---------- Zonas interiores ----------
  const zoneObjs = new Map();
  const pickables = [];

  function addProp(group, zoneId, [x1, y1, x2, y2, h, color, kind]) {
    const i = rectInfo([x1, y1, x2, y2]);
    const meshes = [];
    const y0 = FLOOR_H;
    const mk = (geo, material, x, y, z) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); meshes.push(m); return m; };
    if (kind === 'glass') {
      mk(new THREE.BoxGeometry(i.w, h, i.d), new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity: 0.32, roughness: 0.05, depthWrite: false }), i.cx, y0 + h / 2, i.cz);
      mk(new THREE.BoxGeometry(i.w, 0.04, i.d), mat(0x8c7b66), i.cx, y0 + 0.02, i.cz);
    } else if (kind === 'mirror') {
      mk(new THREE.BoxGeometry(i.w, h, i.d), new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.12 }), i.cx, y0 + h / 2, i.cz);
    } else if (kind === 'round') {
      const r = Math.min(i.w, i.d) / 2;
      mk(new THREE.CylinderGeometry(r, r, h, 20), mat(color), i.cx, y0 + h / 2, i.cz);
    } else if (kind === 'bed') {
      mk(new THREE.BoxGeometry(i.w * 0.92, h * 0.5, i.d * 0.8), mat(0x8c6d4f), i.cx, y0 + h * 0.25, i.cz);
      mk(new THREE.BoxGeometry(i.w, h * 0.5, i.d), mat(color), i.cx, y0 + h * 0.75, i.cz);
    } else if (kind === 'reformer') {
      mk(new THREE.BoxGeometry(i.w, h * 0.55, i.d), mat(0x1c1a18), i.cx, y0 + h * 0.275, i.cz);
      mk(new THREE.BoxGeometry(i.w * 0.8, h * 0.3, i.d * 0.62), mat(color), i.cx, y0 + h * 0.7, i.cz + i.d * 0.12);
    } else if (['treadmill', 'bike', 'plyo', 'dbrack', 'bench', 'rack', 'rackbench', 'multigym', 'cable', 'barre'].includes(kind)) {
      const alongX = i.w >= i.d;
      const L = alongX ? i.w : i.d;
      const W = alongX ? i.d : i.w;
      const lbox = (u, v, yc, su, sv, sh, col) => mk(
        alongX ? new THREE.BoxGeometry(su, sh, sv) : new THREE.BoxGeometry(sv, sh, su),
        mat(col), i.cx + (alongX ? u : v), y0 + yc, i.cz + (alongX ? v : u));
      const lcyl = (u, v, yc, r, len, col) => {
        const m = mk(new THREE.CylinderGeometry(r, r, len, 16), mat(col), i.cx + (alongX ? u : v), y0 + yc, i.cz + (alongX ? v : u));
        if (alongX) m.rotation.x = Math.PI / 2; else m.rotation.z = Math.PI / 2;
        return m;
      };
      const DARK = 0x1c1a18, STEEL = 0x8a8178, PAD = 0xeee8df;
      if (kind === 'treadmill') {
        lbox(0, 0, 0.12, L, W * 0.95, 0.24, DARK);
        lbox(-L * 0.04, 0, 0.27, L * 0.8, W * 0.72, 0.05, 0x3a3633);
        [-1, 1].forEach((s) => lbox(L * 0.4, s * W * 0.38, 0.65, 0.06, 0.05, 0.95, STEEL));
        lbox(L * 0.4, 0, 1.12, 0.14, W * 0.8, 0.16, DARK);
      } else if (kind === 'bike') {
        lbox(0, 0, 0.05, L * 0.9, W * 0.5, 0.08, DARK);
        lbox(-L * 0.25, 0, 0.45, 0.06, 0.06, 0.8, STEEL);
        lbox(-L * 0.25, 0, 0.88, 0.22, 0.12, 0.06, PAD);
        lbox(L * 0.28, 0, 0.55, 0.06, 0.06, 1.0, STEEL);
        lbox(L * 0.28, 0, 1.05, 0.06, W * 0.9, 0.05, DARK);
        lcyl(L * 0.22, 0, 0.35, 0.22, W * 0.2, STEEL);
      } else if (kind === 'plyo') {
        [-1, 0, 1].forEach((k, n) => lbox(k * L * 0.33, 0, [0.25, 0.37, 0.45][n], L * 0.3, W * 0.9, [0.5, 0.75, 0.9][n], color));
      } else if (kind === 'dbrack') {
        lbox(0, 0, 0.3, L, W * 0.7, 0.6, DARK);
        const n = Math.max(4, Math.round(L / 0.3));
        for (let k = 0; k < n; k++) {
          const u = -L / 2 + (k + 0.5) * (L / n);
          lcyl(u, 0, 0.72, 0.07, W * 0.55, 0x4a4540);
          lcyl(u, 0, 0.5, 0.07, W * 0.55, STEEL);
        }
      } else if (kind === 'bench') {
        lbox(0, 0, 0.3, L * 0.9, W * 0.5, 0.1, PAD);
        [-1, 1].forEach((s) => lbox(s * L * 0.35, 0, 0.12, 0.05, W * 0.5, 0.24, DARK));
      } else if (kind === 'rack' || kind === 'rackbench') {
        lbox(0, 0, 0.04, L, W, 0.08, 0x5b3f2a);
        [-1, 1].forEach((su) => [-1, 1].forEach((sv) => lbox(su * L * 0.34, sv * W * 0.36, h / 2, 0.07, 0.07, h, DARK)));
        [-1, 1].forEach((su) => lbox(su * L * 0.34, 0, h - 0.04, 0.07, W * 0.75, 0.07, DARK));
        lcyl(-L * 0.34, 0, 1.45, 0.025, W * 1.0, STEEL);
        [-1, 1].forEach((sv) => lcyl(-L * 0.34, sv * W * 0.46, 1.45, 0.2, 0.05, DARK));
        if (kind === 'rackbench') lbox(L * 0.1, 0, 0.35, L * 0.3, W * 0.3, 0.1, PAD);
      } else if (kind === 'multigym') {
        lbox(0, 0, 0.05, L, W, 0.1, DARK);
        lbox(-L * 0.3, 0, 0.95, L * 0.22, W * 0.55, 1.7, STEEL);
        [-1, 1].forEach((sv) => lbox(-L * 0.05, sv * W * 0.36, h / 2, 0.07, 0.07, h, DARK));
        lbox(-L * 0.15, 0, h - 0.04, L * 0.45, 0.07, 0.07, DARK);
        lbox(L * 0.22, 0, 0.4, L * 0.22, W * 0.35, 0.08, PAD);
        lbox(L * 0.34, 0, 0.75, 0.06, W * 0.35, 0.6, PAD);
      } else if (kind === 'cable') {
        lbox(0, 0, 0.04, L, W, 0.08, DARK);
        [-1, 1].forEach((s) => {
          lbox(s * L * 0.4, 0, h / 2, 0.14, W * 0.3, h, DARK);
          lbox(s * L * 0.4, 0, 0.9, 0.2, W * 0.34, 1.5, STEEL);
        });
        lbox(0, 0, h - 0.04, L * 0.8, 0.08, 0.08, DARK);
      } else if (kind === 'barre') {
        const rl = L;
        lbox(0, 0, h, rl, 0.05, 0.05, color);
        const posts = Math.max(2, Math.ceil(rl / 2.2) + 1);
        for (let k = 0; k < posts; k++) lbox(-rl / 2 + (k * rl) / (posts - 1), 0, h / 2, 0.05, 0.05, h, 0xcfc6b8);
      }
    } else if (kind === 'rrect') {
      mk(roundedGeo(i.w, i.d, h, 0.55), mat(color), i.cx, y0, i.cz);
    } else if (kind === 'rrect-top') {
      mk(roundedGeo(i.w, i.d, h, 0.5), mat(color), i.cx, y0 + 1.05, i.cz);
    } else {
      mk(new THREE.BoxGeometry(i.w, h, i.d), mat(color), i.cx, y0 + h / 2, i.cz);
    }
    meshes.forEach((m) => {
      m.castShadow = kind !== 'glass';
      m.receiveShadow = true;
      m.userData.zoneId = zoneId;
      group.add(m);
      pickables.push(m);
    });
  }

  ZONES.forEach((z) => {
    if (z.facade) return;
    const group = new THREE.Group();
    group.userData.zoneId = z.id;
    const floors = [];
    z.rects.forEach((r) => {
      const i = rectInfo(r);
      const floorMat = new THREE.MeshStandardMaterial({
        color: z.color, roughness: 0.8, metalness: 0.02,
        map: floorTex(z.id === 'vestuarios' ? 'terrazzo' : 'plank', i.w, i.d),
        emissive: new THREE.Color(0x4a3320), emissiveIntensity: 0,
      });
      const f = addBox(group, i.cx, FLOOR_H / 2, i.cz, i.w - 0.04, FLOOR_H, i.d - 0.04, floorMat);
      f.userData.zoneId = z.id;
      floors.push(f);
      pickables.push(f);
      const wm = z.glass ? glassMat : mat(0xf4efe7);
      const h = z.glass ? WALL_H * 1.3 : WALL_H;
      const y = FLOOR_H + h / 2;
      const open = r[4] || '';   // lados sin pared: n (y1) · s (y2) · w (x1) · e (x2)
      [
        !open.includes('n') && addBox(group, i.cx, y, i.cz - i.d / 2, i.w, h, WALL_T, wm),
        !open.includes('s') && addBox(group, i.cx, y, i.cz + i.d / 2, i.w, h, WALL_T, wm),
        !open.includes('w') && addBox(group, i.cx - i.w / 2, y, i.cz, WALL_T, h, i.d, wm),
        !open.includes('e') && addBox(group, i.cx + i.w / 2, y, i.cz, WALL_T, h, i.d, wm),
      ].filter(Boolean).forEach((w) => { w.userData.zoneId = z.id; pickables.push(w); });
      if (z.glass) {
        addBox(group, i.cx, FLOOR_H + h, i.cz - i.d / 2, i.w, 0.05, 0.1, mat(0x1c1a18));
        addBox(group, i.cx, FLOOR_H + h, i.cz + i.d / 2, i.w, 0.05, 0.1, mat(0x1c1a18));
      }
    });
    (z.walls || []).forEach((wr) => {
      const i = rectInfo(wr);
      const w = addBox(group, i.cx, FLOOR_H + WALL_H / 2, i.cz, Math.max(i.w, WALL_T), WALL_H, Math.max(i.d, WALL_T), mat(0xf4efe7));
      w.userData.zoneId = z.id; pickables.push(w);
    });
    z.props.forEach((p) => addProp(group, z.id, p));

    const all = z.rects.map(rectInfo);
    const area = all.reduce((s, r) => s + r.w * r.d, 0);
    const center = new THREE.Vector3(
      all.reduce((s, r) => s + r.cx * r.w * r.d, 0) / area, 0,
      all.reduce((s, r) => s + r.cz * r.w * r.d, 0) / area,
    );
    const size = Math.max(...all.map((r) => Math.max(r.w, r.d)));
    scene.add(group);
    zoneObjs.set(z.id, { z, group, floors, center, size, hl: 0, lift: 0, pinY: 1.9 });
  });

  // ---------- Fachada (alzado Cortini) ----------
  const facade = new THREE.Group();
  facade.userData.zoneId = 'entrada';
  const zf = wz(FACADE.y) + 0.08;
  const facadeMats = [];
  const reg = (m, baseOpacity = 1) => { m.transparent = true; facadeMats.push({ m, base: baseOpacity }); return m; };

  const corrTex = canvasTex(256, 256, (g, w, h) => {
    for (let x = 0; x < w; x += 16) {
      const gr = g.createLinearGradient(x, 0, x + 16, 0);
      gr.addColorStop(0, '#46583f'); gr.addColorStop(0.5, '#6d8263'); gr.addColorStop(1, '#46583f');
      g.fillStyle = gr; g.fillRect(x, 0, 16, h);
    }
  });
  const perfTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#2d2f32'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#121314';
    for (let y = 6; y < h; y += 12) for (let x = ((y / 12) % 2) * 6 + 6; x < w; x += 12) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  });
  const brickTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#74695f'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#4e463f'; g.lineWidth = 2;
    for (let y = 0; y < h; y += 32) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      for (let x = ((y / 32) % 2) * 32; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); }
    }
  });
  const mosaicTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e9e5de'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const x = c * 128 + 6, y = r * 128 + 6;
      const gr = g.createLinearGradient(x, y, x + 116, y + 116);
      gr.addColorStop(0, '#3b3a38'); gr.addColorStop(1, '#a7a39c');
      g.fillStyle = gr; g.fillRect(x, y, 116, 116);
      g.fillStyle = 'rgba(240,236,228,.75)'; g.beginPath(); g.arc(x + 58, y + 46, 22, 0, 7); g.fill();
      g.beginPath(); g.ellipse(x + 58, y + 100, 40, 28, 0, 0, 7); g.fill();
    }
  });
  const drawLogo = (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#eee8df'; g.textAlign = 'center';
    g.font = '300 230px "Cormorant Garamond", Georgia, serif';
    g.fillText('the good', w / 2, 300);
    g.font = '500 54px "Inter Tight", Arial, sans-serif';
    g.fillText('H E A L T H', w / 2 + 8, 400);
  };
  const logoTex = canvasTex(1024, 512, drawLogo);
  logoTex.wrapS = logoTex.wrapT = THREE.ClampToEdgeWrapping;
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { drawLogo(logoTex.image.getContext('2d'), 1024, 512); logoTex.needsUpdate = true; });
  }

  const blackM = reg(new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.5, metalness: 0.3 }));
  const panelMeshes = [];
  const fbox = (cx, cy, w, h, d, material, dz = 0) => addBox(facade, cx, cy, zf + dz, w, h, d, material);
  const frameRect = (cx, cy, w, h, t = 0.07) => {
    fbox(cx, cy + h / 2 - t / 2, w, t, 0.12, blackM, 0.1);
    fbox(cx, cy - h / 2 + t / 2, w, t, 0.12, blackM, 0.1);
    fbox(cx - w / 2 + t / 2, cy, t, h, 0.12, blackM, 0.1);
    fbox(cx + w / 2 - t / 2, cy, t, h, 0.12, blackM, 0.1);
  };
  function panel(cx, cy, w, h) {
    const m = reg(new THREE.MeshStandardMaterial({ roughness: 0.65, metalness: 0.15 }));
    panelMeshes.push({ mesh: fbox(cx, cy, w, h, 0.24, m, 0.1), w, h });
  }
  function glassPane(cx, cy, w, h, opacity, map = null) {
    const m = reg(new THREE.MeshPhysicalMaterial({ color: map ? 0xffffff : 0xcfe0e4, map, roughness: 0.08, depthWrite: false }), opacity);
    return fbox(cx, cy, w, h, 0.05, m, 0.1);
  }

  const doorCenter = new THREE.Vector3();
  FACADE.segments.forEach(([x1, x2, kind]) => {
    const i = rectInfo([x1, FACADE.y, x2, FACADE.y]);
    const cx = i.cx, w = i.w;
    if (kind === 'panel') {
      panel(cx, FACADE_H / 2, w, FACADE_H);
    } else if (kind === 'brick') {
      const m = reg(new THREE.MeshStandardMaterial({ roughness: 0.9 }));
      const t = brickTex.clone(); t.repeat.set(w / 1.1, FACADE_H / 0.9); t.needsUpdate = true; m.map = t;
      fbox(cx, FACADE_H / 2, w, FACADE_H, 0.26, m, 0.1);
    } else if (kind === 'vinyl' || kind === 'window') {
      panel(cx, 0.3, w, 0.6);
      panel(cx, 2.9 + (FACADE_H - 2.9) / 2, w, FACADE_H - 2.9);
      let t = null;
      if (kind === 'vinyl') { t = mosaicTex.clone(); t.repeat.set(w / 2.2, 1); t.needsUpdate = true; }
      glassPane(cx, 1.75, w - 0.1, 2.3, kind === 'vinyl' ? 0.82 : 0.28, t);
      frameRect(cx, 1.75, w - 0.04, 2.34);
      if (kind === 'window') fbox(cx, 1.75, 0.06, 2.3, 0.12, blackM, 0.1);
    } else if (kind === 'door') {
      doorCenter.set(cx, 0, zf);
      const dh = 2.6;
      const steel = reg(new THREE.MeshStandardMaterial({ color: 0xcfc6b8, metalness: 0.8, roughness: 0.3 }));
      frameRect(cx, dh / 2, w - 0.04, dh);
      [-1, 1].forEach((s) => {
        const lx = cx + s * (w / 4);
        glassPane(lx, dh / 2, w / 2 - 0.1, dh - 0.1, 0.22);
        frameRect(lx, dh / 2, w / 2 - 0.08, dh - 0.06, 0.06);
        fbox(lx, 1.3, 0.05, dh - 0.1, 0.12, blackM, 0.1);
        fbox(lx, dh * 0.55, w / 2 - 0.12, 0.05, 0.12, blackM, 0.1);
        fbox(cx + s * 0.18, 1.1, 0.04, 0.7, 0.16, steel, 0.22);
      });
      glassPane(cx, dh + (FACADE_H - dh) / 2, w - 0.1, FACADE_H - dh - 0.05, 0.5);
      fbox(cx, dh + 0.02, w, 0.06, 0.14, blackM, 0.1);
    } else if (kind === 'logo') {
      panel(cx, FACADE_H / 2, w, FACADE_H);
      const lw = Math.min(w * 0.72, 7.4);
      const lm = reg(new THREE.MeshBasicMaterial({ map: logoTex, depthWrite: false }));
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(lw, lw / 2), lm);
      plane.position.set(cx, 1.75, zf + 0.24);
      facade.add(plane);
      const glow = new THREE.PointLight(0xffe2b0, 0.9, 7, 2);
      glow.position.set(cx, 1.8, zf + 1.0);
      facade.add(glow);
    }
  });
  const fx1 = wx(FACADE.segments[0][0]);
  const fx2 = wx(FACADE.segments[FACADE.segments.length - 1][1]);
  addBox(facade, (fx1 + fx2) / 2, FACADE_H + 0.17, zf + 0.1, fx2 - fx1 + 0.4, 0.34, 0.8, reg(new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.6 })));

  function setFacade(n) {
    panelMeshes.forEach(({ mesh, w, h }) => {
      const t = (n === 1 ? corrTex : perfTex).clone();
      t.repeat.set(n === 1 ? w / 1.2 : w / 1.1, n === 1 ? 1 : h / 1.1);
      t.needsUpdate = true;
      mesh.material.map = t;
      mesh.material.color.set(0xffffff);
      mesh.material.needsUpdate = true;
    });
  }
  setFacade(2); // fachada definitiva: acero perforado antracita (Op. 2)

  // acera, jardinera y marca de la puerta
  addBox(scene, 0, -0.12, zf + 3, 38, 0.24, 6.5, mat(0xbdb6ab));
  const planter = new THREE.Group();
  const px1 = wx(700), px2 = wx(962);
  addBox(planter, (px1 + px2) / 2, 0.33, zf + 1.6, px2 - px1, 0.66, 0.9, mat(0x6e655c));
  addBox(planter, (px1 + px2) / 2, 0.72, zf + 1.6, px2 - px1 - 0.1, 0.18, 0.8, mat(0x5a4a3a));
  const grass = new THREE.MeshStandardMaterial({ color: 0xa3a072, roughness: 1 });
  for (let k = 0; k < 90; k++) {
    const g = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.7 + Math.random() * 0.5, 4), grass);
    g.position.set(px1 + 0.3 + Math.random() * (px2 - px1 - 0.6), 1.1, zf + 1.25 + Math.random() * 0.7);
    g.rotation.z = (Math.random() - 0.5) * 0.4;
    planter.add(g);
  }
  scene.add(planter);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 40), new THREE.MeshBasicMaterial({ color: 0xd6c8b4, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(doorCenter.x, 0.02, zf + 1.6);
  scene.add(ring);
  facade.traverse((o) => { if (o.isMesh) { o.userData.zoneId = 'entrada'; pickables.push(o); } });
  scene.add(facade);

  const fz = ZONES.find((z) => z.facade);
  zoneObjs.set(fz.id, { z: fz, group: facade, floors: [], center: new THREE.Vector3(doorCenter.x, 1.4, zf), size: 6, hl: 0, lift: 0, pinY: 3.9, noLift: true, cam: { dir: [0.28, 0.32, 1], dist: 14 } });

  // ---------- Pines ----------
  zoneObjs.forEach((o, id) => {
    const pin = document.createElement('button');
    pin.className = 'pin';
    pin.type = 'button';
    pin.setAttribute('aria-label', o.z.name);
    pin.innerHTML = `<span class="pin-n">${o.z.num}</span><span class="pin-l">${o.z.name}</span>`;
    pin.addEventListener('click', () => select(id));
    pin.addEventListener('pointerenter', () => setHover(id));
    pin.addEventListener('pointerleave', () => setHover(null));
    pinsHost.appendChild(pin);
    o.pin = pin;
  });

  // ---------- Interacción ----------
  let hovered = null;
  let selected = null;
  let idleTimer = null;
  let fade = 1;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function setHover(id) {
    hovered = id;
    host.style.cursor = id ? 'pointer' : 'grab';
  }

  function pick(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObjects(pickables, false)) {
      const id = h.object.userData.zoneId;
      if (!id) continue;
      if (id === 'entrada' && fade < 0.5) continue; // fachada casi transparente: no bloquea el clic
      return id;
    }
    return null;
  }

  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY };
    controls.autoRotate = false;
    clearTimeout(idleTimer);
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) {
      const id = pick(e);
      if (id) select(id);
    }
    down = null;
    scheduleAutoRotate();
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.buttons) return;
    setHover(pick(e));
  });
  renderer.domElement.addEventListener('wheel', () => {
    controls.autoRotate = false;
    scheduleAutoRotate();
  }, { passive: true });

  function scheduleAutoRotate() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (!selected) controls.autoRotate = true; }, 6000);
  }

  function flyTo(pos, target, dur = 1.4) {
    const g = window.gsap;
    if (!g) { camera.position.copy(pos); controls.target.copy(target); return; }
    g.killTweensOf(camera.position);
    g.killTweensOf(controls.target);
    g.to(camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: dur, ease: 'power3.inOut' });
    g.to(controls.target, { x: target.x, y: target.y, z: target.z, duration: dur, ease: 'power3.inOut' });
  }

  function select(id) {
    const o = zoneObjs.get(id);
    if (!o) return;
    selected = id;
    controls.autoRotate = false;
    if (o.cam) {
      const dir = new THREE.Vector3(...o.cam.dir).normalize();
      flyTo(o.center.clone().add(dir.multiplyScalar(o.cam.dist)), o.center.clone());
    } else {
      const d = THREE.MathUtils.clamp(o.size * 1.55 + 8, 14, 30);
      const dir = new THREE.Vector3(0.55, 0.95, 0.9).normalize();
      flyTo(o.center.clone().add(dir.multiplyScalar(d)), o.center.clone());
    }
    onSelect && onSelect(o.z);
  }

  function reset() {
    selected = null;
    flyTo(overviewPos(), new THREE.Vector3(0, 0, 0));
    scheduleAutoRotate();
    onSelect && onSelect(null);
  }

  function enter() {
    flyTo(overviewPos(), new THREE.Vector3(0, 0, 0), 2.8);
  }

  // ---------- Bucle ----------
  const tmp = new THREE.Vector3();
  let visible = true;
  new IntersectionObserver((e) => (visible = e[0].isIntersecting), { threshold: 0 }).observe(host);

  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  resize();

  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    controls.update();

    // La fachada se vuelve casi transparente si miras desde la calle, para ver el interior
    const fromStreet = camera.position.z > zf + 1;
    const targetFade = selected === 'entrada' ? 1 : fromStreet ? 0.12 : 1;
    fade += (targetFade - fade) * Math.min(dt * 5, 1);
    facadeMats.forEach(({ m, base: b }) => { m.opacity = b * fade; m.depthWrite = b === 1 && fade > 0.9; });
    ring.scale.setScalar(1 + 0.18 * Math.sin(t * 3));
    ring.material.opacity = 0.55 + 0.4 * Math.sin(t * 3);

    zoneObjs.forEach((o, id) => {
      const targetHl = id === selected ? 1 : id === hovered ? 0.7 : 0;
      o.hl += (targetHl - o.hl) * Math.min(dt * 8, 1);
      if (!o.noLift) {
        const targetLift = id === selected ? 0.22 : id === hovered ? 0.1 : 0;
        o.lift += (targetLift - o.lift) * Math.min(dt * 8, 1);
        o.group.position.y = o.lift;
        o.floors.forEach((f) => (f.material.emissiveIntensity = o.hl * 0.55));
      }
      tmp.copy(o.center).setY(o.pinY + o.lift).project(camera);
      const x = (tmp.x * 0.5 + 0.5) * host.clientWidth;
      const y = (-tmp.y * 0.5 + 0.5) * host.clientHeight;
      o.pin.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      o.pin.classList.toggle('is-active', id === selected);
      o.pin.classList.toggle('is-dim', !!selected && id !== selected);
    });
    renderer.render(scene, camera);
  }
  frame();

  return { select, reset, enter };
};
})();
