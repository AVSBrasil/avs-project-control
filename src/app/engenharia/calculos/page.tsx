
"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import { createClient } from "@/lib/supabase-browser";

import {
  Calculator,
  FolderKanban,
  Upload,
  FileSpreadsheet,
  X,
  CheckCircle2,
  AlertCircle,
  History,
  RefreshCw,
  Search,
  Loader2,
} from "lucide-react";

type Project = {
  id: string;
  project_number: string | number;
  requester: string | null;
  state: string | null;
  status: string | null;
  client_id: string | null;
  client_name: string;
  link_count: number;
};

export default function CalculosPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // CARREGAR PROJETOS DO SUPABASE
  useEffect(() => {
    let active = true;

    async function loadProjects() {
      try {
        setLoading(true);
        setError("");

        const supabase = createClient();

        const { data: projectData, error: projectError } =
          await supabase
            .from("projects")
            .select(
              "id, project_number, requester, state, status, client_id"
            )
            .order("created_at", { ascending: false });

        if (projectError) throw projectError;

        const rows = projectData ?? [];

        const ids = rows.map((p) => p.id);

        let clientsById: Record<string, string> = {};
        let linksByProject: Record<string, number> = {};

        if (ids.length > 0) {
          const { data: clientData, error: clientError } =
            await supabase
              .from("clients")
              .select("id, name");

          if (clientError) throw clientError;

          (clientData ?? []).forEach((client) => {
            clientsById[client.id] = client.name;
          });

          const { data: linkData, error: linkError } =
            await supabase
              .from("links")
              .select("id, project_id")
              .in("project_id", ids);

          if (linkError) throw linkError;

          (linkData ?? []).forEach((link) => {
            linksByProject[link.project_id] =
              (linksByProject[link.project_id] ?? 0) + 1;
          });
        }

        if (!active) return;

        const formattedProjects: Project[] = rows.map((p) => ({
          ...p,
          client_name: p.client_id
            ? clientsById[p.client_id] ?? "Cliente não identificado"
            : "Cliente não informado",
          link_count: linksByProject[p.id] ?? 0,
        }));

        setProjects(formattedProjects);

      } catch (err) {
        console.error("Erro ao carregar projetos:", err);

        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Não foi possível carregar os projetos."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProjects();

    return () => {
      active = false;
    };
  }, []);

  // IMPORTAÇÃO DO ARQUIVO
  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile = event.target.files?.[0];

    setMessage("");

    if (!selectedFile) return;

    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      setFile(null);
      setMessage("Selecione um arquivo CSV do Pathloss.");
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
  }

  function clearFile() {
    setFile(null);
    setMessage("");

    const input = document.getElementById(
      "pathloss-file"
    ) as HTMLInputElement | null;

    if (input) input.value = "";
  }

  const selectedProject = projects.find(
    (project) => project.id === projectId
  );

  return (
    <div className="space-y-6">

      {/* CABEÇALHO */}
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-blue-100 p-3">
          <Calculator className="h-6 w-6 text-[#123b65]" />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-[#123b65]">
            Cálculos de Enlaces
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Importação e controle das revisões dos estudos Pathloss.
          </p>
        </div>
      </div>

      {/* INDICADORES */}
      <div className="grid gap-4 sm:grid-cols-3">

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <FolderKanban className="h-5 w-5 text-blue-600" />
            <span className="text-sm text-slate-500">
              Projeto selecionado
            </span>
          </div>

          <p className="mt-3 text-lg font-semibold text-slate-800">
            {selectedProject
              ? `Projeto ${selectedProject.project_number}`
              : "Aguardando seleção"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
            <span className="text-sm text-slate-500">
              Arquivo de importação
            </span>
          </div>

          <p className="mt-3 text-lg font-semibold text-slate-800">
            {file ? "Arquivo selecionado" : "Não selecionado"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <History className="h-5 w-5 text-violet-600" />
            <span className="text-sm text-slate-500">
              Enlaces no projeto
            </span>
          </div>

          <p className="mt-3 text-lg font-semibold text-slate-800">
            {selectedProject
              ? selectedProject.link_count
              : "—"}
          </p>
        </div>

      </div>

      {/* SELEÇÃO DO PROJETO */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-lg bg-blue-50 p-2">
            <FolderKanban className="h-5 w-5 text-[#123b65]" />
          </div>

          <div>
            <h3 className="font-semibold text-slate-800">
              1. Selecionar projeto
            </h3>

            <p className="text-sm text-slate-500">
              Escolha o projeto que receberá a importação.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Carregando projetos...
          </div>
        ) : error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-red-700">
              <AlertCircle className="h-5 w-5" />
              Erro ao carregar projetos
            </div>

            <p className="mt-2 text-sm text-red-600">
              {error}
            </p>
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
            Nenhum projeto cadastrado foi encontrado.
          </div>
        ) : (
          <>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Projeto
            </label>

            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />

              <select
                value={projectId}
                onChange={(event) => {
                  setProjectId(event.target.value);
                  setFile(null);
                  setMessage("");
                }}
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">
                  Selecione um projeto...
                </option>

                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    Projeto {project.project_number} — {project.client_name} — {project.state ?? "UF não informada"}
                  </option>
                ))}
              </select>
            </div>

            {selectedProject && (
              <div className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">Solicitante</p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {selectedProject.requester || "Não informado"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Cliente</p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {selectedProject.client_name}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Quantidade de enlaces</p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {selectedProject.link_count}
                  </p>
                </div>
              </div>
            )}
          </>
        )}

      </section>

      {/* IMPORTAÇÃO */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-lg bg-emerald-50 p-2">
            <Upload className="h-5 w-5 text-emerald-700" />
          </div>

          <div>
            <h3 className="font-semibold text-slate-800">
              2. Importar arquivo Pathloss
            </h3>

            <p className="text-sm text-slate-500">
              Selecione o CSV contendo os enlaces do projeto.
            </p>
          </div>
        </div>

        <label
          htmlFor="pathloss-file"
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition ${
            !projectId
              ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-60"
              : "cursor-pointer border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40"
          }`}
        >
          <Upload className="mb-3 h-9 w-9 text-slate-400" />

          <span className="font-semibold text-slate-700">
            Clique para selecionar o arquivo CSV
          </span>

          <span className="mt-2 text-xs text-slate-400">
            Arquivo exportado pelo Pathloss
          </span>

          <input
            id="pathloss-file"
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            disabled={!projectId}
            className="hidden"
          />
        </label>

        {!projectId && (
          <p className="mt-2 text-xs text-amber-700">
            Selecione primeiro um projeto para habilitar a importação.
          </p>
        )}

        {file && (
          <div className="mt-4 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <FileSpreadsheet className="h-6 w-6 shrink-0 text-emerald-700" />

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-emerald-900">
                  {file.name}
                </p>

                <p className="text-xs text-emerald-700">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={clearFile}
              className="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-red-600"
              title="Remover arquivo"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}

        {message && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4" />
            {message}
          </div>
        )}

      </section>

      {/* REGRAS */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="mb-5 flex items-center gap-3">
          <RefreshCw className="h-5 w-5 text-[#123b65]" />

          <h3 className="font-semibold text-slate-800">
            3. Regras de atualização
          </h3>
        </div>

        <div className="space-y-3">

          <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
            <div>
              <p className="text-sm font-medium text-slate-800">
                Enlaces sem alteração
              </p>
              <p className="text-xs text-slate-500">
                Manter a revisão atual.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
            <RefreshCw className="mt-0.5 h-5 w-5 text-blue-600" />
            <div>
              <p className="text-sm font-medium text-slate-800">
                Enlaces com alteração
              </p>
              <p className="text-xs text-slate-500">
                Criar nova revisão e preservar o histórico.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-amber-600" />
            <div>
              <p className="text-sm font-medium text-slate-800">
                Enlaces ausentes no CSV
              </p>
              <p className="text-xs text-slate-500">
                Manter a revisão atual e sinalizar como não encontrado.
              </p>
            </div>
          </div>

        </div>

      </section>

      {/* INFORMAÇÃO */}
      <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 text-blue-700" />

          <div>
            <h3 className="font-semibold text-blue-900">
              Próxima etapa
            </h3>

            <p className="mt-1 text-sm text-blue-800">
              Implementar a leitura do CSV, identificação dos enlaces,
              comparação dos parâmetros técnicos e geração das revisões.
              A atualização ficará restrita ao projeto selecionado.
            </p>
          </div>
        </div>
      </section>

    </div>
  );
}
