
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-browser";

type Site = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  state: string;
  city: string | null;
  tower_height: number | null;
  address: string | null;
  address_number: string | null;
  neighborhood: string | null;
  observation: string | null;
};

type FormData = {
  name: string;
  latitudeDegrees: string;
  latitudeMinutes: string;
  latitudeSeconds: string;
  latitudeDirection: string;
  longitudeDegrees: string;
  longitudeMinutes: string;
  longitudeSeconds: string;
  longitudeDirection: string;
  state: string;
  tower_height: string;
  address: string;
  address_number: string;
  neighborhood: string;
  city: string;
  observation: string;
};

const supabase = createClient();

const emptyForm: FormData = {
  name: "",
  latitudeDegrees: "",
  latitudeMinutes: "",
  latitudeSeconds: "",
  latitudeDirection: "S",
  longitudeDegrees: "",
  longitudeMinutes: "",
  longitudeSeconds: "",
  longitudeDirection: "W",
  state: "",
  tower_height: "",
  address: "",
  address_number: "",
  neighborhood: "",
  city: "",
  observation: "",
};

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const R = 6371000;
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

// Converte graus decimais para graus, minutos e segundos.
function decimalToDMS(value: number) {
  const absolute = Math.abs(value);
  const degrees = Math.floor(absolute);
  const minutesValue = (absolute - degrees) * 60;
  const minutes = Math.floor(minutesValue);
  const seconds = ((minutesValue - minutes) * 60).toFixed(3);

  return {
    degrees: String(degrees),
    minutes: String(minutes),
    seconds,
  };
}

// Converte graus, minutos e segundos para decimal.
function dmsToDecimal(
  degreesText: string,
  minutesText: string,
  secondsText: string,
  direction: string,
  maxDegrees: number
): number | null {
  if (
    degreesText.trim() === "" ||
    minutesText.trim() === "" ||
    secondsText.trim() === ""
  ) {
    return null;
  }

  const degrees = Number(degreesText);
  const minutes = Number(minutesText);
  const seconds = Number(secondsText.replace(",", "."));

  if (
    !Number.isInteger(degrees) ||
    !Number.isInteger(minutes) ||
    !Number.isFinite(seconds) ||
    degrees < 0 ||
    degrees > maxDegrees ||
    minutes < 0 ||
    minutes >= 60 ||
    seconds < 0 ||
    seconds >= 60
  ) {
    return null;
  }

  if (degrees === maxDegrees && (minutes !== 0 || seconds !== 0)) {
    return null;
  }

  const decimal = degrees + minutes / 60 + seconds / 3600;

  return direction === "S" || direction === "W"
    ? -decimal
    : decimal;
}

function formatDMS(value: number, isLatitude: boolean) {
  const dms = decimalToDMS(value);

  const direction = isLatitude
    ? value < 0 ? "S" : "N"
    : value < 0 ? "W" : "E";

  return `${dms.degrees.padStart(isLatitude ? 2 : 3, "0")}° ${dms.minutes.padStart(2, "0")}' ${dms.seconds.padStart(6, "0")}" ${direction}`;
}

