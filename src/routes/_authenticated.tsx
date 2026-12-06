import { useState } from "react";
import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import {
  ArrowLeftRight,
  Bell,
  CalendarCheck,
  BookHeart,
  HeartHandshake,
  LifeBuoy,
  ChevronDown,
  ClipboardList,
  House,
  LineChart,
  LogOut,
  Menu,
  NotebookPen,
  Settings as SettingsIcon,
  Shapes,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/brand/glow-backdrop";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import {
  accountTypeLabels,
  getCurrentUser,
  roleLabels,
  signOut as authSignOut,
} from "@/services/auth";
import { setAuthorName } from "@/services/author";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context, location }) => {
    const appUser = await getCurrentUser();
    if (!appUser) throw redirect({ to: "/sign-in", search: { next: location.href } });
    if (!appUser.role && location.pathname !== "/onboarding") throw redirect({ to: "/onboarding" });
    context.queryClient.setQueryData(["auth-user"], appUser);
    setAuthorName(appUser.name);
    return { appUser };
  },
  component: AppLayout,
});

const nav = [
  { to: "/dashboard", label: "Overview", icon: House },
  { to: "/journal", label: "Care journal", icon: NotebookPen },
  { to: "/activities", label: "Activities", icon: Shapes },
  { to: "/history", label: "My results", icon: LineChart },
  { to: "/care-plan", label: "Care plan", icon: ClipboardList },
  { to: "/family", label: "Family & care team", icon: Users },
  { to: "/handover", label: "Handover", icon: ArrowLeftRight },
  { to: "/appointments", label: "Appointments", icon: CalendarCheck },
  { to: "/support", label: "Caregiver support", icon: HeartHandshake },
  { to: "/life-story", label: "Life story", icon: BookHeart },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
] as const;

const titles: Record<string, string> = {
  "/dashboard": "Overview",
  "/journal": "Care journal",
  "/activities": "Activities",
  "/history": "My results",
  "/care-plan": "Care plan",
  "/family": "Family & care team",
  "/weekly": "Weekly overview",
  "/handover": "Handover",
  "/appointments": "Appointment preparation",
  "/support": "Caregiver support",
  "/life-story": "Life story",
  "/safety": "Urgent safety information",
  "/settings": "Settings",
  "/notifications": "Notifications",
};

function NavLink({ item, onNavigate }: { item: (typeof nav)[number]; onNavigate?: () => void }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      className={cn(
        "flex min-w-0 items-center gap-3 rounded-xl px-4 py-2.5 text-[0.95rem] text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground wrap-safe",
        "data-[status=active]:bg-secondary data-[status=active]:font-medium data-[status=active]:text-foreground",
      )}
    >
      <Icon className="size-[1.15rem]" aria-hidden />
      {item.label}
    </Link>
  );
}

function AppLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { appUser: user } = Route.useRouteContext();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const pageTitle =
    titles[pathname] ??
    (pathname.startsWith("/support")
      ? "Caregiver support"
      : pathname.startsWith("/activities")
        ? "Activities"
        : pathname.startsWith("/history")
          ? "My results"
          : "Cogniscreen");

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await authSignOut();
    toast.success("Signed out");
    navigate({ to: "/sign-in", replace: true });
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden print:hidden h-screen w-64 shrink-0 flex-col border-r border-border/60 bg-surface/60 lg:flex">
        <div className="px-5 pt-6">
          <Link to="/" aria-label="Cogniscreen home">
            <Logo className="text-base" />
          </Link>
        </div>
        <nav aria-label="App" className="mt-8 flex flex-1 flex-col gap-1 px-3">
          {nav.map((item) => (
            <NavLink key={item.to} item={item} />
          ))}
        </nav>
        <Link
          to="/safety"
          className="mx-3 mb-3 flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-[0.95rem] font-medium text-destructive transition-colors hover:bg-destructive/10"
        >
          <LifeBuoy className="size-[1.15rem]" aria-hidden /> Urgent help
        </Link>
        <div className="border-t border-border/60 p-4">
          <div className="px-1 text-xs text-muted-foreground">
            {user.role === "older_adult" && user.accountType
              ? accountTypeLabels[user.accountType]
              : user.role
                ? roleLabels[user.role]
                : ""}
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-40 print:hidden border-b border-border/60 surface-veil">
          <div className="flex h-16 items-center gap-3 px-4 md:px-8">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" className="px-4 lg:hidden" aria-label="Open navigation">
                  <Menu aria-hidden /> Menu
                </Button>
              </SheetTrigger>
              <SheetContent className="bg-background">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <div className="px-2 pt-2">
                  <Logo className="text-base" />
                </div>
                <nav aria-label="App" className="mt-8 flex flex-col gap-1">
                  {nav.map((item) => (
                    <NavLink key={item.to} item={item} onNavigate={() => setMenuOpen(false)} />
                  ))}
                </nav>
                <div className="mt-4">
                  <Link
                    to="/safety"
                    onClick={() => setMenuOpen(false)}
                    className="mx-3 mb-3 flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-[0.95rem] font-medium text-destructive transition-colors hover:bg-destructive/10"
                  >
                    <LifeBuoy className="size-[1.15rem]" aria-hidden /> Urgent help
                  </Link>
                </div>
              </SheetContent>
            </Sheet>
            <p className="min-w-0 wrap-safe font-display text-lg font-semibold tracking-tight">
              {pageTitle}
            </p>
            <div className="ml-auto flex items-center gap-1">
              <Button variant="ghost" className="px-4" asChild aria-label="Notifications">
                <Link to="/notifications">
                  <Bell aria-hidden /> <span className="hidden sm:inline">Notifications</span>
                </Link>
              </Button>
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 pl-2" aria-label="Account menu">
                    <span
                      className="grid size-8 place-items-center rounded-full bg-seaglass text-sm font-semibold text-primary"
                      aria-hidden
                    >
                      {user.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="hidden sm:inline">{user.name}</span>
                    <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 rounded-2xl">
                  <DropdownMenuLabel>
                    <p className="font-medium">{user.name}</p>
                    <p className="wrap-safe text-xs font-normal text-muted-foreground">
                      {user.email}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/settings" className="cursor-pointer">
                      <SettingsIcon /> Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={signOut} className="cursor-pointer">
                    <LogOut /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main
          id="main"
          className="container-page w-full max-w-none flex-1 px-5 py-10 md:px-10 md:py-12 lg:max-w-6xl"
        >
          <div key={pathname} className="animate-page-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
