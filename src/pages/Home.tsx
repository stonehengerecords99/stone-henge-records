import { useEffect, useRef } from "react";
import { Billboard } from "../components/Billboard";
import { HeroCoin } from "../components/HeroCoin";
import { useContent } from "../context/ContentContext";

export function Home() {
  const { tickerItems } = useContent();
  const heroRef = useRef<HTMLElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hero = heroRef.current;
    const wrap = wrapRef.current;
    if (!hero || !wrap) return;

    let frame = 0;
    let travel = 0;
    let visible = true;

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio > 0;
        wrap.style.display = visible ? "block" : "none";
      },
      { threshold: 0 },
    );
    observer.observe(hero);

    const loop = () => {
      if (visible) {
        const y = window.pageYOffset || document.documentElement.scrollTop || 0;
        const vh = window.innerHeight || 1;
        const t = Math.min(1, Math.max(0, y / vh));
        const e = t * t * (3 - 2 * t);
        const nextTravel = e * vh * 0.28;
        travel += (nextTravel - travel) * 0.14;
        wrap.style.transform = `translate3d(-50%, calc(-50% + ${travel}px), 0)`;
      }

      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <main>
      <section className="hero" ref={heroRef}>
        <div className="hero-sign-wrap" ref={wrapRef}>
          <HeroCoin />
        </div>
        <div className="hero-fade" />
        <div className="ticker">
          <div className="ticker-track">
            {[...tickerItems, ...tickerItems].map((item, index) => (
              <span key={`${item}-${index}`}>{item}</span>
            ))}
          </div>
        </div>
      </section>
      <div className="below-fold">
        <Billboard />
      </div>
    </main>
  );
}
