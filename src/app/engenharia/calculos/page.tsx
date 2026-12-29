
"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, Fragment } from "react";
import { createClient } from "@/lib/supabase-browser";
import {
  Calculator,
  Upload,
  FileSpreadsheet,
  FolderOpen,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  ArrowRight,
  Clock,
  MapPin,
  Antenna,
  Activity,
  ChevronDown,
  Info,
} from "lucide-react";

const supabase = createClient();

type Project = {
  id: string;
  project_number: string | null;
  requester: string | null;
  state: string | null;
  status: string | null;
  client_id: string | null;
};

type Site = {
  id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
};

type LinkItem = {
  id: string;
  project_id: string;
  site_a_id: string;
  site_b_id: string;
  name: string | null;
};

type MatchStatus = "identified" | "warning" | "unmatched";

type RadioModelInterpretation = {
  raw: string;
  status: "recognized" | "partial" | "unrecognized";
  idu: string;
  odu: string;
  power: string;
  frequency: string;
  bandwidth: string;
  modulation: string;
  capacity: string;
};

type EndpointTechnical = {
  antennaModel: string;
  antennaGainDbi: string;
  antennaGainDbd: string;
  antennaHeight: string;
  azimuth: string;
  verticalAngle: string;
  elevation: string;
  radioModel: string;
  radioInterpretation: RadioModelInterpretation;
  configuration: string;
  txPowerWatts: string;
  txPowerDbm: string;
  eirp: string;
  receiveSignal: string;
  receiveThreshold: string;
  netPathLoss: string;
  diversityNetPathLoss: string;
  thermalFadeMargin: string;
  effectiveFadeMargin: string;
  annualAvailability: string;
  annualUnavailability: string;
  polarization: string;
  txChannels: string[];
};

type TechnicalData = {
  frequency: string;
  polarization: string;
  pathLength: string;
  freeSpaceLoss: string;
  atmosphericLoss: string;
  fieldMargin: string;
  diffractionLoss: string;
  dispersiveFadeOccurrence: string;
  rainRegion: string;
  rainRate: string;
  temperature: string;
  geoclimaticFactor: string;
  bandwidth: string;
  modulation: string;
  capacity: string;
  manufacturer: string;
  a: EndpointTechnical;
  b: EndpointTechnical;
  warnings: string[];
};

type PreviewItem = {
  row: number;
  site1: string;
  site2: string;
  matchedLink: LinkItem | null;
  matchedSite1: Site | null;
  matchedSite2: Site | null;
  distance1: number | null;
  distance2: number | null;
  status: MatchStatus;
  error: string | null;
  technical: TechnicalData;
};

