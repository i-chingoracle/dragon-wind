import { Layout } from "@/components/Layout";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

import { AboutPage } from "@/pages/AboutPage";
import AdminPage from "@/pages/AdminPage";
import { BackupRestorePage } from "@/pages/BackupRestorePage";
import { BaseRulesPage } from "@/pages/BaseRulesPage";
import { BlogEntryPage } from "@/pages/BlogEntryPage";
import { BlogListPage } from "@/pages/BlogListPage";
import { ContactPage } from "@/pages/ContactPage";
import { HomePage } from "@/pages/HomePage";
import { ProfilePage } from "@/pages/ProfilePage";
import { SupportPage } from "@/pages/SupportPage";

function NotFoundPage() {
  return (
    <div className="container flex flex-col items-center justify-center py-24">
      <h1 className="font-display text-4xl font-bold text-foreground">404</h1>
      <p className="mt-2 text-muted-foreground">This page does not exist.</p>
    </div>
  );
}

const rootRoute = createRootRoute({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomePage,
});
const baseRulesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/base-rules",
  component: BaseRulesPage,
});
const supportRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/support",
  component: SupportPage,
});
const aboutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/about",
  component: AboutPage,
});
const warThreadsListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/war-threads",
  component: BlogListPage,
});
const warThreadsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/war-threads/$id",
  component: BlogEntryPage,
});
const zteFrankListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/zte-frank",
  component: BlogListPage,
});
const zteFrankRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/zte-frank/$id",
  component: BlogEntryPage,
});
const healingForumsListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/healing-forums",
  component: BlogListPage,
});
const healingForumsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/healing-forums/$id",
  component: BlogEntryPage,
});
const dragonWindBlogListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dragon-wind-blog",
  component: BlogListPage,
});
const dragonWindBlogRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dragon-wind-blog/$id",
  component: BlogEntryPage,
});
const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  component: AdminPage,
});
const backupRestoreRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin/backup",
  component: BackupRestorePage,
});
const contactRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/contact",
  component: ContactPage,
});
const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile",
  component: ProfilePage,
});
const notFoundRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "*",
  component: NotFoundPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  baseRulesRoute,
  supportRoute,
  aboutRoute,
  warThreadsListRoute,
  warThreadsRoute,
  zteFrankListRoute,
  zteFrankRoute,
  healingForumsListRoute,
  healingForumsRoute,
  dragonWindBlogListRoute,
  dragonWindBlogRoute,
  contactRoute,
  profileRoute,
  adminRoute,
  backupRestoreRoute,
  notFoundRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
