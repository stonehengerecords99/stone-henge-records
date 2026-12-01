import { useEffect, useRef } from "react";
import * as THREE from "three";

const RADIUS = 1;
const VINYL = 1;
const HOLE = 0.058;
const LAND = 0.007;
const SCOTLAND = { lat: 56.5, lon: -4.2 };
const START_SCALE = 0.06;
const END_SCALE = 1;
const COIN_FOV = 24;

type Phase = "idle" | "zoom" | "dark" | "reveal" | "hold" | "return";

export function EarthVinyl() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let gone = false;
    let drop = () => {};

    Promise.all([loadImage("/images/earth-land.png"), loadImage("/images/earth-color.jpg")])
      .then(([mask, color]) => {
        if (gone) return;
        drop = mount(host, mask, color);
      })
      .catch(() => {
        if (gone) return;
      });

    return () => {
      gone = true;
      drop();
    };
  }, []);

  return (
    <div
      className="live-earth"
      ref={hostRef}
      role="button"
      tabIndex={0}
      aria-label="Zoom into Scotland"
    />
  );
}

function mount(host: HTMLDivElement, mask: HTMLImageElement, colorImg: HTMLImageElement) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 80);
  camera.position.set(0, 0.05, 4.2);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    premultipliedAlpha: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setClearAlpha(0);
  renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 2), 3));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const maps = earthMaps(mask, colorImg);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  maps.color.anisotropy = maxAniso;
  maps.normal.anisotropy = maxAniso;
  maps.rough.anisotropy = maxAniso;

  const crust = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: maps.color,
    metalness: 0.04,
    roughness: 0.62,
    roughnessMap: maps.rough,
    normalMap: maps.normal,
    normalScale: new THREE.Vector2(0.14, 0.14),
    envMapIntensity: 0.18,
  });
  const grooves = grooveNormal();
  grooves.anisotropy = maxAniso;
  const chrome = new THREE.MeshPhysicalMaterial({
    color: 0xc4c4c4,
    metalness: 1,
    roughness: 0.28,
    normalMap: grooves,
    normalScale: new THREE.Vector2(1.05, 1.05),
    envMapIntensity: 1.2,
  });
  const rim = new THREE.MeshPhysicalMaterial({
    color: 0xa8a8a8,
    metalness: 1,
    roughness: 0.34,
    envMapIntensity: 1.0,
  });

  const restTilt = { x: -0.16, y: 0.12, z: 0.04 };
  const look = { tx: 0, ty: 0, x: 0, y: 0 };
  let spinZ = 0;
  const earth = buildGlobe(maps.sample, crust);
  const disc = buildVinyl(chrome, rim);
  disc.rotation.set(restTilt.x, restTilt.y, restTilt.z);
  disc.visible = false;

  const glowTex = glowMap();
  const glowMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xf4f4f4,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const glow = new THREE.Mesh(new THREE.CircleGeometry(VINYL * 1.7, 64), glowMat);
  glow.position.z = -0.04;
  glow.visible = false;
  const haloMat = glowMat.clone();
  const halo = new THREE.Mesh(new THREE.CircleGeometry(VINYL * 2.3, 64), haloMat);
  halo.position.z = -0.07;
  halo.visible = false;
  const discover = new THREE.PointLight(0xf4f4f4, 0, 5.2);
  disc.add(glow, halo, discover);

  const vinylMats: THREE.MeshPhysicalMaterial[] = [];
  disc.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshPhysicalMaterial) {
      vinylMats.push(obj.material);
    }
  });

  const spin = new THREE.Group();
  spin.add(earth);
  const axis = new THREE.Group();
  axis.quaternion.setFromEuler(
    new THREE.Euler(THREE.MathUtils.degToRad(-10), 0, THREE.MathUtils.degToRad(16), "XYZ"),
  );
  axis.add(spin);
  scene.add(axis, disc);

  const veilMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
  });
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), veilMat);
  veil.position.z = -0.6;
  veil.renderOrder = 10;
  camera.add(veil);
  scene.add(camera);

  const earthHemi = new THREE.HemisphereLight(0xc8d4e4, 0x1a1a22, 0.72);
  const earthKey = new THREE.DirectionalLight(0xfff6ea, 1.15);
  earthKey.position.set(-2.2, 2.4, 2.4);
  const earthFill = new THREE.DirectionalLight(0xdde7f2, 0.55);
  earthFill.position.set(2.6, 1.4, 2.2);
  const coinHemi = new THREE.HemisphereLight(0xd6d6d6, 0x1c1c1c, 0);
  const coinKey = new THREE.DirectionalLight(0xf2f2f2, 0);
  coinKey.position.set(-2.2, 2.4, 2.4);
  const coinFill = new THREE.DirectionalLight(0xe8e8e8, 0);
  coinFill.position.set(2.6, 1.4, 2.2);
  const coinRake = new THREE.DirectionalLight(0xeeeeee, 0);
  coinRake.position.set(-3.2, 0.3, 1.2);
  scene.add(earthHemi, earthKey, earthFill, coinHemi, coinKey, coinFill, coinRake);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = makeAtmosphere(pmrem);
  pmrem.dispose();

  const scotland = latLonDir(SCOTLAND.lat, SCOTLAND.lon);
  const ukTarget = new THREE.Vector3(0, 0, 1).applyQuaternion(axis.quaternion.clone().invert());
  const faceUk = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    Math.atan2(ukTarget.x, ukTarget.z) - Math.atan2(scotland.x, scotland.z),
  );
  const fromSpin = new THREE.Quaternion();

  const act = {
    phase: "idle" as Phase,
    t: 0,
    restZ: 4.2,
    restFov: 28,
    vinylZ: 5.35,
    shift: 0,
  };
  const setRig = (mode: "earth" | "vinyl") => {
    const vinyl = mode === "vinyl";
    earthHemi.intensity = vinyl ? 0 : 0.72;
    earthKey.intensity = vinyl ? 0 : 1.15;
    earthFill.intensity = vinyl ? 0 : 0.55;
    coinHemi.intensity = vinyl ? 0.55 : 0;
    coinKey.intensity = vinyl ? 1.5 : 0;
    coinFill.intensity = vinyl ? 1.05 : 0;
    coinRake.intensity = vinyl ? 0.9 : 0;
  };
  const setVinyl = (scale: number, fade = 1, glowAmt = 0) => {
    const a = Math.min(1, Math.max(0, fade));
    const g = Math.min(1, Math.max(0, glowAmt));
    if (scale <= 0.02 || a <= 0.02) {
      disc.visible = false;
      disc.scale.setScalar(scale);
      glow.visible = false;
      halo.visible = false;
      discover.intensity = 0;
      renderer.toneMappingExposure = 1.18;
      return;
    }
    disc.visible = true;
    disc.scale.setScalar(scale);
    vinylMats.forEach((mat) => {
      mat.opacity = a;
      mat.transparent = a < 0.999;
      mat.depthWrite = a > 0.92;
      mat.envMapIntensity = (mat === rim ? 1 : 1.2) + 0.85 * g;
    });
    glowMat.opacity = 0.95 * g;
    haloMat.opacity = 0.42 * g;
    glow.visible = g > 0.02;
    halo.visible = g > 0.02;
    glow.scale.setScalar(1 + g * 0.28);
    halo.scale.setScalar(1 + g * 0.4);
    discover.intensity = 2.8 * g;
    if (g > 0 || a > 0) {
      coinKey.intensity = 1.5 + 1.15 * g;
      coinFill.intensity = 1.05 + 0.55 * g;
      coinRake.intensity = 0.9 + 0.45 * g;
    }
    renderer.toneMappingExposure = 1.18 + 0.42 * g;
  };
  const frameVinylCam = () => {
    const worldH = 2 * Math.tan(THREE.MathUtils.degToRad(COIN_FOV) * 0.5) * act.vinylZ;
    const worldW = worldH * Math.max(camera.aspect, 0.01);
    const sx = act.shift * 1.15;
    disc.position.set(sx - worldW * 0.18, -worldH * 0.08, 0);
    camera.fov = COIN_FOV;
    camera.position.set(sx, 0, act.vinylZ);
    camera.lookAt(sx, 0, 0);
    camera.updateProjectionMatrix();
  };
  const placeCam = (z: number, fov: number, shiftMix: number, y = 0.05) => {
    const sx = act.shift * shiftMix;
    camera.fov = fov;
    camera.position.set(sx, y, z);
    camera.lookAt(sx, 0, 0);
    camera.updateProjectionMatrix();
  };
  const setVeil = (opacity: number) => {
    const a = Math.min(1, Math.max(0, opacity));
    veilMat.opacity = a;
    veil.visible = a > 0.01;
  };
  const applyLook = (dt: number, amount = 1) => {
    const lag = 1 - Math.exp(-dt * 4.2);
    look.x += (look.tx - look.x) * lag;
    look.y += (look.ty - look.y) * lag;
    disc.rotation.x = restTilt.x + look.y * 0.36 * amount;
    disc.rotation.y = restTilt.y + look.x * 0.42 * amount;
    disc.rotation.z = spinZ + restTilt.z + look.x * -0.08 * amount;
  };
  const onPointer = (event: PointerEvent) => {
    const rect = host.getBoundingClientRect();
    let cx = rect.left + rect.width * 0.5;
    let cy = rect.top + rect.height * 0.5;
    if (disc.visible) {
      disc.updateMatrixWorld(true);
      const ndc = new THREE.Vector3().setFromMatrixPosition(disc.matrixWorld).project(camera);
      cx = rect.left + (ndc.x * 0.5 + 0.5) * rect.width;
      cy = rect.top + (-ndc.y * 0.5 + 0.5) * rect.height;
    }
    look.tx = THREE.MathUtils.clamp((event.clientX - cx) / Math.max(180, window.innerWidth * 0.42), -1, 1);
    look.ty = THREE.MathUtils.clamp((event.clientY - cy) / Math.max(180, window.innerHeight * 0.42), -1, 1);
  };
  setRig("earth");
  setVinyl(0);
  setVeil(0);

  const start = () => {
    if (act.phase === "idle") {
      fromSpin.copy(spin.quaternion);
      act.phase = "zoom";
      act.t = 0;
    } else if (act.phase === "hold") {
      act.phase = "return";
      act.t = 0;
    }
  };
  const onClick = () => start();
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      start();
    }
  };
  window.addEventListener("pointermove", onPointer, { passive: true });
  host.addEventListener("click", onClick);
  host.addEventListener("keydown", onKey);

  const size = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    camera.aspect = width / height;
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 2), 3));
    renderer.setSize(width, height, true);
    camera.fov = act.restFov;
    camera.updateProjectionMatrix();
    const globePx = Math.min(height * 0.78, width * 0.48, 620);
    act.restZ = (height * (RADIUS + LAND)) / (Math.tan(THREE.MathUtils.degToRad(act.restFov) * 0.5) * Math.max(globePx, 1));
    const vinylPx = Math.min(window.innerHeight * 0.64, 680);
    camera.fov = COIN_FOV;
    camera.updateProjectionMatrix();
    act.vinylZ = (height * VINYL) / (Math.tan(THREE.MathUtils.degToRad(COIN_FOV) * 0.5) * Math.max(vinylPx, 1));
    const worldH = 2 * Math.tan(THREE.MathUtils.degToRad(act.restFov) * 0.5) * act.restZ;
    const worldW = worldH * Math.max(camera.aspect, 0.01);
    const ndcX = THREE.MathUtils.clamp((Math.min(width * 0.32, 360) - width * 0.5) / (width * 0.5), -0.55, 0);
    act.shift = -ndcX * worldW * 0.5;
    if (act.phase === "idle") {
      placeCam(act.restZ, act.restFov, 1);
    } else if (act.phase === "reveal" || act.phase === "hold") {
      frameVinylCam();
    }
  };
  size();
  const resize = new ResizeObserver(size);
  resize.observe(host);

  let visible = true;
  const vis = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  }, { threshold: 0 });
  vis.observe(host);

  let frame = 0;
  let last = performance.now();
  const tick = () => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    act.t += dt;

    if (act.phase === "idle") {
      spin.rotateY(-dt * 0.045);
      earth.visible = true;
      setRig("earth");
      setVeil(0);
      placeCam(act.restZ, act.restFov, 1);
      setVinyl(0);
    } else if (act.phase === "zoom") {
      const u = Math.min(1, act.t / 3.2);
      const e = smooth(u);
      spin.quaternion.slerpQuaternions(fromSpin, faceUk, e);
      placeCam(
        act.restZ + (1.12 - act.restZ) * e,
        act.restFov + (18 - act.restFov) * e,
        1 - e,
        0.05 + (0.02 - 0.05) * e,
      );
      setVeil(Math.max(0, (e - 0.72) / 0.28));
      if (u >= 1) {
        act.phase = "dark";
        act.t = 0;
      }
    } else if (act.phase === "dark") {
      const u = Math.min(1, act.t / 0.45);
      const e = smooth(u);
      spin.quaternion.copy(faceUk);
      placeCam(1.12 + (0.72 - 1.12) * e, 18, 0, 0.02);
      setVeil(1);
      if (u > 0.35) earth.visible = false;
      if (u >= 1) {
        setVeil(0);
        setRig("vinyl");
        frameVinylCam();
        act.phase = "reveal";
        act.t = 0;
      }
    } else if (act.phase === "reveal") {
      const u = Math.min(1, act.t / 3.8);
      const grow = u * u;
      earth.visible = false;
      setRig("vinyl");
      setVeil(0);
      frameVinylCam();
      const fade = smooth(Math.min(1, u / 0.38));
      const glowAmt = smooth(Math.min(1, u / 0.2)) * (1 - smooth(Math.max(0, (u - 0.42) / 0.58)));
      setVinyl(START_SCALE + (END_SCALE - START_SCALE) * grow, fade, glowAmt);
      spinZ = grow * 0.12;
      applyLook(dt, grow);
      if (u >= 1) {
        act.phase = "hold";
        act.t = 0;
      }
    } else if (act.phase === "hold") {
      earth.visible = false;
      setRig("vinyl");
      setVeil(0);
      frameVinylCam();
      setVinyl(END_SCALE, 1, 0);
      spinZ += dt * 0.12;
      applyLook(dt);
    } else {
      const u = Math.min(1, act.t / 4.6);
      const shrink = Math.min(1, u / 0.2);
      look.tx = 0;
      look.ty = 0;
      setVinyl(END_SCALE + (START_SCALE - END_SCALE) * shrink, 1 - shrink, 0);
      applyLook(dt, 1 - shrink);
      spin.quaternion.copy(faceUk);
      if (u < 0.2) {
        frameVinylCam();
        setVeil(Math.max(0, (shrink - 0.5) / 0.5));
      } else if (u < 0.3) {
        const d = smooth((u - 0.2) / 0.1);
        setVinyl(0);
        setVeil(1);
        earth.visible = d > 0.3;
        setRig("earth");
        placeCam(0.72 + (1.12 - 0.72) * d, 18, 0, 0.02);
      } else {
        const back = smooth((u - 0.3) / 0.7);
        setVinyl(0);
        setVeil(Math.max(0, 1 - back / 0.28));
        earth.visible = true;
        setRig("earth");
        placeCam(
          1.12 + (act.restZ - 1.12) * back,
          18 + (act.restFov - 18) * back,
          back,
          0.02 + (0.05 - 0.02) * back,
        );
      }
      if (u >= 1) {
        earth.visible = true;
        setRig("earth");
        setVinyl(0);
        setVeil(0);
        look.x = 0;
        look.y = 0;
        look.tx = 0;
        look.ty = 0;
        spinZ = 0;
        disc.rotation.set(restTilt.x, restTilt.y, restTilt.z);
        placeCam(act.restZ, act.restFov, 1);
        act.phase = "idle";
      }
    }

    if (visible) renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  return () => {
    host.removeEventListener("click", onClick);
    host.removeEventListener("keydown", onKey);
    window.removeEventListener("pointermove", onPointer);
    cancelAnimationFrame(frame);
    resize.disconnect();
    vis.disconnect();
    earth.geometry.dispose();
    disc.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (obj.material !== chrome && obj.material !== rim && obj.material instanceof THREE.Material) {
          obj.material.dispose();
        }
      }
    });
    glowTex.dispose();
    veil.geometry.dispose();
    crust.dispose();
    chrome.dispose();
    rim.dispose();
    veilMat.dispose();
    maps.color.dispose();
    maps.normal.dispose();
    maps.rough.dispose();
    (chrome.normalMap as THREE.Texture | null)?.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}

