
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-browser";
import { ClipboardList, FolderOpen, Radio } from "lucide-react";

const supabase = createClient();

type Project = {
  id: string;
  project_number: string | null;
  requester: string | null;
  state: string | null;
  status: string | null;
  request_date: string | null;
  client_id: string | null;
};

type LinkItem = {
  id: string;
  project_id: string;
};

type Client = {
  id: string;
  name: string;
};

export default function EngenhariaPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError("");

      const [projectsResult, linksResult, clientsResult] =
        await Promise.all([
          supabase
            .from("projects")
            .select(
              "id, project_number, requester, state, status, request_date, client_id"
            )
            .order("created_at", { ascending: false }),

          supabase
            .from("links")
            .select("id, project_id"),

          supabase
            .from("clients")
            .select("id, name"),
        ]);

      if (
        projectsResult.error ||
        linksResult.error ||
        clientsResult.error
      ) {
        setError(
          projectsResult.error?.message ||
          linksResult.error?.message ||
          clientsResult.error?.message ||
          "Erro ao carregar os dados."
        );
        setLoading(false);
        return;
      }

      setProjects(projectsResult.data || []);
      setLinks(linksResult.data || []);
      setClients(clientsResult.data || []);
      setLoading(false);
    }

    loadData();
  }, []);

  const getClientName = (clientId: string | null) => {
    return (
      clients.find((client) => client.id === clientId)?.name ||
      "Não informado"
    );
  };

  const getLinkCount = (projectId: string) => {
    return links.filter((link) => link.project_id === projectId).length;
  };

  const getEngineeringStatus = (projectId: string) => {
    const projectLinks = links.filter(
      (link) => link.project_id === projectId
    );

    if (projectLinks.length === 0) {
      return "Sem enlaces";
    }

    const completedLinks = projectLinks.filter((link) =>
      engineeringLinkIds.has(link.id)
    );

    if (completedLinks.length === projectLinks.length) {
      return "Em análise técnica";
    }

    return "Aguardando análise";
  };

  const [engineeringLinkIds, setEngineeringLinkIds] =
    useState<Set<string>>(new Set());

  useEffect(() => {
    async function loadEngineering() {
      const { data } = await supabase
        .from("link_engineering")
        .select("link_id");

      setEngineeringLinkIds(
        new Set((data || []).map((item) => item.link_id))
      );
    }

    loadEngineering();
  }, []);

  if (loading) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center text-slate-500">
        Carregando projetos...
      </div>
    );
  }

  return (
    <div className="space-y-6">

      <div>
        <h2 className="text-2xl font-bold text-[#123b65]">
          Engenharia
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Projetos e enlaces disponíveis para análise técnica.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">

        <div className="rounded-xl border bg-white p-5">
          <FolderOpen className="mb-3 text-blue-700" size={24} />
          <p className="text-sm text-slate-500">Total de projetos</p>
          <p className="mt-1 text-2xl font-bold text-[#123b65]">
            {projects.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <Radio className="mb-3 text-blue-700" size={24} />
          <p className="text-sm text-slate-500">Total de enlaces</p>
          <p className="mt-1 text-2xl font-bold text-[#123b65]">
            {links.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <ClipboardList className="mb-3 text-blue-700" size={24} />
          <p className="text-sm text-slate-500">Projetos com enlaces</p>
          <p className="mt-1 text-2xl font-bold text-[#123b65]">
            {projects.filter((p) => getLinkCount(p.id) > 0).length}
          </p>
        </div>

      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Erro: {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">

        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="font-semibold text-[#123b65]">
            Projetos para análise
          </h3>
        </div>

        {projects.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            Nenhum projeto cadastrado.
          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Projeto</th>
                  <th className="px-5 py-4">Cliente</th>
                  <th className="px-5 py-4">Estado</th>
                  <th className="px-5 py-4">Solicitação</th>
                  <th className="px-5 py-4">Enlaces</th>
                  <th className="px-5 py-4">Engenharia</th>
                  <th className="px-5 py-4">Ação</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {projects.map((project) => (
                  <tr key={project.id} className="hover:bg-slate-50">

                    <td className="px-5 py-4 font-semibold text-[#123b65]">
                      {project.project_number || "Sem número"}
                    </td>

                    <td className="px-5 py-4">
                      {getClientName(project.client_id)}
                    </td>

                    <td className="px-5 py-4">
                      {project.state || "-"}
                    </td>

                    <td className="px-5 py-4">
                      {project.request_date
                        ? new Date(
                            project.request_date + "T12:00:00"
                          ).toLocaleDateString("pt-BR")
                        : "-"}
                    </td>

                    <td className="px-5 py-4">
                      {getLinkCount(project.id)}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                        {getEngineeringStatus(project.id)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <Link
                        href={`/engenharia/${project.id}`}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        Abrir projeto
                      </Link>
                    </td>

                  </tr>
                ))}

              </tbody>
            </table>

          </div>
        )}

      </div>

    </div>
  );
}
