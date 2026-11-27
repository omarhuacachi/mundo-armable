
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Producto = {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio: number;
  imagen_url: string | null;
  categoria: string | null;
  stock: number | null;
  activo: boolean;
  etiqueta: "popular" | "recomendado" | "destacado" | "mas_vendido" | null;
};

export default function AdminProductos() {
  const router = useRouter();

  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [editandoId, setEditandoId] = useState<number | null>(null);

  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [precio, setPrecio] = useState("");
  const [categoria, setCategoria] = useState("Juguetes");
  const [stock, setStock] = useState("1");
  const [etiqueta, setEtiqueta] = useState("");

  const [imagenes, setImagenes] = useState<File[]>([]);
  const [imagenesActuales, setImagenesActuales] = useState<string[]>([]);
  const [imagenesConservadas, setImagenesConservadas] = useState<string[]>([]);

  useEffect(() => {
    async function cargarProductos() {
      const { data: sesion } = await supabase.auth.getSession();

      if (!sesion.session) {
        router.replace("/admin");
        return;
      }

      const { data: admin, error: errorAdmin } = await supabase
        .from("administradores")
        .select("user_id")
        .eq("user_id", sesion.session.user.id)
        .maybeSingle();

      if (errorAdmin || !admin) {
        await supabase.auth.signOut();
        router.replace("/admin");
        return;
      }

      const { data, error } = await supabase
        .from("productos")
        .select("id, nombre, descripcion, precio, imagen_url, categoria, stock, activo, etiqueta")
        .order("created_at", { ascending: false });

      if (error) {
        setMensaje("Error al cargar productos: " + error.message);
      } else {
        setProductos((data || []) as Producto[]);
      }

      setCargando(false);
    }

    cargarProductos();
  }, [router]);

  function limpiarFormulario() {
    setEditandoId(null);
    setNombre("");
    setDescripcion("");
    setPrecio("");
    setCategoria("Juguetes");
    setStock("1");
    setEtiqueta("");
    setImagenes([]);
    setImagenesActuales([]);
    setImagenesConservadas([]);

    const selector = document.getElementById(
      "imagenes-producto"
    ) as HTMLInputElement | null;

    if (selector) selector.value = "";
  }

  async function editarProducto(producto: Producto) {
    setEditandoId(producto.id);
    setNombre(producto.nombre);
    setDescripcion(producto.descripcion || "");
    setPrecio(String(producto.precio));
    setCategoria(producto.categoria || "General");
    setStock(String(producto.stock ?? 0));
    setEtiqueta(producto.etiqueta || "");
    setImagenes([]);
    setImagenesActuales([]);
    setImagenesConservadas([]);
    setMensaje("");

    window.scrollTo({ top: 0, behavior: "smooth" });

    const { data, error } = await supabase
      .from("imagenes_productos")
      .select("imagen_url, orden")
      .eq("producto_id", producto.id)
      .order("orden", { ascending: true });

    if (error) {
      setMensaje("Error al cargar la galería: " + error.message);
      return;
    }

    const galeria = (data || []).map((imagen) => imagen.imagen_url);
    const todas = [
      ...(producto.imagen_url ? [producto.imagen_url] : []),
      ...galeria,
    ];

    const unicas = Array.from(new Set(todas)).slice(0, 8);

    setImagenesActuales(unicas);
    setImagenesConservadas(unicas);
  }

  function seleccionarImagenes(archivos: FileList | null) {
    const seleccionadas = Array.from(archivos || []);

    if (seleccionadas.some((archivo) => !archivo.type.startsWith("image/"))) {
      setMensaje("Todos los archivos deben ser imágenes.");
      return;
    }

    const disponibles = 8 - imagenesConservadas.length;

    if (seleccionadas.length > disponibles) {
      setMensaje(`Solo puedes agregar ${disponibles} fotografía(s) más.`);
      return;
    }

    setMensaje("");
    setImagenes(seleccionadas);
  }

  function quitarImagenActual(url: string) {
    setImagenesConservadas((actuales) =>
      actuales.filter((imagen) => imagen !== url)
    );
  }

  function obtenerRutaImagen(url: string): string | null {
    try {
      const ruta = new URL(url).pathname;
      const marcador = "/storage/v1/object/public/productos/";

      if (!ruta.includes(marcador)) return null;

      return decodeURIComponent(ruta.split(marcador)[1]);
    } catch {
      return null;
    }
  }

  async function agregarProducto(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMensaje("");

    if (!nombre.trim() || precio === "" || Number(precio) < 0) {
      setMensaje("Revisa el nombre y el precio.");
      return;
    }

    if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
      setMensaje("El stock debe ser un número entero igual o mayor que cero.");
      return;
    }

    if (imagenes.length > 8) {
      setMensaje("Puedes seleccionar un máximo de 8 fotografías.");
      return;
    }

    setGuardando(true);
    const rutasSubidas: string[] = [];
    let productoCreadoId: number | null = null;

    try {
      const { data: sesion } = await supabase.auth.getSession();

      if (!sesion.session) {
        router.replace("/admin");
        return;
      }

      const { data: admin, error: errorAdmin } = await supabase
        .from("administradores")
        .select("user_id")
        .eq("user_id", sesion.session.user.id)
        .maybeSingle();

      if (errorAdmin || !admin) {
        setMensaje("No tienes autorización para registrar productos.");
        await supabase.auth.signOut();
        router.replace("/admin");
        return;
      }

      const urls: string[] = [];

      for (const archivo of imagenes) {
        const extension = archivo.name.split(".").pop() || "jpg";
        const ruta = `${crypto.randomUUID()}.${extension}`;

        const { error } = await supabase.storage
          .from("productos")
          .upload(ruta, archivo, {
            contentType: archivo.type,
            upsert: false,
          });

        if (error) throw error;

        rutasSubidas.push(ruta);

        const { data } = supabase.storage
          .from("productos")
          .getPublicUrl(ruta);

        urls.push(data.publicUrl);
      }

      const { data: nuevoProducto, error: errorProducto } = await supabase
        .from("productos")
        .insert({
          nombre: nombre.trim(),
          descripcion: descripcion.trim() || null,
          precio: Number(precio),
          categoria,
          stock: Number(stock),
          etiqueta: etiqueta || null,
          imagen_url: urls[0] || null,
          activo: true,
        })
        .select()
        .single();

      if (errorProducto) throw errorProducto;

      productoCreadoId = nuevoProducto.id;

      if (urls.length > 1) {
        const registros = urls.slice(1).map((url, indice) => ({
          producto_id: nuevoProducto.id,
          imagen_url: url,
          orden: indice + 2,
        }));

        const { error } = await supabase
          .from("imagenes_productos")
          .insert(registros);

        if (error) throw error;
      }

      setProductos((anteriores) => [
        nuevoProducto as Producto,
        ...anteriores,
      ]);

      limpiarFormulario();
      setMensaje("¡Producto y fotografías guardados correctamente!");
    } catch (error) {
      const detalle = error instanceof Error ? error.message : "Error inesperado.";

      if (productoCreadoId !== null) {
        await supabase.from("productos").delete().eq("id", productoCreadoId);
      }

      if (rutasSubidas.length > 0) {
        await supabase.storage.from("productos").remove(rutasSubidas);
      }

      setMensaje("Error al guardar: " + detalle);
    } finally {
      setGuardando(false);
    }
  }

  async function actualizarProducto(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMensaje("");

    if (!editandoId || !nombre.trim() || precio === "" || Number(precio) < 0) {
      setMensaje("Revisa el nombre y el precio.");
      return;
    }

    if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
      setMensaje("El stock debe ser un número entero igual o mayor que cero.");
      return;
    }

    if (imagenesConservadas.length + imagenes.length > 8) {
      setMensaje("El máximo permitido es de 8 fotografías.");
      return;
    }

    setGuardando(true);
    const rutasSubidas: string[] = [];

    try {
      const { data: sesion } = await supabase.auth.getSession();

      if (!sesion.session) {
        router.replace("/admin");
        return;
      }

      const { data: admin, error: errorAdmin } = await supabase
        .from("administradores")
        .select("user_id")
        .eq("user_id", sesion.session.user.id)
        .maybeSingle();

      if (errorAdmin || !admin) {
        throw new Error("No tienes autorización para editar productos.");
      }

      const nuevasUrls: string[] = [];

      for (const archivo of imagenes) {
        const extension = archivo.name.split(".").pop() || "jpg";
        const ruta = `${crypto.randomUUID()}.${extension}`;

        const { error } = await supabase.storage
          .from("productos")
          .upload(ruta, archivo, {
            contentType: archivo.type,
            upsert: false,
          });

        if (error) throw error;

        rutasSubidas.push(ruta);

        const { data } = supabase.storage
          .from("productos")
          .getPublicUrl(ruta);

        nuevasUrls.push(data.publicUrl);
      }

      const todasLasUrls = [...imagenesConservadas, ...nuevasUrls];
      const imagenPrincipal = todasLasUrls[0] || null;

      const { error: errorProducto } = await supabase
        .from("productos")
        .update({
          nombre: nombre.trim(),
          descripcion: descripcion.trim() || null,
          precio: Number(precio),
          categoria,
          stock: Number(stock),
          etiqueta: etiqueta || null,
          imagen_url: imagenPrincipal,
        })
        .eq("id", editandoId);

      if (errorProducto) throw errorProducto;

      const { error: errorBorrarGaleria } = await supabase
        .from("imagenes_productos")
        .delete()
        .eq("producto_id", editandoId);

      if (errorBorrarGaleria) throw errorBorrarGaleria;

      if (todasLasUrls.length > 1) {
        const registros = todasLasUrls.slice(1).map((url, indice) => ({
          producto_id: editandoId,
          imagen_url: url,
          orden: indice + 2,
        }));

        const { error } = await supabase
          .from("imagenes_productos")
          .insert(registros);

        if (error) throw error;
      }

      const imagenesEliminadas = imagenesActuales.filter(
        (url) => !imagenesConservadas.includes(url)
      );

      const rutasEliminar = imagenesEliminadas
        .map(obtenerRutaImagen)
        .filter((ruta): ruta is string => ruta !== null);

      if (rutasEliminar.length > 0) {
        const { error } = await supabase.storage
          .from("productos")
          .remove(rutasEliminar);

        if (error) {
          setMensaje("Producto actualizado, pero algunas imágenes antiguas no pudieron eliminarse: " + error.message);
        }
      }

      setProductos((anteriores) =>
        anteriores.map((producto) =>
          producto.id === editandoId
            ? {
                ...producto,
                nombre: nombre.trim(),
                descripcion: descripcion.trim() || null,
                precio: Number(precio),
                categoria,
                stock: Number(stock),
                imagen_url: imagenPrincipal,
              }
            : producto
        )
      );

      limpiarFormulario();
      setMensaje("¡Producto y fotografías actualizados correctamente!");
    } catch (error) {
      const detalle = error instanceof Error ? error.message : "Error inesperado.";

      if (rutasSubidas.length > 0) {
        await supabase.storage.from("productos").remove(rutasSubidas);
      }

      setMensaje("Error al actualizar: " + detalle);
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(producto: Producto) {
    const nuevoEstado = !producto.activo;

    const confirmacion = window.confirm(
      nuevoEstado
        ? `¿Quieres volver a publicar "${producto.nombre}"?`
        : `¿Quieres ocultar "${producto.nombre}" de la tienda?`
    );

    if (!confirmacion) return;

    setMensaje("");
    setGuardando(true);

    try {
      const { data: sesion } = await supabase.auth.getSession();

      if (!sesion.session) {
        router.replace("/admin");
        return;
      }

      const { data: admin, error: errorAdmin } = await supabase
        .from("administradores")
        .select("user_id")
        .eq("user_id", sesion.session.user.id)
        .maybeSingle();

      if (errorAdmin || !admin) {
        throw new Error("No tienes autorización para cambiar el estado.");
      }

      const { error } = await supabase
        .from("productos")
        .update({ activo: nuevoEstado })
        .eq("id", producto.id);

      if (error) throw error;

      setProductos((anteriores) =>
        anteriores.map((item) =>
          item.id === producto.id
            ? { ...item, activo: nuevoEstado }
            : item
        )
      );

      setMensaje(
        nuevoEstado
          ? "¡Producto activado y publicado nuevamente!"
          : "Producto desactivado. Ya no aparece en la tienda."
      );
    } catch (error) {
      setMensaje(
        "Error al cambiar el estado: " +
          (error instanceof Error ? error.message : "Error inesperado.")
      );
    } finally {
      setGuardando(false);
    }
  }

  async function cerrarSesion() {
    await supabase.auth.signOut();
    router.replace("/admin");
  }

  if (cargando) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Cargando panel...
      </main>
    );
  }

  const activos = productos.filter((producto) => producto.activo).length;
  const inactivos = productos.length - activos;

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-5xl mx-auto">
        <header className="flex flex-wrap justify-between items-center mb-8 gap-4">
  <div>
    <h1 className="text-2xl font-bold">MUNDO ARMABLE 🪖</h1>
    <p className="text-slate-400">Panel de administración</p>
  </div>

  <div className="flex flex-wrap gap-2">
    <Link
      href="/admin/preventas"
      className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg px-4 py-2"
    >
      📦 Ver preventas
    </Link>

    <button
      onClick={cerrarSesion}
      className="bg-red-600 hover:bg-red-500 rounded-lg px-4 py-2"
    >
      Cerrar sesión
    </button>
  </div>
