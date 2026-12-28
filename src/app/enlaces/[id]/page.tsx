
import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EnlaceDetalhesPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: enlace, error } = await supabase
    .from("links")
    .select(`
      id,
      name,
      distance_km,
      status,
      observation,
      project_id,
      site_a:sites!links_site_a_id_fkey (
        id,
        name,
        latitude,
        longitude,
        city,
        state,
        address,
        tower_height
      ),
      site_b:sites!links_site_b_id_fkey (
        id,
        name,
        latitude,
        longitude,
        city,
        state,
        address,
        tower_height
      )
    `)
    .eq("id", id)
    .single();

  if (error || !enlace) {
    notFound();
  }

  const { data: projeto } = await supabase
    .from("projects")
    .select(`
      id,
      project_number,
      requester,
      state,
      status,
      clients!projects_client_id_fkey(name)
    `)
    .eq("id", enlace.project_id)
    .single();

  const siteA = Array.isArray(enlace.site_a)
    ? enlace.site_a[0]
    : enlace.site_a;

  const siteB = Array.isArray(enlace.site_b)
    ? enlace.site_b[0]
    : enlace.site_b;

  const cliente = Array.isArray(projeto?.clients)
    ? projeto.clients[0]
    : projeto?.clients;

  const numeroProjeto = projeto?.project_number != null
    ? String(projeto.project_number).padStart(6, "0")
    : "-";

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

  return (
    <main className="p-6 max-w-6xl mx-auto">

      <div className="mb-6">
        <Link
          href={`/projetos/${enlace.project_id}`}
          className="text-blue-700 hover:underline"
        >
          ← Voltar para o projeto {numeroProjeto}
        </Link>
      </div>

      <div className="bg-white border rounded-xl p-6 mb-6">

        <h1 className="text-2xl font-bold text-blue-900">
          {enlace.name}
        </h1>

        <p className="text-gray-500 mt-2">
          Detalhes técnicos do enlace de rádio
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">

          <div>
            <p className="text-sm text-gray-500">Projeto</p>
            <Link
              href={`/projetos/${enlace.project_id}`}
              className="font-semibold text-blue-700 hover:underline"
            >
              {numeroProjeto}
            </Link>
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
              {projeto?.state || "-"}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Solicitante</p>
            <p className="font-semibold">
              {projeto?.requester || "-"}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Distância</p>
            <p className="font-semibold">
              {enlace.distance_km != null
                ? `${enlace.distance_km} km`
                : "Não informada"}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Status</p>
            <p className="font-semibold">
              {statusLabels[enlace.status] || enlace.status}
            </p>
          </div>

        </div>
      </div>

      <div className="bg-white border rounded-xl p-6 mb-6">

        <h2 className="text-xl font-bold mb-5 text-gray-900">
          Composição do enlace
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {[siteA, siteB].map((site, index) => (

            <div
              key={site?.id || index}
              className="border rounded-lg p-5 bg-gray-50"
            >

              <p className="text-sm font-bold text-blue-700 mb-3">
                {index === 0 ? "SITE A – ORIGEM" : "SITE B – DESTINO"}
              </p>

              <h3 className="text-lg font-bold">
                {site?.name || "Site não encontrado"}
              </h3>

              <div className="space-y-2 mt-4 text-sm">

                <p>
                  <strong>Estado:</strong> {site?.state || "-"}
                </p>

                <p>
                  <strong>Cidade:</strong> {site?.city || "-"}
                </p>

                <p>
                  <strong>Latitude:</strong> {site?.latitude ?? "-"}
                </p>

                <p>
                  <strong>Longitude:</strong> {site?.longitude ?? "-"}
                </p>

                <p>
                  <strong>Endereço:</strong> {site?.address || "-"}
                </p>

                <p>
                  <strong>Altura da torre:</strong>{" "}
                  {site?.tower_height != null
                    ? `${site.tower_height} m`
                    : "-"}
                </p>

              </div>

            </div>

          ))}

        </div>

      </div>

      <div className="bg-white border rounded-xl p-6">

        <h2 className="text-xl font-bold mb-4">
          Observações
        </h2>

        <p className="text-gray-700 whitespace-pre-wrap">
          {enlace.observation || "Nenhuma observação cadastrada."}
        </p>

      </div>

      <div className="mt-6">
        <Link
          href={`/projetos/${enlace.project_id}`}
          className="inline-block bg-blue-700 text-white px-5 py-3 rounded-lg hover:bg-blue-800"
        >
          Voltar ao projeto
        </Link>
      </div>

    </main>
  );
}
