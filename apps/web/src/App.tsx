import { Route, Routes } from "react-router-dom";
import { FEATURES } from "@dxd/contract";
import { Layout } from "./components/Layout";
import { Home } from "./pages/Home";
import { Jobs } from "./pages/Jobs";
import { JobDetail } from "./pages/JobDetail";
import { Contact, Legal } from "./pages/Contact";
import { WatchdogPage, WatchdogManage } from "./pages/Watchdog";
import { AdminRoutes } from "./admin/Admin";

export default function App() {
  return (
    <Routes>
      <Route path="/admin/*" element={<AdminRoutes />} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="prace" element={<Jobs />} />
        <Route path="prace/:slug" element={<JobDetail />} />
        <Route path="kontakt" element={<Contact />} />
        {FEATURES.watchdog && <Route path="strazca" element={<WatchdogPage />} />}
        {FEATURES.watchdog && <Route path="strazca/:token" element={<WatchdogManage />} />}
        <Route path="gdpr" element={<Legal title="Ochrana osobných údajov" />} />
        <Route path="obchodne-podmienky" element={<Legal title="Obchodné podmienky" />} />
        <Route path="*" element={<Legal title="Stránka sa nenašla" />} />
      </Route>
    </Routes>
  );
}
