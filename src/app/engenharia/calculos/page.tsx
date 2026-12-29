
"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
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

type PreviewItem = {
  row: number;
  site1: string;
  site2: string;
  data: Record<string, string>;
  matchedLink: LinkItem | null;
  matchedSite1: Site | null;
  matchedSite2: Site | null;
  distance1: number | null;
  distance2: number | null;
  status: MatchStatus;
  error: string | null;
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

// Converte coordenadas decimais ou DMS do Pathloss.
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

  const parts = numbers.map((number) => Number(number.replace(",", ".")));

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
      (parts[0] < 0 && hemisphere && !["S", "W"].includes(hemisphere))
    ) {
      return null;
    }

    result = degrees + minutes / 60 + seconds / 3600;
  }

  const negative =
    hemisphere
      ? ["S", "W"].includes(hemisphere)
      : parts[0] < 0;

  if (negative) result *= -1;

  const limit = axis === "latitude" ? 90 : 180;

  if (Math.abs(result) > limit) return null;

  return result;
}

// Calcula a distância geográfica utilizando Haversine.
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

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadius * c;
}

function parseCSV(text: string): string[][] {
  const firstLine = text.split(/\r?\n/)[0] || "";
  const delimiters = [",", ";", "\t"];

  const delimiter = delimiters.reduce((best, current) => {
    return firstLine.split(current).length >
      firstLine.split(best).length
      ? current
      : best;
  }, ",");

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
    } else if ((char === "\n" || char === "\r") && !quoted) {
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
        setError("Não foi possível carregar os projetos: " + error.message);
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
        setError("Erro ao carregar enlaces: " + linksResult.error.message);
      } else if (sitesResult.error) {
        setError("Erro ao carregar sites: " + sitesResult.error.message);
      } else {
        setLinks(linksResult.data || []);
        setSites(sitesResult.data || []);
      }

      setLoading(false);
    }

    loadProjectData();
  }, [selectedProject]);

  const siteMap = useMemo(() => {
    return new Map(sites.map((site) => [site.id, site.name]));
  }, [sites]);

  const matched = preview.filter(
    (item) => item.status !== "unmatched"
  ).length;

  const identified = preview.filter(
    (item) => item.status === "identified"
  ).length;

  const warnings = preview.filter(
    (item) => item.status === "warning"
  ).length;

  const unmatched = preview.filter(
    (item) => item.status === "unmatched"
  ).length;

  const filteredPreview = preview.filter((item) => {
    const term = normalize(search);

    if (!term) return true;

    return (
      normalize(item.site1).includes(term) ||
      normalize(item.site2).includes(term) ||
      normalize(item.matchedSite1?.name || "").includes(term) ||
      normalize(item.matchedSite2?.name || "").includes(term)
    );
  });

  // Localiza o site cadastrado mais próximo das coordenadas do CSV.
  function findNearestSite(
    latitude: number,
    longitude: number
  ): { site: Site; distance: number } | null {
    let nearest: { site: Site; distance: number } | null = null;

    for (const site of sites) {
      if (site.latitude === null || site.longitude === null) continue;

      const siteLat = Number(site.latitude);
      const siteLon = Number(site.longitude);

      if (!Number.isFinite(siteLat) || !Number.isFinite(siteLon)) {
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

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setPreview([]);
    setHeaders([]);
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
        throw new Error("O arquivo não possui registros para importar.");
      }

      const csvHeaders = rows[0].map((header, index) =>
        index === 0
          ? header.replace(/^\uFEFF/, "").trim()
          : header.trim()
      );

      const normalizedHeaders = csvHeaders.map(normalize);

      function findColumn(name: string) {
        return normalizedHeaders.findIndex(
          (header) => header === normalize(name)
        );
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
          "O CSV precisa conter Latitude 1, Latitude 2, Longitude 1 e Longitude 2."
        );
      }

      if (links.length === 0) {
        throw new Error("Este projeto não possui enlaces cadastrados.");
      }

      if (sites.length === 0) {
        throw new Error("Não foi possível localizar os sites cadastrados.");
      }

      const records: PreviewItem[] = rows
        .slice(1)
        .map((row, index) => {
          const data: Record<string, string> = {};

          csvHeaders.forEach((header, columnIndex) => {
            data[header] = row[columnIndex] || "";
          });

          const site1 = row[site1Index] || "";
          const site2 = row[site2Index] || "";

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
              data,
              matchedLink: null,
              matchedSite1: null,
              matchedSite2: null,
              distance1: null,
              distance2: null,
              status: "unmatched" as MatchStatus,
              error: "Coordenadas ausentes ou inválidas no CSV.",
            };
          }

          const nearest1 = findNearestSite(lat1, lon1);
          const nearest2 = findNearestSite(lat2, lon2);

          if (!nearest1 || !nearest2) {
            return {
              row: index + 2,
              site1,
              site2,
              data,
              matchedLink: null,
              matchedSite1: nearest1?.site || null,
              matchedSite2: nearest2?.site || null,
              distance1: nearest1?.distance ?? null,
              distance2: nearest2?.distance ?? null,
              status: "unmatched" as MatchStatus,
              error: !nearest1 && !nearest2
                ? "Nenhum dos dois sites foi localizado em até 500 metros."
                : !nearest1
                  ? "Site 1 não localizado em até 500 metros."
                  : "Site 2 não localizado em até 500 metros.",
            };
          }

          // Identifica o enlace independentemente do sentido.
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
              data,
              matchedLink: null,
              matchedSite1: nearest1.site,
              matchedSite2: nearest2.site,
              distance1: nearest1.distance,
              distance2: nearest2.distance,
              status: "unmatched" as MatchStatus,
              error:
                "Os dois sites foram localizados, mas não existe esse enlace cadastrado no projeto.",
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
            data,
            matchedLink,
            matchedSite1: nearest1.site,
            matchedSite2: nearest2.site,
            distance1: nearest1.distance,
            distance2: nearest2.distance,
            status,
            error:
              status === "warning"
                ? "Correspondência encontrada com distância superior a 50 metros. Conferir antes de importar."
                : null,
          };
        });

      setHeaders(csvHeaders);
      setPreview(records);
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

  const selectedProjectInfo = projects.find(
    (project) => project.id === selectedProject
  );

  function formatDistance(distance: number | null) {
    if (distance === null) return "-";

    return distance < 1000
      ? `${distance.toFixed(1)} m`
      : `${(distance / 1000).toFixed(3)} km`;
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
            Importação do Pathloss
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
            O arquivo poderá conter todos os enlaces do projeto.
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
              Processando arquivo...
            </p>
          )}
        </div>
      </div>

      {preview.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Registros encontrados</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">
                {preview.length}
              </p>
            </div>

            <div className="rounded-xl border border-green-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Identificados automaticamente</p>
              <p className="mt-2 text-3xl font-bold text-green-700">
                {identified}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Identificados com alerta</p>
              <p className="mt-2 text-3xl font-bold text-amber-600">
                {warnings}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Não identificados</p>
              <p className="mt-2 text-3xl font-bold text-gray-700">
                {unmatched}
              </p>
            </div>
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
                  Identificação com alerta para conferência.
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
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 p-5">
              <div>
                <h2 className="font-semibold text-gray-900">
                  Prévia da importação
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Correspondência dos sites pelas coordenadas geográficas.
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
                  placeholder="Pesquisar enlace..."
                  className="rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-3">Linha</th>
                    <th className="px-5 py-3">Site 1 CSV</th>
                    <th className="px-5 py-3">Site cadastrado 1</th>
                    <th className="px-5 py-3">Distância 1</th>
                    <th className="px-5 py-3">Site 2 CSV</th>
                    <th className="px-5 py-3">Site cadastrado 2</th>
                    <th className="px-5 py-3">Distância 2</th>
                    <th className="px-5 py-3">Identificação</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredPreview.map((item) => (
                    <tr key={item.row}>
                      <td className="px-5 py-3 text-gray-500">
                        {item.row}
                      </td>

                      <td className="px-5 py-3 font-medium text-gray-800">
                        {item.site1 || "-"}
                      </td>

                      <td className="px-5 py-3 text-gray-700">
                        {item.matchedSite1?.name || "-"}
                      </td>

                      <td className="px-5 py-3 text-gray-600">
                        {formatDistance(item.distance1)}
                      </td>

                      <td className="px-5 py-3 font-medium text-gray-800">
                        {item.site2 || "-"}
                      </td>

                      <td className="px-5 py-3 text-gray-700">
                        {item.matchedSite2?.name || "-"}
                      </td>

                      <td className="px-5 py-3 text-gray-600">
                        {formatDistance(item.distance2)}
                      </td>

                      <td className="px-5 py-3">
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
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-gray-200 p-4 text-xs text-gray-500">
              <MapPin size={14} className="mr-1 inline" />
              Comparação geográfica por latitude e longitude, considerando
              os dois sentidos do enlace.
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
            <Clock size={19} className="mt-0.5 shrink-0" />
            <div>
              <strong>Prévia somente para conferência.</strong>
              <p className="mt-1">
                Nenhum resultado foi gravado no Supabase.
                As coordenadas cadastradas dos sites não serão alteradas.
                A importação dos resultados técnicos será implementada
                em uma próxima etapa, com histórico de importação.
              </p>
            </div>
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
