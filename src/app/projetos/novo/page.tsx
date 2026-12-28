
"use client";

import { useState } from "react";

export default function NovoProjetoPage() {
  const [numero, setNumero] = useState("");
  const [data, setData] = useState("");
  const [solicitante, setSolicitante] = useState("");
  const [cliente, setCliente] = useState("");
  const [estado, setEstado] = useState("");
  const [observacao, setObservacao] = useState("");

  return (
    <main className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">
        Novo Projeto
      </h1>

      <p className="text-gray-500 mb-8">
        Cadastro de projetos AVS Networks Brasil
      </p>

      <div className="bg-white border rounded-xl p-6 space-y-5">

        <div>
          <label className="block font-medium mb-2">
            Número do Projeto *
          </label>
          <input
            type="number"
            value={numero}
            onChange={(e) => setNumero(e.target.value)}
            className="w-full border rounded-lg p-3"
            placeholder="Digite o número do projeto"
            required
          />
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          <div>
            <label className="block font-medium mb-2">
              Data da Solicitação
            </label>
            <input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="w-full border rounded-lg p-3"
            />
          </div>

          <div>
            <label className="block font-medium mb-2">
              Solicitante
            </label>
            <input
              value={solicitante}
              onChange={(e) => setSolicitante(e.target.value)}
              className="w-full border rounded-lg p-3"
              placeholder="Nome do solicitante"
            />
          </div>
        </div>

        <div>
          <label className="block font-medium mb-2">
            Cliente
          </label>
          <input
            value={cliente}
            onChange={(e) => setCliente(e.target.value)}
            className="w-full border rounded-lg p-3"
            placeholder="Nome do cliente"
          />
        </div>

        <div>
          <label className="block font-medium mb-2">
            Estado
          </label>
          <select
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
            className="w-full border rounded-lg p-3"
          >
            <option value="">Selecione</option>
            {[
              "AC","AL","AP","AM","BA","CE","DF","ES","GO",
              "MA","MT","MS","MG","PA","PB","PR","PE","PI",
              "RJ","RN","RS","RO","RR","SC","SP","SE","TO"
            ].map((uf) => (
              <option key={uf} value={uf}>{uf}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-medium mb-2">
            Observações
          </label>
          <textarea
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            className="w-full border rounded-lg p-3"
            rows={4}
            placeholder="Observações do projeto"
          />
        </div>

        <div className="border-t pt-5">
          <h2 className="text-lg font-semibold mb-3">
            Sites do projeto
          </h2>
          <p className="text-gray-500">
            A inclusão e a verificação de sites serão implementadas na próxima etapa.
          </p>
        </div>

        <button
          type="button"
          className="bg-blue-700 text-white px-6 py-3 rounded-lg"
          disabled
        >
          Salvar Projeto
        </button>
      </div>
    </main>
  );
}
