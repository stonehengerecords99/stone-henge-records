let allowed = true;
let current = 0;
let target = 0;
let frame = 0;
let ticking = false;

export function allowSmoothScroll(value: boolean) {
  allowed = value;
}

export function jumpTo(y: number) {
  cancelAnimationFrame(frame);
  ticking = false;
  current = target = Math.max(0, y);
  window.scrollTo(0, current);
}

export function scrollToTop() {
  jumpTo(0);
}

function maxScroll() {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

function tick() {
  const limit = maxScroll();
  target = Math.min(limit, Math.max(0, target));
  current += (target - current) * 0.075;

  if (Math.abs(target - current) < 0.35) {
    current = target;
    ticking = false;
    window.scrollTo(0, current);
    return;
  }

  window.scrollTo(0, current);
  frame = requestAnimationFrame(tick);
}

function kick() {
  if (ticking) return;
  ticking = true;
  frame = requestAnimationFrame(tick);
}

export function initSmoothScroll() {
  current = target = window.scrollY;
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }

  const onWheel = (event: WheelEvent) => {
    if (!allowed || event.ctrlKey) return;

    event.preventDefault();

    let delta = event.deltaY;
    if (event.deltaMode === 1) delta *= 18;
    if (event.deltaMode === 2) delta *= window.innerHeight;

    target = Math.min(maxScroll(), Math.max(0, target + delta));
    kick();
  };

  const onScroll = () => {
    if (ticking) return;
    current = target = window.scrollY;
  };

  window.addEventListener("wheel", onWheel, { passive: false, capture: true });
  window.addEventListener("scroll", onScroll, { passive: true });

  return () => {
    window.removeEventListener("wheel", onWheel, { capture: true });
    window.removeEventListener("scroll", onScroll);
    cancelAnimationFrame(frame);
    ticking = false;
  };
}