function latLonDir(lat: number, lon: number) {
  const u = (lon + 180) / 360;
  const v = (90 - lat) / 180;
  const phi = u * Math.PI * 2;
  const theta = v * Math.PI;
  return new THREE.Vector3(
    -Math.cos(phi) * Math.sin(theta),
    Math.cos(theta),
    Math.sin(phi) * Math.sin(theta),
  ).normalize();
}

function buildGlobe(sample: (u: number, v: number) => number, crust: THREE.Material) {
  const geo = new THREE.SphereGeometry(RADIUS, 128, 64);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    const u = uv.getX(i);
    const canvasV = 1 - uv.getY(i);
    const land = sample(u, canvasV);
    p.fromBufferAttribute(pos, i).setLength(RADIUS + land * LAND);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, crust);
}

function buildVinyl(chrome: THREE.MeshPhysicalMaterial, rim: THREE.MeshPhysicalMaterial) {
  const half = 0.055;
  const group = new THREE.Group();
  const front = new THREE.Mesh(vinylFace(), chrome);
  front.position.z = half;
  const back = new THREE.Mesh(vinylFace(), chrome);
  back.position.z = -half;
  back.rotation.y = Math.PI;
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(VINYL, VINYL, half * 2, 192, 1, true), rim);
  edge.rotation.x = Math.PI / 2;
  const boreMat = chrome.clone();
  boreMat.normalMap = null;
  boreMat.side = THREE.DoubleSide;
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(HOLE, HOLE, half * 2, 96, 1, true), boreMat);
  bore.rotation.x = Math.PI / 2;
  group.add(front, back, edge, bore);
  return group;
}

