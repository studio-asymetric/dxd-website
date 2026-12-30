import { Navigate, Route, Routes } from "react-router-dom";
import { FEATURES } from "@dxd/contract";
import { Layout } from "./components/Layout";
import { Home } from "./pages/Home";
import { Jobs } from "./pages/Jobs";
import { JobDetail } from "./pages/JobDetail";
import { Contact, Legal } from "./pages/Contact";
import { Privacy } from "./pages/Privacy";
import { WatchdogPage, WatchdogManage } from "./pages/Watchdog";
import { CompanyHome } from "./de/CompanyHome";
import { Datenschutz } from "./de/Datenschutz";
import { Inquiry } from "./de/Inquiry";
import { LayoutDe } from "./de/LayoutDe";
import { AdminRoutes } from "./admin";

export default function App() {
  return (
    <Routes>
      <Route path="/admin/*" element={<AdminRoutes />} />
      {/* German pages for companies. /unternehmen and /bewerber are the addresses of the old dxdgroup.eu. */}
      <Route element={<LayoutDe />}>
        <Route path="de" element={<CompanyHome />} />
        <Route path="unternehmen" element={<Inquiry />} />
        <Route path="datenschutz" element={<Datenschutz />} />
      </Route>
      <Route path="bewerber" element={<Navigate to="/kontakt" replace />} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="prace" element={<Jobs />} />
        <Route path="prace/:slug" element={<JobDetail />} />
        <Route path="kontakt" element={<Contact />} />
        {FEATURES.watchdog && <Route path="strazca" element={<WatchdogPage />} />}
        {FEATURES.watchdog && <Route path="strazca/:token" element={<WatchdogManage />} />}
        <Route path="gdpr" element={<Privacy />} />
        <Route path="obchodne-podmienky" element={<Legal title="Obchodné podmienky" />} />
        <Route path="*" element={<Legal title="Stránka sa nenašla" />} />
      </Route>
    </Routes>
  );
}
