
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function NovoEnlacePage() {
  const router = useRouter();

  const [projects, setProjects] = useState<any[]>([]);
  const [sites, setSites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [projectId, setProjectId] = useState("");
  const [name, setName] = useState("");
  const [siteA, setSiteA] = useState("");
  const [siteB, setSiteB] = useState("");
  const [distance, setDistance] = useState("");
  const [status, setStatus] = useState("Pendente");
  const [observation, setObservation] = useState("");

  useEffect(() => {
    async function loadData() {
      const [projectResult, siteResult] = await Promise.all([
        supabase
          .from("projects")
          .select("id, requester, state, status")
          .order("created_at", { ascending: false }),

        supabase
          .from("sites")
          .select("id, name, state")
          .order("name")
      ]);

      if (projectResult.error || siteResult.error) {
        setError(
          projectResult.error?.message ||
          siteResult.error?.message ||
          "Erro ao carregar dados."
        );
      } else {
        setProjects(projectResult.data || []);
        setSites(siteResult.data || []);
      }

      setLoading(false);
    }

    loadData();
  }, []);

  // Identifica o projeto selecionado
  const selectedProject = projects.find(
  p => String(p.id) === String(projectId)
);

  // Identifica o estado do projeto
  const projectState = String(
  selectedProject?.state || ""
).trim().toUpperCase();

  // Exibe somente sites do mesmo estado do projeto
  const filteredSites = projectState
    ? sites.filter(
        s =>
          s.state?.trim().toUpperCase() === projectState
      )
    : [];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!projectId || !name.trim() || !siteA || !siteB) {
      setError(
        "Preencha o projeto, identificação e os dois sites."
      );
      return;
    }

    if (siteA === siteB) {
      setError("O Site A e o Site B devem ser diferentes.");
      return;
    }

    // Validação adicional do estado dos sites
    const selectedSiteA = filteredSites.find(
      s => s.id === siteA
    );

    const selectedSiteB = filteredSites.find(
      s => s.id === siteB
    );

    if (!selectedSiteA || !selectedSiteB) {
      setError(
        "Os dois sites devem pertencer ao mesmo estado do projeto."
      );
      return;
    }

    setSaving(true);

    const { error } = await supabase.from("links").insert({
      project_id: projectId,
      name: name.trim(),
      site_a_id: siteA,
      site_b_id: siteB,
      distance_km: distance ? Number(distance) : null,
      status,
      observation: observation || null
    });

    setSaving(false);

    if (error) {
      setError("Erro ao salvar enlace: " + error.message);
      return;
    }

    router.push("/enlaces");
    router.refresh();
  }

  const inputStyle = {
    width: "100%",
    padding: 12,
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    marginTop: 6,
    marginBottom: 16,
    background: "white",
    color: "#1e293b"
  };

  if (loading) {
    return (
      <main style={{ padding: 35 }}>
        Carregando projetos e sites...
      </main>
    );
  }

  return (
    <main style={{ padding: 35, maxWidth: 800 }}>
      <h1 style={{ fontSize: 28, fontWeight: "bold" }}>
        Novo Enlace
      </h1>

      <p style={{ color: "#64748b", marginBottom: 25 }}>
        Cadastro de enlace de rádio do projeto.
      </p>

      <form onSubmit={handleSubmit}>
        <label>Projeto *</label>

        <select
          style={inputStyle}
          value={projectId}
          onChange={e => {
            setProjectId(e.target.value);
            setSiteA("");
            setSiteB("");
            setError("");
          }}
          required
        >
          <option value="">Selecione o projeto</option>

          {projects.map(p => (
            <option key={p.id} value={p.id}>
              {p.requester || "Projeto"} - {p.state || ""}
            </option>
          ))}
        </select>

        {selectedProject && (
          <p style={{
            color: "#2563eb",
            fontSize: 13,
            marginTop: -8,
            marginBottom: 18
          }}>
            Estado selecionado: <strong>{projectState}</strong>
          </p>
        )}

        <label>Identificação do enlace *</label>

        <input
          style={inputStyle}
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Ex.: Enlace Site A - Site B"
          required
        />

        <label>Site A *</label>

        <select
          style={inputStyle}
          value={siteA}
          onChange={e => {
            setSiteA(e.target.value);
            setSiteB("");
          }}
          required
          disabled={!projectId || filteredSites.length === 0}
        >
          <option value="">
            {!projectId
              ? "Selecione primeiro o projeto"
              : filteredSites.length === 0
                ? "Nenhum site cadastrado neste estado"
                : "Selecione o Site A"}
          </option>

          {filteredSites.map(s => (
            <option key={s.id} value={s.id}>
              {s.name} - {s.state}
            </option>
          ))}
        </select>

        <label>Site B *</label>

        <select
          style={inputStyle}
          value={siteB}
          onChange={e => setSiteB(e.target.value)}
          required
          disabled={!siteA}
        >
          <option value="">
            {siteA
              ? "Selecione o Site B"
              : "Selecione primeiro o Site A"}
          </option>

          {filteredSites
            .filter(s => s.id !== siteA)
            .map(s => (
              <option key={s.id} value={s.id}>
                {s.name} - {s.state}
              </option>
            ))}
        </select>

        <label>Distância (km)</label>

        <input
          type="number"
          step="0.01"
          min="0.01"
          style={inputStyle}
          value={distance}
          onChange={e => setDistance(e.target.value)}
          placeholder="Ex.: 42.50"
        />

        <label>Status</label>

        <select
          style={inputStyle}
          value={status}
          onChange={e => setStatus(e.target.value)}
        >
          <option value="Pendente">Pendente</option>
          <option value="Em andamento">Em andamento</option>
          <option value="Ativo">Ativo</option>
          <option value="Concluído">Concluído</option>
          <option value="Cancelado">Cancelado</option>
        </select>

        <label>Observações</label>

        <textarea
          style={{ ...inputStyle, minHeight: 100 }}
          value={observation}
          onChange={e => setObservation(e.target.value)}
        />

        {error && (
          <p style={{
            color: "#dc2626",
            marginTop: 15,
            marginBottom: 15
          }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          style={{
            marginTop: 25,
            padding: "13px 25px",
            background: "#123b65",
            color: "white",
            border: 0,
            borderRadius: 8,
            cursor: saving ? "not-allowed" : "pointer"
          }}
        >
          {saving ? "Salvando..." : "Salvar Enlace"}
        </button>

        <button
          type="button"
          onClick={() => router.push("/enlaces")}
          style={{
            marginLeft: 12,
            padding: "13px 25px",
            borderRadius: 8,
            border: "1px solid #cbd5e1",
            cursor: "pointer"
          }}
        >
          Cancelar
        </button>
      </form>
    </main>
  );
}
