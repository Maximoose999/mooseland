import { useEffect, useRef } from "react";
import * as THREE from "three";
import { buildWaterMask, routeOceanPath } from "@/lib/ocean-route";
import { buildCloudTexture, buildGlobeSurface } from "@/lib/globe-surface";

const TEXTURE_URL =
  "https://base44.app/api/apps/6b2dafa22609efae29119015/files/mp/public/6b2dafa22609efae29119015/00cdbd0658b35cb039d280ebc18fa752_earth-blue-marble.jpg";

const MODE_STYLE = {
  truck: { emoji: "🚚", color: "#ffb247" },
  ship: { emoji: "🚢", color: "#39ffb0" },
  plane: { emoji: "✈️", color: "#bfe9ff" },
  rail: { emoji: "🚂", color: "#d8c6ff" },
};

const IDLE_SPIN = 0.3;
const TWEEN_SECONDS = 3;
const TWO_PI = Math.PI * 2;
const MIN_ZOOM = 1.22;
const MAX_ZOOM = 4.6;
const FOLLOW_IDLE_MS = 7000;

const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));

function toVector(lat, lng, radius = 1) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function badgeTexture(emoji, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  const glow = ctx.createRadialGradient(64, 64, 16, 64, 64, 62);
  glow.addColorStop(0, `${color}70`);
  glow.addColorStop(1, `${color}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);

  ctx.beginPath();
  ctx.arc(64, 64, 40, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(6, 20, 12, 0.82)";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = color;
  ctx.stroke();

  ctx.font = "50px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, 64, 66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const isCoord = (point) =>
  Number.isFinite(Number(point?.lat)) && Number.isFinite(Number(point?.lng));

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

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

    const surfaceTexture = new THREE.CanvasTexture(buildGlobeSurface(null));
    surfaceTexture.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.MeshPhongMaterial({
      map: surfaceTexture,
      emissive: 0xffffff,
      emissiveMap: surfaceTexture,
      emissiveIntensity: 0.32,
      shininess: 8,
      specular: 0x0d3b2f,
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), material);
    globe.add(sphere);

    // A soft drifting cloud shell over the painted map, so the globe breathes.
    const cloudTexture = new THREE.CanvasTexture(buildCloudTexture());
    cloudTexture.colorSpace = THREE.SRGBColorSpace;
    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(1.014, 48, 48),
      new THREE.MeshBasicMaterial({
        map: cloudTexture,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    clouds.renderOrder = -1;
    globe.add(clouds);

    const applySurface = (mask) => {
      const next = new THREE.CanvasTexture(buildGlobeSurface(mask));
      next.colorSpace = THREE.SRGBColorSpace;
      next.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const previous = material.map;
      material.map = next;
      material.emissiveMap = next;
      material.needsUpdate = true;
      if (previous) previous.dispose();
    };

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

    // Breathing outer aura, so the globe reads as alive rather than static.
    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 40, 40),
      new THREE.MeshBasicMaterial({
        color: 0x2bd98f,
        transparent: true,
        opacity: 0.04,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    globe.add(aura);

    // Drifting pollen around the globe, like the forest petals.
    const pollenCount = 160;
    const pollenPositions = new Float32Array(pollenCount * 3);
    for (let i = 0; i < pollenCount; i += 1) {
      const radius = 1.07 + Math.random() * 0.34;
      const phi = Math.acos(2 * Math.random() - 1);
      const theta = Math.random() * Math.PI * 2;
      pollenPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      pollenPositions[i * 3 + 1] = radius * Math.cos(phi);
      pollenPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const pollenGeometry = new THREE.BufferGeometry();
    pollenGeometry.setAttribute("position", new THREE.BufferAttribute(pollenPositions, 3));
    const pollenMaterial = new THREE.PointsMaterial({
      color: 0x9bffd6,
      size: 0.016,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const pollen = new THREE.Points(pollenGeometry, pollenMaterial);
    scene.add(pollen);

    const routeGroup = new THREE.Group();
    globe.add(routeGroup);

    const modeMaps = {};
    Object.entries(MODE_STYLE).forEach(([mode, style]) => {
      modeMaps[mode] = badgeTexture(style.emoji, style.color);
    });

    const cargo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: modeMaps.truck, transparent: true, depthWrite: false })
    );
    cargo.scale.set(0.115, 0.115, 1);
    cargo.renderOrder = 8;
    cargo.visible = false;
    globe.add(cargo);

    let yaw = 0.7;
    let pitch = 0.14;
    let spinning = true;
    let tween = null;
    let dragging = false;
    let zoomTarget = 3.2;
    let zoomedByUser = false;
    let lastInteraction = 0;
    let waterMask = null;
    let currentRoute = null;
    let routeMid = null;
    let curve = null;
    let legOfPoint = [];
    let legModes = [];
    let pointCount = 0;
    let progress = 0;
    let cargoReady = true;
    let routeDuration = 18;
    let routeRadius = 1;
    let hasAligned = false;
    let shownMode = "";
    let lastPointer = { x: 0, y: 0 };

    const pointers = new Map();
    let pinch = null;
    const oceanCache = new Map();

    // A short route would finish before the eye finds it, so the camera moves in
    // until the route spans at least half of the visible globe.
    const routeZoom = () => {
      const base = camera.aspect < 1.2 ? 2.7 : 2.35;
      if (!curve || routeDuration >= 5) return base;
      const needed = 1 / Math.cos(clamp(routeRadius * 2, 0.02, 1.35));
      return clamp(needed, MIN_ZOOM, base);
    };

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(TEXTURE_URL, (texture) => {
      // The satellite image is only read for its land/water mask; the globe
      // itself wears the bright painted surface.
      waterMask = buildWaterMask(texture.image);
      texture.dispose();
      if (!waterMask) return;
      applySurface(waterMask);
      if (currentRoute) {
        const keep = progress;
        drawRoute(currentRoute);
        progress = keep;
      }
    });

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

      const outer = new THREE.Mesh(
        new THREE.RingGeometry(radius * 1.5, radius * 2.2, 28),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        })
      );
      outer.position.copy(dot.position);
      outer.lookAt(dot.position.clone().multiplyScalar(2));
      routeGroup.add(outer);
    };

    const oceanRoute = (from, to) => {
      if (!waterMask) return null;
      const key = `${from.lat.toFixed(1)},${from.lng.toFixed(1)}>${to.lat.toFixed(1)},${to.lng.toFixed(1)}`;
      if (oceanCache.has(key)) return oceanCache.get(key);
      const found = routeOceanPath(waterMask, from, to);
      oceanCache.set(key, found);
      return found;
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

      const pushOcean = (nodes, mode, legIndex) => {
        const lift = mode === "ship" ? 0.008 : 0.012;
        nodes.forEach((node, index) => {
          if (index === 0 && points.length > 0) return;
          points.push(toVector(node.lat, node.lng, 1 + lift));
          legOf.push(legIndex);
        });
      };

      // Straight rhumb lines between ocean waypoints, finely enough that the
      // drawn route hugs the lane instead of bowing across a headland.
      const densify = (nodes) => {
        const out = [nodes[0]];
        for (let i = 1; i < nodes.length; i += 1) {
          const a = nodes[i - 1];
          const b = nodes[i];
          let dLng = b.lng - a.lng;
          if (dLng > 180) dLng -= 360;
          if (dLng < -180) dLng += 360;
          const span = Math.max(Math.abs(b.lat - a.lat), Math.abs(dLng));
          const steps = Math.min(64, Math.max(1, Math.ceil(span / 0.7)));
          for (let s = 1; s <= steps; s += 1) {
            const t = s / steps;
            out.push({ lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + dLng * t });
          }
        }
        return out;
      };

      const pushHop = (fromNode, toNode, mode, legIndex) => {
        pushArc(
          toVector(Number(fromNode.lat), Number(fromNode.lng)),
          toVector(Number(toNode.lat), Number(toNode.lng)),
          mode,
          legIndex
        );
      };

      // A sea leg is drawn only along water: each waypoint hop is routed over
      // ocean, and if one hop has no water route the leg is re-routed end to
      // end instead of cutting across a continent.
      const shipLegRoute = (nodes) => {
        const hops = [];
        for (let i = 0; i < nodes.length - 1; i += 1) {
          const found = oceanRoute(nodes[i], nodes[i + 1]);
          if (!found || found.length < 2) {
            hops.length = 0;
            break;
          }
          hops.push(found);
        }
        if (hops.length) return hops.flat();
        const whole = oceanRoute(nodes[0], nodes[nodes.length - 1]);
        return whole && whole.length > 1 ? whole : null;
      };

      legs.forEach((leg, index) => {
        const mode = leg.mode ?? "truck";
        modes[index] = mode;
        const nodes = [leg.from, ...(Array.isArray(leg.via) ? leg.via : []), leg.to].filter(
          isCoord
        );
        if (nodes.length < 2) return;

        if (mode === "ship" && waterMask) {
          const sea = shipLegRoute(nodes);
          if (sea) pushOcean(densify(sea), mode, index);
          return;
        }

        for (let i = 0; i < nodes.length - 1; i += 1) {
          pushHop(nodes[i], nodes[i + 1], mode, index);
        }
      });

      if (points.length < 2) {
        points.length = 0;
        legOf.length = 0;
        const mode = legs[0]?.mode ?? "ship";
        modes[0] = mode;
        const direct = mode === "ship" ? oceanRoute(nextRoute.origin, nextRoute.destination) : null;
        if (direct && direct.length > 1) pushOcean(densify(direct), mode, 0);
        else if (mode !== "ship" || !waterMask) {
          pushHop(nextRoute.origin, nextRoute.destination, mode, 0);
        }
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

      if (cleanPoints.length < 2) {
        return {
          points: [
            toVector(Number(nextRoute.origin.lat), Number(nextRoute.origin.lng)),
            toVector(Number(nextRoute.destination.lat), Number(nextRoute.destination.lng)),
          ],
          legOf: [0, 0],
          modes,
        };
      }

      return { points: cleanPoints, legOf: cleanLegs, modes };
    };

    const startAlign = (vector, extraTurns) => {
      const target = anglesFor(vector);
      const delta = ((target.yaw - yaw) % TWO_PI + TWO_PI) % TWO_PI;
      tween = {
        t: 0,
        dur: TWEEN_SECONDS,
        yawFrom: yaw,
        yawTo: yaw + delta + TWO_PI * extraTurns,
        pitchFrom: pitch,
        pitchTo: target.pitch,
        zoomFrom: zoomTarget,
        zoomTo: routeZoom(),
      };
      spinning = false;
    };

    const drawRoute = (nextRoute) => {
      clearRoute();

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

      // How long the cargo takes, and how wide the route reaches on the sphere:
      // short hops finish quickly and need a closer camera to be seen.
      const samples = [];
      for (let i = 0; i <= 64; i += 1) samples.push(curve.getPoint(i / 64).normalize());
      let span = 0;
      for (let i = 1; i < samples.length; i += 1) span += samples[i].angleTo(samples[i - 1]);
      const middle = samples[32];
      routeRadius = samples.reduce((max, point) => Math.max(max, point.angleTo(middle)), 0);
      routeDuration = clamp(span * 11, 3, 30);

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
    };

    const applyRoute = (nextRoute) => {
      tween = null;
      currentRoute = nextRoute ?? null;
      zoomedByUser = false;
      lastInteraction = 0;

      if (!nextRoute?.origin || !nextRoute?.destination) {
        clearRoute();
        curve = null;
        routeMid = null;
        cargo.visible = false;
        spinning = true;
        zoomTarget = 3.2;
        cargoReady = true;
        return;
      }

      drawRoute(nextRoute);
      // The cargo waits at the origin until the globe has finished turning to
      // the route; only the very first route gets the full extra revolution.
      cargoReady = false;
      startAlign(routeMid, hasAligned ? 0 : 1);
      hasAligned = true;
    };

    applyRef.current = applyRoute;

    const onWheel = (event) => {
      event.preventDefault();
      zoomTarget = clamp(zoomTarget + event.deltaY * 0.0016, MIN_ZOOM, MAX_ZOOM);
      zoomedByUser = true;
      lastInteraction = Date.now();
    };

    const pointerDistance = () => {
      const points = [...pointers.values()];
      if (points.length < 2) return 0;
      return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
    };

    const onPointerDown = (event) => {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture?.(event.pointerId);
      tween = null;
      spinning = false;
      cargoReady = true;
      lastInteraction = Date.now();

      if (pointers.size >= 2) {
        dragging = false;
        pinch = { distance: Math.max(1, pointerDistance()), zoom: zoomTarget };
        return;
      }

      dragging = true;
      lastPointer = { x: event.clientX, y: event.clientY };
      canvas.style.cursor = "grabbing";
    };

    const onPointerMove = (event) => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pinch && pointers.size >= 2) {
        zoomTarget = clamp(
          pinch.zoom * (pinch.distance / Math.max(1, pointerDistance())),
          MIN_ZOOM,
          MAX_ZOOM
        );
        zoomedByUser = true;
        lastInteraction = Date.now();
        return;
      }

      if (!dragging) return;
      yaw += (event.clientX - lastPointer.x) * 0.007;
      pitch = clamp(pitch + (event.clientY - lastPointer.y) * 0.007, -1.15, 1.15);
      lastPointer = { x: event.clientX, y: event.clientY };
      lastInteraction = Date.now();
    };

    const endPointer = (event) => {
      pointers.delete(event.pointerId);

      if (pinch && pointers.size < 2) {
        pinch = null;
        if (pointers.size === 1) {
          const [remaining] = [...pointers.values()];
          lastPointer = { x: remaining.x, y: remaining.y };
          dragging = true;
          return;
        }
      }

      if (!dragging) return;
      dragging = false;
      canvas.style.cursor = "grab";
      lastInteraction = Date.now();
      if (!routeMid) spinning = true;
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);
    canvas.addEventListener("wheel", onWheel, { passive: false });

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
        if (!zoomedByUser) {
          const zoomK = easeInOut(Math.min(1, Math.max(0, (k - 0.16) / 0.84)));
          zoomTarget = tween.zoomFrom + (tween.zoomTo - tween.zoomFrom) * zoomK;
        }
        if (k >= 1) {
          tween = null;
          cargoReady = true;
          yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        }
      } else if (!dragging && spinning) {
        yaw += dt * IDLE_SPIN;
        if (yaw > Math.PI) yaw -= TWO_PI;
      }

      // Keep the moving vehicle in view. A drag or a zoom hands the view to the
      // reader; after seven undisturbed seconds the camera picks the route back
      // up and eases the zoom in again.
      if (!tween && curve && !dragging && Date.now() - lastInteraction > FOLLOW_IDLE_MS) {
        const target = anglesFor(cargo.position.clone().normalize());
        const turn = Math.atan2(Math.sin(target.yaw - yaw), Math.cos(target.yaw - yaw));
        const rate = Math.min(1, dt * 2.2);
        yaw += turn * rate;
        pitch += (target.pitch - pitch) * rate;
        zoomTarget += (routeZoom() - zoomTarget) * Math.min(1, dt * 1.2);
      }

      const elapsed = clock.elapsedTime;

      camera.position.z += (zoomTarget - camera.position.z) * Math.min(1, dt * 8);
      globe.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, "YXZ"));
      camera.lookAt(0, 0, 0);

      halo.material.opacity = 0.055 + Math.sin(elapsed * 0.9) * 0.03;
      aura.material.opacity = 0.032 + Math.sin(elapsed * 0.55 + 1.4) * 0.02;
      material.emissiveIntensity = 0.3 + Math.sin(elapsed * 0.8 + 0.4) * 0.07;
      clouds.rotation.y += dt * 0.035;
      clouds.material.opacity = 0.26 + Math.sin(elapsed * 0.5) * 0.08;
      pollen.rotation.y += dt * 0.05;
      pollen.rotation.x = Math.sin(elapsed * 0.12) * 0.16;
      pollenMaterial.opacity = 0.4 + Math.sin(elapsed * 0.8 + 0.6) * 0.18;

      if (curve) {
        if (cargoReady) progress = (progress + dt / routeDuration) % 1;
        cargo.position.copy(curve.getPoint(progress)).multiplyScalar(1.018);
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
      if (curve && !zoomedByUser && !tween) zoomTarget = routeZoom();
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
      canvas.removeEventListener("pointerup", endPointer);
      canvas.removeEventListener("pointercancel", endPointer);
      canvas.removeEventListener("wheel", onWheel);
      clearRoute();
      sphere.geometry.dispose();
      material.map?.dispose();
      material.dispose();
      clouds.geometry.dispose();
      cloudTexture.dispose();
      clouds.material.dispose();
      halo.geometry.dispose();
      halo.material.dispose();
      aura.geometry.dispose();
      aura.material.dispose();
      pollenGeometry.dispose();
      pollenMaterial.dispose();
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