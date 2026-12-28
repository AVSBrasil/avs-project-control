
import {
  FolderKanban,
  Radio,
  MapPin,
  Users,
  Building2,
} from "lucide-react";

import Link from "next/link";
import { createClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  const tables = [
    {
      name: "Projetos",
      table: "projects",
      href: "/projetos",
      icon: FolderKanban,
    },
    {
      name: "Enlaces",
      table: "links",
      href: "/enlaces",
      icon: Radio,
    },
    {
      name: "Sites",
      table: "sites",
      href: "/sites",
      icon: MapPin,
    },
    {
      name: "Clientes",
      table: "clients",
      href: "/clientes",
      icon: Building2,
    },
    {
      name: "Colaboradores",
      table: "employees",
      href: "/colaboradores",
      icon: Users,
    },
  ];

  const results = await Promise.all(
    tables.map((item) =>
      supabase
        .from(item.table)
        .select("*", { count: "exact", head: true })
    )
  );

  return (
    <main className="space-y-8">
      <section>
        <p className="text-sm font-semibold text-blue-600">
          PAINEL DE CONTROLE
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-800">
          Dashboard
        </h1>

        <p className="mt-2 text-slate-500">
          Visão geral dos projetos e operações da AVS Networks Brasil.
        </p>
      </section>

      {authError && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-red-700">
          Erro de autenticação: {authError.message}
        </div>
      )}

      {!user && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-red-700">
          Usuário não autenticado. Faça login novamente.
        </div>
      )}

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {tables.map((item, index) => {
          const Icon = item.icon;
          const result = results[index];

          return (
            <Link
              key={item.table}
              href={item.href}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md"
            >
              <Icon size={28} className="text-blue-600" />

              <p className="mt-5 text-sm text-slate-500">
                {item.name}
              </p>

              <h2 className="mt-2 text-4xl font-bold text-slate-800">
                {result.error
                  ? "Erro"
                  : result.count ?? 0}
              </h2>

              {result.error && (
                <p className="mt-2 text-sm text-red-600">
                  {result.error.message}
                </p>
              )}

              {!result.error && (
                <p className="mt-2 text-sm text-slate-400">
                  Registros cadastrados
                </p>
              )}
            </Link>
          );
        })}
      </section>
    </main>
  );
}
