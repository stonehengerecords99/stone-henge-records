import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

type VinylCardProps = {
  cover: string;
  title: string;
  artist: string;
  format: string;
  to: string;
};

const MAX_TILT = 18;
const MAX_SHIFT = 12;
const EASE = 0.16;

export function VinylCard({ cover, title, artist, format, to }: VinylCardProps) {
  const cardRef = useRef<HTMLAnchorElement>(null);
  const albumRef = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const current = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const frame = useRef(0);
  const hovering = useRef(false);

  useEffect(() => {
    const card = cardRef.current;
    const album = albumRef.current;
    if (!card || !album) return;

    const apply = (x: number, y: number, sx: number, sy: number) => {
      album.style.transform = `perspective(680px) rotateX(${x}deg) rotateY(${y}deg) translate(${sx}px, ${sy}px)`;
      album.style.setProperty("--mx", `${50 + (y / MAX_TILT) * 42}%`);
      album.style.setProperty("--my", `${50 - (x / MAX_TILT) * 42}%`);
    };

    const tick = () => {
      const t = target.current;
      const c = current.current;
      c.x += (t.x - c.x) * EASE;
      c.y += (t.y - c.y) * EASE;
      c.sx += (t.sx - c.sx) * EASE;
      c.sy += (t.sy - c.sy) * EASE;
      apply(c.x, c.y, c.sx, c.sy);

      const settled =
        !hovering.current &&
        Math.abs(t.x - c.x) < 0.05 &&
        Math.abs(t.y - c.y) < 0.05;

      if (settled) {
        current.current = { x: 0, y: 0, sx: 0, sy: 0 };
        apply(0, 0, 0, 0);
        frame.current = 0;
        return;
      }

      frame.current = requestAnimationFrame(tick);
    };

    const kick = () => {
      if (!frame.current) frame.current = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      const rect = album.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      const cx = Math.min(1, Math.max(-1, nx));
      const cy = Math.min(1, Math.max(-1, ny));
      hovering.current = true;
      target.current = {
        x: -cy * MAX_TILT,
        y: cx * MAX_TILT,
        sx: cx * MAX_SHIFT,
        sy: cy * MAX_SHIFT,
      };
      kick();
    };

    const onLeave = () => {
      hovering.current = false;
      target.current = { x: 0, y: 0, sx: 0, sy: 0 };
      kick();
    };

    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerleave", onLeave);
    card.addEventListener("pointercancel", onLeave);

    return () => {
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerleave", onLeave);
      card.removeEventListener("pointercancel", onLeave);
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, []);

  return (
    <Link className="vinyl-card" ref={cardRef} to={to}>
      <div className="wrap">
        <div className="album" ref={albumRef}>
          <div className="cover" style={{ backgroundImage: `url("${cover}")` }}>
            <div className="print" />
            <div className="sheen" />
          </div>
          <div className="vinyl">
            <div className="print" style={{ backgroundImage: `url("${cover}")` }} />
          </div>
        </div>
      </div>
      <h3>{title}</h3>
      <p>
        {artist} · {format}
      </p>
    </Link>
  );
}
