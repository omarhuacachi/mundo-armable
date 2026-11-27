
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
  stock: number;
  etiqueta: "popular" | "recomendado" | "destacado" | "mas_vendido" | null;
};

export default function Home() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [orden, setOrden] = useState("recientes");

  useEffect(() => {
    async function cargarProductos() {
      const { data, error } = await supabase
        .from("productos")
        .select("id, nombre, descripcion, precio, imagen_url, categoria, stock, etiqueta")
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
    if (orden === "menor") return Number(a.precio) - Number(b.precio);
    if (orden === "mayor") return Number(b.precio) - Number(a.precio);
    return 0;
  });

  const whatsapp = "51988426115";

  function nombreEtiqueta(etiqueta: Producto["etiqueta"]) {
    switch (etiqueta) {
      case "popular":
        return "Popular";
      case "recomendado":
        return "Recomendado";
      case "destacado":
        return "Destacado";
      case "mas_vendido":
        return "Más vendido";
      default:
        return null;
    }
  }

  return (
    <main className="min-h-screen bg-[#171a14] text-[#f5f0e5]">
      <header className="relative z-10 border-b border-[#d7c49a]/20 bg-[#20251d]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="text-3xl" aria-hidden="true">🪖</span>
            <span className="text-lg font-black leading-tight tracking-wider text-[#eadbb9] sm:text-2xl">
              MUNDO<br className="sm:hidden" /> ARMABLE
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-[#e6dfcf] md:flex">
            <a href="#inicio" className="transition hover:text-[#d5b66e]">Inicio</a>
            <a href="#catalogo" className="transition hover:text-[#d5b66e]">Productos</a>
            <Link href="/arma-tu-pack" className="transition hover:text-[#d5b66e]">
              Arma tu pack
            </Link>
            <a href="#nosotros" className="transition hover:text-[#d5b66e]">Nosotros</a>
          </nav>

          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-[#d7c49a]/50 px-4 py-2 text-sm font-bold text-[#f4e8cb] transition hover:bg-[#d7c49a] hover:text-[#20251d]"
          >
            WhatsApp
          </a>
        </div>
      </header>

      <section
        id="inicio"
        className="relative isolate flex min-h-[570px] items-center overflow-hidden bg-[#24251e] sm:min-h-[650px]"
      >
        <div
          className="absolute inset-0 -z-20 bg-cover bg-[center_42%]"
          style={{ backgroundImage: "url('/images/portada-mundo-armable.webp')" }}
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#171a14] via-[#171a14]/90 to-[#171a14]/25" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#171a14] via-transparent to-black/15" />

        <div className="mx-auto w-full max-w-7xl px-6 py-20 sm:px-8 sm:py-28">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 border-l-4 border-[#a6a94b] bg-black/35 px-4 py-2 text-xs font-bold uppercase tracking-[0.22em] text-[#e3d2a9] backdrop-blur-sm">
              <span>Sets · Figuras · Colección</span>
            </div>

            <h1 className="max-w-xl text-5xl font-black uppercase leading-[0.98] tracking-tight text-[#f6efdf] drop-shadow-lg sm:text-6xl md:text-7xl">
              Construye tu propia <span className="text-[#c5a45f]">historia</span>
            </h1>

            <p className="mt-7 max-w-lg text-base leading-7 text-[#eee7d8] drop-shadow sm:text-lg">
              Descubre soldados, vehículos y sets armables para construir,
              jugar y ampliar tu colección.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#catalogo"
                className="inline-flex items-center gap-3 rounded-md bg-[#777f32] px-7 py-4 font-extrabold text-white shadow-lg transition hover:bg-[#8d9840]"
              >
                Ver catálogo <span aria-hidden="true">→</span>
              </a>

              <Link
                href="/arma-tu-pack"
                className="inline-flex items-center rounded-md border border-[#d8bd7c] bg-[#c5a45f]/15 px-7 py-4 font-bold text-[#f6efdf] backdrop-blur-sm transition hover:bg-[#c5a45f]/30"
              >
                Arma tu pack
              </Link>

              <a
                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hola, quisiera información sobre sus productos de Mundo Armable.")}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-md border border-[#eee2c7]/60 bg-black/25 px-7 py-4 font-bold text-[#f6efdf] backdrop-blur-sm transition hover:bg-black/45"
              >
                Consultar por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#d7c49a]/20 bg-[#282b21]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-6 py-6 text-center sm:grid-cols-4 sm:px-8">
          <div className="flex items-center justify-center gap-3 text-sm font-semibold text-[#e7dcc4]">
            <span className="text-2xl text-[#c5a45f]">▣</span> Variedad de modelos
          </div>
          <div className="flex items-center justify-center gap-3 text-sm font-semibold text-[#e7dcc4]">
            <span className="text-2xl text-[#c5a45f]">✓</span> Atención directa
          </div>
          <div className="flex items-center justify-center gap-3 text-sm font-semibold text-[#e7dcc4]">
            <span className="text-2xl text-[#c5a45f]">➤</span> Envíos coordinados
          </div>
          <div className="flex items-center justify-center gap-3 text-sm font-semibold text-[#e7dcc4]">
            <span className="text-2xl text-[#c5a45f]">★</span> Para coleccionar
          </div>
        </div>
      </section>

      <section id="catalogo" className="mx-auto max-w-7xl px-6 py-16 sm:px-8 sm:py-20">
        <div className="mb-9 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[#c5a45f]">
              Explora nuestros productos
            </p>
            <h2 className="text-3xl font-black text-[#f5f0e5] sm:text-4xl">Nuestro catálogo</h2>
            <p className="mt-3 text-sm text-[#c9c2b3]">
              Encuentra tu próximo set y consulta su disponibilidad.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="orden" className="text-sm text-[#d8d0bf]">
              Ordenar por:
            </label>
            <select
              id="orden"
              value={orden}
              onChange={(e) => setOrden(e.target.value)}
              className="rounded-lg border border-[#77745f] bg-[#25291f] px-4 py-3 text-sm text-white outline-none focus:border-[#c5a45f]"
            >
              <option value="recientes">Más recientes</option>
              <option value="menor">Menor precio</option>
              <option value="mayor">Mayor precio</option>
            </select>
          </div>
        </div>

        {cargando ? (
          <p className="text-[#d8d0bf]">Cargando productos...</p>
        ) : productos.length === 0 ? (
          <p className="rounded-xl border border-[#77745f]/40 bg-[#25291f] p-8 text-[#d8d0bf]">
            Todavía no hay productos disponibles.
          </p>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {productosOrdenados.map((producto) => (
              <article
                key={producto.id}
                className="overflow-hidden rounded-xl border border-[#77745f]/35 bg-[#25291f] shadow-lg shadow-black/20 transition hover:-translate-y-1 hover:border-[#c5a45f]/60"
              >
                <Link href={`/producto/${producto.id}`} className="block">
                  <div className="relative">
                    {producto.imagen_url ? (
                      <img
                        src={producto.imagen_url}
                        alt={producto.nombre}
                        className="h-64 w-full object-cover transition hover:opacity-90"
                      />
                    ) : (
                      <div className="flex h-64 items-center justify-center bg-[#34382b] text-[#c9c2b3]">
                        Sin imagen
                      </div>
                    )}

                    {nombreEtiqueta(producto.etiqueta) && (
                      <span className="absolute left-3 top-3 rounded-md bg-[#c5a45f] px-3 py-1.5 text-xs font-black uppercase tracking-wide text-[#20251d] shadow-md">
                        {nombreEtiqueta(producto.etiqueta)}
                      </span>
                    )}
                  </div>

                  <div className="p-5 pb-0">
                    <p className="mb-2 text-sm font-semibold text-[#c5a45f]">
                      {producto.categoria ?? "General"}
                    </p>

                    <h3 className="text-xl font-bold text-[#f5f0e5] hover:text-[#d8bd7c]">
                      {producto.nombre}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-[#c9c2b3]">
                      {producto.descripcion}
                    </p>

                    <p className="mt-4 text-2xl font-black text-[#d8bd7c]">
                      S/ {Number(producto.precio).toFixed(2)}
                    </p>

                    <p className={`mt-2 text-sm ${producto.stock > 0 ? "text-[#a8c58a]" : "text-[#d8a27c]"}`}>
                      {producto.stock > 0
                        ? `Disponible: ${producto.stock} unidades`
                        : "Agotado por el momento"}
                    </p>

                    <p className="mt-2 text-sm text-[#d8bd7c]">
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
                    className="block rounded-lg bg-[#477b43] px-4 py-3 text-center font-bold text-white transition hover:bg-[#579451]"
                  >
                    Consultar por WhatsApp
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="border-y border-[#d7c49a]/15 bg-[#282b21]">
        <div className="mx-auto max-w-7xl px-6 py-14 text-center sm:px-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-[#c5a45f]">
            Una nueva forma de comprar
          </p>
          <h2 className="text-3xl font-black text-[#f5f0e5] sm:text-4xl">
            ¡Arma tu propio pack!
          </h2>
          <p className="mx-auto mt-4 max-w-2xl leading-7 text-[#c9c2b3]">
            Elige los productos que más te gusten, combina modelos y consigue
            descuentos especiales al armar tu pack.
          </p>
          <Link
            href="/arma-tu-pack"
            className="mt-7 inline-flex rounded-md bg-[#777f32] px-8 py-4 font-extrabold text-white shadow-lg transition hover:bg-[#8d9840]"
          >
            Crear mi pack →
          </Link>
        </div>
      </section>

      <section id="nosotros" className="border-t border-[#d7c49a]/15 bg-[#22261d]">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 sm:px-8 md:grid-cols-2 md:py-20">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-[#c5a45f]">
              Mundo Armable
            </p>
            <h2 className="text-3xl font-black sm:text-4xl">
              Construye. Juega. Colecciona.
            </h2>
            <p className="mt-5 max-w-xl leading-7 text-[#c9c2b3]">
              Somos una tienda de figuras y sets armables. Queremos que encuentres
              piezas entretenidas para ampliar tu colección y crear nuevas aventuras.
            </p>
          </div>

          <div className="rounded-xl border border-[#77745f]/35 bg-[#2b3025] p-7">
            <h3 className="text-2xl font-bold text-[#f5f0e5]">¿Cómo comprar?</h3>
            <ol className="mt-6 space-y-5 text-sm leading-6 text-[#d8d0bf]">
              <li>
                <strong className="mr-2 text-[#d8bd7c]">1.</strong>
                Elige tu producto en el catálogo.
              </li>
              <li>
                <strong className="mr-2 text-[#d8bd7c]">2.</strong>
                Presiona «Consultar por WhatsApp» para escribirnos.
              </li>
              <li>
                <strong className="mr-2 text-[#d8bd7c]">3.</strong>
                Coordinamos disponibilidad y entrega por chat.
              </li>
            </ol>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#d7c49a]/20 bg-[#171a14] px-6 py-8 text-center text-sm text-[#aaa391]">
        © 2026 Mundo Armable. Todos los derechos reservados.
      </footer>
    </main>
  );
}
