 "use client";

import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import { createClient } from "@/lib/supabase-browser";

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
  Loader2,
  Eye,
  Table,
  Radio,
  FileCheck,
  AlertTriangle,
  Activity,
} from "lucide-react";

// ======================================================
// TIPOS
// ======================================================

type Project = {
  id: string;
  project_number: string | number;
  requester: string | null;
  state: string | null;
  status: string | null;
  client_id: string | null;
  client_name: string;
  link_count: number;
};

type RadioModel = {
  raw: string;
  idu: string;
  odu: string;
  power: string;
  frequency: string;
  bandwidth: string;
  modulation: string;
  capacity: string;
};

type PerformanceItem = {
  key: string;
  label: string;
  value: string;
};

type LinkPerformance = {
  general: PerformanceItem[];
  site1: PerformanceItem[];
  site2: PerformanceItem[];
};

type CsvLink = {
  id: number;
  site1: string;
  site2: string;
  latitude1: string;
  latitude2: string;
  longitude1: string;
  longitude2: string;
  azimuth1: string;
  azimuth2: string;
  verticalAngle1: string;
  verticalAngle2: string;
  elevation1: string;
  elevation2: string;
  antenna1: string;
  antenna2: string;
  antennaDiameter1: number | null;
  antennaDiameter2: number | null;
  aev1: number | null;
  aev2: number | null;
  antennaGainDbi1: string;
  antennaGainDbi2: string;
  antennaGainDbd1: string;
  antennaGainDbd2: string;
  antennaHeight1: string;
  antennaHeight2: string;
  radio1: RadioModel;
  radio2: RadioModel;
  performance: LinkPerformance;
  raw: Record<string, string>;
  issues: string[];
};

type CsvPreview = {
  headers: string[];
  rows: CsvLink[];
  delimiter: string;
};

// ======================================================
// NORMALIZAÇÃO DOS CABEÇALHOS
// ======================================================