const AUTO_LIMIT = 50;
const MAX_DISTANCE = 500;

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function normalizeHeader(value: string) {
  return normalize(value)
    .replace(/[\u00a0\u202f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function parseCoordinate(
  value: string,
  axis: "latitude" | "longitude"
): number | null {
  if (!value || !value.trim()) return null;

  const text = value.trim().toUpperCase();
  const hemisphereMatch = text.match(/[NSEW]/);
  const hemisphere = hemisphereMatch?.[0];

  if (
    hemisphere &&
    ((axis === "latitude" && !["N", "S"].includes(hemisphere)) ||
      (axis === "longitude" && !["E", "W"].includes(hemisphere)))
  ) {
    return null;
  }

  const numbers = text.match(/-?\d+(?:[.,]\d+)?/g);

  if (!numbers || numbers.length === 0 || numbers.length > 3) {
    return null;
  }

  const parts = numbers.map((number) =>
    Number(number.replace(",", "."))
  );

  if (parts.some((number) => !Number.isFinite(number))) {
    return null;
  }

  let result: number;

  if (parts.length === 1) {
    result = Math.abs(parts[0]);
  } else {
    const degrees = Math.abs(parts[0]);
    const minutes = Math.abs(parts[1]);
    const seconds = parts.length === 3 ? Math.abs(parts[2]) : 0;

    if (
      minutes >= 60 ||
      seconds >= 60 ||
      (parts[0] < 0 &&
        hemisphere &&
        !["S", "W"].includes(hemisphere))
    ) {
      return null;
    }

    result = degrees + minutes / 60 + seconds / 3600;
  }

  const negative = hemisphere
    ? ["S", "W"].includes(hemisphere)
    : parts[0] < 0;

  if (negative) result *= -1;

  if (
    Math.abs(result) >
    (axis === "latitude" ? 90 : 180)
  ) {
    return null;
  }

  return result;
}

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadius = 6371000;
  const toRadians = (value: number) => (value * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return (
    earthRadius *
    2 *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  );
}

// Detecta o delimitador sem confundir vírgulas dentro de aspas.
function detectDelimiter(text: string) {
  const firstLine = text.split(/\r?\n/)[0] || "";

  const counts = [",", ";", "\t"].map((delimiter) => {
    let quoted = false;
    let count = 0;

    for (let i = 0; i < firstLine.length; i++) {
      const char = firstLine[i];

      if (char === '"') {
        if (quoted && firstLine[i + 1] === '"') {
          i++;
        } else {
          quoted = !quoted;
        }
      } else if (char === delimiter && !quoted) {
        count++;
      }
    }

    return { delimiter, count };
  });

  return counts.sort((a, b) => b.count - a.count)[0].delimiter;
}

function parseCSV(text: string): string[][] {
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      row.push(value.trim());
      value = "";
    } else if (
      (char === "\n" || char === "\r") &&
      !quoted
    ) {
      if (char === "\r" && text[i + 1] === "\n") i++;

      row.push(value.trim());

      if (row.some((item) => item !== "")) {
        rows.push(row);
      }

      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  row.push(value.trim());

  if (row.some((item) => item !== "")) {
    rows.push(row);
  }

  return rows;
}

function parseNumber(value: string): number | null {
  if (!value || !value.trim()) return null;

  const cleaned = value
    .trim()
    .replace(/\s/g, "")
    .replace(/,/g, ".");

  if (
    !/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(cleaned)
  ) {
    return null;
  }

  const number = Number(cleaned);
  return Number.isFinite(number) ? number : null;
}

// =====================================================
// INTERPRETAÇÃO DO MODELO DE RÁDIO
// =====================================================

function interpretRadioModel(
  model: string
): RadioModelInterpretation {
  const empty: RadioModelInterpretation = {
    raw: model,
    status: "unrecognized",
    idu: "",
    odu: "",
    power: "",
    frequency: "",
    bandwidth: "",
    modulation: "",
    capacity: "",
  };

  if (!model?.trim()) return empty;

  const normalized = model.trim().replace(/\s+/g, " ");

  /*
   * Exemplo reconhecido:
   * CTRE6v2H18_28M 128Q 158
   *
   * IDU: CTR
   * ODU: 6v2
   * Potência: H = High Power
   * Frequência: 18 GHz
   * Banda: 28 MHz
   * Modulação: 128Q
   * Capacidade: 158 Mbps
   */

  const match = normalized.match(
    /^CTR\s*E?(\d+V\d+)([A-Z])(\d+(?:[.,]\d+)?)_?(\d+(?:[.,]\d+)?M)\s+(\d+Q)\s+(\d+(?:[.,]\d+)?)$/i
  );

  if (match) {
    const powerCodes: Record<string, string> = {
      H: "High Power",
      L: "Low Power",
      M: "Medium Power",
    };

    return {
      raw: model,
      status: "recognized",
      idu: "CTR",
      odu: match[1].toUpperCase(),
      power:
        powerCodes[match[2].toUpperCase()] ||
        `Código ${match[2]}`,
      frequency: `${match[3].replace(",", ".")} GHz`,
      bandwidth: match[4]
        .toUpperCase()
        .replace("M", " MHz"),
      modulation: match[5].toUpperCase(),
      capacity: `${match[6]} Mbps`,
    };
  }

  // Interpretação parcial de nomenclaturas não reconhecidas.
  const partial: RadioModelInterpretation = {
    ...empty,
    status: "partial",
    idu: /^CTR/i.test(normalized) ? "CTR" : "",
  };

  const oduMatch = normalized.match(/(\d+V\d+)/i);
  if (oduMatch) partial.odu = oduMatch[1].toUpperCase();

  const frequencyMatch = normalized.match(
    /(\d+(?:[.,]\d+)?)\s*GHZ/i
  );

  if (frequencyMatch) {
    partial.frequency = `${frequencyMatch[1]} GHz`;
  } else {
    const compactFrequency = normalized.match(
      /[A-Z](\d{1,2})[_\s]/i
    );

    if (compactFrequency) {
      partial.frequency = `${compactFrequency[1]} GHz`;
    }
  }

  const bandwidthMatch = normalized.match(
    /(\d+(?:[.,]\d+)?M)\b/i
  );

  if (bandwidthMatch) {
    partial.bandwidth = bandwidthMatch[1]
      .toUpperCase()
      .replace("M", " MHz");
  }

  const modulationMatch = normalized.match(
    /(\d+Q)\b/i
  );

  if (modulationMatch) {
    partial.modulation = modulationMatch[1].toUpperCase();
  }

  const capacityMatch = normalized.match(
    /(\d+(?:[.,]\d+)?)\s*(?:MBPS)?$/i
  );

  if (capacityMatch) {
    partial.capacity = `${capacityMatch[1]} Mbps`;
  }

  const powerMatch = normalized.match(
    /(?:CTR\s*E?\d+V\d+)([A-Z])/i
  );

  if (powerMatch) {
    const powerCodes: Record<string, string> = {
      H: "High Power",
      L: "Low Power",
      M: "Medium Power",
    };

    partial.power =
      powerCodes[powerMatch[1].toUpperCase()] ||
      `Código ${powerMatch[1]}`;
  }

  const hasAnyInterpretation = Boolean(
    partial.idu ||
      partial.odu ||
      partial.frequency ||
      partial.bandwidth ||
      partial.modulation ||
      partial.capacity ||
      partial.power
  );

  if (hasAnyInterpretation) {
    return partial;
  }

  return empty;
}

function emptyEndpoint(): EndpointTechnical {
  return {
    antennaModel: "",
    antennaGainDbi: "",
    antennaGainDbd: "",
    antennaHeight: "",
    azimuth: "",
    verticalAngle: "",
    elevation: "",
    radioModel: "",
    radioInterpretation: interpretRadioModel(""),
    configuration: "",
    txPowerWatts: "",
    txPowerDbm: "",
    eirp: "",
    receiveSignal: "",
    receiveThreshold: "",
    netPathLoss: "",
    diversityNetPathLoss: "",
    thermalFadeMargin: "",
    effectiveFadeMargin: "",
    annualAvailability: "",
    annualUnavailability: "",
    polarization: "",
    txChannels: [],
  };
}

function createTechnicalData(
  row: string[],
  headers: string[]
): TechnicalData {
  const normalized = headers.map(normalizeHeader);

  function get(name: string, occurrence = 0): string {
    const target = normalizeHeader(name);
    const matches: number[] = [];

    normalized.forEach((header, index) => {
      if (header === target) matches.push(index);
    });

    const index = matches[occurrence];

    return index === undefined ? "" : row[index] || "";
  }

  function endpoint(side: 1 | 2): EndpointTechnical {
    const result = emptyEndpoint();

    result.antennaModel = get(`Antenna model ${side}`);
    result.antennaGainDbi = get(`Antenna gain (dBi) ${side}`);
    result.antennaGainDbd = get(`Antenna gain (dBd) ${side}`);
    result.antennaHeight = get(`Antenna height (m) ${side}`);
    result.azimuth = get(`True azimuth (°) ${side}`);
    result.verticalAngle = get(`Vertical angle (°) ${side}`);
    result.elevation = get(`Elevation (m) ${side}`);

    result.radioModel = get(`Radio model ${side}`);

    result.radioInterpretation = interpretRadioModel(
      result.radioModel
    );

    result.configuration = get(`Configuration ${side}`);
    result.txPowerWatts = get(`TX power (watts) ${side}`);
    result.txPowerDbm = get(`TX power (dBm) ${side}`);
    result.eirp = get(`EIRP (dBm) ${side}`);
    result.receiveSignal = get(`Receive signal (dBm) ${side}`);
    result.receiveThreshold = get(
      `RX threshold level (dBm) ${side}`
    );

    result.netPathLoss = get(`Net path loss (dB) ${side}`);

    result.diversityNetPathLoss = get(
      `Diversity net path loss (dB) ${side}`
    );

    result.thermalFadeMargin = get(
      `Thermal fade margin (dB) ${side}`
    );

    result.effectiveFadeMargin = get(
      `Effective fade margin (dB) ${side}`
    );

    result.annualAvailability = get(
      `Annual availability (%) ${side}`
    );

    result.annualUnavailability = get(
      `Annual unavailability (%) ${side}`
    );

    // A primeira coluna Polarization é geral.
    // A segunda ocorrência é preservada separadamente.
    result.polarization = get("Polarization", side - 1);

    for (let channel = 1; channel <= 12; channel++) {
      const frequency = get(`TX${channel} (MHz) ${side}`);

      if (frequency) {
        result.txChannels.push(
          `TX${channel}: ${frequency} MHz`
        );
      }
    }

    return result;
  }

  const warnings: string[] = [];

  const a = endpoint(1);
  const b = endpoint(2);

  // Alertas específicos para os modelos de rádio.
  if (!a.radioModel) {
    warnings.push("Radio model 1: modelo de rádio ausente.");
  } else if (a.radioInterpretation.status === "partial") {
    warnings.push(
      `Radio model 1: interpretação parcial (${a.radioModel}).`
    );
  } else if (a.radioInterpretation.status === "unrecognized") {
    warnings.push(
      `Radio model 1: modelo não reconhecido (${a.radioModel}).`
    );
  }

  if (!b.radioModel) {
    warnings.push("Radio model 2: modelo de rádio ausente.");
  } else if (b.radioInterpretation.status === "partial") {
    warnings.push(
      `Radio model 2: interpretação parcial (${b.radioModel}).`
    );
  } else if (b.radioInterpretation.status === "unrecognized") {
    warnings.push(
      `Radio model 2: modelo não reconhecido (${b.radioModel}).`
    );
  }

  const requiredFields: [string, string][] = [
    ["Frequência principal", get("Frequency (MHz)")],
    ["Modelo de antena A", a.antennaModel],
    ["Modelo de antena B", b.antennaModel],
    ["Altura da antena A", a.antennaHeight],
    ["Altura da antena B", b.antennaHeight],
    ["Modelo de rádio A", a.radioModel],
    ["Modelo de rádio B", b.radioModel],
    ["Potência TX A", a.txPowerDbm],
    ["Potência TX B", b.txPowerDbm],
    ["Sinal recebido A", a.receiveSignal],
    ["Sinal recebido B", b.receiveSignal],
  ];

  requiredFields.forEach(([label, value]) => {
    if (!value) warnings.push(`${label}: campo ausente.`);
  });

  const numericFields: [string, string][] = [
    ["Frequência principal", get("Frequency (MHz)")],
    ["Comprimento do enlace", get("Path length (km)")],
    ["Perda em espaço livre", get("Free space loss (dB)")],
    ["Perda por difração", get("Diffraction loss (dB)")],
    ["Potência TX A", a.txPowerDbm],
    ["Potência TX B", b.txPowerDbm],
    ["Sinal recebido A", a.receiveSignal],
    ["Sinal recebido B", b.receiveSignal],
    ["Altura da antena A", a.antennaHeight],
    ["Altura da antena B", b.antennaHeight],
    ["Ganho da antena A", a.antennaGainDbi],
    ["Ganho da antena B", b.antennaGainDbi],
  ];

  numericFields.forEach(([label, value]) => {
    if (value && parseNumber(value) === null) {
      warnings.push(
        `${label}: valor numérico inválido (${value}).`
      );
    }
  });

  if (!get("Bandwidth (MHz)")) {
    warnings.push("Largura de banda: não consta no CSV.");
  }

  if (!get("Modulation")) {
    warnings.push("Modulação: não consta no CSV.");
  }

  if (!get("Capacity (Mbps)")) {
    warnings.push("Capacidade: não consta no CSV.");
  }

  if (!get("Radio manufacturer")) {
    warnings.push("Fabricante do rádio: não consta no CSV.");
  }

  if (!a.annualAvailability) {
    warnings.push("Disponibilidade anual da ponta A ausente.");
  }

  if (!b.annualAvailability) {
    warnings.push("Disponibilidade anual da ponta B ausente.");
  }

  return {
    frequency: get("Frequency (MHz)"),
    polarization: get("Polarization", 0),
    pathLength: get("Path length (km)"),
    freeSpaceLoss: get("Free space loss (dB)"),
    atmosphericLoss: get("Atmospheric absorption loss (dB)"),
    fieldMargin: get("Field margin (dB)"),
    diffractionLoss: get("Diffraction loss (dB)"),
    dispersiveFadeOccurrence: get(
      "Dispersive fade occurrence factor"
    ),
    rainRegion: get("Rain region"),
    rainRate: get("0.01% rain rate (mm/hr)"),
    temperature: get("Average annual temperature (°C)"),
    geoclimaticFactor: get("Geoclimatic factor"),
    bandwidth: get("Bandwidth (MHz)"),
    modulation: get("Modulation"),
    capacity: get("Capacity (Mbps)"),
    manufacturer: get("Radio manufacturer"),
    a,
    b,
    warnings,
  };
}

function formatDistance(distance: number | null) {
  if (distance === null) return "-";

  return distance < 1000
    ? `${distance.toFixed(1)} m`
    : `${(distance / 1000).toFixed(3)} km`;
}

function TechnicalField({
  label,
  value,
  unit = "",
}: {
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-gray-800">
        {value ? `${value}${unit}` : "Não informado"}
      </p>
    </div>
  );
}

// =====================================================
// COMPONENTE DA INTERPRETAÇÃO DO RÁDIO
// =====================================================

function RadioInterpretationCard({
  endpoint,
}: {
  endpoint: EndpointTechnical;
}) {
  const interpretation = endpoint.radioInterpretation;

  const recognized = interpretation.status === "recognized";
  const partial = interpretation.status === "partial";

  return (
    <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h5 className="font-semibold text-blue-900">
          Interpretação do modelo de rádio
        </h5>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            recognized
              ? "bg-green-100 text-green-800"
              : partial
                ? "bg-amber-100 text-amber-800"
                : "bg-red-100 text-red-800"
          }`}
        >
          {recognized
            ? "Modelo reconhecido"
            : partial
              ? "Interpretação parcial"
              : "Modelo não reconhecido"}
        </span>
      </div>

      <div className="mb-3 rounded-lg border border-blue-100 bg-white p-3">
        <p className="text-xs text-gray-500">
          Modelo original do CSV
        </p>
        <p className="mt-1 break-all font-semibold text-gray-800">
          {interpretation.raw || "Não informado"}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["IDU", interpretation.idu],
          ["ODU", interpretation.odu],
          ["Potência", interpretation.power],
          ["Frequência", interpretation.frequency],
          ["Largura de banda", interpretation.bandwidth],
          ["Modulação", interpretation.modulation],
          ["Capacidade", interpretation.capacity],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-white p-3">
            <p className="text-xs text-gray-500">{label}</p>
            <p className="mt-1 break-words text-sm font-semibold text-gray-800">
              {value || "Não identificado"}
            </p>
          </div>
        ))}
      </div>

      {!recognized && (
        <p className="mt-3 text-xs text-amber-800">
          A nomenclatura original foi preservada. Os campos
          identificados são apenas uma interpretação parcial
          e precisam de conferência.
        </p>
      )}
    </div>
  );
}

// =====================================================
// PÁGINA PRINCIPAL
// =====================================================

export default function CalculosPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [links, setLinks] = useState<LinkItem[]>([]);

  const [selectedProject, setSelectedProject] = useState("");
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<PreviewItem[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [expandedRows, setExpandedRows] = useState<number[]>([]);

  const [activeTab, setActiveTab] = useState<
    "all" | "identified" | "warning" | "unmatched"
  >("all");

  useEffect(() => {
    async function loadProjects() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("projects")
        .select(
          "id, project_number, requester, state, status, client_id"
        )
        .order("project_number");

      if (error) {
        setError(
          "Não foi possível carregar os projetos: " + error.message
        );
      } else {
        setProjects(data || []);
      }

      setLoading(false);
    }

    loadProjects();
  }, []);

  useEffect(() => {
    async function loadProjectData() {
      if (!selectedProject) {
        setLinks([]);
        setSites([]);
        return;
      }

      setLoading(true);
      setError("");

      const [linksResult, sitesResult] = await Promise.all([
        supabase
          .from("links")
          .select("id, project_id, site_a_id, site_b_id, name")
          .eq("project_id", selectedProject),

        supabase
          .from("sites")
          .select("id, name, latitude, longitude"),
      ]);

      if (linksResult.error) {
        setError(
          "Erro ao carregar enlaces: " +
            linksResult.error.message
        );
      } else if (sitesResult.error) {
        setError(
          "Erro ao carregar sites: " +
            sitesResult.error.message
        );
      } else {
        setLinks(linksResult.data || []);
        setSites(sitesResult.data || []);
      }

      setLoading(false);
    }

    loadProjectData();
  }, [selectedProject]);

  const identified = preview.filter(
    (item) => item.status === "identified"
  ).length;

  const warnings = preview.filter(
    (item) => item.status === "warning"
  ).length;

  const unmatched = preview.filter(
    (item) => item.status === "unmatched"
  ).length;

  const technicalProblems = preview.filter(
    (item) => item.technical.warnings.length > 0
  ).length;

  const filteredPreview = useMemo(() => {
    const term = normalize(search);

    return preview.filter((item) => {
      if (activeTab !== "all" && item.status !== activeTab) {
        return false;
      }

      if (!term) return true;

      return (
        normalize(item.site1).includes(term) ||
        normalize(item.site2).includes(term) ||
        normalize(item.matchedSite1?.name || "").includes(term) ||
        normalize(item.matchedSite2?.name || "").includes(term) ||
        normalize(item.technical.a.radioModel).includes(term) ||
        normalize(item.technical.b.radioModel).includes(term)
      );
    });
  }, [preview, search, activeTab]);

  function findNearestSite(
    latitude: number,
    longitude: number
  ): { site: Site; distance: number } | null {
    let nearest: { site: Site; distance: number } | null = null;

    for (const site of sites) {
      if (site.latitude === null || site.longitude === null) {
        continue;
      }

      const siteLat = Number(site.latitude);
      const siteLon = Number(site.longitude);

      if (
        !Number.isFinite(siteLat) ||
        !Number.isFinite(siteLon)
      ) {
        continue;
      }

      const distance = calculateDistance(
        latitude,
        longitude,
        siteLat,
        siteLon
      );

      if (distance <= MAX_DISTANCE) {
        if (!nearest || distance < nearest.distance) {
          nearest = { site, distance };
        }
      }
    }

    return nearest;
  }

  async function handleFile(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setPreview([]);
    setHeaders([]);
    setExpandedRows([]);
    setFileName(file.name);

    if (!selectedProject) {
      setError("Selecione primeiro o projeto da importação.");
      event.target.value = "";
      return;
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Selecione um arquivo CSV do Pathloss.");
      event.target.value = "";
      return;
    }

    setProcessing(true);

    try {
      const content = await file.text();
      const rows = parseCSV(content);

      if (rows.length < 2) {
        throw new Error(
          "O arquivo não possui registros para analisar."
        );
      }

      const csvHeaders = rows[0].map((header, index) =>
        index === 0
          ? header.replace(/^\uFEFF/, "").trim()
          : header.trim()
      );

      const normalizedHeaders = csvHeaders.map(normalizeHeader);

      function findColumn(name: string, occurrence = 0) {
        const matches: number[] = [];

        normalizedHeaders.forEach((header, index) => {
          if (header === normalizeHeader(name)) {
            matches.push(index);
          }
        });

        return matches[occurrence] ?? -1;
      }

      const site1Index = findColumn("Site name 1");
      const site2Index = findColumn("Site name 2");

      const lat1Index = findColumn("Latitude 1");
      const lat2Index = findColumn("Latitude 2");
      const lon1Index = findColumn("Longitude 1");
      const lon2Index = findColumn("Longitude 2");

      if (site1Index < 0 || site2Index < 0) {
        throw new Error(
          "Não foram encontradas as colunas Site name 1 e Site name 2."
        );
      }

      if (
        lat1Index < 0 ||
        lat2Index < 0 ||
        lon1Index < 0 ||
        lon2Index < 0
      ) {
        throw new Error(
          "O CSV precisa conter as quatro colunas de coordenadas."
        );
      }

      if (links.length === 0) {
        throw new Error(
          "Este projeto não possui enlaces cadastrados."
        );
      }

      if (sites.length === 0) {
        throw new Error(
          "Não foi possível localizar os sites cadastrados."
        );
      }

      const records: PreviewItem[] = rows
        .slice(1)
        .map((row, index) => {
          const site1 = row[site1Index] || "";
          const site2 = row[site2Index] || "";

          const technical = createTechnicalData(
            row,
            csvHeaders
          );

          const lat1 = parseCoordinate(
            row[lat1Index] || "",
            "latitude"
          );

          const lat2 = parseCoordinate(
            row[lat2Index] || "",
            "latitude"
          );

          const lon1 = parseCoordinate(
            row[lon1Index] || "",
            "longitude"
          );

          const lon2 = parseCoordinate(
            row[lon2Index] || "",
            "longitude"
          );

          if (
            lat1 === null ||
            lat2 === null ||
            lon1 === null ||
            lon2 === null
          ) {
            return {
              row: index + 2,
              site1,
              site2,
              matchedLink: null,
              matchedSite1: null,
              matchedSite2: null,
              distance1: null,
              distance2: null,
              status: "unmatched" as MatchStatus,
              error:
                "Coordenadas ausentes ou inválidas no CSV.",
              technical,
            };
          }

          const nearest1 = findNearestSite(lat1, lon1);
          const nearest2 = findNearestSite(lat2, lon2);

          if (!nearest1 || !nearest2) {
            return {
              row: index + 2,
              site1,
              site2,
              matchedLink: null,
              matchedSite1: nearest1?.site || null,
              matchedSite2: nearest2?.site || null,
              distance1: nearest1?.distance ?? null,
              distance2: nearest2?.distance ?? null,
              status: "unmatched" as MatchStatus,
              error:
                !nearest1 && !nearest2
                  ? "Nenhum dos sites foi localizado em até 500 metros."
                  : !nearest1
                    ? "Site 1 não localizado em até 500 metros."
                    : "Site 2 não localizado em até 500 metros.",
              technical,
            };
          }

          const matchedLink =
            links.find(
              (link) =>
                (link.site_a_id === nearest1.site.id &&
                  link.site_b_id === nearest2.site.id) ||
                (link.site_a_id === nearest2.site.id &&
                  link.site_b_id === nearest1.site.id)
            ) || null;

          if (!matchedLink) {
            return {
              row: index + 2,
              site1,
              site2,
              matchedLink: null,
              matchedSite1: nearest1.site,
              matchedSite2: nearest2.site,
              distance1: nearest1.distance,
              distance2: nearest2.distance,
              status: "unmatched" as MatchStatus,
              error:
                "Os dois sites foram localizados, mas não existe esse enlace no projeto.",
              technical,
            };
          }

          const status: MatchStatus =
            nearest1.distance <= AUTO_LIMIT &&
            nearest2.distance <= AUTO_LIMIT
              ? "identified"
              : "warning";

          return {
            row: index + 2,
            site1,
            site2,
            matchedLink,
            matchedSite1: nearest1.site,
            matchedSite2: nearest2.site,
            distance1: nearest1.distance,
            distance2: nearest2.distance,
            status,
            error:
              status === "warning"
                ? "Correspondência encontrada com distância superior a 50 metros. Conferir."
                : null,
            technical,
          };
        });

      setHeaders(csvHeaders);
      setPreview(records);
      setActiveTab("all");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao processar o arquivo."
      );
    } finally {
      setProcessing(false);
      event.target.value = "";
    }
  }

  function toggleRow(row: number) {
    setExpandedRows((current) =>
      current.includes(row)
        ? current.filter((item) => item !== row)
        : [...current, row]
    );
  }

  const selectedProjectInfo = projects.find(
    (project) => project.id === selectedProject
  );

  function renderEndpoint(
    title: string,
    endpoint: EndpointTechnical
  ) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <h4 className="mb-4 flex items-center gap-2 font-semibold text-gray-800">
          <Antenna size={18} className="text-blue-700" />
          {title}
        </h4>

        <RadioInterpretationCard endpoint={endpoint} />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <TechnicalField
            label="Modelo da antena"
            value={endpoint.antennaModel}
          />
          <TechnicalField
            label="Ganho"
            value={endpoint.antennaGainDbi}
            unit=" dBi"
          />
          <TechnicalField
            label="Ganho alternativo"
            value={endpoint.antennaGainDbd}
            unit=" dBd"
          />
          <TechnicalField
            label="Altura"
            value={endpoint.antennaHeight}
            unit=" m"
          />
          <TechnicalField
            label="Azimute verdadeiro"
            value={endpoint.azimuth}
            unit="°"
          />
          <TechnicalField
            label="Ângulo vertical"
            value={endpoint.verticalAngle}
            unit="°"
          />
          <TechnicalField
            label="Elevação do terreno"
            value={endpoint.elevation}
            unit=" m"
          />
          <TechnicalField
            label="Modelo do rádio"
            value={endpoint.radioModel}
          />
          <TechnicalField
            label="Configuração"
            value={endpoint.configuration}
          />
          <TechnicalField
            label="Potência TX"
            value={endpoint.txPowerDbm}
            unit=" dBm"
          />
          <TechnicalField
            label="Potência TX alternativa"
            value={endpoint.txPowerWatts}
            unit=" W"
          />
          <TechnicalField
            label="EIRP"
            value={endpoint.eirp}
            unit=" dBm"
          />
          <TechnicalField
            label="Sinal recebido"
            value={endpoint.receiveSignal}
            unit=" dBm"
          />
          <TechnicalField
            label="Limiar de recepção"
            value={endpoint.receiveThreshold}
            unit=" dBm"
          />
          <TechnicalField
            label="Net path loss"
            value={endpoint.netPathLoss}
            unit=" dB"
          />
          <TechnicalField
            label="Diversity net path loss"
            value={endpoint.diversityNetPathLoss}
            unit=" dB"
          />
          <TechnicalField
            label="Thermal fade margin"
            value={endpoint.thermalFadeMargin}
            unit=" dB"
          />
          <TechnicalField
            label="Effective fade margin"
            value={endpoint.effectiveFadeMargin}
            unit=" dB"
          />
          <TechnicalField
            label="Disponibilidade anual"
            value={endpoint.annualAvailability}
            unit=" %"
          />
          <TechnicalField
            label="Indisponibilidade anual"
            value={endpoint.annualUnavailability}
            unit=" %"
          />
          <TechnicalField
            label="Polarização da ocorrência"
            value={endpoint.polarization}
          />
        </div>

        <div className="mt-4">
          <p className="mb-2 text-sm font-medium text-gray-700">
            Frequências TX1 a TX12
          </p>

          {endpoint.txChannels.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {endpoint.txChannels.map((channel) => (
                <span
                  key={channel}
                  className="rounded-md bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800"
                >
                  {channel}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">
              Nenhuma frequência TX adicional informada.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            Engenharia
            <ArrowRight size={14} />
            Cálculos
          </div>

          <h1 className="mt-2 flex items-center gap-3 text-2xl font-bold text-gray-900">
            <Calculator className="text-blue-700" size={27} />
            Cálculos de Enlaces
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Importação, validação e controle dos resultados do Pathloss.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
        <Info size={20} className="shrink-0" />
        <div>
          <strong>Modo de validação — somente leitura.</strong>
          <p className="mt-1">
            Nenhum dado técnico será gravado ou atualizado no Supabase.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertTriangle size={19} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <FolderOpen className="text-blue-700" size={20} />
          <h2 className="font-semibold text-gray-900">
            Projeto da importação
          </h2>
        </div>

        <label className="mb-2 block text-sm font-medium text-gray-700">
          Selecione o projeto
        </label>

        <select
          value={selectedProject}
          onChange={(event) => {
            setSelectedProject(event.target.value);
            setPreview([]);
            setHeaders([]);
            setFileName("");
            setExpandedRows([]);
            setError("");
          }}
          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        >
          <option value="">Selecione um projeto...</option>

          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.project_number || "Sem número"} —{" "}
              {project.requester || "Sem solicitante"} —{" "}
              {project.state || ""}
            </option>
          ))}
        </select>

        {selectedProjectInfo && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-gray-50 p-3">
              <span className="text-xs text-gray-500">Projeto</span>
              <p className="mt-1 font-semibold text-gray-800">
                {selectedProjectInfo.project_number || "-"}
              </p>
            </div>

            <div className="rounded-lg bg-gray-50 p-3">
              <span className="text-xs text-gray-500">
                Enlaces cadastrados
              </span>
              <p className="mt-1 font-semibold text-gray-800">
                {links.length}
              </p>
            </div>

            <div className="rounded-lg bg-gray-50 p-3">
              <span className="text-xs text-gray-500">Estado</span>
              <p className="mt-1 font-semibold text-gray-800">
                {selectedProjectInfo.state || "-"}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Upload className="text-blue-700" size={20} />
          <h2 className="font-semibold text-gray-900">
            Leitura do Pathloss
          </h2>
        </div>

        <div className="rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-8 text-center">
          <FileSpreadsheet
            size={38}
            className="mx-auto mb-3 text-green-700"
          />

          <p className="font-medium text-gray-800">
            Selecione o relatório CSV do Pathloss
          </p>

          <p className="mt-1 text-sm text-gray-500">
            A página interpretará os parâmetros técnicos de cada enlace.
          </p>

          <label
            className={`mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold text-white ${
              selectedProject
                ? "bg-blue-700 hover:bg-blue-800"
                : "cursor-not-allowed bg-gray-400"
            }`}
          >
            <Upload size={17} />
            Selecionar arquivo CSV

            <input
              type="file"
              accept=".csv,text/csv"
              disabled={!selectedProject || loading || processing}
              onChange={handleFile}
              className="hidden"
            />
          </label>

          {fileName && (
            <p className="mt-4 text-sm text-gray-600">
              Arquivo selecionado: <strong>{fileName}</strong>
            </p>
          )}

          {processing && (
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-blue-700">
              <RefreshCw size={16} className="animate-spin" />
              Interpretando dados técnicos...
            </p>
          )}
        </div>
      </div>

      {preview.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              {
                label: "Registros encontrados",
                value: preview.length,
                color: "text-gray-900",
              },
              {
                label: "Identificados",
                value: identified,
                color: "text-green-700",
              },
              {
                label: "Conferir localização",
                value: warnings,
                color: "text-amber-600",
              },
              {
                label: "Não identificados",
                value: unmatched,
                color: "text-red-700",
              },
              {
                label: "Com alertas técnicos",
                value: technicalProblems,
                color: "text-amber-700",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <p className="text-sm text-gray-500">{item.label}</p>
                <p className={`mt-2 text-3xl font-bold ${item.color}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-gray-900">
              Critérios de identificação geográfica
            </h2>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-green-50 p-3">
                <p className="text-sm font-semibold text-green-800">
                  Até 50 metros
                </p>
                <p className="mt-1 text-xs text-green-700">
                  Identificação automática.
                </p>
              </div>

              <div className="rounded-lg bg-amber-50 p-3">
                <p className="text-sm font-semibold text-amber-800">
                  50 a 500 metros
                </p>
                <p className="mt-1 text-xs text-amber-700">
                  Identificação com alerta.
                </p>
              </div>

              <div className="rounded-lg bg-gray-100 p-3">
                <p className="text-sm font-semibold text-gray-800">
                  Acima de 500 metros
                </p>
                <p className="mt-1 text-xs text-gray-600">
                  Não identificado.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-200 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-gray-900">
                    Prévia dos enlaces
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Identificação geográfica e interpretação técnica.
                  </p>
                </div>

                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Pesquisar enlace ou rádio..."
                    className="rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {(
                  [
                    ["all", "Todos"],
                    ["identified", "Identificados"],
                    ["warning", "Conferir"],
                    ["unmatched", "Não identificados"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setActiveTab(value)}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                      activeTab === value
                        ? "bg-blue-700 text-white"
                        : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Detalhes</th>
                    <th className="px-4 py-3">Linha</th>
                    <th className="px-4 py-3">Site 1 CSV</th>
                    <th className="px-4 py-3">Site cadastrado 1</th>
                    <th className="px-4 py-3">Distância 1</th>
                    <th className="px-4 py-3">Site 2 CSV</th>
                    <th className="px-4 py-3">Site cadastrado 2</th>
                    <th className="px-4 py-3">Distância 2</th>
                    <th className="px-4 py-3">Identificação</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredPreview.map((item) => (
                    <Fragment key={item.row}>
                      <tr className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => toggleRow(item.row)}
                            className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50"
                          >
                            {expandedRows.includes(item.row)
                              ? "Fechar"
                              : "Ver técnica"}
                            <ChevronDown
                              size={14}
                              className={
                                expandedRows.includes(item.row)
                                  ? "rotate-180"
                                  : ""
                              }
                            />
                          </button>
                        </td>

                        <td className="px-4 py-3 text-gray-500">
                          {item.row}
                        </td>

                        <td className="px-4 py-3 font-medium text-gray-800">
                          {item.site1 || "-"}
                        </td>

                        <td className="px-4 py-3 text-gray-700">
                          {item.matchedSite1?.name || "-"}
                        </td>

                        <td className="px-4 py-3 text-gray-600">
                          {formatDistance(item.distance1)}
                        </td>

                        <td className="px-4 py-3 font-medium text-gray-800">
                          {item.site2 || "-"}
                        </td>

                        <td className="px-4 py-3 text-gray-700">
                          {item.matchedSite2?.name || "-"}
                        </td>

                        <td className="px-4 py-3 text-gray-600">
                          {formatDistance(item.distance2)}
                        </td>

                        <td className="px-4 py-3">
                          {item.status === "identified" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                              <CheckCircle2 size={14} />
                              Identificado
                            </span>
                          ) : item.status === "warning" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                              <AlertTriangle size={14} />
                              Conferir
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
                              <AlertTriangle size={14} />
                              Não identificado
                            </span>
                          )}

                          {item.error && (
                            <p className="mt-1 max-w-xs text-xs text-gray-500">
                              {item.error}
                            </p>
                          )}
                        </td>
                      </tr>

                      {expandedRows.includes(item.row) && (
                        <tr>
                          <td colSpan={9} className="bg-gray-50 p-4">
                            <div className="space-y-5">
                              <div className="flex items-center gap-2">
                                <Activity
                                  size={19}
                                  className="text-blue-700"
                                />
                                <h3 className="font-semibold text-gray-900">
                                  Validação técnica — {item.site1} /{" "}
                                  {item.site2}
                                </h3>
                              </div>

                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                <TechnicalField
                                  label="Frequência principal"
                                  value={item.technical.frequency}
                                  unit=" MHz"
                                />
                                <TechnicalField
                                  label="Polarização"
                                  value={item.technical.polarization}
                                />
                                <TechnicalField
                                  label="Comprimento do enlace"
                                  value={item.technical.pathLength}
                                  unit=" km"
                                />
                                <TechnicalField
                                  label="Largura de banda"
                                  value={item.technical.bandwidth}
                                  unit=" MHz"
                                />
                                <TechnicalField
                                  label="Modulação"
                                  value={item.technical.modulation}
                                />
                                <TechnicalField
                                  label="Capacidade"
                                  value={item.technical.capacity}
                                  unit=" Mbps"
                                />
                                <TechnicalField
                                  label="Fabricante"
                                  value={item.technical.manufacturer}
                                />
                                <TechnicalField
                                  label="Perda em espaço livre"
                                  value={item.technical.freeSpaceLoss}
                                  unit=" dB"
                                />
                                <TechnicalField
                                  label="Absorção atmosférica"
                                  value={item.technical.atmosphericLoss}
                                  unit=" dB"
                                />
                                <TechnicalField
                                  label="Margem de campo"
                                  value={item.technical.fieldMargin}
                                  unit=" dB"
                                />
                                <TechnicalField
                                  label="Perda por difração"
                                  value={item.technical.diffractionLoss}
                                  unit=" dB"
                                />
                                <TechnicalField
                                  label="Região de chuva"
                                  value={item.technical.rainRegion}
                                />
                                <TechnicalField
                                  label="Taxa de chuva 0,01%"
                                  value={item.technical.rainRate}
                                  unit=" mm/h"
                                />
                                <TechnicalField
                                  label="Temperatura média"
                                  value={item.technical.temperature}
                                  unit=" °C"
                                />
                                <TechnicalField
                                  label="Fator geoclimático"
                                  value={item.technical.geoclimaticFactor}
                                />
                                <TechnicalField
                                  label="Fator de ocorrência dispersiva"
                                  value={
                                    item.technical.dispersiveFadeOccurrence
                                  }
                                />
                              </div>

                              {renderEndpoint(
                                `Ponta A — ${
                                  item.matchedSite1?.name || item.site1
                                }`,
                                item.technical.a
                              )}

                              {renderEndpoint(
                                `Ponta B — ${
                                  item.matchedSite2?.name || item.site2
                                }`,
                                item.technical.b
                              )}

                              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                                <h4 className="mb-3 flex items-center gap-2 font-semibold text-amber-900">
                                  <AlertTriangle size={18} />
                                  Alertas da validação técnica
                                </h4>

                                {item.technical.warnings.length > 0 ? (
                                  <ul className="space-y-2 text-sm text-amber-800">
                                    {item.technical.warnings.map(
                                      (warning, index) => (
                                        <li key={index}>
                                          • {warning}
                                        </li>
                                      )
                                    )}
                                  </ul>
                                ) : (
                                  <p className="text-sm text-green-800">
                                    Nenhum campo obrigatório ausente ou
                                    inválido foi identificado.
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>

              {filteredPreview.length === 0 && (
                <p className="p-8 text-center text-sm text-gray-500">
                  Nenhum enlace encontrado com os filtros selecionados.
                </p>
              )}
            </div>

            <div className="border-t border-gray-200 p-4 text-xs text-gray-500">
              <MapPin size={14} className="mr-1 inline" />
              Correspondência geográfica por coordenadas,
              considerando os dois sentidos do enlace.
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
            <Clock size={19} className="mt-0.5 shrink-0" />
            <div>
              <strong>Prévia exclusivamente para validação.</strong>
              <p className="mt-1">
                Os dados são interpretados localmente no navegador.
                Nenhum resultado técnico foi gravado no Supabase.
                Nenhum cadastro geográfico foi alterado.
                A importação definitiva será desenvolvida em uma
                etapa posterior.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h3 className="mb-2 font-semibold text-gray-900">
              Estrutura do arquivo analisado
            </h3>
            <p className="text-sm text-gray-500">
              {headers.length} colunas identificadas no cabeçalho
              original. Os campos duplicados são preservados por
              posição, sem sobrescrever valores.
            </p>
          </div>
        </>
      )}

      {loading && (
        <div className="flex items-center justify-center gap-2 py-6 text-sm text-gray-500">
          <RefreshCw size={17} className="animate-spin" />
          Carregando dados...
        </div>
      )}
    </div>
  );
}

