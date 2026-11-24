
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Producto = {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio: number;
  imagen_url: string | null;
  categoria: string | null;
};

export default function Home() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [orden, setOrden] = useState("recientes");

  useEffect(() => {
    async function cargarProductos() {
      const { data, error } = await supabase
        .from("productos")
        .select("id, nombre, descripcion, precio, imagen_url, categoria")
        .eq("activo", true)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error al cargar productos:", error.message);
      } else {
        setProductos(data ?? []);
      }

      setCargando(false);
    }

    cargarProductos();
  }, []);

  const productosOrdenados = [...productos].sort((a, b) => {
    if (orden === "menor") {
      return Number(a.precio) - Number(b.precio);
    }

    if (orden === "mayor") {
      return Number(b.precio) - Number(a.precio);
    }

    return 0;
  });

  const whatsapp = "51988426115";

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-white/10 bg-slate-900 px-6 py-5">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <h1 className="text-2xl font-black text-amber-400">
            MUNDO ARMABLE 🪖
          </h1>
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-green-600 px-4 py-2 font-bold hover:bg-green-500"
          >
            WhatsApp
          </a>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-16 text-center">
        <p className="mb-3 font-bold uppercase tracking-widest text-amber-400">
          Diversión y colección
        </p>
        <h2 className="text-4xl font-black md:text-6xl">
          ¡Encuentra tu próximo armable!
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-slate-300">
          Descubre nuestros productos y consulta tus pedidos directamente
          por WhatsApp.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-3xl font-bold">Nuestros productos</h2>

          <div className="flex items-center gap-3">
            <label htmlFor="orden" className="text-sm text-slate-300">
              Ordenar por:
            </label>

            <select
              id="orden"
              value={orden}
              onChange={(e) => setOrden(e.target.value)}
              className="rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-amber-400"
            >
              <option value="recientes">Más recientes</option>
              <option value="menor">Menor precio</option>
              <option value="mayor">Mayor precio</option>
            </select>
          </div>
        </div>

        {cargando ? (
          <p className="text-slate-300">Cargando productos...</p>
        ) : productos.length === 0 ? (
          <p className="text-slate-300">
            Todavía no hay productos disponibles.
          </p>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {productosOrdenados.map((producto) => (
              <article
                key={producto.id}
                className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900"
              >
                <Link href={`/producto/${producto.id}`} className="block">
                  {producto.imagen_url ? (
                    <img
                      src={producto.imagen_url}
                      alt={producto.nombre}
                      className="h-64 w-full object-cover transition hover:opacity-80"
                    />
                  ) : (
                    <div className="flex h-64 items-center justify-center bg-slate-800 text-slate-400">
                      Sin imagen
                    </div>
                  )}

                  <div className="p-5 pb-0">
                    <p className="mb-2 text-sm text-amber-400">
                      {producto.categoria ?? "General"}
                    </p>
                    <h3 className="text-xl font-bold hover:text-amber-400">
                      {producto.nombre}
                    </h3>

                    <p className="mt-2 text-sm text-slate-300">
                      {producto.descripcion}
                    </p>

                    <p className="mt-4 text-2xl font-black text-amber-400">
                      S/ {Number(producto.precio).toFixed(2)}
                    </p>

                    <p className="mt-2 text-sm text-amber-300">
                      Ver detalles y fotografías →
                    </p>
                  </div>
                </Link>

                <div className="p-5 pt-4">
                  <a
                    href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                      `Hola, estoy interesado en ${producto.nombre}. ¿Está disponible?`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl bg-green-600 px-4 py-3 text-center font-bold hover:bg-green-500"
                  >
                    Consultar por WhatsApp
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="border-t border-white/10 px-6 py-8 text-center text-sm text-slate-400">
        © 2026 Mundo Armable. Todos los derechos reservados.
      </footer>
    </main>
  );
}
