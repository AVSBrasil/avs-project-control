
import {
  LayoutDashboard,
  FolderKanban,
  Radio,
  MapPin,
  Users,
  Building2,
  Activity,
  Settings,
} from "lucide-react";

const modules = [
  { name: "Projetos", description: "Gerenciamento de projetos", icon: FolderKanban },
  { name: "Enlaces", description: "Controle de enlaces de rádio", icon: Radio },
  { name: "Sites", description: "Cadastro de sites e coordenadas", icon: MapPin },
  { name: "Clientes", description: "Cadastro de clientes", icon: Building2 },
  { name: "Colaboradores", description: "Gestão de equipes", icon: Users },
  { name: "Atividades", description: "Acompanhamento dos serviços", icon: Activity },
];

export default function Dashboard() {
  return (
    <main style={{ minHeight: "100vh", display: "flex" }}>
      <aside style={{
        width: 250, background: "#123b65", color: "white",
        padding: 24, minHeight: "100vh"
      }}>
        <h2 style={{ fontSize: 25 }}>AVS</h2>
        <p style={{ color: "#b8cce0" }}>PROJECT CONTROL</p>
        <hr style={{ margin: "30px 0", opacity: 0.2 }} />
        <p><LayoutDashboard size={18} /> Dashboard</p>
       <a href="/projetos" style={{
  color: "white",
  textDecoration: "none",
  display: "flex",
  alignItems: "center",
  gap: 8,
  marginBottom: 16
}}>
  <FolderKanban size={18} /> Projetos
</a>
        <a href="/enlaces" style={{
  color: "white",
  textDecoration: "none",
  display: "flex",
  alignItems: "center",
  gap: 8,
  marginBottom: 16
}}>
  <Radio size={18} /> Enlaces
</a>
        <a href="/sites" style={{
  color: "white",
  textDecoration: "none",
  display: "flex",
  alignItems: "center",
  gap: 8,
  marginBottom: 16
}}>
  <MapPin size={18} /> Sites
</a>
        <p><Users size={18} /> Equipes</p>
        <p><Settings size={18} /> Configurações</p>
      </aside>

      <section style={{ flex: 1, padding: 35 }}>
        <h1>AVS Project Control</h1>
        <p style={{ color: "#64748b" }}>
          Sistema de gerenciamento de projetos AVS Networks Brasil
        </p>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
          gap: 20, marginTop: 35
        }}>
          {[
            ["Projetos", "0", "Projetos cadastrados"],
            ["Enlaces", "0", "Enlaces cadastrados"],
            ["Sites", "0", "Sites cadastrados"],
            ["Colaboradores", "0", "Equipe cadastrada"]
          ].map(([title, value, description]) => (
            <div key={title} style={{
              background: "white", padding: 24,
              borderRadius: 12, border: "1px solid #e2e8f0"
            }}>
              <p style={{ color: "#64748b" }}>{title}</p>
              <h2 style={{ fontSize: 32, color: "#123b65" }}>{value}</h2>
              <small>{description}</small>
            </div>
          ))}
        </div>

        <h2 style={{ marginTop: 40 }}>Módulos do sistema</h2>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))",
          gap: 20
        }}>
          {modules.map((module) => {
            const Icon = module.icon;
            return (
              <div key={module.name} style={{
                background: "white", padding: 24,
                borderRadius: 12, border: "1px solid #e2e8f0"
              }}>
                <Icon size={28} color="#1e5b91" />
                <h3>{module.name}</h3>
                <p style={{ color: "#64748b" }}>{module.description}</p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
