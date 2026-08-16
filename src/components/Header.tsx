import { Link, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { Search, Clapperboard, Download, ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function Header() {
  const navigate = useNavigate();
  const router = useRouter();
  const search = useRouterState({ select: (s) => s.location.search as { q?: string } });
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [q, setQ] = useState(search.q ?? "");
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const canGoBack = pathname !== "/";

  useEffect(() => {
    setQ(search.q ?? "");
  }, [search.q]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia?.("(display-mode: standalone)");
    if (mql?.matches || (navigator as unknown as { standalone?: boolean }).standalone) {
      setInstalled(true);
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) {
      alert(
        "To install Kinema:\n\n• Chrome/Edge: click the install icon in the address bar\n• iOS Safari: Share → Add to Home Screen\n• Android: menu → Add to Home screen"
      );
      return;
    }
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") setInstalled(true);
    setInstallPrompt(null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = q.trim();
    if (!value) return;
    navigate({ to: "/search", search: { q: value } });
  };

  const navItems = [
    { to: "/" as const, label: "Home" },
    { to: "/movies" as const, label: "Movies" },
    { to: "/tv" as const, label: "TV" },
    { to: "/anime" as const, label: "Anime" },
  ];

  return (
    <header className="sticky top-0 z-40 glass-strong">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:gap-6">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined" && window.history.length > 1) {
              router.history.back();
            } else {
              navigate({ to: "/" });
            }
          }}
          className={
            "shrink-0 grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground " +
            (canGoBack ? "" : "pointer-events-none invisible")
          }
          aria-label="Go back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <Link to="/" className="flex shrink-0 items-center gap-2">
          <div
            className="grid h-9 w-9 place-items-center rounded-lg"
            style={{ background: "var(--gradient-brand)", boxShadow: "var(--shadow-glow)" }}
          >
            <Clapperboard className="h-5 w-5 text-white" />
          </div>
          <span className="hidden text-lg font-bold sm:inline">
            <span className="text-gradient">Kinema</span>
          </span>
        </Link>

        <nav className="no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto text-sm">
          {navItems.map((n) => {
            const active = n.to === "/" ? pathname === "/" : pathname.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={
                  "shrink-0 rounded-full px-3 py-1.5 transition-colors " +
                  (active
                    ? "bg-white/10 text-foreground"
                    : "text-muted-foreground hover:text-foreground")
                }
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <form onSubmit={submit} className="ml-auto min-w-0 flex-1 max-w-md">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search movies, TV, anime…"
              className="glass w-full rounded-full py-2 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-[var(--brand)]/60"
              aria-label="Universal search"
            />
          </div>
        </form>

        {!installed && (
          <button
            type="button"
            onClick={handleInstall}
            className="hidden sm:inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-white transition-transform hover:scale-[1.03]"
            style={{ background: "var(--gradient-brand)", boxShadow: "var(--shadow-glow)" }}
            aria-label="Install Kinema app"
          >
            <Download className="h-4 w-4" />
            Install
          </button>
        )}
        {!installed && (
          <button
            type="button"
            onClick={handleInstall}
            className="sm:hidden shrink-0 grid h-9 w-9 place-items-center rounded-full text-white"
            style={{ background: "var(--gradient-brand)" }}
            aria-label="Install Kinema app"
          >
            <Download className="h-4 w-4" />
          </button>
        )}
      </div>
    </header>
  );
}