</header>

        <section className="grid grid-cols-3 gap-3 mb-8">
          <div className="bg-slate-900 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold">{productos.length}</p>
            <p className="text-xs text-slate-400">Total</p>
          </div>
          <div className="bg-slate-900 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-green-400">{activos}</p>
            <p className="text-xs text-slate-400">Activos</p>
          </div>
          <div className="bg-slate-900 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-red-400">{inactivos}</p>
            <p className="text-xs text-slate-400">Inactivos</p>
          </div>
        </section>

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-10">
          <h2 className="text-xl font-bold mb-5">
            {editandoId ? "✏️ Editar producto" : "+ Agregar nuevo producto"}
          </h2>

          <form
            onSubmit={editandoId ? actualizarProducto : agregarProducto}
            className="space-y-4"
          >
            <div>
              <label className="block mb-2 text-sm">Nombre del producto</label>
              <input
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Set de soldados tácticos"
                className="w-full rounded-lg bg-slate-800 p-3 text-white"
              />
            </div>

            <div>
              <label className="block mb-2 text-sm">Descripción</label>
              <textarea
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                rows={3}
                placeholder="Describe tu producto..."
                className="w-full rounded-lg bg-slate-800 p-3 text-white"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block mb-2 text-sm">Precio (S/)</label>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                  placeholder="15.00"
                  className="w-full rounded-lg bg-slate-800 p-3 text-white"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm">Stock</label>
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full rounded-lg bg-slate-800 p-3 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block mb-2 text-sm">Categoría</label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                className="w-full rounded-lg bg-slate-800 p-3 text-white"
              >
                <option value="Juguetes">Juguetes</option>
                <option value="Militar">Militar</option>
                <option value="Vehículos">Vehículos</option>
                <option value="Figuras">Figuras</option>
                <option value="Construcción">Construcción</option>
                <option value="General">General</option>
              </select>
            </div>
            <div>
  <label className="block mb-2 text-sm">Etiqueta del producto</label>
  <select
    value={etiqueta}
    onChange={(e) => setEtiqueta(e.target.value)}
    className="w-full rounded-lg bg-slate-800 p-3 text-white"
  >
    <option value="">Sin etiqueta</option>
    <option value="popular">Popular</option>
    <option value="recomendado">Recomendado</option>
    <option value="destacado">Destacado</option>
    <option value="mas_vendido">Más vendido</option>
  </select>
