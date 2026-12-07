import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import "./index.css";
import { BasketProvider } from "./Store.jsx";
import App from "./App.jsx";
import Artikli from "./Artikli.jsx";
import Korpa from "./Korpa.jsx";
import AdminRoute from "./Components/AdminRoute.jsx";
// import Korisnici from "./Korisnici.jsx";
import Prijava from "./Prijava.jsx";
import Registracija from "./Registracija.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BasketProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/artikli" element={<AdminRoute><Artikli /></AdminRoute>} />
          <Route path="/korpa" element={<Korpa />} />
          {/* <Route path="/korisnici" element={<Korisnici />} /> */}
          <Route path="/prijava" element={<Prijava />} />
          <Route path="/registracija" element={<Registracija />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </BasketProvider>
  </StrictMode>,
);