"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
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
};

type Imagen = {
  id: number;
  imagen_url: string;
  orden: number;
};

function ContenidoDetalleProducto() {
  const params = useParams();
  const id = params.id as string;

  const [producto, setProducto] = useState<Producto | null>(null);
  const [imagenes, setImagenes] = useState<string[]>([]);
  const [imagenActual, setImagenActual] = useState(0);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarProducto() {
      const { data: productoData, error } = await supabase
        .from("productos")
        .select("id, nombre, descripcion, precio, imagen_url, categoria, stock")
        .eq("id", id)
        .eq("activo", true)
        .maybeSingle();

      if (error || !productoData) {
        setCargando(false);
        return;
      }

      setProducto(productoData);

      const { data: imagenesExtra } = await supabase
        .from("imagenes_productos")
        .select("id, imagen_url, orden")
        .eq("producto_id", id)
        .order("orden", { ascending: true });

      const galeria = [
        productoData.imagen_url,
        ...(imagenesExtra || []).map((imagen: Imagen) => imagen.imagen_url),
      ].filter((url): url is string => Boolean(url));

      setImagenes([...new Set(galeria)]);
      setCargando(false);
    }

    cargarProducto();
  }, [id]);

  if (cargando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#20291e] p-6 text-[#f4f0df]">
        <p className="text-lg font-medium">Cargando producto...</p>
      </main>
    );
  }

  if (!producto) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#20291e] p-6 text-center text-[#f4f0df]">
        <h1 className="text-2xl font-bold">Producto no encontrado</h1>
        <Link href="/" className="text-[#e4c98a] underline underline-offset-4 hover:text-white">
          Volver a la tienda
        </Link>
      </main>
    );
  }

  const cambiarImagen = (direccion: number) => {
    setImagenActual((actual) =>
      (actual + direccion + imagenes.length) % imagenes.length
    );
  };

  const mensaje = encodeURIComponent(
    `Hola, estoy interesado en ${producto.nombre}. ¿Está disponible?`
  );

  return (
    <main
      className="relative min-h-screen overflow-hidden bg-[#20291e] text-[#f5f1e5]"
      style={{
        backgroundImage:
          "linear-gradient(rgba(25, 32, 22, 0.28), rgba(25, 32, 22, 0.38)), url('/images/fondo-producto.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 12% 18%, rgba(133,149,91,.28) 0%, transparent 32%), radial-gradient(ellipse at 88% 72%, rgba(105,119,69,.22) 0%, transparent 30%), repeating-linear-gradient(135deg, transparent 0px, transparent 48px, rgba(226,213,169,.025) 49px, transparent 51px)",
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#87916b]/50 bg-[#303b2b]/80 px-4 py-2 text-sm font-semibold text-[#eee7d2] transition hover:border-[#c8b77e] hover:bg-[#3b4934]"
        >
          <span aria-hidden="true">←</span> Volver a la tienda
        </Link>

        <div className="grid gap-7 rounded-2xl border border-[#87916b]/35 bg-[#303a2c]/90 p-4 shadow-2xl shadow-black/25 sm:p-6 md:grid-cols-2 md:gap-9 md:p-8">
          <section className="min-w-0">
            <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl border border-[#d9d2bd] bg-[#eeeae0]">
              {imagenes.length > 0 ? (
                <img
                  src={imagenes[imagenActual]}
                  alt={producto.nombre}
                  className="h-full w-full object-contain"
                />
              ) : (
                <p className="px-4 text-center text-[#5c6255]">
                  Sin imágenes disponibles
                </p>
              )}

              {imagenes.length > 1 && (
                <>
                  <button
                    onClick={() => cambiarImagen(-1)}
                    className="absolute left-3 flex h-10 w-10 items-center justify-center rounded-full border border-[#d5d0c2] bg-white/95 text-3xl leading-none text-[#263022] shadow-lg transition hover:bg-[#e8e2d1]"
                    aria-label="Imagen anterior"
                  >
                    ‹
                  </button>
                  <button
                    onClick={() => cambiarImagen(1)}
                    className="absolute right-3 flex h-10 w-10 items-center justify-center rounded-full border border-[#d5d0c2] bg-white/95 text-3xl leading-none text-[#263022] shadow-lg transition hover:bg-[#e8e2d1]"
                    aria-label="Imagen siguiente"
                  >
                    ›
                  </button>
                </>
              )}
            </div>

            {imagenes.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
                {imagenes.map((imagen, indice) => (
                  <button
                    key={indice}
                    onClick={() => setImagenActual(indice)}
                    className={`h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-[#eeeae0] transition ${
                      imagenActual === indice
                        ? "border-[#d8c17e] ring-2 ring-[#d8c17e]/30"
                        : "border-[#7e8968] hover:border-[#c4b47d]"
                    }`}
                    aria-label={`Ver imagen ${indice + 1}`}
                    aria-pressed={imagenActual === indice}
                  >
                    <img
                      src={imagen}
                      alt={`Foto ${indice + 1} de ${producto.nombre}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="min-w-0 py-1 sm:py-2">
            {producto.categoria && (
              <p className="mb-3 inline-flex rounded-full border border-[#9ca47b]/40 bg-[#424e37] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#e4d9b7]">
                {producto.categoria}
              </p>
            )}

            <h1 className="mb-4 break-words text-3xl font-extrabold leading-tight text-[#fff9e9] sm:text-4xl">
              {producto.nombre}
            </h1>

            <p className="mb-6 text-3xl font-extrabold text-[#a8d18a]">
              S/ {Number(producto.precio).toFixed(2)}
            </p>

            <div className="mb-7 rounded-xl border border-[#84906b]/35 bg-[#263123]/75 p-4 sm:p-5">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#d9c993]">
                Descripción del producto
              </h2>
              <p className="whitespace-pre-wrap break-words text-[15px] leading-7 text-[#f0eddf]">
                {producto.descripcion?.trim() ||
                  "Consulta más detalles por WhatsApp."}
              </p>
            </div>

            <div className="mb-6 flex items-center gap-3 text-sm font-medium text-[#e7e4d7]">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  producto.stock > 0 ? "bg-[#9ccc75]" : "bg-[#d6a16e]"
                }`}
              />
              {producto.stock > 0
                ? `Disponibles: ${producto.stock}`
                : "Consultar disponibilidad"}
            </div>

            <a
              href={`https://wa.me/51988426115?text=${mensaje}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center rounded-xl bg-[#188b4b] px-6 py-4 text-center font-bold text-white shadow-lg shadow-black/20 transition hover:bg-[#20a45b] focus:outline-none focus:ring-2 focus:ring-[#a8d18a] focus:ring-offset-2 focus:ring-offset-[#303a2c] sm:w-auto"
            >
              Consultar por WhatsApp
            </a>
          </section>
        </div>

        <p className="mt-6 text-center text-xs text-[#c0c5ad]/75">
          Mundo Armable · Construye tu propia historia
        </p>
      </div>
    </main>
  );
} 
export default function DetalleProducto() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
          Cargando producto...
        </main>
      }
    >
      <ContenidoDetalleProducto />
    </Suspense>
  );
}
