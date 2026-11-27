
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Preventa = {
  id: number;
  producto_nombre: string;
  cantidad: number;
  whatsapp: string | null;
  estado: "pendiente" | "atendida" | "descartada";
  created_at: string;
};

export default function PreventasPage() {
  const [preventas, setPreventas] = useState<Preventa[]>([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    cargarPreventas();
  }, []);

  async function cargarPreventas() {
    setCargando(true);
    setMensaje("");

    const { data: sesionData } = await supabase.auth.getSession();
    const usuario = sesionData.session?.user;

    if (!usuario) {
      window.location.href = "/admin";
      return;
    }

    const { data: admin, error: errorAdmin } = await supabase
      .from("administradores")
      .select("user_id")
      .eq("user_id", usuario.id)
      .maybeSingle();

    if (errorAdmin || !admin) {
      setMensaje("No tienes permisos para acceder a esta sección.");
      setCargando(false);
      return;
    }

    const { data, error } = await supabase
      .from("solicitudes_preventa")
      .select("id, producto_nombre, cantidad, whatsapp, estado, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      setMensaje("No se pudieron cargar las solicitudes.");
      setCargando(false);
      return;
    }

    setPreventas((data || []) as Preventa[]);
    setCargando(false);
  }

  async function cambiarEstado(
    id: number,
    nuevoEstado: Preventa["estado"]
  ) {
    setMensaje("");

    const { error } = await supabase
      .from("solicitudes_preventa")
      .update({ estado: nuevoEstado })
      .eq("id", id);

    if (error) {
      setMensaje("No se pudo actualizar el estado.");
      return;
    }

    setPreventas((actuales) =>
      actuales.map((p) =>
        p.id === id ? { ...p, estado: nuevoEstado } : p
      )
    );

    setMensaje("Estado actualizado correctamente.");
  }

  const pendientes = preventas.filter(
    (p) => p.estado === "pendiente"
  ).length;

  return (
    <main className="min-h-screen bg-[#171b12] px-4 py-8 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-lime-400">
              MUNDO ARMABLE
            </p>
            <h1 className="text-3xl font-bold">
              Solicitudes de preventa
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Revisa y administra los pedidos de productos sin stock suficiente.
            </p>
          </div>

          <Link
            href="/admin/productos"
            className="rounded-lg border border-lime-700 px-4 py-2 text-sm hover:bg-lime-900"
          >
            Volver a productos
          </Link>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#22291c] p-5">
            <p className="text-sm text-gray-400">Total de solicitudes</p>
            <p className="mt-2 text-3xl font-bold">{preventas.length}</p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#22291c] p-5">
            <p className="text-sm text-gray-400">Pendientes</p>
            <p className="mt-2 text-3xl font-bold text-yellow-400">
              {pendientes}
            </p>
          </div>
        </div>

        {mensaje && (
          <div className="mb-5 rounded-lg border border-white/10 bg-[#22291c] p-3 text-sm">
            {mensaje}
          </div>
        )}

        {cargando ? (
          <p className="py-10 text-center text-gray-400">
            Cargando solicitudes...
          </p>
        ) : preventas.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#22291c] p-8 text-center">
            <p className="text-lg font-semibold">
              Todavía no hay solicitudes
            </p>
            <p className="mt-2 text-sm text-gray-400">
              Cuando un cliente solicite productos en preventa, aparecerán aquí.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {preventas.map((preventa) => (
              <article
                key={preventa.id}
                className="rounded-xl border border-white/10 bg-[#22291c] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold">
                      {preventa.producto_nombre}
                    </h2>

                    <p className="mt-1 text-sm text-gray-300">
                      Cantidad solicitada: {preventa.cantidad}
                    </p>

                    <p className="mt-1 text-sm text-gray-400">
                      WhatsApp: {preventa.whatsapp || "No proporcionado"}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {new Date(preventa.created_at).toLocaleString("es-PE")}
                    </p>
                  </div>

                  <div className="min-w-40">
                    <label className="mb-2 block text-xs text-gray-400">
                      Estado de la solicitud
                    </label>

                    <select
                      value={preventa.estado}
                      onChange={(e) =>
                        cambiarEstado(
                          preventa.id,
                          e.target.value as Preventa["estado"]
                        )
                      }
                      className="w-full rounded-lg border border-white/20 bg-[#171b12] px-3 py-2 text-sm text-white"
                    >
                      <option value="pendiente">Pendiente</option>
                      <option value="atendida">Atendida</option>
                      <option value="descartada">Descartada</option>
                    </select>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <button
          onClick={cargarPreventas}
          className="mt-6 rounded-lg bg-lime-700 px-5 py-3 text-sm font-semibold hover:bg-lime-600"
        >
          Actualizar solicitudes
        </button>
      </div>
    </main>
  );
}
