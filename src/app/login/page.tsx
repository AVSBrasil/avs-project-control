
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";

const supabase = createClient();

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError("E-mail ou senha inválidos.");
      setLoading(false);
      return;
    }

    const { data: employee, error: employeeError } = await supabase
      .from("employees")
      .select("id, name, position, active")
      .eq("user_id", data.user.id)
      .single();

    if (employeeError || !employee || !employee.active) {
      await supabase.auth.signOut();
      setError("Usuário sem cadastro ativo no sistema.");
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#f1f5f9",
      padding: 20
    }}>
      <form onSubmit={handleLogin} style={{
        background: "white",
        padding: 40,
        borderRadius: 14,
        width: "100%",
        maxWidth: 400
      }}>
        <h1 style={{ color: "#123b65" }}>AVS</h1>
        <h2>PROJECT CONTROL</h2>
        <p>Acesse sua conta</p>

        <label>E-mail</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", padding: 12, margin: "8px 0 18px" }}
        />

        <label>Senha</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: "100%", padding: 12, margin: "8px 0 18px" }}
        />

        {error && (
          <p style={{ color: "red" }}>{error}</p>
        )}

        <button type="submit" disabled={loading} style={{
          width: "100%",
          padding: 14,
          background: "#123b65",
          color: "white",
          border: 0,
          borderRadius: 8,
          cursor: "pointer"
        }}>
          {loading ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </main>
  );
}
