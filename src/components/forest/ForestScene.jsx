import { useEffect, useRef } from "react";
import { Image } from "@/components/ui/image";

const EDEN_IMAGE =
  "https://media.base44.com/images/public/6b2dafa22609efae29119015/0a86d4bfe3a9ef1e33f3f4bb75de0377_generated_image.png";

const BLOBS = [
  { left: "-14%", top: "4%", size: "54vh", opacity: 0.55 },
  { left: "16%", top: "-6%", size: "44vh", opacity: 0.42 },
  { left: "56%", top: "0%", size: "58vh", opacity: 0.46 },
  { left: "80%", top: "12%", size: "48vh", opacity: 0.38 },
  { left: "34%", top: "18%", size: "34vh", opacity: 0.3 },
];

const PETALS = Array.from({ length: 20 }, (_, i) => ({
  left: (i * 41 + 9) % 100,
  size: 4 + ((i * 5) % 6),
  delay: (i * 1.9) % 16,
  duration: 18 + ((i * 3) % 16),
}));

const POLLEN = Array.from({ length: 24 }, (_, i) => ({
  left: (i * 57 + 13) % 100,
  top: (i * 31 + 7) % 100,
  size: 2 + (i % 3),
  delay: (i * 1.3) % 14,
  duration: 14 + ((i * 5) % 12),
}));

const RAYS = [
  { left: "18%", rotate: "-14deg", width: "9vw" },
  { left: "34%", rotate: "-5deg", width: "13vw" },
  { left: "50%", rotate: "3deg", width: "16vw" },
  { left: "66%", rotate: "11deg", width: "11vw" },
  { left: "80%", rotate: "18deg", width: "7vw" },
];

export default function ForestScene() {
  const sceneRef = useRef(null);

  useEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    let raf = 0;
    const apply = () => {
      raf = 0;
      el.style.setProperty("--sy", String(window.scrollY));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={sceneRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="forest-sky absolute inset-0" />

      <div className="anim-glow forest-glow absolute left-1/2 top-[-22vh] h-[72vh] w-[72vh] -translate-x-1/2 rounded-full" />

      {/* The garden itself: far off, half dissolved in mist. */}
      <div
        className="eden-mist absolute inset-0 opacity-[0.32]"
        style={{ transform: "translate3d(0, calc(var(--sy, 0) * 0.015px), 0)" }}
      >
        <Image
          src={EDEN_IMAGE}
          alt=""
          className="h-full w-full"
          fittingType="fill"
          focalPointY={0.45}
        />
      </div>
      <div className="eden-fog absolute inset-0" />
      <div className="eden-haze anim-fog absolute left-[-10%] top-[30%] h-[44vh] w-[120%]" />
      <div
        className="eden-haze anim-fog absolute left-[-10%] top-[54%] h-[34vh] w-[120%]"
        style={{ animationDelay: "-15s" }}
      />

      <div className="absolute inset-x-0 top-0 h-[90vh] overflow-hidden">
        <div className="anim-rays absolute left-1/2 top-[-18%] h-[120%] w-[80vw] -translate-x-1/2">
          {RAYS.map((ray, i) => (
            <div
              key={i}
              className="forest-ray absolute top-0 h-full"
              style={{ left: ray.left, width: ray.width, transform: `rotate(${ray.rotate})` }}
            />
          ))}
        </div>
      </div>

      <div
        className="absolute -bottom-[22vh] -top-[22vh] inset-x-0"
        style={{ transform: "translate3d(0, calc(var(--sy, 0) * 0.02px), 0)" }}
      >
        {BLOBS.map((blob, i) => (
          <div
            key={i}
            className="anim-sway-slow forest-blob absolute rounded-full blur-3xl"
            style={{
              left: blob.left,
              top: blob.top,
              width: blob.size,
              height: blob.size,
              opacity: blob.opacity,
              animationDelay: `${i * 1.7}s`,
            }}
          />
        ))}
      </div>

      {/* A further stand of trees, softened by distance, so the canopy reads deep. */}
      <div className="absolute inset-x-0 bottom-[16vh] h-[42vh] opacity-55 blur-[3px]">
        <div className="anim-sway-slow h-full w-full" style={{ animationDelay: "-6s" }}>
          <svg
            viewBox="0 0 1440 320"
            preserveAspectRatio="xMidYMax slice"
            className="h-full w-full"
          >
            <g className="foliage-far">
              <ellipse cx="140" cy="150" rx="150" ry="108" />
              <ellipse cx="400" cy="120" rx="176" ry="118" />
              <ellipse cx="700" cy="164" rx="158" ry="104" />
              <ellipse cx="1000" cy="116" rx="184" ry="122" />
              <ellipse cx="1290" cy="152" rx="150" ry="106" />
            </g>
          </svg>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-[64vh]">
        <div className="anim-sway-slow h-full w-full">
          <svg
            viewBox="0 0 1440 420"
            preserveAspectRatio="xMidYMax slice"
            className="h-full w-full"
          >
            <g className="foliage-mid">
              <ellipse cx="92" cy="176" rx="112" ry="86" />
              <ellipse cx="304" cy="132" rx="142" ry="102" />
              <ellipse cx="560" cy="212" rx="122" ry="90" />
              <ellipse cx="820" cy="122" rx="152" ry="106" />
              <ellipse cx="1082" cy="196" rx="126" ry="92" />
              <ellipse cx="1332" cy="156" rx="132" ry="96" />
            </g>
            <g className="foliage-near">
              <rect x="86" y="180" width="13" height="240" />
              <rect x="298" y="140" width="14" height="280" />
              <rect x="554" y="216" width="12" height="204" />
              <rect x="814" y="128" width="16" height="292" />
              <rect x="1076" y="200" width="13" height="220" />
              <rect x="1326" y="160" width="14" height="260" />
            </g>
          </svg>
        </div>
      </div>

      {PETALS.map((petal, i) => (
        <span
          key={`petal-${i}`}
          className="petal anim-drift absolute top-0 rounded-full"
          style={{
            left: `${petal.left}%`,
            width: `${petal.size}px`,
            height: `${petal.size * 0.72}px`,
            animationDelay: `-${petal.delay}s`,
            animationDuration: `${petal.duration}s`,
            opacity: 0.7,
          }}
        />
      ))}

      {POLLEN.map((dot, i) => (
        <span
          key={`pollen-${i}`}
          className="pollen-dot anim-float absolute rounded-full"
          style={{
            left: `${dot.left}%`,
            top: `${dot.top}%`,
            width: `${dot.size}px`,
            height: `${dot.size}px`,
            animationDelay: `-${dot.delay}s`,
            animationDuration: `${dot.duration}s`,
          }}
        />
      ))}

      <div
        className="absolute inset-x-0 bottom-0"
        style={{ transform: "translate3d(0, calc(var(--sy, 0) * 0.05px), 0)" }}
      >
        <svg viewBox="0 0 1440 260" preserveAspectRatio="none" className="h-[26vh] w-full">
          <g className="foliage-near">
            <path d="M0 260V120c60 6 96 40 108 84 12-46 52-74 116-78v134z" />
            <path d="M1440 260V104c-70 8-110 44-124 92-14-52-58-82-128-86v150z" />
          </g>
        </svg>
      </div>

      <div className="forest-vignette absolute inset-0" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background via-background/70 to-transparent" />
    </div>
  );
}