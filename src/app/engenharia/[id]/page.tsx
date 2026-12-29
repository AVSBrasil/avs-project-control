
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import {
  ArrowLeft,
  Radio,
  MapPin,
  ClipboardList,
  ExternalLink,
} from "lucide-react";

const supabase = createClient();

type Project = {
  id: string;
  project_number: string | null;
  requester: string | null;
  state: string | null;
  status: string | null;
  request_date: string | null;
  client_id: string | null;
  observation: string | null;
};

type LinkItem = {
  id: string;
  project_id: string;
  name: string | null;
  distance_km: number | null;
  status: string | null;
  site_a_id: string;
  site_b_id: string;
};

type Site = {
  id: string;
  name: string;
  state: string;
  city: string | null;
};

type Client = {
  id: string;
  name: string;
};

type Engineering = {
  id: string;
  link_id: string;
  engineering_status: string;
};

export default function EngenhariaProjetoPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;

  const [project, setProject] = useState<Project | null>(null);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [engineering, setEngineering] = useState<Engineering[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError("");

      const projectResult = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId)
        .single();

      if (projectResult.error) {
        setError(projectResult.error.message);
        setLoading(false);
        return;
      }

      const projectData = projectResult.data as Project;
      setProject(projectData);

      const [
        linksResult,
        sitesResult,
        clientsResult,
        engineeringResult,
      ] = await Promise.all([
        supabase
          .from("links")
          .select("*")
          .eq("project_id", projectId),

        supabase
          .from("sites")
          .select("id, name, state, city"),

        supabase
          .from("clients")
          .select("id, name"),

        supabase
          .from("link_engineering")
          .select("id, link_id, engineering_status"),
      ]);

      const queryError =
        linksResult.error ||
        sitesResult.error ||
        clientsResult.error ||
        engineeringResult.error;

      if (queryError) {
        setError(queryError.message);
        setLoading(false);
        return;
      }

      setLinks(linksResult.data || []);
      setSites(sitesResult.data || []);
      setClients(clientsResult.data || []);
      setEngineering(engineeringResult.data || []);

      setLoading(false);
    }

    if (projectId) {
      loadData();
    }
  }, [projectId]);

  const getSiteName = (siteId: string) => {
    const site = sites.find((item) => item.id === siteId);

    if (!site) return "Site não identificado";

    return `${site.name} - ${site.state}`;
  };

  const getClientName = () => {
    return (
      clients.find(
        (client) => client.id === project?.client_id
      )?.name || "Não informado"
    );
  };

  const getEngineeringStatus = (linkId: string) => {
    return (
      engineering.find((item) => item.link_id === linkId)
        ?.engineering_status || "Aguardando Engenharia"
    );
  };

  const getStatusStyle = (status: string) => {
    if (status === "Análise concluída") {
      return "bg-green-50 text-green-700";
    }

    if (status === "Em análise" || status === "Em cálculo") {
      return "bg-blue-50 text-blue-700";
    }

    return "bg-amber-50 text-amber-700";
  };

  if (loading) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center text-slate-500">
        Carregando projeto...
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="space-y-4">
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || "Projeto não encontrado."}
        </p>

        <Link
          href="/engenharia"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700"
        >
          <ArrowLeft size={16} />
          Voltar para Engenharia
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* CABEÇALHO */}
      <div>
        <Link
          href="/engenharia"
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:underline"
        >
          <ArrowLeft size={16} />
          Voltar para Engenharia
        </Link>

        <h2 className="text-2xl font-bold text-[#123b65]">
          Projeto {project.project_number || ""}
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Detalhamento e acompanhamento da Engenharia.
        </p>
      </div>

      {/* DADOS DO PROJETO */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">

        <h3 className="mb-5 font-semibold text-[#123b65]">
          Dados gerais do projeto
        </h3>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          <div>
            <p className="text-xs text-slate-500">Número do projeto</p>
            <p className="mt-1 font-semibold">
              {project.project_number || "-"}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Cliente</p>
            <p className="mt-1 font-semibold">
              {getClientName()}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Estado</p>
            <p className="mt-1 font-semibold">
              {project.state || "-"}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Solicitante</p>
            <p className="mt-1 font-semibold">
              {project.requester || "-"}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Data da solicitação</p>
            <p className="mt-1 font-semibold">
              {project.request_date
                ? new Date(
                    project.request_date + "T12:00:00"
                  ).toLocaleDateString("pt-BR")
                : "-"}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Status do projeto</p>
            <p className="mt-1 font-semibold">
              {project.status || "-"}
            </p>
          </div>

        </div>

        {project.observation && (
          <div className="mt-5 border-t pt-4">
            <p className="text-xs text-slate-500">Observações</p>
            <p className="mt-1 text-sm text-slate-700">
              {project.observation}
            </p>
          </div>
        )}

      </div>

      {/* RESUMO */}
      <div className="grid gap-4 sm:grid-cols-2">

        <div className="rounded-xl border bg-white p-5">
          <Radio className="mb-3 text-blue-700" size={24} />
          <p className="text-sm text-slate-500">
            Total de enlaces
          </p>
          <p className="mt-1 text-2xl font-bold text-[#123b65]">
            {links.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <ClipboardList className="mb-3 text-blue-700" size={24} />
          <p className="text-sm text-slate-500">
            Fichas de Engenharia cadastradas
          </p>
          <p className="mt-1 text-2xl font-bold text-[#123b65]">
            {engineering.filter((item) =>
              links.some((link) => link.id === item.link_id)
            ).length}
          </p>
        </div>

      </div>

      {/* LISTA DE ENLACES */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">

        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="font-semibold text-[#123b65]">
            Enlaces do projeto
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            Cada enlace possui sua própria análise técnica.
          </p>
        </div>

        {links.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            Nenhum enlace cadastrado neste projeto.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">

            {links.map((link) => {
              const status = getEngineeringStatus(link.id);

              return (
                <div
                  key={link.id}
                  className="p-5 transition-colors hover:bg-slate-50"
                >

                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

                    <div className="min-w-0 flex-1">

                      <div className="flex flex-wrap items-center gap-3">
                        <h4 className="font-semibold text-[#123b65]">
                          {link.name || "Enlace sem identificação"}
                        </h4>

                        <span className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(status)}`}>
                          {status}
                        </span>
                      </div>

                      <div className="mt-3 grid gap-3 sm:grid-cols-2">

                        <div className="flex items-start gap-2">
                          <MapPin
                            size={17}
                            className="mt-0.5 shrink-0 text-slate-400"
                          />
                          <div>
                            <p className="text-[11px] text-slate-400">
                              Site A
                            </p>
                            <p className="text-sm text-slate-700">
                              {getSiteName(link.site_a_id)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-2">
                          <MapPin
                            size={17}
                            className="mt-0.5 shrink-0 text-slate-400"
                          />
                          <div>
                            <p className="text-[11px] text-slate-400">
                              Site B
                            </p>
                            <p className="text-sm text-slate-700">
                              {getSiteName(link.site_b_id)}
                            </p>
                          </div>
                        </div>

                      </div>

                      <p className="mt-3 text-xs text-slate-500">
                        Distância: {link.distance_km != null
                          ? `${link.distance_km} km`
                          : "Não informada"}
                      </p>

                    </div>

                    <div className="shrink-0">
                      <Link
                          href={`/engenharia/${projectId}/enlace/${link.id}`}
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#123b65] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#194d80]"
                      >
                        Ficha técnica
                        <ExternalLink size={16} />
                      </Link>
                    </div>

                  </div>

                </div>
              );
            })}

          </div>
        )}

      </div>

    </div>
  );
}