function normalizeHeader(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

// ======================================================
// IDENTIFICAR SEPARADOR DO CSV
// ======================================================

function detectDelimiter(text: string): string {
  const firstLine =
    text.split(/\r?\n/).find((line) => line.trim() !== "") ?? "";

  const delimiters = [",", ";", "\t"];
  let selected = ",";
  let highestCount = -1;

  for (const delimiter of delimiters) {
    let count = 0;
    let insideQuotes = false;

    for (let i = 0; i < firstLine.length; i++) {
      const char = firstLine[i];

      if (char === '"') {
        if (insideQuotes && firstLine[i + 1] === '"') {
          i++;
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === delimiter && !insideQuotes) {
        count++;
      }
    }

    if (count > highestCount) {
      highestCount = count;
      selected = delimiter;
    }
  }

  return selected;
}

// ======================================================
// INTERPRETAR REGISTROS CSV
// ======================================================

function parseCsv(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let insideQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (char === '"') {
      if (insideQuotes && text[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === delimiter && !insideQuotes) {
      row.push(value.trim());
      value = "";
    } else if (
      (char === "\n" || char === "\r") &&
      !insideQuotes
    ) {
      if (char === "\r" && text[i + 1] === "\n") i++;

      row.push(value.trim());

      if (row.some((cell) => cell !== "")) rows.push(row);

      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  row.push(value.trim());
  if (row.some((cell) => cell !== "")) rows.push(row);

  return rows;
}

// ======================================================
// LOCALIZAÇÃO DAS COLUNAS
// ======================================================

function getColumn(
  headers: string[],
  row: string[],
  aliases: string[]
): string {
  const normalizedAliases = aliases.map(normalizeHeader);
  const normalizedHeaders = headers.map(normalizeHeader);

  let index = normalizedHeaders.findIndex((header) =>
    normalizedAliases.includes(header)
  );

  if (index < 0) {
    index = normalizedHeaders.findIndex((header) =>
      normalizedAliases.some((alias) => header.startsWith(alias))
    );
  }

  return index >= 0 ? row[index] ?? "" : "";
}

// ======================================================
// IDENTIFICAR RADIO MODEL 1 E RADIO MODEL 2
// ======================================================

function getRadioColumn(
  headers: string[],
  row: string[],
  side: "1" | "2"
): string {
  const target = `radiomodel${side}`;
  const index = headers.findIndex(
    (header) => normalizeHeader(header) === target
  );

  return index >= 0 ? row[index] ?? "" : "";
}

// ======================================================
// INTERPRETAÇÃO DOS MODELOS DE ANTENA
// ======================================================

const ANTENNA_DIAMETERS: Record<string, number> = {
  "06": 0.6,
  "12": 1.2,
  "18": 1.8,
  "24": 2.4,
};

function extractAntennaDiameter(model: string): number | null {
  const raw = model.trim();
  if (!raw) return null;

  // Identifica os dois primeiros dígitos imediatamente após o hífen.
  const match = raw.match(/-(\d{2})/);
  if (!match) return null;

  return ANTENNA_DIAMETERS[match[1]] ?? null;
}

// ======================================================
// CÁLCULO AUTOMÁTICO DO AEV
// AEV = PI x (D / 2)² x 1,6
// ======================================================

function calculateAev(diameter: number | null): number | null {
  if (diameter === null || diameter <= 0) return null;

  return Math.PI * Math.pow(diameter / 2, 2) * 1.6;
}

function formatAntennaValue(
  value: number | null,
  unit: string
): string {
  if (value === null) return "Não identificado";

  return `${value.toFixed(3).replace(".", ",")} ${unit}`;
}

// ======================================================
// INTERPRETAÇÃO DOS EQUIPAMENTOS
// ======================================================

function interpretRadioModel(model: string): RadioModel {
  const raw = model.trim();

  const result: RadioModel = {
    raw,
    idu: "",
    odu: "",
    power: "",
    frequency: "",
    bandwidth: "",
    modulation: "",
    capacity: "",
  };

  if (!raw) return result;

  if (/^CTR/i.test(raw)) result.idu = "CTR";

  const oduMatch = raw.match(/(\d+)\s*[vV]\s*(\d+)/);

  if (oduMatch) {
    const oduCode =
      `${oduMatch[1]}V${oduMatch[2]}`.toUpperCase();

    result.odu =
      oduCode === "6V2"
        ? "600 V2"
        : `${oduMatch[1]} V${oduMatch[2]}`;
  }

  if (/H\d{1,2}_/i.test(raw)) result.power = "High Power";

  const frequencyMatch = raw.match(/H(\d{1,2})_/i);
  if (frequencyMatch) {
    result.frequency = `${frequencyMatch[1]} GHz`;
  }

  const bandwidthMatch = raw.match(/_(\d+(?:[.,]\d+)?)M/i);
  if (bandwidthMatch) {
    result.bandwidth =
      `${bandwidthMatch[1].replace(",", ".")} MHz`;
  }

  const modulationMatch = raw.match(/(\d+)\s*Q(?:AM)?/i);
  if (modulationMatch) {
    result.modulation = `${modulationMatch[1]} QAM`;
  }

  const capacityMatch = raw.match(
    /\d+\s*Q(?:AM)?\s+(\d+(?:[.,]\d+)?)\s*M?/i
  );

  if (capacityMatch) {
    result.capacity =
      `${capacityMatch[1].replace(",", ".")} Mbps`;
  }

  return result;
}

// ======================================================
// CAMPOS DE PERFORMANCE DO PATHLOSS
// ======================================================

const PERFORMANCE_FIELDS: Record<string, string> = {
  pathlengthkm: "Comprimento do percurso",
  freespaceLossdb: "Perda em espaço livre",
  freespaceLoss: "Perda em espaço livre",
  atmosphericabsorptionlossdb: "Perda por absorção atmosférica",
  fieldmargindb: "Margem de campo",
  diffractionlossdb: "Perda por difração",
  dispersivefadeoccurrencefactor: "Fator de ocorrência de desvanecimento dispersivo",
  geoclimaticfactor: "Fator geoclimático",
  pathinclinationmr: "Inclinação do percurso",
  averageannualtemperaturec: "Temperatura média anual",
  fadeoccurrencefactorpo: "Fator de ocorrência de desvanecimento",
  rainregion: "Região de chuva",
  rainrate001mmhr: "Taxa de chuva 0,01%",
  netpathlossdb: "Perda líquida do percurso",
  diversitynetpathlossdb: "Perda líquida do percurso com diversidade",
  txpowerwatts: "Potência de transmissão",
  txpowerdbm: "Potência de transmissão",
  emissiondesignator: "Designação de emissão",
  eirpdbm: "EIRP",
  effectiveradiatedpowerdbm: "Potência efetivamente irradiada",
  effectiveradiatedpowerwatts: "Potência efetivamente irradiada",
  rxthresholdcriteria: "Critério de limiar de recepção",
  rxthresholdleveldbm: "Nível de limiar de recepção",
  rxthresholdlevelv: "Limiar de recepção",
  receivesignaldBm: "Sinal recebido",
  receivesignaldbm: "Sinal recebido",
  receivesignalv: "Sinal recebido",
  receivesignaldbv: "Sinal recebido",
  receivefieldstrengthvm: "Intensidade do campo recebido",
  receivefieldstrengthdbvm: "Intensidade do campo recebido",
  diversityreceivesignaldBm: "Sinal recebido com diversidade",
  diversityreceivesignaldbm: "Sinal recebido com diversidade",
  thermalfademargindb: "Margem de desvanecimento térmico",
  xpdfademarginmultipathdb: "Margem XPD - multipercurso",
  flatfademarginmultipathdb: "Margem de desvanecimento plano - multipercurso",
  dispersivefademargindb: "Margem de desvanecimento dispersivo",
  effectivefademargindb: "Margem efetiva de desvanecimento",
  worstmonthsesrratio: "SESR - pior mês",
  worstmonthses: "SES - pior mês",
  worstmonthsespercent: "SES - pior mês",
  worstmonthsessec: "SES em segundos - pior mês",
  worstmonthmultipathavailabilityratio: "Disponibilidade de multipercurso - pior mês",
  worstmonthmultipathavailabilitypercent: "Disponibilidade de multipercurso - pior mês",
  worstmonthmultipathunavailabilityratio: "Indisponibilidade de multipercurso - pior mês",
  worstmonthmultipathunavailabilitypercent: "Indisponibilidade de multipercurso - pior mês",
  worstmonthmultipathunavailabilitysec: "Indisponibilidade de multipercurso em segundos - pior mês",
  worstmonthmultipathbberratio: "BBER de multipercurso - pior mês",
  worstmonthmultipathbbepercent: "BBE de multipercurso - pior mês",
  worstmonthmultipathesrratio: "ESR de multipercurso - pior mês",
  worstmonthmultipathespercent: "ES de multipercurso - pior mês",
  annualmultipathavailabilityratio: "Disponibilidade anual de multipercurso",
  annualmultipathavailabilitypercent: "Disponibilidade anual de multipercurso",
  annualmultipathunavailabilityratio: "Indisponibilidade anual de multipercurso",
  annualmultipathunavailabilitypercent: "Indisponibilidade anual de multipercurso",
  annualmultipathunavailabilitysec: "Indisponibilidade anual de multipercurso em segundos",
  rainratemmhr: "Taxa de chuva",
  flatfademarginraindb: "Margem de desvanecimento plano - chuva",
  rainattenuationdb: "Atenuação por chuva",
  worstmonthrainbberratio: "BBER por chuva - pior mês",
  worstmonthrainbbepercent: "BBE por chuva - pior mês",
  worstmonthrainesrratio: "ESR por chuva - pior mês",
  worstmonthrainespercent: "ES por chuva - pior mês",
  worstmonthtotalbberratio: "BBER total - pior mês",
  worstmonthtotalbbepercent: "BBE total - pior mês",
  worstmonthtotalesrratio: "ESR total - pior mês",
  worstmonthtotalespercent: "ES total - pior mês",
  annualrainavailabilityratio: "Disponibilidade anual por chuva",
  annualrainavailabilitypercent: "Disponibilidade anual por chuva",
  annualrainunavailabilityratio: "Indisponibilidade anual por chuva",
  annualrainunavailabilitypercent: "Indisponibilidade anual por chuva",
  annualrainunavailabilitymin: "Indisponibilidade anual por chuva em minutos",
  annualavailabilityratio: "Disponibilidade anual total",
  annualavailabilitypercent: "Disponibilidade anual total",
  annualunavailabilityratio: "Indisponibilidade anual total",
  annualunavailabilitypercent: "Indisponibilidade anual total",
  annualunavailabilitymin: "Indisponibilidade anual total em minutos",
};

// ======================================================
// IDENTIFICAR E ORGANIZAR PERFORMANCE
// ======================================================

function getPerformance(
  headers: string[],
  values: string[]
): LinkPerformance {
  const performance: LinkPerformance = {
    general: [],
    site1: [],
    site2: [],
  };

  headers.forEach((header, index) => {
    const value = (values[index] ?? "").trim();
    if (!value) return;

    const normalized = normalizeHeader(header);
    let side: "1" | "2" | "general" = "general";
    let base = normalized;

    if (normalized.endsWith("1")) {
      side = "1";
      base = normalized.slice(0, -1);
    } else if (normalized.endsWith("2")) {
      side = "2";
      base = normalized.slice(0, -1);
    }

    // O normalizador remove o símbolo "%"; recuperamos a unidade pelo cabeçalho original.
    if (header.includes("%") && !base.endsWith("percent")) {
      base = `${base}percent`;
    }

    const label = PERFORMANCE_FIELDS[base];
    if (!label) return;

    const item = { key: base, label, value };

    if (side === "1") performance.site1.push(item);
    else if (side === "2") performance.site2.push(item);
    else performance.general.push(item);
  });

  return performance;
}

// ======================================================
// COMPONENTE DE EXIBIÇÃO DA PERFORMANCE
// ======================================================

// Os indicadores de performance são apresentados exatamente como recebidos do CSV.
function formatPerformanceValue(item: PerformanceItem): string {
  return item.value;
}

function getRawValue(row: CsvLink, aliases: string[]): string {
  const normalizedAliases = aliases.map(normalizeHeader);
  const entry = Object.entries(row.raw).find(([header]) =>
    normalizedAliases.includes(normalizeHeader(header))
  );
  return entry?.[1]?.trim() ?? "";
}

function getPerformanceItem(
  row: CsvLink,
  keys: string[],
  side: "general" | "site1" | "site2" = "general"
): PerformanceItem | undefined {
  const groups = side === "general"
    ? [row.performance.general, row.performance.site1, row.performance.site2]
    : side === "site1"
      ? [row.performance.site1, row.performance.general]
      : [row.performance.site2, row.performance.general];
  const normalizedKeys = keys.map(normalizeHeader);
  for (const group of groups) {
    const found = group.find((item) => normalizedKeys.includes(item.key));
    if (found) return found;
  }
  return undefined;
}

function getTechnicalValue(
  row: CsvLink,
  keys: string[],
  side: "site1" | "site2" | "general" = "general",
  rawAliases: string[] = []
): string {
  const rawValue = rawAliases.length ? getRawValue(row, rawAliases) : "";
  if (rawValue) return rawValue;
  const item = getPerformanceItem(row, keys, side);
  return item ? formatPerformanceValue(item) : "";
}

function PerformanceCard({
  title,
  items,
}: {
  title: string;
  items: PerformanceItem[];
}) {
  if (items.length === 0) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <h5 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
        <Activity className="h-4 w-4 text-blue-600" />
        {title}
      </h5>

      <div className="grid gap-x-6 sm:grid-cols-2">
        {items.map((item, index) => (
          <div key={`${item.key}-${index}`}>
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-2 text-xs">
              <span className="text-slate-500">{item.label}</span>
              <span className="text-right font-semibold text-slate-800">
                {formatPerformanceValue(item)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ======================================================
// CONVERSÃO DOS REGISTROS
// ======================================================

function createPreview(csvText: string): CsvPreview {
  const cleanText = csvText.replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(cleanText);
  const parsed = parseCsv(cleanText, delimiter);

  if (parsed.length < 2) {
    throw new Error(
      "O CSV não possui registros suficientes para importação."
    );
  }

  const headers = parsed[0].map((header) => header.trim());
  const normalizedHeaders = headers.map(normalizeHeader);

  if (
    !normalizedHeaders.includes("sitename1") ||
    !normalizedHeaders.includes("sitename2")
  ) {
    throw new Error(
      "Não foram identificadas as colunas Site name 1 e Site name 2. Verifique se o arquivo foi exportado pelo Pathloss."
    );
  }

  const hasRadio1 = normalizedHeaders.includes("radiomodel1");
  const hasRadio2 = normalizedHeaders.includes("radiomodel2");

  if (!hasRadio1 || !hasRadio2) {
    throw new Error(
      "Não foram identificadas as colunas Radio model 1 e Radio model 2 no arquivo."
    );
  }

  const rows: CsvLink[] = parsed
    .slice(1)
    .map((values, index) => {
      const raw: Record<string, string> = {};

      headers.forEach((header, columnIndex) => {
        raw[header] = values[columnIndex] ?? "";
      });

      const site1 = getColumn(headers, values, ["sitename1"]);
      const site2 = getColumn(headers, values, ["sitename2"]);

      const radioRaw1 = getRadioColumn(headers, values, "1");
      const radioRaw2 = getRadioColumn(headers, values, "2");

      const radio1 = interpretRadioModel(radioRaw1);
      const radio2 = interpretRadioModel(radioRaw2);

      // Modelos de antena dos dois extremos do enlace.
      const antenna1 = getColumn(headers, values, ["antennamodel1"]);
      const antenna2 = getColumn(headers, values, ["antennamodel2"]);

      // Diâmetro extraído dos dois primeiros dígitos após o hífen.
      const antennaDiameter1 = extractAntennaDiameter(antenna1);
      const antennaDiameter2 = extractAntennaDiameter(antenna2);

      // AEV calculado individualmente para cada site.
      const aev1 = calculateAev(antennaDiameter1);
      const aev2 = calculateAev(antennaDiameter2);

      // Ganhos e alturas permanecem independentes do diâmetro.
      const antennaGainDbi1 = getColumn(headers, values, ["antennagaindbi1"]);
      const antennaGainDbi2 = getColumn(headers, values, ["antennagaindbi2"]);
      const antennaGainDbd1 = getColumn(headers, values, ["antennagaindbd1"]);
      const antennaGainDbd2 = getColumn(headers, values, ["antennagaindbd2"]);
      const antennaHeight1 = getColumn(headers, values, [
        "antennaheightm1",
        "antennaheight1",
      ]);
      const antennaHeight2 = getColumn(headers, values, [
        "antennaheightm2",
        "antennaheight2",
      ]);

      const performance = getPerformance(headers, values);
      const issues: string[] = [];

      if (!site1) issues.push("Site 1 não identificado");
      if (!site2) issues.push("Site 2 não identificado");
      if (!radioRaw1) issues.push("Radio model 1 não identificado");
      if (!radioRaw2) issues.push("Radio model 2 não identificado");

      if (radioRaw1 && !radio1.idu) {
        issues.push("IDU do rádio 1 não identificada");
      }
      if (radioRaw2 && !radio2.idu) {
        issues.push("IDU do rádio 2 não identificada");
      }
      if (radioRaw1 && !radio1.capacity) {
        issues.push("Capacidade do rádio 1 não identificada");
      }
      if (radioRaw2 && !radio2.capacity) {
        issues.push("Capacidade do rádio 2 não identificada");
      }

      return {
        id: index + 1,
        site1,
        site2,
        latitude1: getColumn(headers, values, ["latitude1"]),
        latitude2: getColumn(headers, values, ["latitude2"]),
        longitude1: getColumn(headers, values, ["longitude1"]),
        longitude2: getColumn(headers, values, ["longitude2"]),
        azimuth1: getColumn(headers, values, ["trueazimuth1"]),
        azimuth2: getColumn(headers, values, ["trueazimuth2"]),
        verticalAngle1: getColumn(headers, values, ["verticalangle1"]),
        verticalAngle2: getColumn(headers, values, ["verticalangle2"]),
        elevation1: getColumn(headers, values, ["elevationm1", "elevation1"]),
        elevation2: getColumn(headers, values, ["elevationm2", "elevation2"]),
        antenna1,
        antenna2,
        antennaDiameter1,
        antennaDiameter2,
        aev1,
        aev2,
        antennaGainDbi1,
        antennaGainDbi2,
        antennaGainDbd1,
        antennaGainDbd2,
        antennaHeight1,
        antennaHeight2,
        radio1,
        radio2,
        performance,
        raw,
        issues,
      };
    })
    .filter((row) => row.site1 || row.site2);

  if (rows.length === 0) {
    throw new Error("Nenhum enlace válido foi encontrado no arquivo.");
  }

  return { headers, rows, delimiter };
}

// ======================================================
// HASH PARA COMPARAÇÃO DE REVISÕES
// ======================================================

function normalizeSiteName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

async function calculateContentHash(value: unknown): Promise<string> {
  const content = JSON.stringify(value);
  const bytes = new TextEncoder().encode(content);
  const digest = await crypto.subtle.digest("SHA-256", bytes);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// ======================================================
// COMPONENTE PRINCIPAL
// ======================================================

export default function CalculosPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<CsvPreview | null>(null);
  const [savingImport, setSavingImport] = useState(false);
  const [importResult, setImportResult] = useState("");

  // ====================================================
  // CARREGAR PROJETOS DO SUPABASE
  // ====================================================

  useEffect(() => {
    let active = true;

    async function loadProjects() {
      try {
        setLoading(true);
        setError("");

        const supabase = createClient();

        const {
          data: projectData,
          error: projectError,
        } = await supabase
          .from("projects")
          .select(
            "id, project_number, requester, state, status, client_id"
          )
          .order("created_at", { ascending: false });

        if (projectError) throw projectError;

        const rows = projectData ?? [];
        const ids = rows.map((p) => p.id);

        const clientsById: Record<string, string> = {};
        const linksByProject: Record<string, number> = {};

        if (ids.length > 0) {
          const {
            data: clientData,
            error: clientError,
          } = await supabase.from("clients").select("id, name");

          if (clientError) throw clientError;

          (clientData ?? []).forEach((client) => {
            clientsById[client.id] = client.name;
          });

          const {
            data: linkData,
            error: linkError,
          } = await supabase
            .from("links")
            .select("id, project_id")
            .in("project_id", ids);

          if (linkError) throw linkError;

          (linkData ?? []).forEach((link) => {
            linksByProject[link.project_id] =
              (linksByProject[link.project_id] ?? 0) + 1;
          });
        }

        if (!active) return;

        const formattedProjects: Project[] = rows.map((p) => ({
          ...p,
          client_name: p.client_id
            ? clientsById[p.client_id] ?? "Cliente não identificado"
            : "Cliente não informado",
          link_count: linksByProject[p.id] ?? 0,
        }));

        setProjects(formattedProjects);
      } catch (err) {
        console.error("Erro ao carregar projetos:", err);

        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Não foi possível carregar os projetos."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProjects();

    return () => {
      active = false;
    };
  }, []);

  // ====================================================
  // CONFIRMAR IMPORTAÇÃO E GRAVAÇÃO
  // ====================================================

  async function confirmImport() {
    if (!projectId || !file || !preview || savingImport) return;

    setSavingImport(true);
    setError("");
    setMessage("");
    setImportResult("");

    const supabase = createClient();
    let uploadedPath = "";
    let importRecordId = "";

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Usuário não autenticado.");
      }

      // Confere se todos os sites e enlaces já existem no projeto escolhido.
      const { data: sites, error: sitesError } = await supabase
        .from("sites")
        .select("id, name");

      if (sitesError) throw sitesError;

      const sitesByName = new Map(
        (sites ?? []).map((site) => [normalizeSiteName(site.name), site.id])
      );

      const { data: links, error: linksError } = await supabase
        .from("links")
        .select("id, project_id, name, distance_km, site_a_id, site_b_id")
        .eq("project_id", projectId);

      if (linksError) throw linksError;

      const linksByPair = new Map(
        (links ?? []).map((link) => [
          [link.site_a_id, link.site_b_id].sort().join(":"),
          link,
        ])
      );

      const matchedRows = preview.rows.map((row) => {
        const siteAId = sitesByName.get(normalizeSiteName(row.site1));
        const siteBId = sitesByName.get(normalizeSiteName(row.site2));

        if (!siteAId || !siteBId) {
          return { row, link: null };
        }

        const pairKey = [siteAId, siteBId].sort().join(":");
        return { row, link: linksByPair.get(pairKey) ?? null };
      });

      const unmatched = matchedRows.filter((item) => !item.link);
      if (unmatched.length > 0) {
        const names = unmatched
          .slice(0, 5)
          .map(({ row }) => `${row.site1} → ${row.site2}`)
          .join("; ");
        throw new Error(
          `${unmatched.length} enlace(s) do CSV não foram encontrados no projeto selecionado. Nenhuma gravação foi realizada. Verifique: ${names}`
        );
      }

      const linkIds = matchedRows.map((item) => item.link!.id);
      const { data: revisions, error: revisionsError } = await supabase
        .from("pathloss_revisions")
        .select("id, link_id, revision_number, content_hash")
        .eq("project_id", projectId)
        .in("link_id", linkIds)
        .order("revision_number", { ascending: false });

      if (revisionsError) throw revisionsError;

      const latestRevision = new Map<string, {
        id: string;
        revision_number: number;
        content_hash: string;
      }>();

      for (const revision of revisions ?? []) {
        if (!latestRevision.has(revision.link_id)) {
          latestRevision.set(revision.link_id, revision);
        }
      }

      const prepared = await Promise.all(
        matchedRows.map(async ({ row, link }) => {
          const { id: _csvRowNumber, ...normalizedData } = row;
          const contentHash = await calculateContentHash(normalizedData);
          const previous = latestRevision.get(link!.id);

          return {
            row,
            link: link!,
            normalizedData,
            contentHash,
            previous,
            changed: !previous || previous.content_hash !== contentHash,
          };
        })
      );

      const changed = prepared.filter((item) => item.changed);
      const unchanged = prepared.filter((item) => !item.changed);

      // O CSV original só é enviado após a confirmação explícita.
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      uploadedPath = `${projectId}/${timestamp}_${safeFileName}`;

      const { error: uploadError } = await supabase.storage
        .from("pathloss-csv")
        .upload(uploadedPath, file, {
          contentType: file.type || "text/csv",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: importRecord, error: importError } = await supabase
        .from("pathloss_imports")
        .insert({
          project_id: projectId,
          source_file_name: file.name,
          total_links: prepared.length,
          created_revisions: changed.length,
          unchanged_links: unchanged.length,
          error_count: 0,
          details: {
            changed_links: changed.map((item) => ({
              link_id: item.link.id,
              site1: item.row.site1,
              site2: item.row.site2,
            })),
            unchanged_links: unchanged.map((item) => ({
              link_id: item.link.id,
              site1: item.row.site1,
              site2: item.row.site2,
            })),
            links_not_in_csv: (links ?? [])
              .filter((link) => !linkIds.includes(link.id))
              .map((link) => ({
                link_id: link.id,
                name: link.name,
              })),
          },
          created_by: user.id,
          storage_bucket: "pathloss-csv",
          storage_path: uploadedPath,
          file_size: file.size,
          file_mime_type: file.type || "text/csv",
        })
        .select("id")
        .single();

      if (importError || !importRecord) {
        throw importError ?? new Error("Não foi possível registrar a importação.");
      }
      importRecordId = importRecord.id;

      const revisionPayload = changed.map((item) => ({
        project_id: projectId,
        link_id: item.link.id,
        import_id: importRecord.id,
        revision_number: (item.previous?.revision_number ?? 0) + 1,
        previous_revision_id: item.previous?.id ?? null,
        raw_data: item.row.raw,
        normalized_data: item.normalizedData,
        content_hash: item.contentHash,
        revision_reason: item.previous
          ? "Alteração identificada em nova importação Pathloss"
          : "Primeira importação Pathloss",
        created_by: user.id,
      }));

      if (revisionPayload.length > 0) {
        const { error: revisionInsertError } = await supabase
          .from("pathloss_revisions")
          .insert(revisionPayload);

        if (revisionInsertError) throw revisionInsertError;
      }

      setImportResult(
        `Importação concluída: ${prepared.length} enlace(s) processado(s), ` +
        `${changed.length} nova(s) revisão(ões) e ${unchanged.length} sem alteração.`
      );
      setPreview(null);
      setFile(null);
      const input = document.getElementById("pathloss-file") as HTMLInputElement | null;
      if (input) input.value = "";
    } catch (err) {
      console.error("Erro na importação Pathloss:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Erro inesperado ao confirmar a importação."
      );

      // Melhor esforço para desfazer o que já foi criado caso uma etapa falhe.
      if (importRecordId) {
        const { error: deleteImportError } = await supabase
          .from("pathloss_imports")
          .delete()
          .eq("id", importRecordId);
        if (deleteImportError) {
          console.error("Não foi possível remover o registro parcial:", deleteImportError);
        }
      }

      if (uploadedPath) {
        const { error: removeError } = await supabase.storage
          .from("pathloss-csv")
          .remove([uploadedPath]);
        if (removeError) {
          console.error("Não foi possível remover o CSV enviado:", removeError);
        }
      }
    } finally {
      setSavingImport(false);
    }
  }

  // ====================================================
  // LEITURA DO ARQUIVO
  // ====================================================

  async function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile = event.target.files?.[0];

    setMessage("");
    setPreview(null);

    if (!selectedFile) return;

    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      setFile(null);
      setMessage("Selecione um arquivo CSV do Pathloss.");
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
    setReading(true);

    try {
      const buffer = await selectedFile.arrayBuffer();
      let csvText = new TextDecoder("utf-8").decode(buffer);

      if (csvText.includes("\uFFFD")) {
        csvText = new TextDecoder("windows-1252").decode(buffer);
      }

      setPreview(createPreview(csvText));
    } catch (err) {
      console.error("Erro na leitura do CSV:", err);
      setPreview(null);
      setMessage(
        err instanceof Error
          ? err.message
          : "Não foi possível interpretar o arquivo CSV."
      );
    } finally {
      setReading(false);
    }
  }

  // ====================================================
  // LIMPAR ARQUIVO
  // ====================================================

  function clearFile() {
    setFile(null);
    setPreview(null);
    setMessage("");

    const input = document.getElementById(
      "pathloss-file"
    ) as HTMLInputElement | null;

    if (input) input.value = "";
  }

  // ====================================================
  // INDICADORES
  // ====================================================

  const selectedProject = projects.find(
    (project) => project.id === projectId
  );

  const totalRows = preview?.rows.length ?? 0;
  const rowsWithIssues =
    preview?.rows.filter((row) => row.issues.length > 0).length ?? 0;
  const validRows = totalRows - rowsWithIssues;

  // ====================================================
  // EXIBIÇÃO
  // ====================================================

  return (
    <div className="space-y-6">
      {/* CABEÇALHO */}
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

      {/* INDICADORES */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <FolderKanban className="h-5 w-5 text-blue-600" />
            <span className="text-sm text-slate-500">
              Projeto selecionado
            </span>
          </div>
          <p className="mt-3 text-lg font-semibold text-slate-800">
            {selectedProject
              ? `Projeto ${selectedProject.project_number}`
              : "Aguardando seleção"}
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
            {reading
              ? "Lendo arquivo..."
              : file
                ? "Arquivo selecionado"
                : "Não selecionado"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <History className="h-5 w-5 text-violet-600" />
            <span className="text-sm text-slate-500">
              Enlaces no projeto
            </span>
          </div>
          <p className="mt-3 text-lg font-semibold text-slate-800">
            {selectedProject ? selectedProject.link_count : "—"}
          </p>
        </div>
      </div>

      {/* 1. SELEÇÃO DO PROJETO */}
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

        {loading ? (
          <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Carregando projetos...
          </div>
        ) : error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-red-700">
              <AlertCircle className="h-5 w-5" />
              Erro ao carregar projetos
            </div>
            <p className="mt-2 text-sm text-red-600">{error}</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
            Nenhum projeto cadastrado foi encontrado.
          </div>
        ) : (
          <>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Projeto
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <select
                value={projectId}
                onChange={(event) => {
                  setProjectId(event.target.value);
                  setFile(null);
                  setPreview(null);
                  setMessage("");
                }}
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Selecione um projeto...</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    Projeto {project.project_number} — {project.client_name} —{" "}
                    {project.state ?? "UF não informada"}
                  </option>
                ))}
              </select>
            </div>

            {selectedProject && (
              <div className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">Solicitante</p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {selectedProject.requester || "Não informado"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Cliente</p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {selectedProject.client_name}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">
                    Quantidade de enlaces
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {selectedProject.link_count}
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* 2. IMPORTAÇÃO */}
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
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition ${
            !projectId
              ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-60"
              : "cursor-pointer border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40"
          }`}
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
            disabled={!projectId || reading}
            className="hidden"
          />
        </label>

        {!projectId && (
          <p className="mt-2 text-xs text-amber-700">
            Selecione primeiro um projeto para habilitar a importação.
          </p>
        )}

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
              disabled={reading}
              className="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-red-600"
              title="Remover arquivo"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}

        {reading && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
            <Loader2 className="h-5 w-5 animate-spin" />
            Lendo e interpretando os dados do Pathloss...
          </div>
        )}

        {message && (
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {message}
          </div>
        )}

        {importResult && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            {importResult}
          </div>
        )}
      </section>

      {/* 3. PRÉVIA DA IMPORTAÇÃO */}
      {preview && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-50 p-2">
                  <Eye className="h-5 w-5 text-[#123b65]" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800">
                    3. Prévia da importação
                  </h3>
                  <p className="text-sm text-slate-500">
                    Dados interpretados do arquivo CSV.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                Leitura concluída
              </span>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <Radio className="h-4 w-4" />
                  <span className="text-xs">Enlaces encontrados</span>
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-800">
                  {totalRows}
                </p>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-xs">
                    Sem inconsistências básicas
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold text-emerald-800">
                  {validRows}
                </p>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-center gap-2 text-amber-700">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="text-xs">Com inconsistências</span>
                </div>
                <p className="mt-2 text-2xl font-bold text-amber-800">
                  {rowsWithIssues}
                </p>
              </div>
            </div>
          </div>

          {/* TABELA DE ENLACES */}
          <div className="border-b border-slate-200 p-6">
            <div className="mb-4 flex items-center gap-2">
              <Table className="h-5 w-5 text-[#123b65]" />
              <h4 className="font-semibold text-slate-800">
                Enlaces identificados
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1250px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <th className="px-3 py-3">#</th>
                    <th className="px-3 py-3">Site 1</th>
                    <th className="px-3 py-3">Site 2</th>
                    <th className="px-3 py-3">Rádio 1</th>
                    <th className="px-3 py-3">Rádio 2</th>
                    <th className="px-3 py-3">Modulação</th>
                    <th className="px-3 py-3">Capacidade</th>
                    <th className="px-3 py-3">AEV Site 1</th>
                    <th className="px-3 py-3">AEV Site 2</th>
                    <th className="px-3 py-3">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="px-3 py-3 text-slate-500">{row.id}</td>
                      <td className="px-3 py-3 font-medium text-slate-800">
                        {row.site1 || "—"}
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-800">
                        {row.site2 || "—"}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {row.radio1.raw || "—"}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {row.radio2.raw || "—"}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {row.radio1.modulation ||
                          row.radio2.modulation ||
                          "—"}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {row.radio1.capacity || row.radio2.capacity || "—"}
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-flex rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-800">
                          {(row.aev1 === null ? "" : formatAntennaValue(row.aev1, "m²"))}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-flex rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-800">
                          {(row.aev2 === null ? "" : formatAntennaValue(row.aev2, "m²"))}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        {row.issues.length === 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Identificado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-700">
                            <AlertTriangle className="h-3 w-3" />
                            Verificar
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* DETALHAMENTO TÉCNICO */}
          <div className="p-6">
            <h4 className="mb-4 font-semibold text-slate-800">
              Detalhamento técnico dos enlaces
            </h4>

            <div className="space-y-4">
              {preview.rows.map((row) => (
                <details
                  key={row.id}
                  className="group rounded-lg border border-slate-200"
                >
                  <summary className="cursor-pointer list-none p-4 hover:bg-slate-50">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {row.site1} → {row.site2}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Enlace {row.id}
                        </p>
                      </div>
                      <span className="text-xs text-blue-700">
                        Ver parâmetros técnicos +
                      </span>
                    </div>
                  </summary>

                  <div className="border-t border-slate-200 bg-slate-50 p-4">
                    {/* TABELA PADRONIZADA DE PARÂMETROS TÉCNICOS */}
                    <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
                        <h5 className="text-sm font-semibold text-slate-800">
                          Parâmetros técnicos do enlace
                        </h5>
                        <p className="mt-1 text-xs text-slate-500">
                          Comparativo dos parâmetros dos dois extremos do enlace.
                        </p>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                          <thead>
                            <tr className="bg-slate-100 text-slate-700">
                              <th className="w-[34%] border-b border-slate-200 px-4 py-3 font-semibold">Parâmetro</th>
                              <th className="w-[33%] border-b border-slate-200 px-4 py-3 text-center font-semibold">{row.site1}</th>
                              <th className="w-[33%] border-b border-slate-200 px-4 py-3 text-center font-semibold">{row.site2}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {([
                              { section: "LOCALIZAÇÃO E ESTRUTURA" },
                              { label: "Latitude", v1: row.latitude1, v2: row.latitude2 },
                              { label: "Longitude", v1: row.longitude1, v2: row.longitude2 },
                              { label: "Azimute (°)", v1: row.azimuth1, v2: row.azimuth2 },
                              { label: "Ângulo vertical (°)", v1: row.verticalAngle1, v2: row.verticalAngle2 },
                              { label: "Elevação do site (m)", v1: row.elevation1, v2: row.elevation2 },
                              { label: "Altura da torre (m)", v1: getRawValue(row, ["towerheightm1", "towerheight1"]), v2: getRawValue(row, ["towerheightm2", "towerheight2"]) },
                              { section: "ANTENAS" },
                              { label: "Modelo da antena", v1: row.antenna1, v2: row.antenna2 },
                              { label: "Diâmetro da antena (m)", v1: (row.antennaDiameter1 === null ? "" : formatAntennaValue(row.antennaDiameter1, "m")), v2: (row.antennaDiameter2 === null ? "" : formatAntennaValue(row.antennaDiameter2, "m")) },
                              { label: "AEV (m²)", v1: (row.aev1 === null ? "" : formatAntennaValue(row.aev1, "m²")), v2: (row.aev2 === null ? "" : formatAntennaValue(row.aev2, "m²")) },
                              { label: "Ganho da antena (dBi)", v1: row.antennaGainDbi1, v2: row.antennaGainDbi2 },
                              { label: "Altura da antena (m)", v1: row.antennaHeight1, v2: row.antennaHeight2 },
                              { label: "Perda nos acopladores (dB)", v1: getRawValue(row, ["couplinglossdb1", "couplerlossdb1", "feederlossdb1"]), v2: getRawValue(row, ["couplinglossdb2", "couplerlossdb2", "feederlossdb2"]) },
                              { section: "CARACTERÍSTICAS DO ENLACE" },
                              { label: "Frequência central (MHz)", center: getRawValue(row, ["frequencymhz", "frequency", "centerfrequency", "centralfrequency"]) },
                              { label: "Polarização", center: getRawValue(row, ["polarization", "polarisation"]) },
                              { label: "Distância do enlace (km)", center: getTechnicalValue(row, ["pathlengthkm"], "general") },
                              { label: "Perda por difração (dB)", center: getTechnicalValue(row, ["diffractionlossdb"], "general") },
                              { label: "Configuração", center: getRawValue(row, ["configuration1", "configuration", "systemconfiguration1", "protectionconfiguration1"]) },
                              { section: "EQUIPAMENTOS DE RÁDIO" },
                              { label: "Modelo do rádio", v1: row.radio1.raw, v2: row.radio2.raw },
                              { label: "Largura de banda (MHz)", v1: row.radio1.bandwidth.replace(" MHz", ""), v2: row.radio2.bandwidth.replace(" MHz", "") },
                              { label: "Modulação", v1: row.radio1.modulation, v2: row.radio2.modulation },
                              { label: "Capacidade (Mbps)", v1: row.radio1.capacity.replace(" Mbps", ""), v2: row.radio2.capacity.replace(" Mbps", "") },
                              { section: "TRANSMISSÃO E RECEPÇÃO" },
                              { label: "Potência de TX (watts)", v1: getTechnicalValue(row, ["txpowerwatts"], "site1"), v2: getTechnicalValue(row, ["txpowerwatts"], "site2") },
                              { label: "Frequência de TX (MHz)", v1: getRawValue(row, ["tx1mhz1", "txfrequency1", "transmitfrequency1"]), v2: getRawValue(row, ["tx1mhz2", "txfrequency2", "transmitfrequency2"]) },
                              { label: "Potência de TX (dBm)", v1: getTechnicalValue(row, ["txpowerdbm"], "site1"), v2: getTechnicalValue(row, ["txpowerdbm"], "site2") },
                              { label: "Limiar de recepção (dBm)", v1: getTechnicalValue(row, ["rxthresholdleveldbm", "rxthresholdcriteria"], "site1"), v2: getTechnicalValue(row, ["rxthresholdleveldbm", "rxthresholdcriteria"], "site2") },
                              { label: "Sinal recebido (dBm)", v1: getTechnicalValue(row, ["receivesignaldbm", "receivesignaldBm"], "site1"), v2: getTechnicalValue(row, ["receivesignaldbm", "receivesignaldBm"], "site2") },
                              { label: "Margem de Fade (dB)", v1: getTechnicalValue(row, ["thermalfademargindb"], "site1"), v2: getTechnicalValue(row, ["thermalfademargindb"], "site2") },
                              { label: "Efetiva Margem de Fade (dB)", v1: getTechnicalValue(row, ["effectivefademargindb"], "site1"), v2: getTechnicalValue(row, ["effectivefademargindb"], "site2") },
                              { section: "DESEMPENHO — PIOR MÊS" },
                              { label: "Worst month SES (%)", v1: getTechnicalValue(row, ["worstmonthsespercent", "worstmonthses"], "site1"), v2: getTechnicalValue(row, ["worstmonthsespercent", "worstmonthses"], "site2") },
                              { label: "Worst month SES (sec)", v1: getTechnicalValue(row, ["worstmonthsessec"], "site1"), v2: getTechnicalValue(row, ["worstmonthsessec"], "site2") },
                              { label: "Worst month multipath availability (%)", v1: getTechnicalValue(row, [], "site1", ["Worst month multipath availability (%) 1"]), v2: getTechnicalValue(row, [], "site2", ["Worst month multipath availability (%) 2"]) },
                              { label: "Worst month multipath unavailability (sec)", v1: getTechnicalValue(row, ["worstmonthmultipathunavailabilitysec"], "site1"), v2: getTechnicalValue(row, ["worstmonthmultipathunavailabilitysec"], "site2") },
                              { section: "DISPONIBILIDADE ANUAL" },
                              { label: "Annual multipath availability (%)", v1: getTechnicalValue(row, [], "site1", ["Annual multipath availability (%) 1"]), v2: getTechnicalValue(row, [], "site2", ["Annual multipath availability (%) 2"]) },
                              { label: "Annual multipath unavailability (sec)", v1: getTechnicalValue(row, ["annualmultipathunavailabilitysec"], "site1"), v2: getTechnicalValue(row, ["annualmultipathunavailabilitysec"], "site2") },
                              { label: "Annual rain availability (%)", v1: getTechnicalValue(row, [], "site1", ["Annual rain availability (%) 1"]), v2: getTechnicalValue(row, [], "site2", ["Annual rain availability (%) 2"]) },
                              { label: "Annual rain unavailability (min)", v1: getTechnicalValue(row, ["annualrainunavailabilitymin"], "site1"), v2: getTechnicalValue(row, ["annualrainunavailabilitymin"], "site2") },
                              { label: "Annual availability (%)", v1: getTechnicalValue(row, [], "site1", ["Annual availability (%) 1"]), v2: getTechnicalValue(row, [], "site2", ["Annual availability (%) 2"]) },
                              { label: "Annual unavailability (min)", v1: getTechnicalValue(row, ["annualunavailabilitymin"], "site1"), v2: getTechnicalValue(row, ["annualunavailabilitymin"], "site2") },
                            ] as Array<{ section?: string; label?: string; v1?: string; v2?: string; center?: string }>).map((item, index) => item.section ? (
                              <tr key={`section-${index}`} className="bg-blue-50/70">
                                {item.section === "CARACTERÍSTICAS DO ENLACE" ? (
                                  <>
                                    <td className="border-y border-slate-200 px-4 py-2" />
                                    <td colSpan={2} className="border-y border-slate-200 px-4 py-2 text-center font-semibold tracking-wide text-[#123b65]">{item.section}</td>
                                  </>
                                ) : (
                                  <td colSpan={3} className="border-y border-slate-200 px-4 py-2 font-semibold tracking-wide text-[#123b65]">{item.section}</td>
                                )}
                              </tr>
                            ) : item.center !== undefined ? (
                              <tr key={`${item.label}-${index}`} className="odd:bg-white even:bg-slate-50/50 hover:bg-blue-50/40">
                                <td className="border-b border-slate-100 px-4 py-2.5 font-medium text-slate-600">{item.label}</td>
                                <td colSpan={2} className="border-b border-slate-100 px-4 py-2.5 text-center font-medium text-slate-800">{item.center || "—"}</td>
                              </tr>
                            ) : (
                              <tr key={`${item.label}-${index}`} className="odd:bg-white even:bg-slate-50/50 hover:bg-blue-50/40">
                                <td className="border-b border-slate-100 px-4 py-2.5 font-medium text-slate-600">{item.label}</td>
                                <td className="border-b border-slate-100 px-4 py-2.5 text-center text-slate-800">{item.v1 || "—"}</td>
                                <td className="border-b border-slate-100 px-4 py-2.5 text-center text-slate-800">{item.v2 || "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* INCONSISTÊNCIAS */}
                    {row.issues.length > 0 && (
                      <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
                        <p className="mb-2 text-xs font-semibold text-amber-800">
                          Pontos que precisam de verificação
                        </p>
                        {row.issues.map((issue) => (
                          <p key={issue} className="text-xs text-amber-700">
                            • {issue}
                          </p>
                        ))}
                      </div>
                    )}

                    {/* COLUNAS ORIGINAIS */}
                    <details className="mt-4 rounded-lg border border-slate-200 bg-white p-3">
                      <summary className="cursor-pointer text-xs font-medium text-blue-700">
                        Consultar todas as colunas originais do CSV
                      </summary>
                      <div className="mt-3 space-y-2">
                        {Object.entries(row.raw).map(([key, value]) => (
                          <div
                            key={key}
                            className="grid grid-cols-2 gap-3 border-b border-slate-100 pb-2 text-xs"
                          >
                            <span className="text-slate-500">{key}</span>
                            <span className="break-all text-slate-800">
                              {value || "—"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </details>
                  </div>
                </details>
              ))}
            </div>
          </div>

          {/* SEGURANÇA */}
          <div className="border-t border-blue-200 bg-blue-50 p-5">
            <div className="flex items-start gap-3">
              <FileCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
              <div>
                <h4 className="font-semibold text-blue-900">
                  Prévia concluída — nenhuma gravação realizada
                </h4>
                <p className="mt-1 text-sm text-blue-800">
                  Os dados foram lidos e interpretados somente no navegador.
                  Nenhum enlace, cálculo ou revisão foi inserido ou atualizado
                  no Supabase.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 p-6">
            <button
              type="button"
              onClick={confirmImport}
              disabled={savingImport || !preview || !file || !projectId}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#123b65] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0d2d4d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingImport ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Gravando importação...
                </>
              ) : (
                <>
                  <FileCheck className="h-5 w-5" />
                  Confirmar importação e gravação
                </>
              )}
            </button>
            <p className="text-center text-xs text-slate-500">
              O CSV e os dados serão gravados somente após sua confirmação.
            </p>
          </div>
        </section>
      )}

      {/* 4. REGRAS DE ATUALIZAÇÃO */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <RefreshCw className="h-5 w-5 text-[#123b65]" />
          <h3 className="font-semibold text-slate-800">
            4. Regras de atualização
          </h3>
        </div>

        <div className="space-y-3">
          <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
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
            <RefreshCw className="mt-0.5 h-5 w-5 text-blue-600" />
            <div>
              <p className="text-sm font-medium text-slate-800">
                Enlaces com alteração
              </p>
              <p className="text-xs text-slate-500">
                Criar nova revisão e preservar o histórico.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-amber-600" />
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

      {/* INFORMAÇÃO */}
      <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 text-blue-700" />
          <div>
            <h3 className="font-semibold text-blue-900">
              Importação restrita ao projeto selecionado
            </h3>
            <p className="mt-1 text-sm text-blue-800">
              A comparação e as revisões são vinculadas exclusivamente ao
              projeto selecionado, preservando o histórico dos demais projetos.
              Enlaces do CSV que não estejam cadastrados no projeto impedem a
              gravação para evitar associações incorretas.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