function vinylFace() {
  const geo = new THREE.RingGeometry(HOLE, VINYL, 256, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y);
    uv.setXY(i, x * 0.5 + 0.5, y * 0.5 + 0.5);
    const t = (r - HOLE) / Math.max(VINYL - HOLE, 1e-4);
    pos.setZ(i, (1 - r * r) * 0.05 * Math.min(1, t * 4));
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function earthMaps(mask: HTMLImageElement, colorImg: HTMLImageElement) {
  const w = 2048;
  const h = 1024;
  const height = document.createElement("canvas");
  height.width = w;
  height.height = h;
  const color = document.createElement("canvas");
  color.width = w;
  color.height = h;
  const rough = document.createElement("canvas");
  rough.width = w;
  rough.height = h;
  const htx = height.getContext("2d");
  const ctx = color.getContext("2d");
  const rtx = rough.getContext("2d");
  if (!htx || !ctx || !rtx) {
    const empty = new THREE.CanvasTexture(height);
    return { color: empty, normal: empty, rough: empty, sample: () => 0 };
  }

  htx.drawImage(mask, 0, 0, w, h);
  ctx.filter = "brightness(1.28) saturate(1.18)";
  ctx.drawImage(colorImg, 0, 0, w, h);
  ctx.filter = "none";
  const src = htx.getImageData(0, 0, w, h);
  const rg = rtx.createImageData(w, h);
  const s = src.data;
  for (let i = 0; i < s.length; i += 4) {
    const ocean = s[i] < 40;
    const v = ocean ? 55 : 140;
    rg.data[i] = v;
    rg.data[i + 1] = v;
    rg.data[i + 2] = v;
    rg.data[i + 3] = 255;
  }
  rtx.putImageData(rg, 0, 0);

  const nrm = heightToNormal(src, w, h, 1.1);
  htx.putImageData(nrm, 0, 0);

  const colorMap = new THREE.CanvasTexture(color);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  const normal = new THREE.CanvasTexture(height);
  normal.colorSpace = THREE.NoColorSpace;
  normal.wrapS = THREE.RepeatWrapping;
  const roughMap = new THREE.CanvasTexture(rough);
  roughMap.colorSpace = THREE.NoColorSpace;
  roughMap.wrapS = THREE.RepeatWrapping;

  const sample = (u: number, v: number) => {
    const x = ((((u % 1) + 1) % 1) * (w - 1));
    const y = THREE.MathUtils.clamp(v, 0, 1) * (h - 1);
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = Math.min(w - 1, x0 + 1);
    const y1 = Math.min(h - 1, y0 + 1);
    const tx = x - x0;
    const ty = y - y0;
    const a = s[(y0 * w + x0) * 4];
    const b = s[(y0 * w + x1) * 4];
    const c = s[(y1 * w + x0) * 4];
    const d = s[(y1 * w + x1) * 4];
    const mix = a * (1 - tx) * (1 - ty) + b * tx * (1 - ty) + c * (1 - tx) * ty + d * tx * ty;
    return Math.max(0, (mix - 18) / 237);
  };

  return { color: colorMap, normal, rough: roughMap, sample };
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(src));
    img.src = src;
  });
}

