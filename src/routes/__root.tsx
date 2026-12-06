import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/dm-mono/400.css";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { ThemeProvider, themeInitScript } from "@/lib/theme";
import { IntroVeil } from "@/components/brand/intro-veil";
import { SiteHeader, SiteFooter } from "@/components/layout/site-header";
import { Toaster } from "@/components/ui/sonner";
import { SmoothScroll } from "@/components/layout/smooth-scroll";
import { AuraParticles } from "@/components/brand/aura-particles";
import { AuthFooterLine } from "@/components/auth/auth-layout";

const AUTH_PATHS = ["/sign-in", "/create-account", "/forgot-password"];
import { onAuthStateChange } from "@/services/auth";
import { ParallaxDriver } from "@/components/layout/parallax-driver";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Home — Cogniscreen" },
      {
        name: "description",
        content: "Calm, clear support for cognitive health and dementia care.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Manrope:wght@500;600;700&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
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
  const router = useRouter();
  useEffect(() => {
    const subscription = onAuthStateChange((event, user) => {
      if (event === "SIGNED_OUT") {
        queryClient.setQueryData(["auth-user"], null);
        // Do not leave the previous account's private journal in the public
        // landing page cache after sign-out.
        queryClient.setQueryData(["care-journal"], []);
      }
      else queryClient.setQueryData(["auth-user"], user);
      void queryClient.invalidateQueries();
      void router.invalidate();
    });
    return () => subscription.unsubscribe();
  }, [queryClient, router]);
  // The signed-in app (/_authenticated) has its own sidebar shell, so the marketing header/footer stay off there.
  const inApp = useRouterState({
    select: (s) => s.matches.some((m) => m.routeId.startsWith("/_authenticated")),
  });
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <IntroVeil />
        {!AUTH_PATHS.includes(pathname) && <SmoothScroll />}
        <ParallaxDriver />
        {!inApp && <AuraParticles />}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <div className="flex min-h-dvh flex-col">
          {inApp ? (
            <Outlet />
          ) : (
            <>
              <SiteHeader />
              <main id="main" className="relative flex-1">
                <div key={pathname} className="animate-page-in">
                  <Outlet />
                </div>
              </main>
              {AUTH_PATHS.includes(pathname) ? <AuthFooterLine /> : <SiteFooter />}
            </>
          )}
        </div>
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
