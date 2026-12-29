
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import {
  ArrowLeft,
  Save,
  CheckCircle2,
  Radio,
  Loader2,
} from "lucide-react";

type LinkData = {
  id: string;
  project_id: string;
  name: string | null;
  distance_km: number | null;
  site_a_id: string;
  site_b_id: string;
};

type Site = {
  id: string;
  name: string;
  state: string;
  tower_height: number | null;
};

type EngineeringData = {
  frequency_tx: string;
  frequency_rx: string;
  bandwidth_mhz: string;
  modulation: string;
  capacity_mbps: string;
  radio_manufacturer: string;
  radio_model: string;
  antenna_model: string;
  antenna_diameter_m: string;
  antenna_height_a_m: string;
  antenna_height_b_m: string;
  tx_power_dbm: string;
  expected_rx_dbm: string;
  availability_percent: string;
  engineering_status: string;
  technical_observation: string;
};

const initialForm: EngineeringData = {
  frequency_tx: "",
  frequency_rx: "",
  bandwidth_mhz: "",
  modulation: "",
  capacity_mbps: "",
  radio_manufacturer: "",
  radio_model: "",
  antenna_model: "",
  antenna_diameter_m: "",
  antenna_height_a_m: "",
  antenna_height_b_m: "",
  tx_power_dbm: "",
  expected_rx_dbm: "",
  availability_percent: "",
  engineering_status: "Aguardando Engenharia",
  technical_observation: "",
};

const numericFields = [
  "frequency_tx",
  "frequency_rx",
  "bandwidth_mhz",
  "capacity_mbps",
  "antenna_diameter_m",
  "antenna_height_a_m",
  "antenna_height_b_m",
  "tx_power_dbm",
  "expected_rx_dbm",
  "availability_percent",
] as const;

function toNumberOrNull(value: string) {
  if (value.trim() === "") return null;

  const number = Number(value.replace(",", "."));

  return Number.isFinite(number) ? number : null;
}