function smooth(u: number) {
  const t = Math.min(1, Math.max(0, u));
  return t * t * (3 - 2 * t);
}

function heightToNormal(src: ImageData, w: number, h: number, str: number) {
  const nrm = new ImageData(w, h);
  const s = src.data;
  const o = nrm.data;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      const xl = s[(y * w + ((x + w - 1) % w)) * 4];
      const xr = s[(y * w + ((x + 1) % w)) * 4];
      const yd = s[(Math.max(0, y - 1) * w + x) * 4];
      const yu = s[(Math.min(h - 1, y + 1) * w + x) * 4];
      const dx = (xl - xr) * str;
      const dy = (yd - yu) * str;
      const inv = 127.5 / Math.hypot(dx, dy, 255);
      o[i] = dx * inv + 128;
      o[i + 1] = dy * inv + 128;
      o[i + 2] = 255 * inv + 128;
      o[i + 3] = 255;
    }
  }
  return nrm;
}

function grooveNormal() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const img = ctx.createImageData(size, size);
  const o = img.data;
  const mid = size * 0.5;
  const rings = 34;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      const dx = (x - mid) / mid;
      const dy = (y - mid) / mid;
      const r = Math.hypot(dx, dy);
      let nx = 0;
      let ny = 0;
      let nz = 1;
      if (r > 0.33 && r < 0.985) {
        const u = (r - 0.33) / 0.655;
        const t = u * rings - Math.floor(u * rings);
        const dh = t < 0.42 ? 2.4 : -1.5;
        nx = (dx / r) * dh;
        ny = (dy / r) * dh;
        const len = Math.hypot(nx, ny, 3.2);
        nx /= len;
        ny /= len;
        nz = 3.2 / len;
      }
      o[i] = nx * 127.5 + 128;
      o[i + 1] = ny * 127.5 + 128;
      o[i + 2] = nz * 127.5 + 128;
      o[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.NoColorSpace;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  return map;
}

function glowMap() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const grad = ctx.createRadialGradient(256, 256, 8, 256, 256, 250);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  grad.addColorStop(0.18, "rgba(236, 236, 236, 0.5)");
  grad.addColorStop(0.45, "rgba(210, 210, 210, 0.14)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function makeAtmosphere(pmrem: THREE.PMREMGenerator) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, "#6e6e6e");
  sky.addColorStop(0.42, "#2a2a2a");
  sky.addColorStop(0.58, "#323232");
  sky.addColorStop(1, "#141414");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);
  const glow = ctx.createRadialGradient(150, 42, 8, 150, 42, 160);
  glow.addColorStop(0, "rgba(220, 220, 220, 0.28)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const env = pmrem.fromEquirectangular(tex).texture;
  tex.dispose();
  return env;
}
