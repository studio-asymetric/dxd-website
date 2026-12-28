import { AdminRoutes as DemoAdmin } from "./Admin";
import { LiveAdmin } from "./live/LiveAdmin";

/** The production site gets the real admin; the demo keeps its mock one. Decided at build time. */
export const AdminRoutes = import.meta.env.VITE_API_MODE === "dxd" ? LiveAdmin : DemoAdmin;