</div>

            {!editandoId && (
              <div>
                <label className="block mb-2 text-sm">
                  Fotografías del producto (máximo 8)
                </label>

                <input
                  id="imagenes-producto"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const seleccionadas = Array.from(e.target.files || []);

                    if (seleccionadas.length > 8) {
                      setMensaje("Selecciona máximo 8 fotografías.");
                      setImagenes([]);
                      e.target.value = "";
                      return;
                    }

                    seleccionarImagenes(e.target.files);
                  }}
                  className="w-full text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-amber-500 file:px-4 file:py-2 file:font-bold file:text-slate-950"
                />

                <p className="text-xs text-slate-400 mt-2">
                  La primera fotografía será la principal.
                </p>
              </div>
            )}

            {editandoId && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-bold mb-3">Fotografías actuales</h3>

                  {imagenesActuales.length === 0 && (
                    <p className="text-sm text-slate-400">
                      Este producto todavía no tiene fotografías.
                    </p>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {imagenesActuales.map((url, indice) => {
                      const conservada = imagenesConservadas.includes(url);

                      return (
                        <div
                          key={url}
                          className={`rounded-lg p-2 border ${
                            conservada
                              ? "border-amber-500 bg-slate-800"
                              : "border-red-500 bg-slate-900 opacity-50"
                          }`}
                        >
                          <img
                            src={url}
                            alt={`Fotografía ${indice + 1}`}
                            className="w-full h-24 object-contain rounded bg-white"
                          />

                          <p className="text-xs mt-2">
                            {imagenesConservadas[0] === url && conservada
                              ? "⭐ Principal"
                              : `Fotografía ${indice + 1}`}
                          </p>

                          {conservada ? (
                            <button
                              type="button"
                              onClick={() => quitarImagenActual(url)}
                              className="mt-2 w-full rounded bg-red-600 hover:bg-red-500 p-2 text-xs font-bold"
                            >
                              Quitar
                            </button>
                          ) : (
                            <p className="text-red-400 text-xs mt-2 text-center">
                              Se eliminará al guardar
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block mb-2 text-sm">
                    Agregar fotografías nuevas
                  </label>

                  <input
                    id="imagenes-producto"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => seleccionarImagenes(e.target.files)}
                    className="w-full text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-amber-500 file:px-4 file:py-2 file:font-bold file:text-slate-950"
                  />

                  <p className="text-xs text-slate-400 mt-2">
                    Fotografías conservadas: {imagenesConservadas.length}. Nuevas seleccionadas: {imagenes.length}. Máximo total: 8.
                  </p>

                  {imagenes.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                      {imagenes.map((archivo, indice) => (
                        <div key={indice} className="bg-slate-800 rounded-lg p-2">
                          <img
                            src={URL.createObjectURL(archivo)}
                            alt={`Nueva fotografía ${indice + 1}`}
                            className="w-full h-24 object-contain rounded bg-white"
                          />
                          <p className="text-xs mt-1">Nueva fotografía</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {mensaje && (
              <p className="text-sm text-amber-400">{mensaje}</p>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="submit"
                disabled={guardando}
                className="flex-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold p-3 disabled:opacity-50"
              >
                {guardando
                  ? "Guardando..."
                  : editandoId
                    ? "Guardar cambios"
                    : "Guardar producto"}
              </button>

              {editandoId && (
                <button
                  type="button"
                  onClick={() => {
                    limpiarFormulario();
                    setMensaje("");
                  }}
                  className="rounded-lg bg-slate-700 hover:bg-slate-600 px-5 py-3 font-bold"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>

        <section>
          <h2 className="text-xl font-bold mb-5">
            Mis productos ({productos.length})
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {productos.map((producto) => (
              <article
                key={producto.id}
                className={`bg-slate-900 border rounded-xl p-4 ${
                  producto.activo
                    ? "border-slate-800"
                    : "border-red-500 opacity-80"
                }`}
              >
                {producto.imagen_url && (
                  <img
                    src={producto.imagen_url}
                    alt={producto.nombre}
                    className="w-full h-48 object-contain rounded-lg bg-white mb-3"
                  />
                )}

                <div className="flex justify-between items-center gap-2 mb-2">
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full ${
                      producto.activo
                        ? "bg-green-900 text-green-300"
                        : "bg-red-900 text-red-300"
                    }`}
                  >
                    {producto.activo ? "ACTIVO" : "INACTIVO"}
                  </span>
                </div>

                <h3 className="font-bold text-lg">{producto.nombre}</h3>

                <p className="text-amber-400 font-bold">
                  S/ {Number(producto.precio).toFixed(2)}
                </p>

                <p className="text-slate-400 text-sm mt-1">
                  Categoría: {producto.categoria || "General"}
                </p>

                <p className="text-slate-400 text-sm">
                  Stock: {producto.stock ?? 0}
                </p>

                <button
                  onClick={() => editarProducto(producto)}
                  className="mt-4 w-full rounded-lg bg-blue-600 hover:bg-blue-500 p-2 font-bold"
                >
                  ✏️ Editar producto
                </button>

                <button
                  onClick={() => cambiarEstado(producto)}
                  disabled={guardando}
                  className={`mt-2 w-full rounded-lg p-2 font-bold disabled:opacity-50 ${
                    producto.activo
                      ? "bg-red-700 hover:bg-red-600"
                      : "bg-green-700 hover:bg-green-600"
                  }`}
                >
                  {producto.activo ? "Desactivar producto" : "Activar producto"}
                </button>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
