import { Navigate, Route, Routes } from "react-router-dom";
import { Chrome } from "./components/Chrome";
import { SmoothScroll } from "./components/SmoothScroll";
import { About } from "./pages/About";
import { Artist } from "./pages/Artist";
import { Artists } from "./pages/Artists";
import { Contact } from "./pages/Contact";
import { Home } from "./pages/Home";
import { Release } from "./pages/Release";
import { Shop } from "./pages/Shop";
import { Shows } from "./pages/Shows";

export default function App() {
  return (
    <>
      <SmoothScroll />
      <Chrome />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/artists" element={<Artists />} />
        <Route path="/artists/:slug" element={<Artist />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/shop/:id" element={<Release />} />
        <Route path="/releases" element={<Navigate to="/shop" replace />} />
        <Route path="/shows" element={<Shows />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
      </Routes>
    </>
  );
}
