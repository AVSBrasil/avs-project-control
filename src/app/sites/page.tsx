
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-browser";

const supabase = createClient();

export default function SitesPage() {
  const [form, setForm] = useState({
    name: "",
    latitude: "",
    longitude: "",
    state: "",
    tower_height: "",
    address: "",
    address_number: "",
    neighborhood: "",
    city: "",
    observation: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function saveSite(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    const { data: existing, error: searchError } = await supabase
      .from("sites")
      .select("id, name")
      .ilike("name", form.name.trim());

    if (searchError) {
      setMessage("Erro ao verificar sites existentes.");
      setLoading(false);
      return;
    }

    if (existing && existing.length > 0) {
      setMessage("Já existe um site com esse nome. Verifique o cadastro.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("sites").insert({
      name: form.name.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      state: form.state.toUpperCase(),
      tower_height: form.tower_height ? Number(form.tower_height) : null,
      address: form.address || null,
      address_number: form.address_number || null,
      neighborhood: form.neighborhood || null,
      city: form.city || null,
      observation: form.observation || null,
    });

    if (error) {
      setMessage("Erro ao cadastrar site: " + error.message);
    } else {
      setMessage("Site cadastrado com sucesso!");
      setForm({
        name: "",
        latitude: "",
        longitude: "",
        state: "",
        tower_height: "",
        address: "",
        address_number: "",
        neighborhood: "",
        city: "",
        observation: "",
      });
    }

    setLoading(false);
  }

  const fields = [
    ["name", "Nome do site *"],
    ["latitude", "Latitude *"],
    ["longitude", "Longitude *"],
    ["state", "Estado (UF) *"],
    ["tower_height", "Altura da torre (m)"],
    ["address", "Endereço"],
    ["address_number", "Número"],
    ["neighborhood", "Bairro"],
    ["city", "Cidade"],
  ];

  return (
    <main style={{ padding: 35, maxWidth: 1000, margin: "auto" }}>
      <h1 style={{ color: "#123b65" }}>Cadastro de Sites</h1>
      <p>Cadastre os locais utilizados nos enlaces de rádio.</p>

      <form onSubmit={saveSite}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))",
          gap: 18,
          marginTop: 30
        }}>
          {fields.map(([field, label]) => (
            <label key={field}>
              {label}
              <input
                required={label.includes("*")}
                value={form[field as keyof typeof form]}
                onChange={(e) => update(field, e.target.value)}
                type={
                  field === "latitude" || field === "longitude" ||
                  field === "tower_height" ? "number" : "text"
                }
                step="any"
                style={{
                  display: "block",
                  width: "100%",
                  padding: 12,
                  marginTop: 6,
                  border: "1px solid #cbd5e1",
                  borderRadius: 7
                }}
              />
            </label>
          ))}
        </div>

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
              minHeight: 90
            }}
          />
        </label>

        {message && <p>{message}</p>}

        <button
          type="submit"
          disabled={loading}
          style={{
            marginTop: 22,
            padding: "13px 28px",
            background: "#123b65",
            color: "white",
            border: 0,
            borderRadius: 8,
            cursor: "pointer"
          }}
        >
          {loading ? "Salvando..." : "Cadastrar Site"}
        </button>
      </form>
    </main>
  );
}
