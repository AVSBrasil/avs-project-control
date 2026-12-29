
"use client";

import { useState } from "react";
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
} from "lucide-react";

export default function CalculosPage() {
  const [project, setProject] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");

  function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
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

  return (
    <div className="space-y-6">

      {/* CABEÇALHO */}
      <div>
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
      </div>

      {/* RESUMO */}
      <div className="grid gap-4 sm:grid-cols-3">

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <FolderKanban className="h-5 w-5 text-blue-600" />
            <span className="text-sm text-slate-500">
              Projeto selecionado
            </span>
          </div>
          <p className="mt-3 text-lg font-semibold text-slate-800">
            Aguardando seleção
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
              Controle de revisões
            </span>
          </div>
          <p className="mt-3 text-lg font-semibold text-slate-800">
            Por projeto e enlace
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

        <label className="mb-2 block text-sm font-medium text-slate-700">
          Nome do projeto
        </label>

        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />

          <input
            type="text"
            value={project}
            onChange={(event) => setProject(event.target.value)}
            placeholder="Seleção de projetos será conectada ao cadastro..."
            className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <p className="mt-2 text-xs text-slate-400">
          Nesta etapa, o campo é provisório. Na próxima etapa,
          os projetos serão carregados automaticamente do Supabase.
        </p>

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
          className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center transition hover:border-blue-400 hover:bg-blue-50/40"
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
            className="hidden"
          />
        </label>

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
            <AlertCircle className="h-4 w-4 shrink-0" />
            {message}
          </div>
        )}

      </section>

      {/* REGRAS DE IMPORTAÇÃO */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="mb-5 flex items-center gap-3">
          <RefreshCw className="h-5 w-5 text-[#123b65]" />

          <div>
            <h3 className="font-semibold text-slate-800">
              3. Regras de atualização
            </h3>
            <p className="text-sm text-slate-500">
              Critérios que serão aplicados na comparação dos enlaces.
            </p>
          </div>
        </div>

        <div className="space-y-3">

          <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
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
            <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
            <div>
              <p className="text-sm font-medium text-slate-800">
                Enlaces com alteração
              </p>
              <p className="text-xs text-slate-500">
                Criar uma nova revisão, preservando o histórico.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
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

      {/* PRÓXIMA ETAPA */}
      <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">

        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />

          <div>
            <h3 className="font-semibold text-blue-900">
              Próxima etapa
            </h3>

            <p className="mt-1 text-sm text-blue-800">
              Implementar a seleção automática dos projetos,
              leitura completa do CSV, identificação dos enlaces
              e comparação das revisões antes de confirmar a importação.
            </p>
          </div>
        </div>

      </section>

    </div>
  );
}
