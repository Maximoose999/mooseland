import { useEffect, useRef } from "react";

export default function HiddenCorner({ onOpen }) {
  const taps = useRef(0);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const handleClick = () => {
    taps.current += 1;
    clearTimeout(timer.current);
    if (taps.current >= 5) {
      taps.current = 0;
      onOpen();
      return;
    }
    timer.current = setTimeout(() => {
      taps.current = 0;
    }, 1500);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Hidden access"
      className="group fixed right-0 top-0 z-50 h-14 w-14 cursor-default focus:outline-none"
    >
      <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-primary/25 transition group-hover:bg-primary/70" />
      <span className="sr-only">Hidden access</span>
    </button>
  );
}