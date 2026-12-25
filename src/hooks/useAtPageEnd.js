import { useEffect, useState } from "react";

// True only when the reader has reached the bottom of the page.
export default function useAtPageEnd(watch) {
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const update = () => {
      const doc = document.documentElement;
      setAtEnd(window.innerHeight + window.scrollY >= doc.scrollHeight - 24);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [watch]);

  return atEnd;
}