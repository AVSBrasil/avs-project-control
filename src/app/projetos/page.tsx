
import Link from "next/link";

export default function ProjetosPage() {
  return (
    <main className="p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">
            Projetos
          </h1>
          <p className="text-gray-500 mt-1">
            Gerenciamento dos projetos AVS Networks Brasil
          </p>
        </div>

        <Link
          href="/projetos/novo"
          className="bg-blue-700 text-white px-5 py-3 rounded-lg hover:bg-blue-800"
        >
          + Novo Projeto
        </Link>
      </div>

      <div className="bg-white rounded-xl border p-6">
        <h2 className="text-lg font-semibold mb-4">
          Projetos cadastrados
        </h2>

        <div className="text-center py-12 text-gray-500">
          Nenhum projeto cadastrado.
        </div>
      </div>
    </main>
  );
}
