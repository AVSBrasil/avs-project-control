
import {
  FolderKanban,
  Radio,
  MapPin,
  Users,
  Building2,
  Activity,
} from "lucide-react";

const modules = [
  {
    name: "Projetos",
    description: "Gerenciamento de projetos",
    icon: FolderKanban,
    href: "/projetos",
  },
  {
    name: "Enlaces",
    description: "Controle de enlaces de rádio",
    icon: Radio,
    href: "/enlaces",
  },
  {
    name: "Sites",
    description: "Cadastro de sites e coordenadas",
    icon: MapPin,
    href: "/sites",
  },
  {
    name: "Clientes",
    description: "Cadastro de clientes",
    icon: Building2,
    href: "/clientes",
  },
  {
    name: "Colaboradores",
    description: "Gestão de equipes",
    icon: Users,
    href: "/colaboradores",
  },
  {
    name: "Atividades",
    description: "Acompanhamento dos serviços",
    icon: Activity,
    href: "/atividades",
  },
];

export default function Dashboard() {
  return (
    <main style={{ padding: 35 }}>
      <h1 style={{ color: "#123b65" }}>
        AVS Project Control
      </h1>

      <p style={{ color: "#64748b" }}>
        Sistema de gerenciamento de projetos AVS Networks Brasil
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
          gap: 20,
          marginTop: 35,
        }}
      >
        {[
          ["Projetos", "0", "Projetos cadastrados"],
          ["Enlaces", "0", "Enlaces cadastrados"],
          ["Sites", "0", "Sites cadastrados"],
          ["Colaboradores", "0", "Equipe cadastrada"],
        ].map(([title, value, description]) => (
          <div
            key={title}
            style={{
              background: "white",
              padding: 24,
              borderRadius: 12,
              border: "1px solid #e2e8f0",
            }}
          >
            <p style={{ color: "#64748b" }}>{title}</p>
            <h2 style={{ fontSize: 32, color: "#123b65" }}>
              {value}
            </h2>
            <small>{description}</small>
          </div>
        ))}
      </div>

      <h2 style={{ marginTop: 40, color: "#123b65" }}>
        Módulos do sistema
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))",
          gap: 20,
        }}
      >
        {modules.map((module) => {
          const Icon = module.icon;

          return (
            <a
              key={module.name}
              href={module.href}
              style={{
                background: "white",
                padding: 24,
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                textDecoration: "none",
                color: "#123b65",
              }}
            >
              <Icon size={28} color="#1e5b91" />
              <h3>{module.name}</h3>
              <p style={{ color: "#64748b" }}>
                {module.description}
              </p>
            </a>
          );
        })}
      </div>
    </main>
  );
}
