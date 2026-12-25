// A gentle warm amber glow behind the opportunities, with nothing drifting over it.
export default function AmberGlow() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="amber-sky absolute inset-0" />

      <div className="anim-glow amber-glow absolute left-1/2 top-[-18vh] h-[76vh] w-[76vh] -translate-x-1/2 rounded-full" />
      <div
        className="anim-glow amber-glow absolute left-1/2 top-[24vh] h-[54vh] w-[94vw] -translate-x-1/2 rounded-full"
        style={{ animationDelay: "-4.5s" }}
      />
      <div
        className="anim-glow amber-glow absolute left-1/2 top-[62vh] h-[40vh] w-[70vw] -translate-x-1/2 rounded-full"
        style={{ animationDelay: "-2s" }}
      />

      <div className="forest-vignette absolute inset-0" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background via-background/70 to-transparent" />
    </div>
  );
}