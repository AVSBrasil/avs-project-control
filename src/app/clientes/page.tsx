
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-browser";

const supabase = createClient();

type Client = {
  id: string;
  name: string;
  document: string | null;
  active: boolean;
  created_at: string;
};

export default function ClientesPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [name, setName] = useState("");
  const [document, setDocument] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadClients() {
    setLoading(true);

    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .order("name");

    if (error) {
      setMessage("Erro ao carregar clientes: " + error.message);
    } else {
      setClients((data || []) as Client[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadClients();
  }, []);

  async function saveClient(e: React.FormEvent) {
    e.preventDefault();

    setSaving(true);
    setMessage("");

    if (!name.trim()) {
      setMessage("Informe o nome do cliente.");
      setSaving(false);
      return;
    }

    const { error } = await supabase
      .from("clients")
      .insert({
        name: name.trim(),
        document: document.trim() || null,
        active: true,
      });

    if (error) {
      setMessage("Erro ao cadastrar cliente: " + error.message);
    } else {
      setMessage("Cliente cadastrado com sucesso!");
      setName("");
      setDocument("");
      await loadClients();
    }

    setSaving(false);
  }

  return (
    <main style={{ padding: 35, maxWidth: 1100, margin: "auto" }}>
      <h1 style={{ color: "#123b65" }}>
        Clientes
      </h1>

      <p style={{ color: "#64748b" }}>
        Cadastro e gerenciamento dos clientes AVS Networks Brasil.
      </p>

      <h2 style={{ color: "#123b65", marginTop: 30 }}>
        Novo Cliente
      </h2>

      <form onSubmit={saveClient}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))",
            gap: 18,
            marginTop: 20,
          }}
        >
          <label>
            Nome do cliente *
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome da empresa"
              style={{
                display: "block",
                width: "100%",
                padding: 12,
                marginTop: 6,
                border: "1px solid #cbd5e1",
                borderRadius: 7,
              }}
            />
          </label>

          <label>
            CNPJ / CPF
            <input
              value={document}
              onChange={(e) => setDocument(e.target.value)}
              placeholder="Informe o documento"
              style={{
                display: "block",
                width: "100%",
                padding: 12,
                marginTop: 6,
                border: "1px solid #cbd5e1",
                borderRadius: 7,
              }}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={saving || loading}
          style={{
            marginTop: 22,
            padding: "13px 28px",
            background: "#123b65",
            color: "white",
            border: 0,
            borderRadius: 8,
            cursor: "pointer",
          }}
        >
          {saving ? "Salvando..." : "Cadastrar Cliente"}
        </button>
      </form>

      {message && (
        <p style={{ marginTop: 18, fontWeight: 600 }}>
          {message}
        </p>
      )}

      <hr style={{ margin: "40px 0" }} />

      <h2 style={{ color: "#123b65" }}>
        Clientes cadastrados
      </h2>

      {loading ? (
        <p>Carregando clientes...</p>
      ) : clients.length === 0 ? (
        <p>Nenhum cliente cadastrado.</p>
      ) : (
        <div style={{ overflowX: "auto", marginTop: 20 }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
            }}
          >
            <thead style={{ background: "#f1f5f9" }}>
              <tr>
                <th style={{ padding: 14 }}>Cliente</th>
                <th style={{ padding: 14 }}>CNPJ / CPF</th>
                <th style={{ padding: 14 }}>Situação</th>
              </tr>
            </thead>

            <tbody>
              {clients.map((client) => (
                <tr key={client.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: 14, fontWeight: 600 }}>
                    {client.name}
                  </td>

                  <td style={{ padding: 14 }}>
                    {client.document || "-"}
                  </td>

                  <td style={{ padding: 14 }}>
                    <span
                      style={{
                        padding: "5px 12px",
                        borderRadius: 20,
                        background: client.active ? "#dcfce7" : "#fee2e2",
                        color: client.active ? "#166534" : "#991b1b",
                      }}
                    >
                      {client.active ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
