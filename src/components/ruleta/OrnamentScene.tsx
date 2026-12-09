// Esfera de árbol de Navidad en 3D (three.js) con los nombres de los invitados que faltan.
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type OrnamentHandle = {
  /** Gira la esfera y resuelve cuando se detiene. */
  spin: (ms?: number) => Promise<void>;
};

const TEX_W = 2048;
const TEX_H = 1024;

/** Pinta la textura (equirectangular) de la esfera: rojo, bandas doradas y los nombres. */
function paintTexture(ctx: CanvasRenderingContext2D, names: string[]) {
  const W = TEX_W, H = TEX_H;
  ctx.clearRect(0, 0, W, H);

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#5E0A12');
  bg.addColorStop(0.3, '#B11F29');
  bg.addColorStop(0.5, '#C9282F');
  bg.addColorStop(0.7, '#B11F29');
  bg.addColorStop(1, '#5E0A12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const gold = (y0: number, y1: number) => {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#8C6420');
    g.addColorStop(0.45, '#FFE39A');
    g.addColorStop(0.55, '#F6C453');
    g.addColorStop(1, '#8C6420');
    return g;
  };

  // Bandas doradas con zigzag, arriba y abajo
  const band = (y: number, dir: 1 | -1) => {
    ctx.fillStyle = gold(y - 14, y + 14);
    ctx.fillRect(0, y - 14, W, 28);
    ctx.fillRect(0, y + dir * 70 - 4, W, 8);
    ctx.beginPath();
    const teeth = 32, step = W / teeth;
    for (let i = 0; i <= teeth; i++) {
      const x = i * step;
      ctx.lineTo(x, y + dir * 14);
      ctx.lineTo(x + step / 2, y + dir * 62);
    }
    ctx.strokeStyle = '#F6C453';
    ctx.lineWidth = 5;
    ctx.stroke();
  };
  band(H * 0.2, 1);
  band(H * 0.8, -1);

  // Puntitos dorados cerca de los polos
  ctx.fillStyle = 'rgba(255, 220, 140, 0.55)';
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 40; i++) {
      const x = (i + (row % 2) * 0.5) * (W / 40);
      ctx.beginPath(); ctx.arc(x, H * 0.07 + row * 38, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, H * 0.93 - row * 38, 5, 0, Math.PI * 2); ctx.fill();
    }
  }

  if (!names.length) return;

  // Nombres en hasta 3 renglones alrededor del ecuador
  const rows = names.length <= 4 ? 1 : names.length <= 8 ? 2 : 3;
  const perRow = Math.ceil(names.length / rows);
  const ys = rows === 1 ? [0.5] : rows === 2 ? [0.42, 0.58] : [0.36, 0.5, 0.64];
  const slot = W / perRow;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  names.forEach((name, i) => {
    const r = Math.floor(i / perRow);
    const c = i % perRow;
    const x = (c + 0.5 + (r % 2) * 0.5) * slot;
    const y = H * ys[r];
    let size = 64;
    ctx.font = `700 ${size}px Rubik, system-ui, sans-serif`;
    const w = ctx.measureText(name).width;
    if (w > slot * 0.84) {
      size = Math.floor(size * (slot * 0.84) / w);
      ctx.font = `700 ${size}px Rubik, system-ui, sans-serif`;
    }
    for (const dx of [0, -W, W]) {
      const px = x + dx;
      if (px < -slot || px > W + slot) continue;
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(70, 6, 12, 0.85)';
      ctx.strokeText(name, px, y);
      ctx.fillStyle = '#FFF4DA';
      ctx.fillText(name, px, y);
      // Estrellita dorada entre nombres
      ctx.fillStyle = '#F6C453';
      ctx.font = `700 34px system-ui`;
      ctx.fillText('✦', px + slot / 2, y);
      ctx.font = `700 ${size}px Rubik, system-ui, sans-serif`;
    }
  });
}

function makeDotSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.7)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function OrnamentScene({ names, onTick, ref }: { names: string[]; onTick?: () => void; ref?: Ref<OrnamentHandle> }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const api = useRef<{ repaint: (n: string[]) => void; spin: (ms: number) => Promise<void> } | null>(null);
  const tickRef = useRef(onTick);
  tickRef.current = onTick;
  const namesRef = useRef(names);
  namesRef.current = names;

  useImperativeHandle(ref, () => ({
    spin: (ms = 5200) => api.current?.spin(ms) ?? Promise.resolve(),
  }), []);

  useEffect(() => {
    const host = hostRef.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.1, 8.4);

    // Luces
    scene.add(new THREE.HemisphereLight(0xfff3e0, 0x0c2618, 0.7));
    const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
    key.position.set(3, 4, 5);
    scene.add(key);
    const rimG = new THREE.PointLight(0x4dffa0, 40, 20);
    rimG.position.set(-4, 1.5, -2);
    scene.add(rimG);
    const rimR = new THREE.PointLight(0xffc36b, 30, 20);
    rimR.position.set(4, -1.5, -2.5);
    scene.add(rimR);

    // Textura con nombres
    const canvas = document.createElement('canvas');
    canvas.width = TEX_W;
    canvas.height = TEX_H;
    const ctx = canvas.getContext('2d')!;
    paintTexture(ctx, namesRef.current);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    // Cuando cargue la fuente Rubik, volver a pintar
    document.fonts?.load('700 64px Rubik').then(() => { paintTexture(ctx, namesRef.current); tex.needsUpdate = true; }).catch(() => {});

    // Esfera colgando de un hilo
    const pivot = new THREE.Group();
    pivot.position.y = 4.2;
    scene.add(pivot);
    const body = new THREE.Group();
    body.position.y = -4.45;
    pivot.add(body);

    const R = 1.55;
    const sphereMat = new THREE.MeshPhysicalMaterial({
      map: tex, roughness: 0.3, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05,
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), sphereMat);
    body.add(sphere);

    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.28 });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.38, 48), goldMat);
    cap.position.y = R + 0.1;
    body.add(cap);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.33 - i * 0.012, 0.024, 12, 48), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = R - 0.05 + i * 0.13;
      body.add(ring);
    }
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 16, 48), goldMat);
    loop.position.y = R + 0.4;
    body.add(loop);
    const stringLen = 4.45 - (R + 0.52);
    const string = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, stringLen, 8),
      new THREE.MeshStandardMaterial({ color: 0xf6c453, metalness: 0.6, roughness: 0.4 }),
    );
    string.position.y = -stringLen / 2;
    pivot.add(string);

    // Nieve
    const dot = makeDotSprite();
    const N = 260;
    const pos = new Float32Array(N * 3);
    const speed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 11;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 7;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 5 - 0.5;
      speed[i] = 0.15 + Math.random() * 0.35;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({
      map: dot, size: 0.09, transparent: true, depthWrite: false, opacity: 0.85,
    }));
    scene.add(snow);

    // Tamaño
    const resize = () => {
      const w = host.clientWidth || 1, h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / h;
      // Si el contenedor es angosto, alejar la cámara para que quepa la esfera
      camera.position.z = w / h < 0.9 ? 8.4 / (w / h / 0.9) : 8.4;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    // Animación
    let rot = 0;
    let spin: { start: number; from: number; delta: number; dur: number; done: () => void } | null = null;
    let pop = -1;
    let lastSlot = 0;
    const SLOT = (Math.PI * 2) / 12;
    const clock = new THREE.Clock();
    let raf = 0;

    const loopFn = () => {
      raf = requestAnimationFrame(loopFn);
      const dt = Math.min(clock.getDelta(), 0.05);
      const now = performance.now();
      const t = clock.elapsedTime;

      let swing = Math.sin(t * 0.9) * 0.03;
      if (spin) {
        const k = Math.min((now - spin.start) / spin.dur, 1);
        const e = 1 - Math.pow(1 - k, 4);
        rot = spin.from + spin.delta * e;
        swing += Math.sin(t * 7) * 0.05 * (1 - k);
        const s = Math.floor(rot / SLOT);
        if (s !== lastSlot) { lastSlot = s; tickRef.current?.(); }
        if (k >= 1) { const d = spin.done; spin = null; pop = 0; d(); }
      } else {
        rot += dt * 0.28;
      }
      body.rotation.y = rot;
      pivot.rotation.z = swing;

      if (pop >= 0) {
        pop += dt;
        const s = 1 + Math.sin(Math.min(pop / 0.45, 1) * Math.PI) * 0.07;
        body.scale.setScalar(s);
        if (pop > 0.45) { pop = -1; body.scale.setScalar(1); }
      }

      for (let i = 0; i < N; i++) {
        pos[i * 3 + 1] -= speed[i] * dt;
        pos[i * 3] += Math.sin(t + i) * 0.002;
        if (pos[i * 3 + 1] < -3.6) pos[i * 3 + 1] = 3.6;
      }
      snowGeo.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
    };
    loopFn();

    api.current = {
      repaint: (n) => { paintTexture(ctx, n); tex.needsUpdate = true; },
      spin: (ms) => new Promise<void>(resolve => {
        if (spin) return resolve();
        const turns = 7 + Math.random() * 3;
        lastSlot = Math.floor(rot / SLOT);
        spin = { start: performance.now(), from: rot, delta: turns * Math.PI * 2, dur: ms, done: resolve };
      }),
    };

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      api.current = null;
      scene.traverse(o => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach(x => x.dispose());
      });
      tex.dispose();
      dot.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => { api.current?.repaint(names); }, [names]);

  return <div ref={hostRef} className="absolute inset-0" />;
}
