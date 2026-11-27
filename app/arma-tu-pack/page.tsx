"use client";

import { useEffect, useMemo, useState } from "react";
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

type Seleccion = {
  cantidad: number;
  incluirPreventa: boolean;
};

const WHATSAPP = "51988426115";

function descuentoUnitario(precio: number) {
  if (precio < 3) return 0.1;
  if (precio <= 10) return 1;
  return 1.5;
}

function moneda(valor: number) {
  return `S/ ${valor.toFixed(2)}`;
}

export default function ArmaTuPackPage() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [selecciones, setSelecciones] = useState<Record<number, Seleccion>>({});
  const [whatsappCliente, setWhatsappCliente] = useState("");
  const [aceptaContacto, setAceptaContacto] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargarProductos() {
      const { data, error } = await supabase
        .from("productos")
        .select("id, nombre, descripcion, precio, imagen_url, categoria, stock")
        .eq("activo", true)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error al cargar productos:", error.message);
        setError("No pudimos cargar los productos. Actualiza la página e inténtalo nuevamente.");
      } else {
        setProductos((data ?? []).map((p) => ({
          ...p,
          precio: Number(p.precio),
          stock: Number(p.stock ?? 0),
        })));
      }
      setCargando(false);
    }

    cargarProductos();
  }, []);

  const lineas = useMemo(() => {
    return productos.map((producto) => {
      const seleccion = selecciones[producto.id];
      const cantidad = Math.max(0, Math.floor(seleccion?.cantidad ?? 0));
      const cantidadStock = Math.min(cantidad, Math.max(0, producto.stock));
      const cantidadPreventa = seleccion?.incluirPreventa
        ? Math.max(0, cantidad - Math.max(0, producto.stock))
        : 0;
      const cantidadTotal = cantidadStock + cantidadPreventa;
      const descuento = descuentoUnitario(producto.precio);

      return {
        producto,
        cantidadStock,
        cantidadPreventa,
        cantidadTotal,
        subtotalOriginal: producto.precio * cantidadTotal,
        descuentoTotal: descuento * cantidadTotal,
        total: Math.max(0, producto.precio - descuento) * cantidadTotal,
      };
    }).filter((linea) => linea.cantidadTotal > 0);
  }, [productos, selecciones]);

  const resumen = useMemo(() => ({
    unidades: lineas.reduce((s, l) => s + l.cantidadTotal, 0),
    stock: lineas.reduce((s, l) => s + l.cantidadStock, 0),
    preventa: lineas.reduce((s, l) => s + l.cantidadPreventa, 0),
    subtotal: lineas.reduce((s, l) => s + l.subtotalOriginal, 0),
    descuento: lineas.reduce((s, l) => s + l.descuentoTotal, 0),
    total: lineas.reduce((s, l) => s + l.total, 0),
  }), [lineas]);

  function actualizarSeleccion(id: number, cambios: Partial<Seleccion>) {
    setSelecciones((actuales) => ({
      ...actuales,
      [id]: {
        cantidad: actuales[id]?.cantidad ?? 0,
        incluirPreventa: actuales[id]?.incluirPreventa ?? false,
        ...cambios,
      },
    }));
  }

  async function enviarPedido() {
    setError("");

    if (lineas.length === 0) {
      setError("Selecciona al menos un producto para tu pack.");
      return;
    }

    const telefono = whatsappCliente.trim();

    if (telefono && !/^[0-9+\s()-]{7,20}$/.test(telefono)) {
      setError("Revisa tu número de WhatsApp. Debe tener entre 7 y 20 caracteres.");
      return;
    }

    if (telefono && !aceptaContacto) {
      setError("Si ingresas tu número, debes aceptar que lo usemos para responder esta solicitud.");
      return;
    }

    const ventana = window.open("about:blank", "_blank");
    if (!ventana) {
      setError("Tu navegador bloqueó la ventana de WhatsApp. Permite las ventanas emergentes e inténtalo nuevamente.");
      return;
    }

    setEnviando(true);

    try {
      const lineasPreventa = lineas.filter((l) => l.cantidadPreventa > 0);

      if (lineasPreventa.length > 0) {
        const registros = lineasPreventa.map((l) => ({
          producto_id: l.producto.id,
          producto_nombre: l.producto.nombre,
          cantidad: l.cantidadPreventa,
          whatsapp: telefono || null,
          estado: "pendiente",
        }));

        const { error: errorRegistro } = await supabase
          .from("solicitudes_preventa")
          .insert(registros);

        if (errorRegistro) {
          console.error("Error al registrar preventa:", errorRegistro.message);
          ventana.close();
          setError("No pudimos registrar la preventa. No se abrió WhatsApp; inténtalo nuevamente.");
          return;
        }
      }

      const mensaje = [
        "¡Hola, Mundo Armable! Quisiera realizar este pedido:",
        "",
        ...lineas.map((l) => {
          const detalle = [
            `• ${l.producto.nombre}: ${l.cantidadTotal} unidad(es)`,
            `  Precio normal: ${moneda(l.subtotalOriginal)}`,
            `  Descuento del pack: -${moneda(l.descuentoTotal)}`,
            `  Total: ${moneda(l.total)}`,
          ];
          if (l.cantidadStock > 0) detalle.push(`  Con stock disponible: ${l.cantidadStock}`);
          if (l.cantidadPreventa > 0) detalle.push(`  SOLICITUD DE PREVENTA: ${l.cantidadPreventa} (pendiente de disponibilidad)`);
          return detalle.join("\n");
        }),
        "",
        `Subtotal: ${moneda(resumen.subtotal)}`,
        `Descuento total: -${moneda(resumen.descuento)}`,
        `TOTAL ESTIMADO DEL PACK: ${moneda(resumen.total)}`,
        "",
        "Quisiera confirmar disponibilidad y coordinar la compra. ¡Gracias!",
      ].join("\n");

      ventana.location.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
    } catch (e) {
      console.error(e);
      ventana.close();
      setError("Ocurrió un problema al preparar el pedido. Inténtalo nuevamente.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#171a14] text-[#f5f0e5]">
      <header className="border-b border-[#d7c49a]/20 bg-[#20251d]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="text-3xl" aria-hidden="true">🪖</span>
            <span className="text-lg font-black tracking-wider text-[#eadbb9] sm:text-2xl">MUNDO ARMABLE</span>
          </Link>
          <Link href="/" className="rounded-full border border-[#d7c49a]/50 px-4 py-2 text-sm font-bold text-[#f4e8cb] transition hover:bg-[#d7c49a] hover:text-[#20251d]">
            Volver a la tienda
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="mb-9 max-w-3xl">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[#c5a45f]">Personaliza tu compra</p>
          <h1 className="text-4xl font-black text-[#f5f0e5] sm:text-5xl">Arma tu propio pack</h1>
          <p className="mt-4 leading-7 text-[#c9c2b3]">
            Elige productos y cantidades. El descuento se aplica desde la primera unidad,
            tanto a las unidades disponibles como a las solicitadas por preventa.
          </p>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
          <section>
            {cargando ? (
              <p className="rounded-xl border border-[#77745f]/35 bg-[#25291f] p-7 text-[#d8d0bf]">Cargando productos...</p>
            ) : productos.length === 0 ? (
              <p className="rounded-xl border border-[#77745f]/35 bg-[#25291f] p-7 text-[#d8d0bf]">No hay productos disponibles por el momento.</p>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                {productos.map((producto) => {
                  const seleccion = selecciones[producto.id] ?? { cantidad: 0, incluirPreventa: false };
                  const cantidad = Math.max(0, Math.floor(seleccion.cantidad));
                  const faltantes = Math.max(0, cantidad - producto.stock);
                  const descuento = descuentoUnitario(producto.precio);

                  return (
                    <article key={producto.id} className="overflow-hidden rounded-xl border border-[#77745f]/35 bg-[#25291f] shadow-lg shadow-black/20">
                      {producto.imagen_url ? (
                        <img src={producto.imagen_url} alt={producto.nombre} className="h-48 w-full object-cover" />
                      ) : (
                        <div className="flex h-48 items-center justify-center bg-[#34382b] text-[#c9c2b3]">Sin imagen</div>
                      )}
                      <div className="p-5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#c5a45f]">{producto.categoria ?? "General"}</p>
                        <h2 className="mt-1 text-xl font-bold">{producto.nombre}</h2>
                        {producto.descripcion && <p className="mt-2 text-sm text-[#c9c2b3]">{producto.descripcion}</p>}
                        <div className="mt-4 flex items-center justify-between gap-3">
                          <span className="text-xl font-black text-[#d8bd7c]">{moneda(producto.precio)}</span>
                          <span className={`text-xs font-semibold ${producto.stock > 0 ? "text-[#a8c58a]" : "text-[#d8a27c]"}`}>
                            {producto.stock > 0 ? `${producto.stock} en stock` : "Sin stock"}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-[#a8c58a]">Descuento pack: {moneda(descuento)} por unidad</p>

                        <label className="mt-5 block text-sm font-semibold text-[#e7dcc4]" htmlFor={`cantidad-${producto.id}`}>
                          ¿Cuántas unidades deseas?
                        </label>
                        <input
                          id={`cantidad-${producto.id}`}
                          type="number"
                          min="0"
                          max="999"
                          step="1"
                          value={seleccion.cantidad || ""}
                          onChange={(e) => actualizarSeleccion(producto.id, {
                            cantidad: Math.max(0, Math.min(999, Math.floor(Number(e.target.value) || 0))),
                          })}
                          placeholder="0"
                          className="mt-2 w-full rounded-lg border border-[#77745f] bg-[#1c2018] px-4 py-3 text-white outline-none focus:border-[#c5a45f]"
                        />

                        {faltantes > 0 && (
                          <div className="mt-4 rounded-lg border border-[#b58b52]/50 bg-[#3a3020] p-3">
                            <p className="text-sm font-bold text-[#f0d49b]">Te faltan {faltantes} unidad(es) de stock.</p>
                            <p className="mt-1 text-xs leading-5 text-[#e0d1b4]">
                              Puedes solicitar estas unidades por preventa. Quedarán registradas como pendientes de disponibilidad.
                            </p>
                            <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm text-[#f5e8cf]">
                              <input
                                type="checkbox"
                                checked={seleccion.incluirPreventa}
                                onChange={(e) => actualizarSeleccion(producto.id, { incluirPreventa: e.target.checked })}
                                className="mt-1 accent-[#a6a94b]"
                              />
                              <span>Solicitar las {faltantes} unidad(es) adicionales por preventa</span>
                            </label>
                          </div>
                        )}

                        {cantidad > 0 && (
                          <div className="mt-4 border-t border-[#77745f]/30 pt-3 text-sm text-[#d8d0bf]">
                            <div className="flex justify-between"><span>Con stock</span><strong>{Math.min(cantidad, producto.stock)}</strong></div>
                            <div className="flex justify-between"><span>Por preventa</span><strong>{seleccion.incluirPreventa ? faltantes : 0}</strong></div>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <aside className="rounded-xl border border-[#77745f]/40 bg-[#25291f] p-5 shadow-xl lg:sticky lg:top-6">
            <h2 className="text-2xl font-black text-[#f5f0e5]">Resumen de tu pack</h2>
            {lineas.length === 0 ? (
              <p className="mt-4 text-sm text-[#c9c2b3]">Selecciona productos para ver el resumen y los descuentos.</p>
            ) : (
              <div className="mt-5 space-y-4">
                {lineas.map((l) => (
                  <div key={l.producto.id} className="border-b border-[#77745f]/30 pb-3">
                    <p className="font-bold">{l.producto.nombre}</p>
                    <p className="mt-1 text-xs text-[#c9c2b3]">
                      {l.cantidadStock} con stock{l.cantidadPreventa > 0 ? ` · ${l.cantidadPreventa} por preventa` : ""}
                    </p>
                    <div className="mt-1 flex justify-between text-sm">
                      <span className="text-[#c9c2b3]">Total con descuento</span>
                      <strong className="text-[#d8bd7c]">{moneda(l.total)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 space-y-2 border-t border-[#77745f]/30 pt-4 text-sm">
              <div className="flex justify-between text-[#d8d0bf]"><span>Unidades seleccionadas</span><strong>{resumen.unidades}</strong></div>
              <div className="flex justify-between text-[#d8d0bf]"><span>Con stock</span><strong>{resumen.stock}</strong></div>
              <div className="flex justify-between text-[#d8d0bf]"><span>Por preventa</span><strong>{resumen.preventa}</strong></div>
              <div className="flex justify-between text-[#d8d0bf]"><span>Subtotal normal</span><span>{moneda(resumen.subtotal)}</span></div>
              <div className="flex justify-between text-[#a8c58a]"><span>Descuento del pack</span><strong>-{moneda(resumen.descuento)}</strong></div>
              <div className="flex justify-between border-t border-[#77745f]/30 pt-3 text-lg font-black">
                <span>Total estimado</span><span className="text-[#d8bd7c]">{moneda(resumen.total)}</span>
              </div>
            </div>

            <div className="mt-6">
              <label htmlFor="whatsapp-cliente" className="block text-sm font-semibold text-[#e7dcc4]">Tu WhatsApp (opcional)</label>
              <input
                id="whatsapp-cliente"
                type="tel"
                value={whatsappCliente}
                onChange={(e) => setWhatsappCliente(e.target.value)}
                placeholder="Ej. 987654321"
                className="mt-2 w-full rounded-lg border border-[#77745f] bg-[#1c2018] px-4 py-3 text-white outline-none focus:border-[#c5a45f]"
              />
              {whatsappCliente.trim() && (
                <label className="mt-3 flex cursor-pointer items-start gap-2 text-xs leading-5 text-[#c9c2b3]">
                  <input
                    type="checkbox"
                    checked={aceptaContacto}
                    onChange={(e) => setAceptaContacto(e.target.checked)}
                    className="mt-1 accent-[#a6a94b]"
                  />
                  <span>Acepto que Mundo Armable use mi número únicamente para responder y dar seguimiento a esta solicitud.</span>
                </label>
              )}
              <p className="mt-2 text-xs leading-5 text-[#aaa391]">
                Si lo proporcionas, guardaremos tu número junto con la solicitud de preventa para poder contactarte. Si no, podrás continuar igualmente por WhatsApp.
              </p>
            </div>

            {error && <p role="alert" className="mt-4 rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-sm text-red-200">{error}</p>}

            <button
              type="button"
              onClick={enviarPedido}
              disabled={enviando || lineas.length === 0}
              className="mt-5 w-full rounded-lg bg-[#477b43] px-4 py-4 font-extrabold text-white transition hover:bg-[#579451] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {enviando ? "Preparando tu pedido..." : "Enviar pedido por WhatsApp"}
            </button>
            <p className="mt-3 text-center text-xs leading-5 text-[#aaa391]">
              Las unidades por preventa quedan sujetas a confirmación de disponibilidad. El envío y la entrega se coordinan por WhatsApp.
            </p>
          </aside>
        </div>
      </section>
    </main>
  );
}