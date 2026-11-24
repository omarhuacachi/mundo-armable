
"use client";

import { useEffect, useState } from "react";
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

export default function DetalleProducto() {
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
    return <main className="p-10 text-center">Cargando producto...</main>;
  }

  if (!producto) {
    return (
      <main className="p-10 text-center">
        <h1 className="text-2xl font-bold">Producto no encontrado</h1>
        <Link href="/" className="text-blue-600 underline">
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
    <main className="mx-auto max-w-6xl p-5">
      <Link href="/" className="mb-6 inline-block text-blue-600 hover:underline">
        ← Volver a la tienda
      </Link>

      <div className="grid gap-8 md:grid-cols-2">
        <section>
          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-gray-100">
            {imagenes.length > 0 ? (
              <img
                src={imagenes[imagenActual]}
                alt={producto.nombre}
                className="h-full w-full object-contain"
              />
            ) : (
              <p className="text-gray-500">Sin imágenes disponibles</p>
            )}

            {imagenes.length > 1 && (
              <>
                <button
                  onClick={() => cambiarImagen(-1)}
                  className="absolute left-3 rounded-full bg-white/90 px-4 py-2 text-2xl shadow"
                  aria-label="Imagen anterior"
                >
                  ‹
                </button>
                <button
                  onClick={() => cambiarImagen(1)}
                  className="absolute right-3 rounded-full bg-white/90 px-4 py-2 text-2xl shadow"
                  aria-label="Imagen siguiente"
                >
                  ›
                </button>
              </>
            )}
          </div>

          <div className="mt-3 flex gap-2 overflow-x-auto">
            {imagenes.map((imagen, indice) => (
              <button
                key={indice}
                onClick={() => setImagenActual(indice)}
                className={`h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                  imagenActual === indice ? "border-blue-600" : "border-gray-200"
                }`}
              >
                <img
                  src={imagen}
                  alt={`Foto ${indice + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        </section>

        <section>
          <p className="mb-2 text-sm text-gray-500">{producto.categoria}</p>
          <h1 className="mb-4 text-3xl font-bold">{producto.nombre}</h1>

          <p className="mb-5 text-3xl font-bold text-green-700">
            S/ {Number(producto.precio).toFixed(2)}
          </p>

          <p className="mb-5 text-gray-700">
            {producto.descripcion || "Consulta más detalles por WhatsApp."}
          </p>

          <p className="mb-6 text-sm text-gray-600">
            {producto.stock > 0
              ? `Disponibles: ${producto.stock}`
              : "Consultar disponibilidad"}
          </p>

          <a
            href={`https://wa.me/51988426115?text=${mensaje}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded-lg bg-green-600 px-6 py-3 font-bold text-white hover:bg-green-700"
          >
            Consultar por WhatsApp
          </a>
        </section>
      </div>
    </main>
  );
}
