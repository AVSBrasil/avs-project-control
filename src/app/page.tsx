
import {
  FolderKanban,
  Radio,
  MapPin,
  Users,
  Building2,
  Activity,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const [
    { count: projects, error: projectsError },
    { count: links, error: linksError },
    { count: sites, error: sitesError },
    { count: employees, error: employeesError },
  ] = await Promise.all([
    supabase.from("projects").select("*", { count: "exact", head: true }),
    supabase.from("links").select("*", { count: "exact", head: true }),
    supabase.from("sites").select("*", { count: "exact", head: true }),
    supabase.from("employees").select("*", { count: "exact", head: true }),
  ]);

  const stats = [
    {
      title: "Projetos",
      value: projects ?? 0,
      description: "Projetos cadastrados",
      icon: FolderKanban,
      href: "/projetos",
      color: "#2563eb",
      background: "#eff6ff",
    },
    {
      title: "Enlaces",
      value: links ?? 0,
      description: "Enlaces cadastrados",
      icon: Radio,
      href: "/enlaces",
      color: "#0891b2",
      background: "#ecfeff",
    },
    {
      title: "Sites",
      value: sites ?? 0,
      description: "Sites cadastrados",
      icon: MapPin,
      href: "/sites",
      color: "#059669",
      background: "#ecfdf5",
    },
    {
      title: "Colaboradores",
      value: employees ?? 0,
      description: "Equipe cadastrada",
      icon: Users,
      href: "/colaboradores",
      color: "#7c3aed",
      background: "#f5f3ff",
    },
  ];

  const modules = [
    {
      title: "Projetos",
      description: "Gerencie solicitações e projetos da AVS.",
      icon: FolderKanban,
      href: "/projetos",
    },
    {
      title: "Enlaces",
      description: "Controle os enlaces de rádio e seus trechos.",
      icon: Radio,
      href: "/enlaces",
    },
    {
      title: "Sites",
      description: "Consulte e cadastre sites e coordenadas.",
      icon: MapPin,
      href: "/sites",
    },
    {
      title: "Clientes",
      description: "Gerencie os clientes cadastrados.",
      icon: Building2,
      href: "/clientes",
    },
    {
      title: "Colaboradores",
      description: "Gerencie colaboradores e equipes.",
      icon: Users,
      href: "/colaboradores",
    },
    {
      title: "Atividades",
      description: "Acompanhe a execução dos serviços.",
      icon: Activity,
      href: "/atividades",
    },
  ];

  const errors = [
    projectsError,
    linksError,
    sitesError,
    employeesError,
  ].filter(Boolean);

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-2">
        <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
          Painel de controle
        </p>
        <h1 className="text-3xl font-bold text-slate-800">
          Dashboard
        </h1>
        <p className="text-slate-500">
          Visão geral dos projetos e operações da AVS Networks Brasil.
        </p>
      </section>

      {errors.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Não foi possível carregar todos os indicadores. Verifique as
          permissões de acesso do Supabase.
        </div>
      )}

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <Link
              key={stat.title}
              href={stat.href}
              className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div
                  className="rounded-xl p-3"
                  style={{ backgroundColor: stat.background }}
                >
                  <Icon size={25} color={stat.color} />
                </div>
                <ArrowUpRight
                  size={20}
                  className="text-slate-300 transition group-hover:text-blue-600"
                />
              </div>

              <p className="mt-5 text-sm font-medium text-slate-500">
                {stat.title}
              </p>

              <h2 className="mt-1 text-4xl font-bold text-slate-800">
                {stat.value}
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                {stat.description}
              </p>
            </Link>
          );
        })}
      </section>

      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-slate-800">
            Módulos do sistema
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Acesse diretamente as áreas de gerenciamento.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((module) => {
            const Icon = module.icon;

            return (
              <Link
                key={module.title}
                href={module.href}
                className="group flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md"
              >
                <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                  <Icon size={25} />
                </div>

                <div className="flex-1">
                  <h3 className="font-semibold text-slate-800">
                    {module.title}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    {module.description}
                  </p>
                </div>

                <ArrowUpRight
                  size={18}
                  className="text-slate-300 group-hover:text-blue-600"
                />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
