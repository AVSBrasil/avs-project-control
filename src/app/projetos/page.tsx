
import Link from "next/link";
import { createClient } from "@/lib/supabase-server";

export default async function ProjetosPage() {
  const supabase = await createClient();

  const { data: projetos, error } = await supabase
    .from("projects")
    .select(`
      id,
      project_number,
      request_date,
      requester,
      client_id,
      state,
      status,
      clients!projects_client_id_fkey (
        name
      )
    `)
    .order("created_at", { ascending: false });

  const statusLabels: Record<string, string> = {
    Planning: "Planejamento",
    "In Progress": "Em andamento",
    Paused: "Pausado",
    Completed: "Concluído",
    Cancelled: "Cancelado",
  };

  return (
    <main className="p-6">

      {/* CABEÇALHO */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">
            Projetos
          </h1>

          <p className="text-gray-500 mt-1">
            Gerenciamento dos projetos AVS Networks Brasil
          </p>
        </div>

        <Link
          href="/projetos/novo"
          className="bg-blue-700 text-white px-5 py-3 rounded-lg hover:bg-blue-800"
        >
          + Novo Projeto
        </Link>
      </div>

      {/* LISTAGEM */}
      <div className="bg-white rounded-xl border p-6">

        <h2 className="text-lg font-semibold mb-4">
          Projetos cadastrados
        </h2>

        {error ? (

          <div className="text-red-600 py-6">
            Erro ao carregar projetos: {error.message}
          </div>

        ) : !projetos || projetos.length === 0 ? (

          <div className="text-center py-12 text-gray-500">
            Nenhum projeto cadastrado.
          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-sm text-left">

              <thead className="bg-gray-100 text-gray-700">
                <tr>
                  <th className="p-3">Nº do Projeto</th>
                  <th className="p-3">Solicitante</th>
                  <th className="p-3">Cliente</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3">Data da solicitação</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>

              <tbody>
                {projetos.map((projeto) => {

                  const cliente = Array.isArray(projeto.clients)
                    ? projeto.clients[0]
                    : projeto.clients;

                  return (
                    <tr
                      key={projeto.id}
                      className="border-b hover:bg-gray-50"
                    >

                      <td className="p-3 font-bold text-blue-700">
  <Link
    href={`/projetos/${projeto.id}`}
    className="hover:underline cursor-pointer"
  >
    {projeto.project_number != null
      ? String(projeto.project_number).padStart(6, "0")
      : "Abrir projeto"}
  </Link>
</td>

                      <td className="p-3 font-medium">
                        {projeto.requester || "-"}
                      </td>

                      <td className="p-3">
                        {cliente?.name || "Não informado"}
                      </td>

                      <td className="p-3">
                        {projeto.state || "-"}
                      </td>

                      <td className="p-3">
                        {projeto.request_date
                          ? new Date(
                              projeto.request_date + "T00:00:00"
                            ).toLocaleDateString("pt-BR")
                          : "-"}
                      </td>

                      <td className="p-3">
                        <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800">
                          {statusLabels[projeto.status] || projeto.status}
                        </span>
                      </td>

                    </tr>
                  );
                })}
              </tbody>

            </table>

          </div>
        )}

      </div>
    </main>
  );
}
