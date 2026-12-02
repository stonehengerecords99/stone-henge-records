import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { Chrome } from "./components/Chrome";
import { SmoothScroll } from "./components/SmoothScroll";
import { useContent } from "./context/ContentContext";
import { About } from "./pages/About";
import { AdminApp } from "./pages/admin/AdminApp";
import { Artist } from "./pages/Artist";
import { Artists } from "./pages/Artists";
import { Contact } from "./pages/Contact";
import { Home } from "./pages/Home";
import { Release } from "./pages/Release";
import { Shop } from "./pages/Shop";
import { Shows } from "./pages/Shows";

function SiteLayout() {
  const { loading, error, reload } = useContent();

  return (
    <>
      <SmoothScroll />
      <Chrome />
      {loading ? (
        <p className="site-status" role="status">
          Loading site content…
        </p>
      ) : null}
      {error ? (
        <div className="site-banner">
          <p>{error}</p>
          <button type="button" className="site-banner-retry" onClick={() => void reload()}>
            Try again
          </button>
          <p className="site-banner-hint">
            You can still browse the site. Run <code>npm run dev</code> so content loads from
            the API.
          </p>
        </div>
      ) : null}
      <Outlet />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/admin/*" element={<AdminApp />} />
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/artists" element={<Artists />} />
        <Route path="/artists/:slug" element={<Artist />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/shop/:id" element={<Release />} />
        <Route path="/releases" element={<Navigate to="/shop" replace />} />
        <Route path="/shows" element={<Shows />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
      </Route>
    </Routes>
  );
}