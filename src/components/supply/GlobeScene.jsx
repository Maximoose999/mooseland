import { useEffect, useRef } from "react";
import * as THREE from "three";

const TEXTURE_URL =
  "https://base44.app/api/apps/6b2dafa22609efae29119015/files/mp/public/6b2dafa22609efae29119015/00cdbd0658b35cb039d280ebc18fa752_earth-blue-marble.jpg";

const MODE_EMOJI = { truck: "🚚", ship: "🚢", plane: "✈️", rail: "🚂" };

const IDLE_SPIN = 0.3;
const TWEEN_SECONDS = 3;
const TWO_PI = Math.PI * 2;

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

const isCoord = (point) =>
  Number.isFinite(Number(point?.lat)) && Number.isFinite(Number(point?.lng));

const easeInOut = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// The yaw and pitch that turn a point on the globe to face the camera.
function anglesFor(vector) {
  const radius = Math.hypot(vector.y, vector.z);
  return { pitch: Math.atan2(vector.y, vector.z), yaw: Math.atan2(-vector.x, radius) };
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
    canvas.style.touchAction = "none";
    canvas.style.cursor = "grab";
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

    let yaw = 0.7;
    let pitch = 0.14;
    let spinning = true;
    let tween = null;
    let dragging = false;
    let pointerId = null;
    let lastPointer = { x: 0, y: 0 };
    let restZ = 3.2;
    let routeMid = null;
    let curve = null;
    let legOfPoint = [];
    let legModes = [];
    let pointCount = 0;
    let progress = 0;
    let shownMode = "";

    const routeZoom = () => (camera.aspect < 1.2 ? 2.95 : 2.5);

    const clearRoute = () => {
      while (routeGroup.children.length) {
        const child = routeGroup.children.pop();
        routeGroup.remove(child);
        child.geometry?.dispose();
        child.material?.dispose();
      }
    };

    const addMarker = (position, color, radius = 0.018, ring = true) => {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 16, 16),
        new THREE.MeshBasicMaterial({ color })
      );
      dot.position.copy(position).multiplyScalar(1.004);
      routeGroup.add(dot);

      if (!ring) return;

      const halo2 = new THREE.Mesh(
        new THREE.RingGeometry(radius * 1.5, radius * 2.2, 28),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        })
      );
      halo2.position.copy(dot.position);
      halo2.lookAt(dot.position.clone().multiplyScalar(2));
      routeGroup.add(halo2);
    };

    const buildPath = (nextRoute) => {
      const points = [];
      const legOf = [];
      const modes = [];
      const legs = Array.isArray(nextRoute.legs) ? nextRoute.legs : [];

      const pushArc = (a, b, mode, legIndex) => {
        if (a.distanceToSquared(b) < 1e-9) {
          if (points.length === 0) {
            points.push(a.clone());
            legOf.push(legIndex);
          }
          return;
        }
        const steps = 32;
        const lift = mode === "plane" ? 0.16 : mode === "ship" ? 0.008 : 0.012;
        for (let s = 0; s <= steps; s += 1) {
          if (s === 0 && points.length > 0) continue;
          const t = s / steps;
          const vector = a.clone().lerp(b, t).normalize();
          vector.multiplyScalar(1 + lift * Math.sin(Math.PI * t));
          points.push(vector);
          legOf.push(legIndex);
        }
      };

      legs.forEach((leg, index) => {
        modes[index] = leg.mode ?? "truck";
        const nodes = [leg.from, ...(Array.isArray(leg.via) ? leg.via : []), leg.to].filter(
          isCoord
        );
        if (nodes.length < 2) return;
        for (let i = 0; i < nodes.length - 1; i += 1) {
          pushArc(
            toVector(nodes[i].lat, nodes[i].lng),
            toVector(nodes[i + 1].lat, nodes[i + 1].lng),
            modes[index],
            index
          );
        }
      });

      if (points.length < 2) {
        points.length = 0;
        legOf.length = 0;
        modes[0] = legs[0]?.mode ?? "ship";
        pushArc(
          toVector(nextRoute.origin.lat, nextRoute.origin.lng),
          toVector(nextRoute.destination.lat, nextRoute.destination.lng),
          modes[0],
          0
        );
      }

      // Drop repeated points so the curve never gets a degenerate segment.
      const cleanPoints = [];
      const cleanLegs = [];
      points.forEach((point, index) => {
        const previous = cleanPoints[cleanPoints.length - 1];
        if (previous && previous.distanceToSquared(point) < 1e-10) return;
        cleanPoints.push(point);
        cleanLegs.push(legOf[index]);
      });

      return { points: cleanPoints, legOf: cleanLegs, modes };
    };

    const startAlign = (vector, extraTurns) => {
      const target = anglesFor(vector);
      const delta = ((target.yaw - yaw) % TWO_PI + TWO_PI) % TWO_PI;
      restZ = routeZoom();
      tween = {
        t: 0,
        dur: TWEEN_SECONDS,
        yawFrom: yaw,
        yawTo: yaw + delta + TWO_PI * extraTurns,
        pitchFrom: pitch,
        pitchTo: target.pitch,
        zoomFrom: camera.position.z,
        zoomTo: restZ,
      };
      spinning = false;
    };

    const applyRoute = (nextRoute) => {
      clearRoute();
      tween = null;

      if (!nextRoute?.origin || !nextRoute?.destination) {
        curve = null;
        routeMid = null;
        cargo.visible = false;
        spinning = true;
        restZ = 3.2;
        return;
      }

      const origin = toVector(nextRoute.origin.lat, nextRoute.origin.lng);
      const destination = toVector(nextRoute.destination.lat, nextRoute.destination.lng);

      const seen = new Set();
      const addNode = (node, color, radius, ring) => {
        if (!isCoord(node)) return;
        const key = `${Math.round(Number(node.lat) * 10)}:${Math.round(Number(node.lng) * 10)}`;
        if (seen.has(key)) return;
        seen.add(key);
        addMarker(toVector(Number(node.lat), Number(node.lng)), color, radius, ring);
      };

      addNode(nextRoute.origin, 0x5cffc0, 0.018, true);
      addNode(nextRoute.destination, 0xffc46b, 0.018, true);
      (Array.isArray(nextRoute.legs) ? nextRoute.legs : []).forEach((leg) => {
        addNode(leg.from, 0x9bffd6, 0.009, false);
        addNode(leg.to, 0x9bffd6, 0.009, false);
      });

      const built = buildPath(nextRoute);
      curve = new THREE.CatmullRomCurve3(built.points, false, "catmullrom", 0.4);
      legOfPoint = built.legOf;
      legModes = built.modes;
      pointCount = built.points.length;

      const glow = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 280, 0.012, 8, false),
        new THREE.MeshBasicMaterial({ color: 0x39ffb0, transparent: true, opacity: 0.15 })
      );
      routeGroup.add(glow);

      const line = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 280, 0.0042, 8, false),
        new THREE.MeshBasicMaterial({ color: 0x9bffd6, transparent: true, opacity: 0.95 })
      );
      routeGroup.add(line);

      routeMid = origin.clone().lerp(destination, 0.5).normalize();
      shownMode = "";
      progress = 0;
      cargo.visible = true;
      cargo.position.copy(curve.getPoint(0));
      startAlign(routeMid, 1);
    };

    applyRef.current = applyRoute;

    const onPointerDown = (event) => {
      dragging = true;
      tween = null;
      spinning = false;
      pointerId = event.pointerId;
      lastPointer = { x: event.clientX, y: event.clientY };
      canvas.style.cursor = "grabbing";
      canvas.setPointerCapture?.(event.pointerId);
    };

    const onPointerMove = (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      yaw += (event.clientX - lastPointer.x) * 0.007;
      pitch = Math.max(-1.15, Math.min(1.15, pitch + (event.clientY - lastPointer.y) * 0.007));
      lastPointer = { x: event.clientX, y: event.clientY };
    };

    const endDrag = (event) => {
      if (event && event.pointerId !== pointerId) return;
      if (!dragging) return;
      dragging = false;
      pointerId = null;
      canvas.style.cursor = "grab";
      if (routeMid) startAlign(routeMid, 0);
      else spinning = true;
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (tween) {
        tween.t += dt;
        const k = Math.min(1, tween.t / tween.dur);
        const eased = easeInOut(k);
        yaw = tween.yawFrom + (tween.yawTo - tween.yawFrom) * eased;
        pitch = tween.pitchFrom + (tween.pitchTo - tween.pitchFrom) * eased;
        const zoomK = easeInOut(Math.min(1, Math.max(0, (k - 0.16) / 0.84)));
        camera.position.z = tween.zoomFrom + (tween.zoomTo - tween.zoomFrom) * zoomK;
        if (k >= 1) {
          tween = null;
          yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
          camera.position.z = restZ;
        }
      } else if (!dragging && spinning) {
        yaw += dt * IDLE_SPIN;
        if (yaw > Math.PI) yaw -= TWO_PI;
        camera.position.z += (3.2 - camera.position.z) * Math.min(1, dt * 2);
      } else if (!dragging) {
        camera.position.z += (restZ - camera.position.z) * Math.min(1, dt * 2);
      }

      globe.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, "YXZ"));
      camera.lookAt(0, 0, 0);

      if (curve) {
        progress = (progress + dt * 0.055) % 1;
        cargo.position.copy(curve.getPoint(progress));
        const index = Math.min(
          legOfPoint.length - 1,
          Math.floor(progress * Math.max(1, pointCount - 1))
        );
        const mode = legModes[legOfPoint[index]] ?? "truck";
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
      restZ = curve ? routeZoom() : 3.2;
      if (!tween && !dragging) camera.position.z = restZ;
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    animate();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", endDrag);
      canvas.removeEventListener("pointercancel", endDrag);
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