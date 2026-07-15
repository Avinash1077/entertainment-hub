import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Search, Clapperboard } from "lucide-react";
import { useEffect, useState } from "react";

export function Header() {
  const navigate = useNavigate();
  const search = useRouterState({ select: (s) => s.location.search as { q?: string } });
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [q, setQ] = useState(search.q ?? "");

  useEffect(() => {
    setQ(search.q ?? "");
  }, [search.q]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = q.trim();
    if (!value) return;
    navigate({ to: "/search", search: { q: value } });
  };

  return (
    <header className="sticky top-0 z-40 glass-strong">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 shrink-0">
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

        <form onSubmit={submit} className="flex-1">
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

        <nav className="hidden items-center gap-1 text-sm md:flex">
          {[
            { to: "/", label: "Home" },
            { to: "/search", label: "Browse", search: { q: "trending" } },
          ].map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={
                "rounded-full px-3 py-1.5 transition-colors " +
                (pathname === n.to
                  ? "bg-white/10 text-foreground"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
