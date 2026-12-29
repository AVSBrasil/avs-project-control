
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  Radio,
  MapPin,
  Users,
  Settings,
  Building2,
} from "lucide-react";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const menuItems = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Clientes", href: "/clientes", icon: Building2 },
    { name: "Projetos", href: "/projetos", icon: FolderKanban },
    { name: "Sites", href: "/sites", icon: MapPin },
    { name: "Enlaces", href: "/enlaces", icon: Radio },
  ];

  const pageTitles: Record<string, string> = {
    "/": "Dashboard",
    "/clientes": "Clientes",
    "/projetos": "Projetos",
    "/sites": "Sites",
    "/enlaces": "Enlaces",
    "/colaboradores": "Equipes",
  };

  const currentTitle =
    Object.entries(pageTitles)
      .filter(([href]) =>
        href === "/" ? pathname === "/" : pathname.startsWith(href)
      )
      .sort(([a], [b]) => b.length - a.length)[0]?.[1] ??
    "AVS Project Control";

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <aside className="flex w-full shrink-0 flex-col bg-[#123b65] text-white md:sticky md:top-0 md:h-screen md:w-64">
        <div className="px-6 py-6">
          <div className="text-2xl font-bold tracking-wide">AVS</div>
          <p className="mt-0.5 text-xs font-medium tracking-[0.18em] text-blue-200">
            PROJECT CONTROL
          </p>
        </div>

        <div className="mx-6 border-t border-white/15" />

        <nav aria-label="Navegação principal" className="flex-1 px-3 py-5">
          <p className="px-3 pb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-200/75">
            Operação
          </p>

          <div className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors ${
                    active
                      ? "bg-white/15 font-semibold text-white shadow-sm"
                      : "text-blue-100 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon size={18} strokeWidth={active ? 2.3 : 1.9} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>

          <div className="my-5 border-t border-white/15" />

          <p className="px-3 pb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-200/75">
            Administração
          </p>

          <Link
            href="/colaboradores"
            aria-current={isActive("/colaboradores") ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors ${
              isActive("/colaboradores")
                ? "bg-white/15 font-semibold text-white"
                : "text-blue-100 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Users size={18} />
            <span>Equipes</span>
          </Link>

          <div className="mt-1 flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-blue-200/60">
            <Settings size={18} />
            <span>Configurações</span>
            <span className="ml-auto text-[9px] uppercase tracking-wide">
              Em breve
            </span>
          </div>
        </nav>

        <div className="hidden border-t border-white/15 px-6 py-5 text-xs text-blue-200 md:block">
          AVS Networks Brasil
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex min-h-16 items-center justify-between border-b border-slate-200 bg-white px-5 py-4 md:px-8">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              AVS Networks Brasil
            </p>
            <h1 className="mt-0.5 text-lg font-semibold text-[#123b65]">
              {currentTitle}
            </h1>
          </div>
          <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500 sm:inline-flex">
            Project Control
          </span>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-[1600px]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