export default function EngineeringLinkPage() {
  const params = useParams<{ id: string; linkId: string }>();

  const projectId = params.id;
  const linkId = params.linkId;

  const supabase = createClient();

  const [link, setLink] = useState<LinkData | null>(null);
  const [sites, setSites] = useState<Site[]>([]);
  const [form, setForm] = useState<EngineeringData>(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError("");

      const { data: linkData, error: linkError } = await supabase
        .from("links")
        .select(
          "id, project_id, name, distance_km, site_a_id, site_b_id"
        )
        .eq("id", linkId)
        .eq("project_id", projectId)
        .single();

      if (linkError || !linkData) {
        setError("Não foi possível localizar este enlace.");
        setLoading(false);
        return;
      }

      setLink(linkData);

      const siteIds = [
        linkData.site_a_id,
        linkData.site_b_id,
      ];

      const [
        { data: siteData, error: siteError },
        { data: engineeringData, error: engineeringError },
      ] = await Promise.all([
        supabase
          .from("sites")
          .select("id, name, state, tower_height")
          .in("id", siteIds),

        supabase
          .from("link_engineering")
          .select("*")
          .eq("link_id", linkId)
          .maybeSingle(),
      ]);

      if (siteError) {
        setError("Não foi possível carregar os sites do enlace.");
      } else {
        setSites(siteData ?? []);
      }

      if (engineeringError) {
        setError("Não foi possível carregar os dados de engenharia.");
      } else if (engineeringData) {
        const loadedForm: EngineeringData = {
          frequency_tx: engineeringData.frequency_tx?.toString() ?? "",
          frequency_rx: engineeringData.frequency_rx?.toString() ?? "",
          bandwidth_mhz: engineeringData.bandwidth_mhz?.toString() ?? "",
          modulation: engineeringData.modulation ?? "",
          capacity_mbps: engineeringData.capacity_mbps?.toString() ?? "",
          radio_manufacturer: engineeringData.radio_manufacturer ?? "",
          radio_model: engineeringData.radio_model ?? "",
          antenna_model: engineeringData.antenna_model ?? "",
          antenna_diameter_m: engineeringData.antenna_diameter_m?.toString() ?? "",
          antenna_height_a_m: engineeringData.antenna_height_a_m?.toString() ?? "",
          antenna_height_b_m: engineeringData.antenna_height_b_m?.toString() ?? "",
          tx_power_dbm: engineeringData.tx_power_dbm?.toString() ?? "",
          expected_rx_dbm: engineeringData.expected_rx_dbm?.toString() ?? "",
          availability_percent: engineeringData.availability_percent?.toString() ?? "",
          engineering_status:
            engineeringData.engineering_status ?? "Aguardando Engenharia",
          technical_observation:
            engineeringData.technical_observation ?? "",
        };

        setForm(loadedForm);
      }

      setLoading(false);
    }

    loadData();
  }, [projectId, linkId]);

  function updateField(
    field: keyof EngineeringData,
    value: string
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function saveEngineering(
    finalStatus?: string,
    event?: FormEvent<HTMLFormElement>
  ) {
    event?.preventDefault();

    if (!link) return;

    setSaving(true);
    setMessage("");
    setError("");

    // CONSULTA O RESPONSÁVEL ATUAL ANTES DE SALVAR.
    // Isso evita apagar um responsável já cadastrado.

    const {
      data: currentEngineering,
      error: responsibleError,
    } = await supabase
      .from("link_engineering")
      .select("responsible_id")
      .eq("link_id", linkId)
      .maybeSingle();

    if (responsibleError) {
      setError(
        `Não foi possível verificar o responsável atual: ${responsibleError.message}`
      );
      setSaving(false);
      return;
    }

    const payload: Record<string, string | number | null> = {
      link_id: linkId,

      modulation: form.modulation || null,
      radio_manufacturer: form.radio_manufacturer || null,
      radio_model: form.radio_model || null,
      antenna_model: form.antenna_model || null,

      engineering_status:
        finalStatus ?? form.engineering_status,

      technical_observation:
        form.technical_observation || null,

      // PRESERVA O RESPONSÁVEL JÁ REGISTRADO.
      responsible_id:
        currentEngineering?.responsible_id ?? null,

      updated_at: new Date().toISOString(),
    };

    numericFields.forEach((field) => {
      payload[field] = toNumberOrNull(form[field]);
    });

    const { error: saveError } = await supabase
      .from("link_engineering")
      .upsert(payload, {
        onConflict: "link_id",
      });

    if (saveError) {
      setError(
        `Erro ao salvar os dados: ${saveError.message}`
      );
    } else {
      if (finalStatus) {
        setForm((current) => ({
          ...current,
          engineering_status: finalStatus,
        }));
      }

      setMessage(
        finalStatus === "Análise concluída"
          ? "Análise técnica concluída e salva com sucesso."
          : "Dados de engenharia salvos com sucesso."
      );
    }

    setSaving(false);
  }

  function getSite(siteId: string) {
    return sites.find((site) => site.id === siteId);
  }

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center gap-3 text-gray-500">
        <Loader2 className="animate-spin" size={22} />
        Carregando ficha técnica...
      </div>
    );
  }

  if (error && !link) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
        {error}
      </div>
    );
  }

  if (!link) return null;

  const siteA = getSite(link.site_a_id);
  const siteB = getSite(link.site_b_id);

  return (
    <div className="space-y-6">

      <div>
        <Link
          href={`/engenharia/${projectId}`}
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-900"
        >
          <ArrowLeft size={17} />
          Voltar ao projeto
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Ficha Técnica do Enlace
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Cadastro dos parâmetros e equipamentos de engenharia.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800">
            <Radio size={18} />
            Engenharia de rádio
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Identificação do enlace
        </h2>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase text-gray-500">
              Site A
            </p>
            <p className="mt-1 font-semibold text-gray-900">
              {siteA?.name ?? "Site não localizado"}
            </p>
            <p className="text-sm text-gray-500">
              {siteA?.state ?? ""}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase text-gray-500">
              Site B
            </p>
            <p className="mt-1 font-semibold text-gray-900">
              {siteB?.name ?? "Site não localizado"}
            </p>
            <p className="text-sm text-gray-500">
              {siteB?.state ?? ""}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase text-gray-500">
              Distância do enlace
            </p>
            <p className="mt-1 font-semibold text-gray-900">
              {link.distance_km != null
                ? `${link.distance_km} km`
                : "Não informada"}
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={(event) =>
          saveEngineering(undefined, event)
        }
        className="space-y-6"
      >

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-gray-900">
            1. Parâmetros de radiofrequência
          </h2>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Frequência TX (MHz)" value={form.frequency_tx} onChange={(v) => updateField("frequency_tx", v)} type="number" />
            <Field label="Frequência RX (MHz)" value={form.frequency_rx} onChange={(v) => updateField("frequency_rx", v)} type="number" />
            <Field label="Largura de banda (MHz)" value={form.bandwidth_mhz} onChange={(v) => updateField("bandwidth_mhz", v)} type="number" />
            <Field label="Modulação" value={form.modulation} onChange={(v) => updateField("modulation", v)} placeholder="Ex.: 256 QAM" />
            <Field label="Capacidade (Mbps)" value={form.capacity_mbps} onChange={(v) => updateField("capacity_mbps", v)} type="number" />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-gray-900">
            2. Equipamentos de rádio
          </h2>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Fabricante do rádio" value={form.radio_manufacturer} onChange={(v) => updateField("radio_manufacturer", v)} placeholder="Ex.: Aviat" />
            <Field label="Modelo do rádio" value={form.radio_model} onChange={(v) => updateField("radio_model", v)} placeholder="Modelo do equipamento" />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-gray-900">
            3. Antenas e alturas
          </h2>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Modelo da antena" value={form.antenna_model} onChange={(v) => updateField("antenna_model", v)} placeholder="Fabricante / modelo" />
            <Field label="Diâmetro da antena (m)" value={form.antenna_diameter_m} onChange={(v) => updateField("antenna_diameter_m", v)} type="number" />
            <Field label="Altura da antena - Site A (m)" value={form.antenna_height_a_m} onChange={(v) => updateField("antenna_height_a_m", v)} type="number" />
            <Field label="Altura da antena - Site B (m)" value={form.antenna_height_b_m} onChange={(v) => updateField("antenna_height_b_m", v)} type="number" />
          </div>

          <p className="mt-4 text-xs text-gray-500">
            Alturas referentes à instalação das antenas em cada extremidade do enlace.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-gray-900">
            4. Desempenho e disponibilidade
          </h2>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Potência de transmissão (dBm)" value={form.tx_power_dbm} onChange={(v) => updateField("tx_power_dbm", v)} type="number" />
            <Field label="Nível de recepção esperado (dBm)" value={form.expected_rx_dbm} onChange={(v) => updateField("expected_rx_dbm", v)} type="number" />
            <Field label="Disponibilidade (%)" value={form.availability_percent} onChange={(v) => updateField("availability_percent", v)} type="number" />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-gray-900">
            5. Controle da análise
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Status da engenharia
              </label>

              <select
                value={form.engineering_status}
                onChange={(event) =>
                  updateField("engineering_status", event.target.value)
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                <option value="Aguardando Engenharia">Aguardando Engenharia</option>
                <option value="Em análise">Em análise</option>
                <option value="Em cálculo">Em cálculo</option>
                <option value="Análise concluída">Análise concluída</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Observações técnicas
              </label>

              <textarea
                value={form.technical_observation}
                onChange={(event) =>
                  updateField("technical_observation", event.target.value)
                }
                rows={3}
                placeholder="Registre observações, restrições ou informações do estudo..."
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {message}
          </div>
        )}

        <div className="flex flex-col justify-end gap-3 sm:flex-row">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <Save size={18} />
            )}
            Salvar dados
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() =>
              saveEngineering("Análise concluída")
            }
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CheckCircle2 size={18} />
            Concluir análise
          </button>
        </div>
      </form>
    </div>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
};

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: FieldProps) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-gray-700">
        {label}
      </label>

      <input
        type={type}
        step={type === "number" ? "any" : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
      />
    </div>
  );
}

