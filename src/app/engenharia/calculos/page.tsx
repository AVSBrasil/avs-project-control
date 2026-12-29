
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
  Calculator,
  FileText,
  ClipboardCheck,
  ShoppingCart,
  PackageCheck,
  CalendarDays,
  HardHat,
  ChartNoAxesCombined,
  History,
  ClipboardList,
  BookOpen,
} from "lucide-react";

type MenuItem = {
  name: string;
  href?: string;
  icon: React.ElementType;
};

type MenuSection = {
  title: string;
  items: MenuItem[];
};

const menuSections: MenuSection[] = [
  {
    title: "Gestão",
    items: [
      { name: "Dashboard", href: "/", icon: LayoutDashboard },
      { name: "Projetos", href: "/projetos", icon: FolderKanban },
    ],
  },
  {
    title: "Cadastros",
    items: [
      { name: "Clientes", href: "/clientes", icon: Building2 },
      { name: "Sites", href: "/sites", icon: MapPin },
      { name: "Enlaces", href: "/enlaces", icon: Radio },
      { name: "Equipes", href: "/colaboradores", icon: Users },
    ],
  },
  {
    title: "Engenharia",
    items: [
      { name: "Visão Geral", href: "/engenharia", icon: BookOpen },
      { name: "Estudos", icon: BookOpen },
      { name: "Cálculos", href: "/engenharia/calculos", icon: Calculator },
      { name: "Documentações", icon: FileText },
    ],
  },
  {
    title: "Suprimentos",
    items: [
      { name: "BC", icon: ClipboardList },
      { name: "Aprovações", icon: ClipboardCheck },
      { name: "Compras", icon: ShoppingCart },
      { name: "Recebimento", icon: PackageCheck },
    ],
  },
  {
    title: "Operacional",
    items: [
      { name: "Agenda", icon: CalendarDays },
      { name: "Execução", icon: HardHat },
    ],
  },
  {
    title: "Controle",
    items: [
      { name: "Relatórios", icon: ChartNoAxesCombined },
      { name: "Histórico", icon: History },
    ],
  },
  {
    title: "Administração",
    items: [
      { name: "Configurações", icon: Settings },
    ],
  },
];

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const pageTitles: Record<string, string> = {
    "/": "Dashboard",
    "/clientes": "Clientes",
    "/projetos": "Projetos",
    "/sites": "Sites",
    "/enlaces": "Enlaces",
    "/colaboradores": "Equipes",
    "/engenharia": "Engenharia",
    "/engenharia/calculos": "Cálculos",
  };

  const currentTitle =
    Object.entries(pageTitles)
      .filter(([href]) =>
        href === "/" ? pathname === "/" : pathname.startsWith(href)
      )
      .sort(([a], [b]) => b.length - a.length)[0]?.[1] ??
    "AVS Project Control";

  const isActive = (href: string) => {
    if (href === "/" || href === "/engenharia") {
      return pathname === href;
    }

    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-slate-50 md:flex">

      {/* MENU LATERAL */}
      <aside className="flex w-full shrink-0 flex-col bg-[#123b65] text-white md:sticky md:top-0 md:h-screen md:w-64">

        {/* IDENTIDADE */}
        <div className="shrink-0 px-6 py-6">
          <div className="text-2xl font-bold tracking-wide">AVS</div>
          <p className="mt-0.5 text-xs font-medium tracking-[0.18em] text-blue-200">
            PROJECT CONTROL
          </p>
        </div>

        <div className="mx-6 border-t border-white/15" />

        {/* NAVEGAÇÃO */}
        <nav
          aria-label="Navegação principal"
          className="min-h-0 flex-1 overflow-y-auto px-3 py-4"
        >
          {menuSections.map((section) => (
            <div key={section.title} className="mb-5">

              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-200/75">
                {section.title}
              </p>

              <div className="flex flex-col gap-1">

                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.href
                    ? isActive(item.href)
                    : false;

                  return item.href ? (
                    <Link
                      key={item.name}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                        active
                          ? "bg-white/15 font-semibold text-white shadow-sm"
                          : "text-blue-100 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon
                        size={18}
                        strokeWidth={active ? 2.3 : 1.9}
                      />
                      <span>{item.name}</span>
                    </Link>
                  ) : (
                    <div
                      key={item.name}
                      aria-disabled="true"
                      title="Módulo em desenvolvimento"
                      className="flex cursor-default items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-blue-200/60"
                    >
                      <Icon size={18} strokeWidth={1.9} />
                      <span>{item.name}</span>
                      <span className="ml-auto text-[9px] uppercase tracking-wide">
                        Em breve
                      </span>
                    </div>
                  );
                })}

              </div>
            </div>
          ))}
        </nav>

        {/* RODAPÉ */}
        <div className="hidden shrink-0 border-t border-white/15 px-6 py-5 text-xs text-blue-200 md:block">
          AVS Networks Brasil
        </div>

      </aside>

      {/* ÁREA PRINCIPAL */}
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

