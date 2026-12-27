import { createRoot } from "react-dom/client";
import {
  createMemoryHistory,
  createRootRouteWithContext,
  createRouter,
  Outlet,
  RouterProvider,
  type AnyRoute,
} from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DeviceProvider } from "@/components/DeviceProvider";
import { RitualAudioProvider } from "@/components/RitualAudioProvider";
import { AuthProvider } from "@/lib/auth";
import { applyDeviceModeToDocument } from "@/lib/device";
import { Route as home } from "@/routes/index";
import { Route as explore } from "@/routes/explore";
import { Route as divine } from "@/routes/divine";
import { Route as learn } from "@/routes/learn";
import { Route as history } from "@/routes/history";
import { Route as list } from "@/routes/history.index";
import { Route as detail } from "@/routes/history.$id";
import { Route as profile } from "@/routes/profile";
import { Route as settings } from "@/routes/profile.index";

const client = new QueryClient();
function Shell() {
  return (
    <QueryClientProvider client={client}>
      <DeviceProvider>
        <AuthProvider>
          <RitualAudioProvider>
            <Outlet />
          </RitualAudioProvider>
        </AuthProvider>
      </DeviceProvider>
    </QueryClientProvider>
  );
}

function Recover() {
  return (
    <div className="p-8 text-center">
      <p className="font-serif-cjk">此页暂时无法打开</p>
      <button type="button" className="btn-gold mt-4" onClick={() => location.reload()}>
        回到首页
      </button>
    </div>
  );
}

// Reuse the web file routes. This entry has no server, billing, OAuth, PWA or admin routes.
// Keeping navigation in memory also keeps questions out of file URLs and browser history.
const root = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Shell,
  notFoundComponent: Recover,
  errorComponent: Recover,
});
function attach(route: AnyRoute, path: string, parent: AnyRoute = root) {
  const options = { ...route.options, id: path, path, getParentRoute: () => parent };
  return route.update(options);
}
const routeTree = root.addChildren([
  attach(home, "/"),
  attach(explore, "/explore"),
  attach(divine, "/divine"),
  attach(learn, "/learn"),
  attach(history, "/history").addChildren([
    attach(list, "/", history),
    attach(detail, "/$id", history),
  ]),
  attach(profile, "/profile").addChildren([attach(settings, "/", profile)]),
]);
const router = createRouter({
  routeTree,
  history: createMemoryHistory(),
  context: { queryClient: client },
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
});
applyDeviceModeToDocument();
createRoot(document.getElementById("app")!).render(<RouterProvider router={router} />);
