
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

  return (
    <div className="min-h-screen flex bg-gray-50">

      <aside className="w-64 shrink-0 bg-[#123b65] text-white p-6 min-h-screen">
        <h2 className="text-2xl font-bold">AVS</h2>
        <p className="text-blue-200 text-sm">
          PROJECT CONTROL
        </p>

        <div className="border-t border-white/20 my-7" />

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 p-3 rounded-lg transition ${
                  active
                    ? "bg-white/20 font-semibold"
                    : "hover:bg-white/10"
                }`}
              >
                <Icon size={19} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/20 my-7" />

        <div className="space-y-4 text-sm text-blue-100">
          <p className="flex items-center gap-3">
            <Users size={18} />
            Equipes
          </p>

          <p className="flex items-center gap-3">
            <Settings size={18} />
            Configurações
          </p>
        </div>

        <div className="mt-12 text-xs text-blue-200">
          AVS Networks Brasil
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="h-16 bg-white border-b flex items-center px-8">
          <span className="font-semibold text-[#123b65]">
            AVS Project Control
          </span>
        </header>

        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
