
import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ProjetoDetalhesPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: projeto, error } = await supabase
    .from("projects")
    .select(`
      id,
      project_number,
      request_date,
      requester,
      state,
      status,
      clients!projects_client_id_fkey(name)
    `)
    .eq("id", id)
    .single();

  if (error || !projeto) {
    notFound();
  }

  const { data: enlaces, error: enlacesError } = await supabase
    .from("links")
    .select(`
      id,
      name,
      distance_km,
      status,
      site_a:sites!links_site_a_id_fkey(name, city, state),
      site_b:sites!links_site_b_id_fkey(name, city, state)
    `)
    .eq("project_id", id)
    .order("created_at", { ascending: false });

  const cliente = Array.isArray(projeto.clients)
    ? projeto.clients[0]
    : projeto.clients;

  const statusLabels: Record<string, string> = {
    Planning: "Planejamento",
    "In Progress": "Em andamento",
    Paused: "Pausado",
    Completed: "Concluído",
    Cancelled: "Cancelado",
    Planejado: "Planejado",
    "Em andamento": "Em andamento",
    Concluído: "Concluído",
    Cancelado: "Cancelado",
  };

  const numeroProjeto = projeto.project_number != null
    ? String(projeto.project_number).padStart(6, "0")
    : "-";

  return (
    <main className="p-6 max-w-6xl mx-auto">

      <div className="mb-6">
        <Link
          href="/projetos"
          className="text-blue-700 hover:underline"
        >
          ← Voltar para projetos
        </Link>
      </div>

      <div className="bg-white border rounded-xl p-6 mb-6">

        <h1 className="text-2xl font-bold text-gray-900">
          Projeto {numeroProjeto}
        </h1>

        <p className="text-gray-500 mt-1">
          Detalhes e enlaces vinculados ao projeto
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">

          <div>
            <p className="text-sm text-gray-500">Solicitante</p>
            <p className="font-semibold">
              {projeto.requester || "-"}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Cliente</p>
            <p className="font-semibold">
              {cliente?.name || "Não informado"}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Estado</p>
            <p className="font-semibold">
              {projeto.state || "-"}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">
              Data da solicitação
            </p>
            <p className="font-semibold">
              {projeto.request_date
                ? new Date(
                    projeto.request_date + "T00:00:00"
                  ).toLocaleDateString("pt-BR")
                : "-"}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Status</p>
            <p className="font-semibold">
              {statusLabels[projeto.status] || projeto.status}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Número</p>
            <p className="font-semibold">
              {numeroProjeto}
            </p>
          </div>

        </div>
      </div>

      <div className="bg-white border rounded-xl p-6">

        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold text-gray-900">
            Enlaces vinculados
          </h2>

          <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold">
            {enlaces?.length || 0} enlace(s)
          </span>
        </div>

        {enlacesError ? (

          <p className="text-red-600">
            Erro ao carregar enlaces: {enlacesError.message}
          </p>

        ) : !enlaces || enlaces.length === 0 ? (

          <div className="text-center py-10 text-gray-500">
            Nenhum enlace cadastrado para este projeto.
          </div>

        ) : (

          <div className="space-y-4">

            {enlaces.map((enlace) => {

              const siteA = Array.isArray(enlace.site_a)
                ? enlace.site_a[0]
                : enlace.site_a;

              const siteB = Array.isArray(enlace.site_b)
                ? enlace.site_b[0]
                : enlace.site_b;

              return (
                <div
                  key={enlace.id}
                  className="border rounded-lg p-5 hover:bg-gray-50"
                >

                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">

                    <div>
                      <h3 className="font-bold text-blue-800 text-lg">
                        {enlace.name}
                      </h3>

                      <p className="text-sm text-gray-500 mt-1">
                        {enlace.distance_km != null
                          ? `${enlace.distance_km} km`
                          : "Distância não informada"}
                      </p>
                    </div>

                    <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-sm">
                      {statusLabels[enlace.status] || enlace.status}
                    </span>

                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">

                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">
                        SITE A – ORIGEM
                      </p>

                      <p className="font-semibold">
                        {siteA?.name || "Site não encontrado"}
                      </p>

                      <p className="text-sm text-gray-500">
                        {[siteA?.city, siteA?.state]
                          .filter(Boolean)
                          .join(" - ")}
                      </p>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">
                        SITE B – DESTINO
                      </p>

                      <p className="font-semibold">
                        {siteB?.name || "Site não encontrado"}
                      </p>

                      <p className="text-sm text-gray-500">
                        {[siteB?.city, siteB?.state]
                          .filter(Boolean)
                          .join(" - ")}
                      </p>
                    </div>

                  </div>

                  <div className="mt-4">
                    <Link
                      href={`/enlaces/${enlace.id}`}
                      className="inline-block bg-blue-700 text-white px-4 py-2 rounded-lg hover:bg-blue-800 text-sm"
                    >
                      Ver detalhes do enlace →
                    </Link>
                  </div>

                </div>
              );
            })}

          </div>
        )}

      </div>

    </main>
  );
}
