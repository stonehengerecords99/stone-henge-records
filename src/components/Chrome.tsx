import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { allowSmoothScroll } from "../smooth";

const links = [
  { to: "/artists", label: "Artists" },
  { to: "/shop", label: "Shop" },
  { to: "/shows", label: "Shows" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function Chrome() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = open ? "hidden" : "";
    allowSmoothScroll(!open);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header className="chrome">
        <Link className="mark" to="/" onClick={() => setOpen(false)}>
          <img src="/images/coin-mark.png?v=3" alt="" />
          <span>Stone Henge</span>
        </Link>
        <button className="menu-btn" type="button" onClick={() => setOpen(true)}>
          Menu
        </button>
      </header>

      <div className={open ? "menu open" : "menu"}>
        <button className="menu-close" type="button" onClick={() => setOpen(false)}>
          Close
        </button>
        <nav>
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
