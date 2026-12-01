import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { initSmoothScroll, scrollToTop } from "../smooth";

export function SmoothScroll() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    return initSmoothScroll();
  }, []);

  useEffect(() => {
    scrollToTop();
    const frame = requestAnimationFrame(scrollToTop);
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}