export default function SitesPage() {
  const [sites, setSites] = useState<Site[]>([]);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function loadSites() {
    setLoading(true);

    const { data, error } = await supabase
      .from("sites")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      setMessage("Erro ao carregar sites: " + error.message);
    } else {
      setSites((data || []) as Site[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadSites();
  }, []);

  function update(field: keyof FormData, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function editSite(site: Site) {
    const latitude = decimalToDMS(site.latitude);
    const longitude = decimalToDMS(site.longitude);

    setEditingId(site.id);

    setForm({
      name: site.name || "",

      latitudeDegrees: latitude.degrees,
      latitudeMinutes: latitude.minutes,
      latitudeSeconds: latitude.seconds,
      latitudeDirection: site.latitude < 0 ? "S" : "N",

      longitudeDegrees: longitude.degrees,
      longitudeMinutes: longitude.minutes,
      longitudeSeconds: longitude.seconds,
      longitudeDirection: site.longitude < 0 ? "W" : "E",

      state: site.state || "",
      tower_height:
        site.tower_height == null ? "" : String(site.tower_height),
      address: site.address || "",
      address_number: site.address_number || "",
      neighborhood: site.neighborhood || "",
      city: site.city || "",
      observation: site.observation || "",
    });

    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
  }

  async function deleteSite(site: Site) {
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir o site "${site.name}"?\n\n` +
      "Essa operação não poderá ser desfeita."
    );

    if (!confirmed) return;

    setDeletingId(site.id);
    setMessage("");

    const { error } = await supabase
      .from("sites")
      .delete()
      .eq("id", site.id);

    if (error) {
      if (error.message.toLowerCase().includes("vinculado")) {
        setMessage(
          `Não foi possível excluir "${site.name}". ` +
          "Este site está vinculado a um ou mais enlaces. " +
          "Para preservar a integridade dos projetos, a exclusão foi bloqueada."
        );
      } else {
        setMessage("Erro ao excluir site: " + error.message);
      }
    } else {
      if (editingId === site.id) {
        setEditingId(null);
        setForm(emptyForm);
      }

      setMessage(`Site "${site.name}" excluído com sucesso!`);
      await loadSites();
    }

    setDeletingId(null);
  }

  async function saveSite(e: React.FormEvent) {
    e.preventDefault();

    setSaving(true);
    setMessage("");

    const latitude = dmsToDecimal(
      form.latitudeDegrees,
      form.latitudeMinutes,
      form.latitudeSeconds,
      form.latitudeDirection,
      90
    );

    const longitude = dmsToDecimal(
      form.longitudeDegrees,
      form.longitudeMinutes,
      form.longitudeSeconds,
      form.longitudeDirection,
      180
    );

    if (
      !form.name.trim() ||
      !form.state.trim() ||
      latitude === null ||
      longitude === null
    ) {
      setMessage(
        "Preencha nome, estado e coordenadas válidas em graus, minutos e segundos."
      );
      setSaving(false);
      return;
    }

    const { data: existing, error: searchError } = await supabase
      .from("sites")
      .select("id, name, latitude, longitude");

    if (searchError) {
      setMessage("Erro ao verificar sites existentes: " + searchError.message);
      setSaving(false);
      return;
    }

    const normalizedName = form.name.trim().toLowerCase();

    const sameName = existing?.find(
      (site) =>
        site.id !== editingId &&
        site.name.trim().toLowerCase() === normalizedName
    );

    if (sameName) {
      setMessage(
        `Já existe um site chamado "${sameName.name}". Utilize o cadastro existente.`
      );
      setSaving(false);
      return;
    }

    const nearbySite = existing
      ?.filter((site) => site.id !== editingId)
      .map((site) => ({
        site,
        distance: calculateDistance(
          latitude,
          longitude,
          Number(site.latitude),
          Number(site.longitude)
        ),
      }))
      .filter((item) => Number.isFinite(item.distance))
      .sort((a, b) => a.distance - b.distance)
      .find((item) => item.distance <= 500);

    if (nearbySite) {
      setMessage(
        `ATENÇÃO: O site "${nearbySite.site.name}" está a aproximadamente ${Math.round(nearbySite.distance)} metros. Utilize o cadastro existente.`
      );
      setSaving(false);
      return;
    }

    const siteData = {
      name: form.name.trim(),
      latitude,
      longitude,
      state: form.state.trim().toUpperCase(),
      tower_height: form.tower_height
        ? Number(form.tower_height)
        : null,
      address: form.address || null,
      address_number: form.address_number || null,
      neighborhood: form.neighborhood || null,
      city: form.city || null,
      observation: form.observation || null,
    };

    let error;

    if (editingId) {
      const result = await supabase
        .from("sites")
        .update(siteData)
        .eq("id", editingId);

      error = result.error;
    } else {
      const result = await supabase
        .from("sites")
        .insert(siteData);

      error = result.error;
    }

    if (error) {
      setMessage("Erro ao salvar site: " + error.message);
    } else {
      setMessage(
        editingId
          ? "Site atualizado com sucesso!"
          : "Site cadastrado com sucesso!"
      );

      setEditingId(null);
      setForm(emptyForm);
      await loadSites();
    }

    setSaving(false);
  }

  const fields: {
    field: keyof FormData;
    label: string;
    type?: string;
  }[] = [
    { field: "name", label: "Nome do site *" },
    { field: "state", label: "Estado (UF) *" },
    { field: "tower_height", label: "Altura da torre (m)", type: "number" },
    { field: "address", label: "Endereço" },
    { field: "address_number", label: "Número" },
    { field: "neighborhood", label: "Bairro" },
    { field: "city", label: "Cidade" },
  ];

  const inputStyle: React.CSSProperties = {
    display: "block",
    width: "100%",
    padding: 12,
    marginTop: 6,
    border: "1px solid #cbd5e1",
    borderRadius: 7,
    background: "white",
    color: "#172033",
  };

  function CoordinateInput({
    title,
    degreesField,
    minutesField,
    secondsField,
    directionField,
    directions,
  }: {
    title: string;
    degreesField: keyof FormData;
    minutesField: keyof FormData;
    secondsField: keyof FormData;
    directionField: keyof FormData;
    directions: { label: string; value: string }[];
  }) {
    return (
      <div
        style={{
          padding: 18,
          border: "1px solid #dbe3ed",
          borderRadius: 10,
          background: "#f8fafc",
        }}
      >
        <label style={{ fontWeight: 700, color: "#123b65" }}>
          {title} *
        </label>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: 8,
            marginTop: 10,
          }}
        >
          <label>
            <span style={{ fontSize: 12, color: "#64748b" }}>Graus (°)</span>
            <input
              required
              type="number"
              min="0"
              step="1"
              value={form[degreesField]}
              onChange={(e) => update(degreesField, e.target.value)}
              style={inputStyle}
            />
          </label>

          <label>
            <span style={{ fontSize: 12, color: "#64748b" }}>Minutos (')</span>
            <input
              required
              type="number"
              min="0"
              max="59"
              step="1"
              value={form[minutesField]}
              onChange={(e) => update(minutesField, e.target.value)}
              style={inputStyle}
            />
          </label>

          <label>
            <span style={{ fontSize: 12, color: "#64748b" }}>Segundos (")</span>
            <input
              required
              type="text"
              inputMode="decimal"
              placeholder="00,000"
              value={form[secondsField]}
              onChange={(e) => update(secondsField, e.target.value)}
              style={inputStyle}
            />
          </label>

          <label>
            <span style={{ fontSize: 12, color: "#64748b" }}>Direção</span>
            <select
              value={form[directionField]}
              onChange={(e) => update(directionField, e.target.value)}
              style={inputStyle}
            >
              {directions.map((direction) => (
                <option key={direction.value} value={direction.value}>
                  {direction.value}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    );
  }

  return (
    <main
      style={{
        padding: 35,
        maxWidth: 1200,
        margin: "auto",
      }}
    >
      <h1 style={{ color: "#123b65" }}>
        Cadastro de Sites
      </h1>

      <p>
        Cadastre e gerencie os locais utilizados nos enlaces de rádio.
      </p>

      <h2 style={{ color: "#123b65", marginTop: 30 }}>
        {editingId ? "Editar Site" : "Novo Site"}
      </h2>

      <form onSubmit={saveSite}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))",
            gap: 18,
            marginTop: 20,
          }}
        >
          {fields.map(({ field, label, type }) => (
            <label key={field}>
              {label}
              <input
                required={label.includes("*")}
                value={form[field]}
                onChange={(e) => update(field, e.target.value)}
                type={type || "text"}
                step={type === "number" ? "any" : undefined}
                style={inputStyle}
              />
            </label>
          ))}
        </div>

        <h3 style={{ color: "#123b65", marginTop: 28, marginBottom: 12 }}>
          Coordenadas geográficas
        </h3>

        <p style={{ fontSize: 13, color: "#64748b", marginBottom: 15 }}>
          Informe as coordenadas em graus, minutos e segundos (GMS).
          Utilize segundos com até três casas decimais.
        </p>

        <div style={{ display: "grid", gap: 15 }}>
          <CoordinateInput
            title="Latitude"
            degreesField="latitudeDegrees"
            minutesField="latitudeMinutes"
            secondsField="latitudeSeconds"
            directionField="latitudeDirection"
            directions={[
              { label: "Sul (S)", value: "S" },
              { label: "Norte (N)", value: "N" },
            ]}
          />

          <CoordinateInput
            title="Longitude"
            degreesField="longitudeDegrees"
            minutesField="longitudeMinutes"
            secondsField="longitudeSeconds"
            directionField="longitudeDirection"
            directions={[
              { label: "Oeste (W)", value: "W" },
              { label: "Leste (E)", value: "E" },
            ]}
          />
        </div>

        <label style={{ display: "block", marginTop: 20 }}>
          Observações
          <textarea
            value={form.observation}
            onChange={(e) => update("observation", e.target.value)}
            style={{
              ...inputStyle,
              minHeight: 90,
            }}
          />
        </label>

        {message && (
          <p
            style={{
              marginTop: 15,
              fontWeight: 600,
              color: message.startsWith("ATENÇÃO") ||
                message.startsWith("Erro") ||
                message.startsWith("Já existe") ||
                message.startsWith("Não foi")
                ? "#b91c1c"
                : "#15803d",
            }}
          >
            {message}
          </p>
        )}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            marginTop: 22,
          }}
        >
          <button
            type="submit"
            disabled={saving || deletingId !== null}
            style={{
              padding: "13px 28px",
              background: "#123b65",
              color: "white",
              border: 0,
              borderRadius: 8,
              cursor: "pointer",
            }}
          >
            {saving
              ? "Salvando..."
              : editingId
                ? "Salvar Alterações"
                : "Cadastrar Site"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              style={{
                padding: "13px 28px",
                background: "#64748b",
                color: "white",
                border: 0,
                borderRadius: 8,
                cursor: "pointer",
              }}
            >
              Cancelar edição
            </button>
          )}
        </div>
      </form>

      <hr style={{ margin: "40px 0" }} />

      <h2 style={{ color: "#123b65" }}>
        Sites cadastrados
      </h2>

      <button
        type="button"
        onClick={loadSites}
        disabled={loading || deletingId !== null}
        style={{
          marginTop: 12,
          padding: "10px 18px",
          cursor: "pointer",
        }}
      >
        {loading ? "Carregando..." : "Atualizar lista"}
      </button>

      {loading ? (
        <p>Carregando sites...</p>
      ) : sites.length === 0 ? (
        <p>Nenhum site cadastrado.</p>
      ) : (
        <div style={{ overflowX: "auto", marginTop: 20 }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
            }}
          >
            <thead>
              <tr>
                {[
                  "Nome",
                  "Cidade",
                  "UF",
                  "Latitude (GMS)",
                  "Longitude (GMS)",
                  "Torre (m)",
                  "Ações",
                ].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: 12,
                      borderBottom: "2px solid #cbd5e1",
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {sites.map((site) => (
                <tr key={site.id}>
                  <td style={{ padding: 12, borderBottom: "1px solid #e2e8f0" }}>
                    {site.name}
                  </td>

                  <td style={{ padding: 12, borderBottom: "1px solid #e2e8f0" }}>
                    {site.city || "-"}
                  </td>

                  <td style={{ padding: 12, borderBottom: "1px solid #e2e8f0" }}>
                    {site.state}
                  </td>

                  <td style={{ padding: 12, borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>
                    {formatDMS(Number(site.latitude), true)}
                  </td>

                  <td style={{ padding: 12, borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>
                    {formatDMS(Number(site.longitude), false)}
                  </td>

                  <td style={{ padding: 12, borderBottom: "1px solid #e2e8f0" }}>
                    {site.tower_height ?? "-"}
                  </td>

                  <td
                    style={{
                      padding: 12,
                      borderBottom: "1px solid #e2e8f0",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => editSite(site)}
                        disabled={deletingId !== null}
                        style={{
                          padding: "8px 14px",
                          background: "#2563eb",
                          color: "white",
                          border: 0,
                          borderRadius: 6,
                          cursor: "pointer",
                        }}
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteSite(site)}
                        disabled={deletingId !== null}
                        style={{
                          padding: "8px 14px",
                          background: "#dc2626",
                          color: "white",
                          border: 0,
                          borderRadius: 6,
                          cursor: "pointer",
                        }}
                      >
                        {deletingId === site.id
                          ? "Excluindo..."
                          : "Excluir"}
                      </button>
                    </div>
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

