
import { supabase } from "@/lib/supabase";

export default async function EnlacesPage() {
  const { data: links, error } = await supabase
    .from("links")
    .select(`
      id,
      name,
      distance_km,
      status,
      projects (id),
      site_a:sites!links_site_a_id_fkey (name),
      site_b:sites!links_site_b_id_fkey (name)
    `)
    .order("created_at", { ascending: false });

  return (
    <main style={{ padding: 35 }}>
      <h1>Enlaces de Rádio</h1>
      <p style={{ color: "#64748b" }}>
        Gerenciamento dos enlaces dos projetos AVS
      </p>

      {error ? (
        <p>Erro ao consultar enlaces: {error.message}</p>
      ) : (
        <div style={{
          marginTop: 30,
          display: "grid",
          gap: 15
        }}>
          {links?.length ? links.map((link) => (
            <div key={link.id} style={{
              padding: 22,
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              background: "white"
            }}>
              <h2>{link.name}</h2>
              <p>
                {link.site_a?.[0]?.name ?? "Site A"} →{" "}
                {link.site_b?.[0]?.name ?? "Site B"}
              </p>
              <p>Distância: {link.distance_km ?? "Não informada"} km</p>
              <p>Status: {link.status}</p>
            </div>
          )) : (
            <p>Nenhum enlace cadastrado.</p>
          )}
        </div>
      )}
    </main>
  );
}
