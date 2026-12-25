import { useEffect, useRef } from "react";
import * as THREE from "three";

const TEXTURE_URL =
  "https://base44.app/api/apps/6b2dafa22609efae29119015/files/mp/public/6b2dafa22609efae29119015/00cdbd0658b35cb039d280ebc18fa752_earth-blue-marble.jpg";

const MODE_EMOJI = { truck: "🚚", ship: "🚢", plane: "✈️", rail: "🚂" };

function toVector(lat, lng, radius = 1) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function emojiTexture(emoji) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.font = "84px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, 64, 72);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default function GlobeScene({ route }) {
  const hostRef = useRef(null);
  const applyRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 3.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    host.appendChild(canvas);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const light = new THREE.DirectionalLight(0xfff4dd, 1.5);
    light.position.set(2.6, 1.6, 3);
    scene.add(light);

    const globe = new THREE.Group();
    scene.add(globe);

    const material = new THREE.MeshPhongMaterial({ color: 0x16301f, shininess: 14 });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), material);
    globe.add(sphere);

    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(1.04, 48, 48),
      new THREE.MeshBasicMaterial({
        color: 0x39ffb0,
        transparent: true,
        opacity: 0.07,
        side: THREE.BackSide,
      })
    );
    globe.add(halo);

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(TEXTURE_URL, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      material.map = texture;
      material.color.set(0xffffff);
      material.needsUpdate = true;
    });

    const routeGroup = new THREE.Group();
    globe.add(routeGroup);

    const modeMaps = {};
    Object.entries(MODE_EMOJI).forEach(([mode, emoji]) => {
      modeMaps[mode] = emojiTexture(emoji);
    });

    const cargo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: modeMaps.truck, transparent: true, depthWrite: false })
    );
    cargo.scale.set(0.14, 0.14, 1);
    cargo.visible = false;
    globe.add(cargo);

    let targetQuat = null;
    let curve = null;
    let progress = 0;
    let legModes = ["truck"];
    let shownMode = "";

    const clearRoute = () => {
      while (routeGroup.children.length) {
        const child = routeGroup.children.pop();
        routeGroup.remove(child);
        child.geometry?.dispose();
        child.material?.dispose();
      }
    };

    const addMarker = (position, color) => {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 16, 16),
        new THREE.MeshBasicMaterial({ color })
      );
      dot.position.copy(position).multiplyScalar(1.004);
      routeGroup.add(dot);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.026, 0.04, 28),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        })
      );
      ring.position.copy(dot.position);
      ring.lookAt(dot.position.clone().multiplyScalar(2));
      routeGroup.add(ring);
    };

    const applyRoute = (nextRoute) => {
      clearRoute();
      if (!nextRoute?.origin || !nextRoute?.destination) {
        targetQuat = null;
        curve = null;
        cargo.visible = false;
        return;
      }

      const a = toVector(nextRoute.origin.lat, nextRoute.origin.lng);
      const b = toVector(nextRoute.destination.lat, nextRoute.destination.lng);

      addMarker(a, 0x5cffc0);
      addMarker(b, 0xffc46b);

      const steps = 100;
      const lift = 0.18 + Math.min(a.angleTo(b) / Math.PI, 1) * 0.34;
      const points = [];
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const point = a.clone().lerp(b, t).normalize();
        point.multiplyScalar(1 + lift * Math.sin(Math.PI * t));
        points.push(point);
      }
      curve = new THREE.CatmullRomCurve3(points);

      const glow = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 140, 0.013, 8, false),
        new THREE.MeshBasicMaterial({ color: 0x39ffb0, transparent: true, opacity: 0.16 })
      );
      routeGroup.add(glow);

      const line = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 140, 0.0045, 8, false),
        new THREE.MeshBasicMaterial({ color: 0x9bffd6, transparent: true, opacity: 0.95 })
      );
      routeGroup.add(line);

      const midpoint = a.clone().lerp(b, 0.5).normalize();
      targetQuat = new THREE.Quaternion().setFromUnitVectors(
        midpoint,
        new THREE.Vector3(0, 0, 1)
      );

      legModes = nextRoute.legs?.length
        ? nextRoute.legs.map((leg) => leg.mode ?? "truck")
        : ["truck"];
      shownMode = "";
      progress = 0;
      cargo.visible = true;
      cargo.position.copy(curve.getPointAt(0));
    };

    applyRef.current = applyRoute;

    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (targetQuat) {
        globe.quaternion.slerp(targetQuat, 1 - Math.pow(0.0015, dt));
      } else {
        globe.rotateY(dt * 0.1);
      }

      const targetZ = targetQuat ? (camera.aspect < 1.2 ? 2.95 : 2.5) : 3.2;
      camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 2.4);
      camera.lookAt(0, 0, 0);

      if (curve) {
        progress = (progress + dt * 0.07) % 1;
        cargo.position.copy(curve.getPointAt(progress));
        const mode = legModes[Math.min(legModes.length - 1, Math.floor(progress * legModes.length))];
        if (mode && mode !== shownMode && modeMaps[mode]) {
          cargo.material.map = modeMaps[mode];
          cargo.material.needsUpdate = true;
          shownMode = mode;
        }
      }

      renderer.render(scene, camera);
    };

    const resize = () => {
      const width = host.clientWidth || 1;
      const height = host.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    animate();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      clearRoute();
      sphere.geometry.dispose();
      material.map?.dispose();
      material.dispose();
      halo.geometry.dispose();
      halo.material.dispose();
      cargo.material.dispose();
      Object.values(modeMaps).forEach((texture) => texture.dispose());
      renderer.dispose();
      if (canvas.parentNode === host) host.removeChild(canvas);
      applyRef.current = null;
    };
  }, []);

  useEffect(() => {
    applyRef.current?.(route);
  }, [route]);

  return <div ref={hostRef} className="h-full w-full" />;
}