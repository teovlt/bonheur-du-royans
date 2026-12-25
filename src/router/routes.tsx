import { paths } from "@shared/routes";
import type { RouteObject } from "react-router";
import { Home } from "@/pages/Home";
import { NotFound } from "@/pages/NotFound";
import { LayoutWrapper } from "./layout-wrapper";

/**
 * The URLs live in shared/routes.ts, which the server also reads to answer unknown pages with a 404 status and to
 * build /sitemap.xml. Every page but the home page is loaded when someone opens it: visitors never download the
 * back office's code.
 */
export const routes: RouteObject[] = [
  {
    element: <LayoutWrapper />,
    children: [
      { path: paths.home, element: <Home /> },
      { path: paths.chalets, lazy: async () => ({ Component: (await import("@/pages/Chalets")).Chalets }) },
      { path: paths.house, lazy: async () => ({ Component: (await import("@/pages/House")).House }) },
      { path: paths.rooms, lazy: async () => ({ Component: (await import("@/pages/Rooms")).Rooms }) },
      { path: paths.prices, lazy: async () => ({ Component: (await import("@/pages/Prices")).Prices }) },
      { path: paths.booking, lazy: async () => ({ Component: (await import("@/pages/Booking")).Booking }) },
      { path: paths.legalNotice, lazy: async () => ({ Component: (await import("@/pages/Legal/notice")).LegalNotice }) },
      { path: paths.privacy, lazy: async () => ({ Component: (await import("@/pages/Legal/privacy")).Privacy }) },
      { path: "*", element: <NotFound /> },
    ],
  },
  { path: paths.login, lazy: async () => ({ Component: (await import("@/pages/Login")).Login }) },
  { path: paths.forgotPassword, lazy: async () => ({ Component: (await import("@/pages/ForgotPassword")).ForgotPassword }) },
  { path: paths.resetPassword, lazy: async () => ({ Component: (await import("@/pages/ResetPassword")).ResetPassword }) },
  {
    path: paths.admin,
    lazy: async () => ({ Component: (await import("@/pages/Admin/layout")).AdminLayout }),
    children: [
      { index: true, lazy: async () => ({ Component: (await import("@/pages/Admin/Requests")).AdminRequests }) },
      { path: paths.adminPricing, lazy: async () => ({ Component: (await import("@/pages/Admin/Pricing")).AdminPricing }) },
      { path: paths.adminInfo, lazy: async () => ({ Component: (await import("@/pages/Admin/Info")).AdminInfo }) },
      { path: paths.adminUsers, lazy: async () => ({ Component: (await import("@/pages/Admin/Users")).AdminUsers }) },
      {
        path: paths.adminAvailability,
        lazy: async () => ({ Component: (await import("@/pages/Admin/Availability")).AdminAvailability }),
      },
      {
        // Technical pages: dev accounts only (shared/roles.ts); the API refuses the others too
        lazy: async () => ({ Component: (await import("@/pages/Admin/dev-only")).DevOnly }),
        children: [
          { path: paths.adminBackups, lazy: async () => ({ Component: (await import("@/pages/Admin/Backups")).AdminBackups }) },
          { path: paths.adminLegal, lazy: async () => ({ Component: (await import("@/pages/Admin/Legal")).AdminLegal }) },
        ],
      },
      { path: "*", element: <NotFound /> },
    ],
  },
];
