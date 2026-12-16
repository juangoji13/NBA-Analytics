'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  CalendarDays,
  Cpu,
  History,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Swords,
  Ticket,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react';
import { NBA_NAVIGATION_MAP, type NavItem } from '@/lib/navigation';
import { resolveRuntimeSupabaseClient } from '@/lib/supabase/client';
import { NbaAiAssistant } from '@/components/ai/NbaAiAssistant';
import type { SearchResultItem } from '@/types/nba';
import type { DataResult } from '@/types/provenance';

const ICON_MAP: Record<NavItem['iconName'], React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  CalendarDays,
  Users,
  Shield,
  BarChart3,
  Swords,
  Sparkles,
  Cpu,
  Ticket,
  History,
  TrendingUp,
  Settings,
};

function isNavActive(pathname: string, item: NavItem): boolean {
  if (item.path === '/') return pathname === '/';
  return item.matchPrefixes.some((p) => pathname.startsWith(p));
}

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();

  const content = (
    <div className="flex h-full flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-5">
        <Link href="/" onClick={onCloseMobile} className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--accent-primary)] text-xs font-semibold tracking-tight text-white">
            NBA
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              NBA Analytics
            </p>
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              Inteligencia Deportiva
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Cerrar menú"
          className="rounded-[8px] p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {NBA_NAVIGATION_MAP.map((group) => (
          <div key={group.id}>
            <p className="px-3 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              {group.label}
            </p>
            <ul className="mt-2 space-y-1">
              {group.items.map((item) => {
                const Icon = ICON_MAP[item.iconName];
                const active = isNavActive(pathname, item);
                const disabled = Boolean(item.badge);

                if (disabled) {
                  return (
                    <li key={item.id}>
                      <span
                        title="Disponible en etapas posteriores"
                        className="flex cursor-not-allowed items-center justify-between rounded-[8px] px-3 py-2 text-sm font-medium text-[var(--text-muted)] opacity-70"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        <span className="rounded-[4px] border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px]">
                          {item.badge}
                        </span>
                      </span>
                    </li>
                  );
                }

                return (
                  <li key={item.id}>
                    <Link
                      href={item.path}
                      onClick={onCloseMobile}
                      className={`transition-functional flex items-center gap-2.5 rounded-[8px] border px-3 py-2 text-sm font-medium ${
                        active
                          ? 'border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]'
                          : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--border-subtle)] p-4">
        <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-muted)]">
          <p className="font-medium text-[var(--text-primary)]">Datos Oficiales NBA</p>
          <p className="mt-0.5">Estadísticas y resultados verificados en tiempo real.</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border-subtle)] lg:block">
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={onCloseMobile} />
          <div className="relative z-10 h-full w-72 border-r border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
            {content}
          </div>
        </div>
      ) : null}
    </>
  );
}

export function Topbar({
  theme,
  onToggleTheme,
  onOpenMobileMenu,
}: {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/nba/search?q=${encodeURIComponent(trimmed)}`);
        const json = (await res.json()) as DataResult<SearchResultItem[]>;
        if (json.status === 'available') {
          setResults(json.data);
          setOpen(true);
        } else {
          setResults([]);
        }
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 lg:px-8">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menú"
          className="rounded-[8px] border border-[var(--border-subtle)] p-2 text-[var(--text-primary)] hover:bg-[var(--bg-surface)] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div ref={containerRef} className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={query}
            onFocus={() => results.length > 0 && setOpen(true)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar jugador NBA o equipo (ej. LeBron, BOS)..."
            className="w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-elevated)]"
          />

          {open && query.trim().length >= 2 ? (
            <div className="absolute top-full left-0 z-40 mt-2 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 shadow-md">
              {searching ? (
                <p className="px-3 py-2 text-xs text-[var(--text-muted)]">Buscando en fuentes oficiales...</p>
              ) : results.length === 0 ? (
                <p className="px-3 py-2 text-xs text-[var(--text-muted)]">Sin coincidencias verificadas</p>
              ) : (
                <ul className="max-h-72 space-y-1 overflow-y-auto">
                  {results.map((item) => (
                    <li key={`${item.kind}-${item.id}`}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="transition-functional flex items-center justify-between rounded-[8px] px-3 py-2 text-sm hover:bg-[var(--bg-surface)]"
                      >
                        <div>
                          <p className="font-medium text-[var(--text-primary)]">{item.label}</p>
                          <p className="text-xs text-[var(--text-muted)]">{item.sublabel}</p>
                        </div>
                        <span className="rounded-[4px] border border-[var(--border-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                          {item.kind === 'player' ? 'Jugador' : 'Equipo'}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <AuthStatusPill />
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Cambiar tema claro u oscuro"
          className="transition-functional inline-flex items-center gap-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-interactive-hover)]"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          <span className="hidden sm:inline">{theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}</span>
        </button>
      </div>
    </header>
  );
}

function AuthStatusPill() {
  const [userId, setUserId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sbClient, setSbClient] = useState<Awaited<ReturnType<typeof resolveRuntimeSupabaseClient>>['client']>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  useEffect(() => {
    let unsubAuth: (() => void) | undefined;
    let unsubProfile: (() => void) | undefined;

    const loadProfile = async (
      client: NonNullable<typeof sbClient>,
      uid: string,
      fallbackEmail?: string | null
    ) => {
      const { data } = await client
        .from('profiles')
        .select('display_name')
        .eq('id', uid)
        .maybeSingle();
      const name = data?.display_name?.trim();
      setDisplayName(name || fallbackEmail?.split('@')[0] || 'Usuario');
    };

    resolveRuntimeSupabaseClient().then(({ client }) => {
      if (!client) return;
      setSbClient(client);
      client.auth.getUser().then(({ data }) => {
        if (data.user) {
          setUserId(data.user.id);
          loadProfile(client, data.user.id, data.user.email);
          const channel = client
            .channel(`profile-${data.user.id}`)
            .on(
              'postgres_changes',
              {
                event: 'UPDATE',
                schema: 'public',
                table: 'profiles',
                filter: `id=eq.${data.user.id}`,
              },
              (payload) => {
                const nextName = (payload.new as { display_name?: string })?.display_name?.trim();
                if (nextName) setDisplayName(nextName);
              }
            )
            .subscribe();
          unsubProfile = () => {
            client.removeChannel(channel);
          };
        }
      });
      const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          setUserId(session.user.id);
          loadProfile(client, session.user.id, session.user.email);
        } else {
          setUserId(null);
          setDisplayName(null);
        }
      });
      unsubAuth = () => sub.subscription.unsubscribe();
    });

    const onLocalProfileUpdate = (e: Event) => {
      const custom = e as CustomEvent<{ displayName?: string }>;
      if (custom.detail?.displayName) {
        setDisplayName(custom.detail.displayName);
      }
    };
    window.addEventListener('nba-analytics:profile-updated', onLocalProfileUpdate);

    return () => {
      unsubAuth?.();
      unsubProfile?.();
      window.removeEventListener('nba-analytics:profile-updated', onLocalProfileUpdate);
    };
  }, []);

  if (!sbClient || !userId) {
    return (
      <Link
        href="/login"
        className="transition-functional rounded-[8px] border border-[var(--accent-primary)] bg-[var(--accent-primary)] px-3 py-2 text-xs font-medium text-white hover:bg-[var(--accent-primary-hover)]"
      >
        Iniciar sesión
      </Link>
    );
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        className="transition-functional inline-flex items-center gap-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-interactive-hover)]"
      >
        <User className="h-3.5 w-3.5 text-[var(--accent-primary-text)]" />
        <span>{displayName ?? 'Usuario'}</span>
      </button>

      {menuOpen ? (
        <div className="absolute right-0 top-full z-40 mt-2 w-48 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 shadow-md">
          <Link
            href="/settings"
            onClick={() => setMenuOpen(false)}
            className="block rounded-[6px] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
          >
            Cambiar nombre
          </Link>
          <button
            type="button"
            onClick={async () => {
              setMenuOpen(false);
              await sbClient.auth.signOut();
            }}
            className="w-full rounded-[6px] px-3 py-2 text-left text-xs font-medium text-[var(--status-danger)] hover:bg-[var(--bg-surface)]"
          >
            Cerrar sesión
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('nba-analytics:theme');
      if (saved === 'dark') {
        setTheme('dark');
        document.documentElement.classList.add('dark');
      }
    } catch {
      // ignore
    }
  }, []);

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    try {
      window.localStorage.setItem('nba-analytics:theme', next);
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 lg:px-8">
          {children}
        </main>
      </div>
      <NbaAiAssistant />
    </div>
  );
}
