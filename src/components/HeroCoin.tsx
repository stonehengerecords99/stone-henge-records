import { useEffect, useRef } from "react";
import * as THREE from "three";
import { playCoinToss, warmCoinToss } from "../coinSound";

export function HeroCoin() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    warmCoinToss();

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
    camera.position.set(0, 0, 5.35);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      premultipliedAlpha: false,
      powerPreference: "high-performance",
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 2), 3));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const loader = new THREE.TextureLoader();
    const started = performance.now();
    let pendingMaps = 2;
    let revealed = false;
    let revealTimer = 0;
    let failSafe = 0;

    const finishReveal = (event?: TransitionEvent) => {
      if (event && event.propertyName !== "filter") return;
      host.classList.remove("is-rising", "is-sharp");
      host.removeEventListener("transitionend", finishReveal);
    };

    const reveal = () => {
      if (revealed) return;
      revealed = true;
      window.clearTimeout(failSafe);
      const wait = Math.max(0, 2200 - (performance.now() - started));
      revealTimer = window.setTimeout(() => {
        host.classList.add("is-sharp");
        host.addEventListener("transitionend", finishReveal);
      }, wait);
    };

    failSafe = window.setTimeout(reveal, 4200);

    const noteMap = () => {
      pendingMaps -= 1;
      if (pendingMaps <= 0) reveal();
    };

    const loadNormal = (url: string) => {
      const map = loader.load(url, noteMap, undefined, noteMap);
      map.colorSpace = THREE.NoColorSpace;
      map.anisotropy = renderer.capabilities.getMaxAnisotropy();
      map.generateMipmaps = true;
      map.minFilter = THREE.LinearMipmapLinearFilter;
      map.magFilter = THREE.LinearFilter;
      return map;
    };
    const normalMap = loadNormal("/images/coin-normal.png?v=22");
    const backMap = loadNormal("/images/coin-back-normal.png?v=1");

    const face = new THREE.MeshPhysicalMaterial({
      color: 0xc4c4c4,
      metalness: 1,
      roughness: 0.28,
      normalMap,
      normalScale: new THREE.Vector2(1.05, 1.05),
      envMapIntensity: 1.2,
    });
    const reverse = face.clone();
    reverse.normalMap = backMap;
    reverse.normalScale = new THREE.Vector2(1.05, 1.05);

    const rim = new THREE.MeshPhysicalMaterial({
      color: 0xa8a8a8,
      metalness: 1,
      roughness: 0.34,
      envMapIntensity: 1.0,
    });

    const half = 0.055;
    const front = new THREE.Mesh(circleFace(), face);
    front.position.z = half;
    const back = new THREE.Mesh(circleFace(), reverse);
    back.position.z = -half;
    back.rotation.y = Math.PI;
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, half * 2, 192, 1, true), rim);
    edge.rotation.x = Math.PI / 2;

    const coin = new THREE.Group();
    coin.add(front, back, edge);

    const wobble = new THREE.Group();
    wobble.add(coin);

    const spin = new THREE.Group();
    spin.add(wobble);

    const tilt = new THREE.Group();
    tilt.rotation.set(-0.16, 0.12, 0.04);
    tilt.add(spin);

    const smear = new THREE.Group();
    const trails = [0.16, 0.3, 0.44].map((opacity) => {
      const ghost = coin.clone(true);
      ghost.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material instanceof THREE.Material) {
          const mat = obj.material.clone();
          mat.transparent = true;
          mat.depthWrite = false;
          mat.opacity = opacity;
          if ("envMapIntensity" in mat) {
            mat.envMapIntensity = 0.7;
          }
          obj.material = mat;
        }
      });
      ghost.visible = false;
      smear.add(ghost);
      return ghost;
    });

    const flight = new THREE.Group();
    flight.add(tilt, smear);
    scene.add(flight);

    const frameCoin = () => {
      tilt.position.set(0, 0, 0);
      tilt.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(tilt);
      const corner = new THREE.Vector3();
      const ndc = new THREE.Vector3();
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const x of [box.min.x, box.max.x]) {
        for (const y of [box.min.y, box.max.y]) {
          for (const z of [box.min.z, box.max.z]) {
            ndc.copy(corner.set(x, y, z)).project(camera);
            minX = Math.min(minX, ndc.x);
            maxX = Math.max(maxX, ndc.x);
            minY = Math.min(minY, ndc.y);
            maxY = Math.max(maxY, ndc.y);
          }
        }
      }
      const dist = camera.position.length();
      const worldH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5) * dist;
      const worldW = worldH * camera.aspect;
      tilt.position.x -= ((minX + maxX) * 0.5 * worldW) / 2;
      tilt.position.y -= ((minY + maxY) * 0.5 * worldH) / 2;
    };

    scene.add(new THREE.HemisphereLight(0xd6d6d6, 0x1c1c1c, 0.55));
    const key = new THREE.DirectionalLight(0xf2f2f2, 1.5);
    key.position.set(-2.2, 2.4, 2.4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xe8e8e8, 1.05);
    fill.position.set(2.6, 1.4, 2.2);
    scene.add(fill);
    const rake = new THREE.DirectionalLight(0xeeeeee, 0.9);
    rake.position.set(-3.2, 0.3, 1.2);
    scene.add(rake);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = makeAtmosphere(pmrem);
    pmrem.dispose();

    const restTilt = { x: -0.16, y: 0.12, z: 0.04 };
    const look = { tx: 0, ty: 0, x: 0, y: 0 };
    const toss = {
      phase: "idle" as "idle" | "toss" | "settle" | "hold" | "return",
      t: 0,
      fromSpin: 0,
      toSpin: 0,
      fromTilt: { x: restTilt.x, y: restTilt.y, z: restTilt.z },
      toTilt: { x: 0, y: 0, z: 0 },
      fromOff: { x: 0, y: 0 },
      toOff: { x: 0, y: 0 },
      restOff: { x: 0, y: 0 },
      fromTwist: 0,
      landTwist: 0,
      settlePhase: 0,
    };

    const size = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      const pixelRatio = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, true);
      if (toss.phase === "idle") {
        frameCoin();
      }
    };
    size();
    const observer = new ResizeObserver(size);
    observer.observe(host);

    const pose = (
      spinY: number,
      scale: number,
      depth: number,
      tiltFrom: { x: number; y: number; z: number },
      tiltTo: { x: number; y: number; z: number },
      offFrom: { x: number; y: number },
      offTo: { x: number; y: number },
      e: number,
    ) => {
      const mix = (a: number, b: number) => a + (b - a) * e;
      spin.rotation.y = spinY;
      flight.scale.setScalar(scale);
      flight.position.z = depth;
      tilt.rotation.set(mix(tiltFrom.x, tiltTo.x), mix(tiltFrom.y, tiltTo.y), mix(tiltFrom.z, tiltTo.z));
      tilt.position.x = mix(offFrom.x, offTo.x);
      tilt.position.y = mix(offFrom.y, offTo.y);
    };

    const startToss = () => {
      if (toss.phase === "toss" || toss.phase === "settle" || toss.phase === "return") {
        return;
      }
      if (toss.phase === "idle") {
        toss.restOff = { x: tilt.position.x, y: tilt.position.y };
      }
      const face = Math.random() < 0.5 ? 0 : 1;
      toss.fromSpin = spin.rotation.y;
      toss.toSpin = spinToFace(spin.rotation.y, face, 4 + Math.floor(Math.random() * 2));
      toss.fromTilt = { x: tilt.rotation.x, y: tilt.rotation.y, z: tilt.rotation.z };
      toss.toTilt = { x: 0, y: 0, z: 0 };
      toss.fromOff = { x: tilt.position.x, y: tilt.position.y };
      toss.toOff = { x: 0, y: 0 };
      toss.fromTwist = coin.rotation.z;
      toss.landTwist =
        (Math.random() < 0.5 ? -1 : 1) * (0.1 + Math.random() * 0.2);
      toss.settlePhase = Math.random() * Math.PI * 2;
      wobble.rotation.set(0, 0, 0);
      toss.phase = "toss";
      toss.t = 0;
      playCoinToss();
    };

    const onPointer = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      look.tx = THREE.MathUtils.clamp((event.clientX - cx) / Math.max(180, window.innerWidth * 0.42), -1, 1);
      look.ty = THREE.MathUtils.clamp((event.clientY - cy) / Math.max(180, window.innerHeight * 0.42), -1, 1);
    };
    const onClick = () => startToss();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        startToss();
      }
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    host.addEventListener("click", onClick);
    host.addEventListener("keydown", onKey);

    let frame = 0;
    let last = performance.now();
    let prevSpin = spin.rotation.y;
    let spinVel = 0;
    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (toss.phase === "idle") {
        const lag = 1 - Math.exp(-dt * 4.2);
        look.x += (look.tx - look.x) * lag;
        look.y += (look.ty - look.y) * lag;
        tilt.rotation.set(
          restTilt.x + look.y * 0.36,
          restTilt.y + look.x * 0.42,
          restTilt.z + look.x * -0.08,
        );
        spin.rotation.y = 0;
        coin.rotation.z = 0;
      } else if (toss.phase === "toss") {
        toss.t += dt;
        const u = Math.min(1, toss.t / 1.75);
        const spinE = 1 - (1 - u) ** 4;
        const flatE = 1 - (1 - u) ** 5;
        const away = Math.sin(u * Math.PI);
        pose(
          toss.fromSpin + (toss.toSpin - toss.fromSpin) * spinE,
          1 - away * 0.78,
          -away * 4.6,
          toss.fromTilt,
          toss.toTilt,
          toss.fromOff,
          toss.toOff,
          flatE,
        );
        const twistE = 1 - (1 - u) ** 4;
        const mix = toss.fromTwist + (toss.landTwist - toss.fromTwist) * twistE;
        coin.rotation.z = mix + Math.sin(u * Math.PI) * 0.55;
        if (u > 0.82) {
          const intro = (u - 0.82) / 0.18;
          const lean = 0.4 * intro;
          wobble.rotation.set(
            Math.cos(toss.settlePhase) * lean,
            Math.sin(toss.settlePhase) * lean,
            0,
          );
        }
        if (u >= 1) {
          coin.rotation.z = toss.landTwist;
          toss.phase = "settle";
          toss.t = 0;
        }
      } else if (toss.phase === "settle") {
        toss.t += dt;
        const u = Math.min(1, toss.t / 1.45);
        const lean = 0.4 * (1 - u) ** 1.12;
        toss.settlePhase += (6.5 + u * u * 20) * dt;
        wobble.rotation.set(
          Math.cos(toss.settlePhase) * lean,
          Math.sin(toss.settlePhase) * lean,
          0,
        );
        coin.rotation.z = toss.landTwist;
        if (u >= 1) {
          wobble.rotation.set(0, 0, 0);
          toss.phase = "hold";
          toss.t = 0;
        }
      } else if (toss.phase === "hold") {
        toss.t += dt;
        coin.rotation.z = toss.landTwist;
        if (toss.t >= 1.8) {
          toss.fromTwist = coin.rotation.z;
          const wrapped = wrapSpin(spin.rotation.y);
          spin.rotation.y = wrapped;
          prevSpin = wrapped;
          spinVel = 0;
          toss.fromSpin = wrapped;
          toss.toSpin = spinToFront(wrapped);
          toss.fromTilt = { x: tilt.rotation.x, y: tilt.rotation.y, z: tilt.rotation.z };
          toss.toTilt = { ...restTilt };
          toss.fromOff = { x: tilt.position.x, y: tilt.position.y };
          toss.toOff = { ...toss.restOff };
          look.x = 0;
          look.y = 0;
          toss.phase = "return";
          toss.t = 0;
        }
      } else {
        toss.t += dt;
        const u = Math.min(1, toss.t / 1.7);
        const e = u * u * (3 - 2 * u);
        pose(
          toss.fromSpin + (toss.toSpin - toss.fromSpin) * e,
          1,
          0,
          toss.fromTilt,
          toss.toTilt,
          toss.fromOff,
          toss.toOff,
          e,
        );
        coin.rotation.z = toss.fromTwist * (1 - e);
        wobble.rotation.set(0, 0, 0);
        if (u >= 1) {
          coin.rotation.z = 0;
          spin.rotation.y = 0;
          prevSpin = 0;
          spinVel = 0;
          toss.phase = "idle";
        }
      }

      const tossing = toss.phase === "toss";
      const deltaY = spin.rotation.y - prevSpin;
      prevSpin = spin.rotation.y;
      const rawVel = Math.abs(deltaY) / Math.max(dt, 1e-4);
      spinVel += (rawVel - spinVel) * 0.28;
      const blur = tossing ? THREE.MathUtils.clamp((spinVel - 1.4) / 20, 0, 1) : 0;
      smear.position.copy(tilt.position);
      smear.rotation.copy(tilt.rotation);
      trails.forEach((ghost, i) => {
        const strength = blur * (1 - i * 0.28);
        ghost.visible = tossing && strength > 0.04;
        ghost.rotation.y = spin.rotation.y - Math.sign(deltaY || 1) * (0.1 + i * 0.14) * blur;
        ghost.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.Material) {
            obj.material.opacity = 0.2 * strength;
          }
        });
      });

      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(failSafe);
      host.removeEventListener("transitionend", finishReveal);
      host.removeEventListener("click", onClick);
      host.removeEventListener("keydown", onKey);
      window.removeEventListener("pointermove", onPointer);
      cancelAnimationFrame(frame);
      observer.disconnect();
      front.geometry.dispose();
      back.geometry.dispose();
      edge.geometry.dispose();
      face.dispose();
      reverse.dispose();
      rim.dispose();
      trails.forEach((ghost) => {
        ghost.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.Material) {
            obj.material.dispose();
          }
        });
      });
      normalMap.dispose();
      backMap.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      className="hero-coin is-rising"
      ref={hostRef}
      role="button"
      tabIndex={0}
      aria-label="Toss the coin"
    />
  );
}

function wrapSpin(current: number) {
  const tau = Math.PI * 2;
  return ((current % tau) + tau) % tau;
}

function spinToFront(current: number) {
  const rem = wrapSpin(current);
  return rem > Math.PI ? current + (Math.PI * 2 - rem) : current - rem;
}

function spinToFace(current: number, face: number, turns: number) {
  const tau = Math.PI * 2;
  const aligned = face * Math.PI;
  const dest = current + turns * tau;
  const rem = ((dest % tau) + tau) % tau;
  return dest + (aligned - rem);
}

function circleFace(flipX = false) {
  const geo = new THREE.CircleGeometry(1, 256);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    const u = pos.getX(i) * 0.5 + 0.5;
    uv.setXY(i, flipX ? 1 - u : u, pos.getY(i) * 0.5 + 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

function makeAtmosphere(pmrem: THREE.PMREMGenerator) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }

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
