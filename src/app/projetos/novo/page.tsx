
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";

export default function NovoProjetoPage() {
  const router = useRouter();
  const supabase = createClient();

  const [data, setData] = useState("");
  const [solicitante, setSolicitante] = useState("");
  const [cliente, setCliente] = useState("");
  const [estado, setEstado] = useState("");
  const [observacao, setObservacao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  async function salvarProjeto(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setSalvando(true);

    const { error } = await supabase
      .from("projects")
      .insert({
        request_date: data,
        requester: solicitante,
        client_id: cliente,
        state: estado,
        observation: observacao || null,
        status: "Em andamento",
      });

    setSalvando(false);

    if (error) {
      setErro(error.message);
      return;
    }

    router.push("/projetos");
    router.refresh();
  }

  return (
    <main className="p-6 max-w-3xl">
      <h1 className="text-2xl font-bold mb-2">
        Novo Projeto
      </h1>

      <p className="text-gray-500 mb-6">
        Preencha os dados para cadastrar um novo projeto.
      </p>

      <form
        onSubmit={salvarProjeto}
        className="bg-white border rounded-lg p-6 space-y-5"
      >
        <div>
          <label className="block font-medium mb-1">
            Data da solicitação *
          </label>
          <input
            type="date"
            required
            value={data}
            onChange={(e) => setData(e.target.value)}
            className="w-full border rounded-md p-2"
          />
        </div>

        <div>
          <label className="block font-medium mb-1">
            Solicitante *
          </label>
          <input
            required
            value={solicitante}
            onChange={(e) => setSolicitante(e.target.value)}
            className="w-full border rounded-md p-2"
            placeholder="Nome do solicitante"
          />
        </div>

        <div>
          <label className="block font-medium mb-1">
            Cliente *
          </label>
          <select
            required
            value={cliente}
            onChange={(e) => setCliente(e.target.value)}
            className="w-full border rounded-md p-2"
          >
            <option value="">Selecione o cliente</option>
            {/*
              A seleção de clientes será carregada
              do cadastro de Clientes na próxima etapa.
            */}
          </select>
        </div>

        <div>
          <label className="block font-medium mb-1">
            Estado *
          </label>
          <select
            required
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
            className="w-full border rounded-md p-2"
          >
            <option value="">Selecione o estado</option>
            {[
              "AC","AL","AP","AM","BA","CE","DF","ES",
              "GO","MA","MT","MS","MG","PA","PB","PR",
              "PE","PI","RJ","RN","RS","RO","RR","SC",
              "SP","SE","TO"
            ].map((uf) => (
              <option key={uf} value={uf}>{uf}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-medium mb-1">
            Observações
          </label>
          <textarea
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            className="w-full border rounded-md p-2"
            rows={4}
          />
        </div>

        {erro && (
          <p className="text-red-600 text-sm">
            Erro ao salvar: {erro}
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={salvando}
            className="bg-blue-600 text-white px-5 py-2 rounded-md disabled:opacity-50"
          >
            {salvando ? "Salvando..." : "Salvar Projeto"}
          </button>

          <button
            type="button"
            onClick={() => router.push("/projetos")}
            className="border px-5 py-2 rounded-md"
          >
            Cancelar
          </button>
        </div>
      </form>
    </main>
  );
}

