
"use client";

import { useEffect, useState, type FormEvent } from "react";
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

  const [clientes, setClientes] = useState<
    { id: string; name: string }[]
  >([]);

  const [carregandoClientes, setCarregandoClientes] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarClientes() {
      const { data, error } = await supabase
        .from("clients")
        .select("id, name")
        .eq("active", true)
        .order("name");

      if (error) {
        setErro("Erro ao carregar clientes: " + error.message);
      } else {
        setClientes(data || []);
      }

      setCarregandoClientes(false);
    }

    carregarClientes();
  }, []);

  async function salvarProjeto(e: FormEvent) {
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
      setErro("Erro ao salvar projeto: " + error.message);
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
            disabled={carregandoClientes}
          >
            <option value="">
              {carregandoClientes
                ? "Carregando clientes..."
                : "Selecione o cliente"}
            </option>

            {clientes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {!carregandoClientes && clientes.length === 0 && (
            <p className="text-sm text-red-600 mt-1">
              Nenhum cliente ativo cadastrado.
            </p>
          )}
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
              <option key={uf} value={uf}>
                {uf}
              </option>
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
            {erro}
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={salvando || carregandoClientes || clientes.length === 0}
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
