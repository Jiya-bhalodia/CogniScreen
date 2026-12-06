import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { LayoutDashboard, LogOut, Menu, Settings as SettingsIcon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initials, useAuthUser } from "@/hooks/use-auth-user";
import { signOut as authSignOut } from "@/services/auth";
import { Logo } from "@/components/brand/glow-backdrop";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

const nav = [
  { label: "How it works", to: "/", hash: "how-it-works" },
  { label: "For caregivers", to: "/caregivers" },
  { label: "Explore resources", to: "/resources" },
  { label: "About", to: "/about" },
] as const;

const support = [
  { label: "Accessibility", to: "/accessibility" },
  { label: "Privacy", to: "/privacy" },
  { label: "Contact", to: "/contact" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const user = useAuthUser();
  const queryClient = useQueryClient();
  const signedIn = user !== "loading" && user !== null ? user : null;
  const home = signedIn && (!signedIn.role || !signedIn.onboarded) ? "/onboarding" : "/dashboard";
  const location = useRouterState({ select: (s) => s.location });
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);

  const activeIdx = nav.findIndex((n) =>
    "hash" in n
      ? location.pathname === "/" && location.hash === n.hash
      : location.pathname.startsWith(n.to),
  );
  const shownIdx = hoverIdx ?? (activeIdx >= 0 ? activeIdx : null);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      setHidden(y > 240 && y > last + 4 ? true : y < last - 4 ? false : (h) => h);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useLayoutEffect(() => {
    const el =
      shownIdx === null
        ? null
        : navRef.current?.querySelectorAll<HTMLElement>("[data-nav-link]")[shownIdx];
    setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
  }, [shownIdx, scrolled]);

  const signOut = async () => {
    close();
    await queryClient.cancelQueries();
    queryClient.clear();
    await authSignOut();
    toast.success("Signed out");
  };

  return (
    <header
      className="sticky top-0 z-40 h-24 px-3 pt-4 sm:px-6"
      onFocusCapture={() => setHidden(false)}
    >
      <div
        data-scrolled={scrolled}
        className={cn(
          "nav-pill mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full",
          "py-2.5 pl-6 pr-2.5",
          hidden && !open && "-translate-y-[150%]",
        )}
      >
        <Link to="/" aria-label="Cogniscreen home" className="shrink-0">
          <Logo className={cn("transition-transform duration-300", scrolled && "scale-95")} />
        </Link>

        <nav
          ref={navRef}
          aria-label="Main"
          className="relative hidden items-center lg:flex"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <span
            aria-hidden
            className="absolute inset-y-0 rounded-full bg-lilac/70 transition-all duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] dark:bg-secondary"
            style={{ left: pill?.left ?? 0, width: pill?.width ?? 0, opacity: pill ? 1 : 0 }}
          />
          {nav.map((n, i) => (
            <Link
              key={n.label}
              data-nav-link
              to={n.to}
              {...("hash" in n ? { hash: n.hash } : {})}
              onMouseEnter={() => setHoverIdx(i)}
              onFocus={() => setHoverIdx(i)}
              onBlur={() => setHoverIdx(null)}
              aria-current={i === activeIdx ? "page" : undefined}
              className={cn(
                "relative rounded-full px-4 py-2 text-[0.95rem] transition-colors duration-300",
                i === shownIdx ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          {user === "loading" ? (
            <span
              className="hidden h-9 w-28 animate-pulse rounded-full bg-muted sm:inline-block"
              aria-hidden
            />
          ) : signedIn ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-2 pl-1.5"
                  aria-label={`Account menu for ${signedIn.name}`}
                >
                  <span className="grid size-7 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {initials(signedIn.name)}
                  </span>
                  <span className="hidden max-w-[10rem] truncate sm:inline">{signedIn.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <span className="block font-medium">{signedIn.name}</span>
                  {signedIn.email && !signedIn.email.endsWith(".local") && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {signedIn.email}
                    </span>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to={home}>
                    <LayoutDashboard /> Dashboard
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/settings">
                    <SettingsIcon /> Account settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={signOut}>
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild className="hidden md:inline-flex">
                <Link to="/sign-in">Sign in</Link>
              </Button>
              <Button variant="glow" size="sm" asChild className="hidden sm:inline-flex">
                <Link to="/create-account">Get started</Link>
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            className="px-4 lg:hidden"
            aria-label="Open menu"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Menu aria-hidden /> Menu
          </Button>
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="top"
          className="h-dvh w-full border-0 bg-background/95 backdrop-blur-xl"
          data-lenis-prevent
        >
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="container-page flex h-full flex-col pt-6">
            <Link to="/" aria-label="Cogniscreen home" onClick={close} className="self-start">
              <Logo />
            </Link>
            <nav aria-label="Mobile" className="mt-12 flex flex-col gap-2">
              {nav.map((n, i) => (
                <Link
                  key={n.label}
                  to={n.to}
                  {...("hash" in n ? { hash: n.hash } : {})}
                  onClick={close}
                  className="menu-stagger rounded-2xl px-4 py-4 font-display text-2xl transition-colors hover:bg-lilac/60 dark:hover:bg-secondary"
                  style={{ animationDelay: `${80 + i * 70}ms` }}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
            <div
              className="menu-stagger mt-8 flex flex-col gap-3 border-t border-border pt-8"
              style={{ animationDelay: "400ms" }}
            >
              {signedIn ? (
                <>
                  <p className="px-1 pb-2 text-sm text-muted-foreground">
                    Signed in as <strong className="text-foreground">{signedIn.name}</strong>
                  </p>
                  <Button size="lg" asChild>
                    <Link to={home} onClick={close}>
                      Dashboard
                    </Link>
                  </Button>
                  <Button variant="outline" size="lg" asChild>
                    <Link to="/settings" onClick={close}>
                      Account settings
                    </Link>
                  </Button>
                  <Button variant="ghost" size="lg" onClick={signOut}>
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" size="lg" asChild>
                    <Link to="/sign-in" onClick={close}>
                      Sign in
                    </Link>
                  </Button>
                  <Button variant="glow" size="lg" asChild>
                    <Link to="/create-account" onClick={close}>
                      Get started
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="footer-aura relative mt-12 border-t border-border/50">
      <div className="container-page relative grid gap-14 py-20 md:grid-cols-[1.6fr_1fr_1fr] md:py-24">
        <div>
          <Logo className="text-base text-foreground" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Designed for families and caregivers. Built to support — not replace — professional
            care. Cogniscreen does not diagnose or provide medical advice.
          </p>
        </div>
        <nav aria-label="Footer — explore" className="grid content-start gap-3.5 text-sm">
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            Explore
          </p>
          {nav.map((n) => (
            <Link
              key={n.label}
              to={n.to}
              {...("hash" in n ? { hash: n.hash } : {})}
              className="w-fit text-muted-foreground transition-colors hover:text-foreground"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Footer — support" className="grid content-start gap-3.5 text-sm">
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            Support
          </p>
          {support.map((n) => (
            <Link
              key={n.label}
              to={n.to}
              className="w-fit text-muted-foreground transition-colors hover:text-foreground"
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="container-page relative flex flex-col gap-2 border-t border-border/50 py-8 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between">
        <p>© 2026 Cogniscreen. All rights reserved.</p>
        <p>Made with care, in calm colours.</p>
      </div>
    </footer>
  );
}
