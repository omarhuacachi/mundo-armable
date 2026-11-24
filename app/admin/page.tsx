
"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  async function iniciarSesion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCargando(true);
    setMensaje("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setCargando(false);

    if (error) {
      setMensaje("Correo o contraseña incorrectos.");
      return;
    }

    window.location.href = "/admin/productos";
  }

  return (
    <main className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <form
        onSubmit={iniciarSesion}
        className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-8"
      >
        <h1 className="text-2xl font-bold text-white text-center mb-2">
          MUNDO ARMABLE
        </h1>

        <p className="text-slate-400 text-center mb-8">
          Panel de administración
        </p>

        <label className="block text-white mb-2">Correo electrónico</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg bg-slate-800 text-white p-3 mb-5"
          placeholder="Tu correo"
        />

        <label className="block text-white mb-2">Contraseña</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg bg-slate-800 text-white p-3 mb-5"
          placeholder="Tu contraseña"
        />

        {mensaje && (
          <p className="text-red-400 text-sm mb-4">{mensaje}</p>
        )}

        <button
          type="submit"
          disabled={cargando}
          className="w-full rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold p-3 disabled:opacity-50"
        >
          {cargando ? "Ingresando..." : "Iniciar sesión"}
        </button>
      </form>
    </main>
  );
}
