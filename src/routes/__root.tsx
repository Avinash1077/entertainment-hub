import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Header } from "../components/Header";
import { KaleidoAI } from "../components/KaleidoAI";

function NotFoundComponent() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-7xl font-black text-gradient">404</h1>
      <h2 className="mt-4 text-xl font-semibold">Title not found</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        We couldn't find what you were looking for.
      </p>
      <a
        href="/"
        className="mt-6 inline-flex rounded-full px-4 py-2 text-sm font-semibold text-white"
        style={{ background: "var(--gradient-brand)" }}
      >
        Back to home
      </a>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    const msg = error instanceof Error ? error.message : String(error);
    if (/dynamically imported module|Importing a module script failed|Loading chunk/i.test(msg)) {
      if (!sessionStorage.getItem("kinema-chunk-reload")) {
        sessionStorage.setItem("kinema-chunk-reload", "1");
        window.location.reload();
        return;
      }
    } else {
      sessionStorage.removeItem("kinema-chunk-reload");
    }
    reportLovableError(error as Error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">Something broke</h1>
      <p className="mt-2 text-sm text-muted-foreground">{error instanceof Error ? error.message : String(error)}</p>
      <div className="mt-6 flex justify-center gap-2">
        <button
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="rounded-full px-4 py-2 text-sm font-semibold text-white"
          style={{ background: "var(--gradient-brand)" }}
        >
          Try again
        </button>
        <a
          href="/"
          className="rounded-full glass-strong px-4 py-2 text-sm font-semibold"
        >
          Go home
        </a>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      {
        name: "google-site-verification",
        content: "D1EJLNCzlWd3_pY8BtinlsBRRWm49p7CWx6su8_En_I",
      },
      { title: "Kinema — Movies, TV & Anime Discovery" },
      {
        name: "description",
        content:
          "Discover trending movies, TV series, anime and more. Browse cast, trailers, ratings and recommendations across every kind of screen entertainment.",
      },
      { property: "og:title", content: "Kinema — Movies, TV & Anime Discovery" },
      {
        property: "og:description",
        content:
          "A premium entertainment discovery platform for movies, TV series and anime.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#0f172a" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
    ],
    links: [
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/icons/kinema-desktop.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/icons/kinema-mobile.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/service-worker.js")
        .catch((error) => {
          console.warn("Service worker registration failed:", error);
        });
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
        <Outlet />
      </main>
      <KaleidoAI />
    </QueryClientProvider>
  );
}
