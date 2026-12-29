
"use client";

export default function CalculosPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#123b65]">
          Cálculos de Enlaces
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Gestão e consulta dos estudos técnicos de enlaces de rádio.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="mb-4 rounded-full bg-blue-50 p-4">
            <span className="text-3xl">📡</span>
          </div>

          <h3 className="text-lg font-semibold text-slate-800">
            Módulo de Cálculos
          </h3>

          <p className="mt-2 max-w-md text-sm text-slate-500">
            Área destinada ao cadastro, importação, análise e
            acompanhamento dos cálculos de enlaces de rádio.
          </p>
        </div>
      </div>
    </div>
  );
}
