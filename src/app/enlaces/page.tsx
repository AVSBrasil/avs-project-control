
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-browser";

const supabase = createClient();

type Project = {
  id: string;
  project_number: number | null;
  requester?: string | null;
  state?: string | null;
  status?: string | null;
};

type Site = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  city?: string | null;
  state?: string | null;
};

type Link = {
  id: string;
  project_id: string;
  site_a_id: string;
  site_b_id: string;
  name: string;
  distance_km: number | null;
  status: string;
  observation: string | null;
};

const emptyForm = {
  project_id: "",
  site_a_id: "",
  site_b_id: "",
  status: "Planejado",
  observation: "",
};

function normalizeState(state?: string | null) {
  return (state || "").trim().toUpperCase();
}

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const R = 6371;
  const rad = (value: number) => (value * Math.PI) / 180;

  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) *
      Math.cos(rad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function EnlacesPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [links, setLinks] = useState<Link[]>([]);

  const [form, setForm] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadData() {
    setLoading(true);
    setMessage("");

    const [projectsResult, sitesResult, linksResult] =
      await Promise.all([
        supabase
          .from("projects")
          .select("id, project_number, requester, state, status")
          .order("created_at", { ascending: false }),

        supabase.from("sites").select("*").order("name"),

        supabase
          .from("links")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

    if (projectsResult.error) {
      setMessage("Erro ao carregar projetos: " + projectsResult.error.message);
    } else {
      setProjects((projectsResult.data || []) as Project[]);
    }

    if (sitesResult.error) {
      setMessage("Erro ao carregar sites: " + sitesResult.error.message);
    } else {
      setSites((sitesResult.data || []) as Site[]);
    }

    if (linksResult.error) {
      setMessage("Erro ao carregar enlaces: " + linksResult.error.message);
    } else {
      setLinks((linksResult.data || []) as Link[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function update(field: string, value: string) {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  // Projeto selecionado
  const selectedProject = projects.find(
    (project) => project.id === form.project_id
  );

  // Estado do projeto selecionado
  const projectState = normalizeState(selectedProject?.state);

  // Sites disponíveis somente no estado do projeto
  const filteredSites = selectedProject && projectState
    ? sites.filter(
        (site) => normalizeState(site.state) === projectState
      )
    : [];

  // Sites selecionados
  const selectedSiteA = sites.find(
    (site) => site.id === form.site_a_id
  );

  const selectedSiteB = sites.find(
    (site) => site.id === form.site_b_id
  );

  const generatedName =
    selectedSiteA && selectedSiteB
      ? `${selectedSiteA.name} - ${selectedSiteB.name}`
      : "";

  const distance =
    selectedSiteA && selectedSiteB
      ? calculateDistance(
          Number(selectedSiteA.latitude),
          Number(selectedSiteA.longitude),
          Number(selectedSiteB.latitude),
          Number(selectedSiteB.longitude)
        )
      : null;

  async function saveLink(e: React.FormEvent) {
    e.preventDefault();

    setSaving(true);
    setMessage("");

    if (!form.project_id || !form.site_a_id || !form.site_b_id) {
      setMessage("Preencha todos os campos obrigatórios.");
      setSaving(false);
      return;
    }

    if (!selectedProject || !projectState) {
      setMessage("O projeto selecionado não possui um estado válido.");
      setSaving(false);
      return;
    }

    if (form.site_a_id === form.site_b_id) {
      setMessage("O Site A e o Site B precisam ser diferentes.");
      setSaving(false);
      return;
    }

    if (!selectedSiteA || !selectedSiteB) {
      setMessage("Não foi possível localizar os sites selecionados.");
      setSaving(false);
      return;
    }

    // Validação adicional: os dois sites precisam pertencer
    // ao mesmo estado do projeto selecionado.
    if (
      normalizeState(selectedSiteA.state) !== projectState ||
      normalizeState(selectedSiteB.state) !== projectState
    ) {
      setMessage(
        "Os sites selecionados precisam pertencer ao estado do projeto."
      );
      setSaving(false);
      return;
    }

    const calculatedDistance = calculateDistance(
      Number(selectedSiteA.latitude),
      Number(selectedSiteA.longitude),
      Number(selectedSiteB.latitude),
      Number(selectedSiteB.longitude)
    );

    const { error } = await supabase
      .from("links")
      .insert({
        project_id: form.project_id,
        name: generatedName,
        site_a_id: form.site_a_id,
        site_b_id: form.site_b_id,
        distance_km: Number(calculatedDistance.toFixed(3)),
        status: form.status,
        observation: form.observation || null,
      });

    if (error) {
      setMessage("Erro ao cadastrar enlace: " + error.message);
    } else {
      setMessage("Enlace cadastrado com sucesso!");
      setForm(emptyForm);
      await loadData();
    }

    setSaving(false);
  }

  function projectLabel(project: Project) {
    return project.project_number != null
      ? String(project.project_number).padStart(6, "0")
      : "Projeto sem número";
  }

  function siteLabel(site: Site) {
    return [
      site.name,
      site.city || "",
      site.state || "",
    ]
      .filter(Boolean)
      .join(" - ");
  }

  function getProjectName(projectId: string) {
    const project = projects.find(
      (item) => item.id === projectId
    );

    return project
      ? projectLabel(project)
      : "Projeto não encontrado";
  }

  function getSiteName(siteId: string) {
    const site = sites.find(
      (item) => item.id === siteId
    );

    return site ? site.name : "Site não encontrado";
  }

  return (
    <main
      style={{
        padding: 35,
        maxWidth: 1100,
        margin: "auto",
      }}
    >
      <h1 style={{ color: "#123b65" }}>
        Enlaces de Rádio
      </h1>

      <p style={{ color: "#64748b" }}>
        Gerenciamento dos enlaces dos projetos AVS.
      </p>

      <h2 style={{ color: "#123b65", marginTop: 30 }}>
        Novo Enlace
      </h2>

      <form onSubmit={saveLink}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))",
            gap: 18,
            marginTop: 20,
          }}
        >
          <label>
            Projeto *
            <select
              required
              value={form.project_id}
              onChange={(e) => {
                setForm((prev) => ({
                  ...prev,
                  project_id: e.target.value,
                  site_a_id: "",
                  site_b_id: "",
                }));
                setMessage("");
              }}
              style={{
                display: "block",
                width: "100%",
                padding: 12,
                marginTop: 6,
                border: "1px solid #cbd5e1",
                borderRadius: 7,
              }}
            >
              <option value="">Selecione o projeto</option>

              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {projectLabel(project)}
                </option>
              ))}
            </select>
          </label>

          <label>
            Site A (Origem) *
            <select
              required
              value={form.site_a_id}
              disabled={!projectState}
              onChange={(e) => update("site_a_id", e.target.value)}
              style={{
                display: "block",
                width: "100%",
                padding: 12,
                marginTop: 6,
                border: "1px solid #cbd5e1",
                borderRadius: 7,
              }}
            >
              <option value="">Selecione o Site A</option>

              {filteredSites.map((site) => (
                <option
                  key={site.id}
                  value={site.id}
                  disabled={site.id === form.site_b_id}
                >
                  {siteLabel(site)}
                </option>
              ))}
            </select>
          </label>

          <label>
            Site B (Destino) *
            <select
              required
              value={form.site_b_id}
              disabled={!projectState}
              onChange={(e) => update("site_b_id", e.target.value)}
              style={{
                display: "block",
                width: "100%",
                padding: 12,
                marginTop: 6,
                border: "1px solid #cbd5e1",
                borderRadius: 7,
              }}
            >
              <option value="">Selecione o Site B</option>

              {filteredSites.map((site) => (
                <option
                  key={site.id}
                  value={site.id}
                  disabled={site.id === form.site_a_id}
                >
                  {siteLabel(site)}
                </option>
              ))}
            </select>
          </label>

          <label>
            Nome do enlace (automático)
            <input
              readOnly
              value={generatedName}
              placeholder="Selecione o Site A e o Site B"
              style={{
                display: "block",
                width: "100%",
                padding: 12,
                marginTop: 6,
                background: "#f1f5f9",
                border: "1px solid #cbd5e1",
                borderRadius: 7,
              }}
            />
          </label>

          <label>
            Status
            <select
              value={form.status}
              onChange={(e) => update("status", e.target.value)}
              style={{
                display: "block",
                width: "100%",
                padding: 12,
                marginTop: 6,
                border: "1px solid #cbd5e1",
                borderRadius: 7,
              }}
            >
              <option value="Planejado">Planejado</option>
              <option value="Em andamento">Em andamento</option>
              <option value="Concluído">Concluído</option>
              <option value="Cancelado">Cancelado</option>
            </select>
          </label>

          <label>
            Distância calculada (km)
            <input
              readOnly
              value={distance !== null ? distance.toFixed(3) : ""}
              placeholder="Selecione os dois sites"
              style={{
                display: "block",
                width: "100%",
                padding: 12,
                marginTop: 6,
                background: "#f1f5f9",
                border: "1px solid #cbd5e1",
                borderRadius: 7,
              }}
            />
          </label>
        </div>

        {form.project_id && !projectState && (
          <p style={{ color: "#dc2626", marginTop: 15 }}>
            O projeto selecionado não possui estado cadastrado.
            Cadastre o estado do projeto antes de selecionar os sites.
          </p>
        )}

        {projectState && filteredSites.length === 0 && (
          <p style={{ color: "#b45309", marginTop: 15 }}>
            Nenhum site cadastrado para o estado {projectState}.
          </p>
        )}

        {projectState && filteredSites.length > 0 && (
          <p style={{ color: "#64748b", marginTop: 15 }}>
            Estado do projeto: <strong>{projectState}</strong>.
            {" "}Exibindo {filteredSites.length} site(s) disponível(is).
          </p>
        )}

        <label style={{ display: "block", marginTop: 20 }}>
          Observações
          <textarea
            value={form.observation}
            onChange={(e) => update("observation", e.target.value)}
            style={{
              display: "block",
              width: "100%",
              padding: 12,
              marginTop: 6,
              minHeight: 90,
              border: "1px solid #cbd5e1",
              borderRadius: 7,
            }}
          />
        </label>

        {message && (
          <p style={{ marginTop: 15, fontWeight: 600 }}>
            {message}
          </p>
        )}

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
          {saving ? "Salvando..." : "Cadastrar Enlace"}
        </button>
      </form>

      <hr style={{ margin: "40px 0" }} />

      <h2 style={{ color: "#123b65" }}>
        Enlaces cadastrados
      </h2>

      <button
        type="button"
        onClick={loadData}
        disabled={loading}
        style={{
          marginTop: 12,
          padding: "10px 18px",
          cursor: "pointer",
        }}
      >
        {loading ? "Carregando..." : "Atualizar lista"}
      </button>

      {loading ? (
        <p>Carregando enlaces...</p>
      ) : links.length === 0 ? (
        <p>Nenhum enlace cadastrado.</p>
      ) : (
        <div
          style={{
            marginTop: 25,
            display: "grid",
            gap: 15,
          }}
        >
          {links.map((link) => (
            <div
              key={link.id}
              style={{
                padding: 22,
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                background: "white",
              }}
            >
              <h2 style={{ color: "#123b65" }}>
                {link.name}
              </h2>

              <p>
                <strong>Projeto:</strong>{" "}
                {getProjectName(link.project_id)}
              </p>

              <p>
                <strong>Trajeto:</strong>{" "}
                {getSiteName(link.site_a_id)} →{" "}
                {getSiteName(link.site_b_id)}
              </p>

              <p>
                <strong>Distância:</strong>{" "}
                {link.distance_km ?? "Não informada"} km
              </p>

              <p>
                <strong>Status:</strong> {link.status}
              </p>

              {link.observation && (
                <p>
                  <strong>Observações:</strong>{" "}
                  {link.observation}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
