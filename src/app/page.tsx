"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { RespuestaSanta } from "@/lib/santa";

interface CartaItem {
  id: string;
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: RespuestaSanta;
  creadaEn: string;
}

type PestanaBuzon = "postal" | "recientes";

const MAX_CARACTERES = 500;

const SUGERENCIAS_RAPIDAS = [
  "Este año me esforcé mucho y quiero desear alegría y salud para mi familia.",
  "¿Cómo están Rodolfo y los elfos preparando el trineo en el Polo Norte?",
  "Me encantaría recibir un libro lleno de aventuras para leer en invierno.",
  "Gracias por traer ilusión cada Navidad a todos los hogares del mundo.",
];

function formatearFechaHora(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export default function Home() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");

  const [pestanaActiva, setPestanaActiva] = useState<PestanaBuzon>("postal");
  const [enviando, setEnviando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);

  const [postalActiva, setPostalActiva] = useState<CartaItem | null>(null);
  const [cartasRecientes, setCartasRecientes] = useState<CartaItem[]>([]);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);

  useEffect(() => {
    let cancelado = false;

    async function cargarCartas() {
      try {
        const res = await fetch("/api/carta", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { cartas?: CartaItem[] };
        if (!cancelado && Array.isArray(data.cartas)) {
          setCartasRecientes(data.cartas);
        }
      } catch {
        // Silenciamos errores de red iniciales para no bloquear la escritura
      } finally {
        if (!cancelado) {
          setCargandoRecientes(false);
        }
      }
    }

    void cargarCartas();
    return () => {
      cancelado = true;
    };
  }, []);

  function aplicarSugerencia(sugerencia: string) {
    setErrorFormulario(null);
    setCarta((prev) => {
      const actual = prev.trim();
      if (!actual) return sugerencia.slice(0, MAX_CARACTERES);
      const separador = actual.endsWith(".") || actual.endsWith("?") || actual.endsWith("!") ? " " : ". ";
      const combinado = `${actual}${separador}${sugerencia}`;
      return combinado.slice(0, MAX_CARACTERES);
    });
  }

  async function manejarEnvio(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorFormulario(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setErrorFormulario(
        "Por favor completa los tres campos antes de enviar tu carta al Polo Norte."
      );
      return;
    }

    if (cartaLimpia.length > MAX_CARACTERES) {
      setErrorFormulario(
        `Tu carta no puede superar los ${MAX_CARACTERES} caracteres.`
      );
      return;
    }

    setEnviando(true);
    setPestanaActiva("postal");

    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombreLimpio,
          ciudad: ciudadLimpia,
          carta: cartaLimpia,
        }),
      });

      const data = (await res.json()) as {
        carta?: CartaItem;
        error?: string;
      };

      if (!res.ok || !data.carta) {
        setErrorFormulario(
          data.error ?? "No pudimos entregar tu carta. Inténtalo de nuevo."
        );
        return;
      }

      setPostalActiva(data.carta);
      setCartasRecientes((prev) => [data.carta!, ...prev].slice(0, 50));
      setCarta("");
    } catch {
      setErrorFormulario(
        "Ocurrió un problema de conexión con el Polo Norte. Inténtalo nuevamente."
      );
    } finally {
      setEnviando(false);
    }
  }

  const caracteresRestantes = MAX_CARACTERES - carta.length;

  return (
    <div className="relative z-10 flex-1 flex flex-col">
      {/* Encabezado festivo */}
      <header className="border-b border-[#E5D5C0] bg-[#FFFDF9]/90 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#9E1B24] text-white shadow-sm text-xl"
            >
              ✉️
            </div>
            <div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#7F1D1D]">
                La Correspondencia de Santa
              </h1>
              <p className="text-sm text-[#574C43]">
                Oficina Postal del Polo Norte · Servicio Expreso de Renos y Elfos
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full border border-[#D4B996] bg-[#FDF6EB] px-3.5 py-1.5 text-xs font-semibold text-[#144D35]">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#15803D]" />
            Buzón abierto esta temporada
          </div>
        </div>
      </header>

      {/* Contenido principal en dos paneles */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 items-start">
          {/* Panel Izquierdo: Formulario */}
          <section
            aria-labelledby="titulo-formulario"
            className="lg:col-span-5 rounded-2xl border border-[#E5D5C0] bg-[#FFFDF9] p-5 sm:p-7 shadow-sm"
          >
            <div className="mb-5">
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#144D35] bg-[#E8F3EC] px-2.5 py-1 rounded-md mb-2">
                Paso 1 · Escribe tu mensaje
              </span>
              <h2
                id="titulo-formulario"
                className="font-serif text-xl sm:text-2xl font-bold text-[#1F1A17]"
              >
                Tu carta para Santa
              </h2>
              <p className="mt-1 text-sm text-[#574C43]">
                Cuéntale a Santa quién eres, desde qué ciudad escribes y qué deseas esta Navidad.
              </p>
            </div>

            <form onSubmit={manejarEnvio} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="nombre"
                  className="block text-sm font-semibold text-[#1F1A17] mb-1.5"
                >
                  Tu nombre
                </label>
                <input
                  id="nombre"
                  name="nombre"
                  type="text"
                  required
                  maxLength={80}
                  value={nombre}
                  onChange={(e) => {
                    setNombre(e.target.value);
                    if (errorFormulario) setErrorFormulario(null);
                  }}
                  placeholder="Ej. Sofía Martínez"
                  className="w-full rounded-xl border border-[#D4C3AE] bg-white px-3.5 py-2.5 text-base text-[#1F1A17] placeholder:text-[#8C7E70] focus:border-[#9E1B24] focus:outline-none focus:ring-2 focus:ring-[#9E1B24]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="ciudad"
                  className="block text-sm font-semibold text-[#1F1A17] mb-1.5"
                >
                  Tu ciudad
                </label>
                <input
                  id="ciudad"
                  name="ciudad"
                  type="text"
                  required
                  maxLength={80}
                  value={ciudad}
                  onChange={(e) => {
                    setCiudad(e.target.value);
                    if (errorFormulario) setErrorFormulario(null);
                  }}
                  placeholder="Ej. Monterrey"
                  className="w-full rounded-xl border border-[#D4C3AE] bg-white px-3.5 py-2.5 text-base text-[#1F1A17] placeholder:text-[#8C7E70] focus:border-[#9E1B24] focus:outline-none focus:ring-2 focus:ring-[#9E1B24]/20"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="carta"
                    className="block text-sm font-semibold text-[#1F1A17]"
                  >
                    Tu carta para Santa
                  </label>
                  <span
                    className={`text-xs font-medium ${
                      caracteresRestantes <= 40
                        ? "text-[#9E1B24] font-semibold"
                        : "text-[#6B5E52]"
                    }`}
                  >
                    {carta.length} / {MAX_CARACTERES}
                  </span>
                </div>
                <textarea
                  id="carta"
                  name="carta"
                  required
                  rows={5}
                  maxLength={MAX_CARACTERES}
                  value={carta}
                  onChange={(e) => {
                    setCarta(e.target.value);
                    if (errorFormulario) setErrorFormulario(null);
                  }}
                  placeholder="Querido Santa, este año..."
                  className="w-full resize-y rounded-xl border border-[#D4C3AE] bg-white px-3.5 py-2.5 text-base leading-relaxed text-[#1F1A17] placeholder:text-[#8C7E70] focus:border-[#9E1B24] focus:outline-none focus:ring-2 focus:ring-[#9E1B24]/20"
                />
              </div>

              {/* Chips de sugerencias rápidas */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#574C43] mb-2">
                  Sugerencias rápidas
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGERENCIAS_RAPIDAS.map((sugerencia, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => aplicarSugerencia(sugerencia)}
                      className="text-left rounded-full border border-[#DECBB3] bg-[#FAF3E8] px-3 py-1.5 text-xs font-medium text-[#3D332B] transition-colors hover:border-[#9E1B24]/50 hover:bg-[#F5E6D3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B24]"
                    >
                      + {sugerencia.length > 44 ? `${sugerencia.slice(0, 44)}…` : sugerencia}
                    </button>
                  ))}
                </div>
              </div>

              {errorFormulario && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]"
                >
                  {errorFormulario}
                </div>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#9E1B24] px-5 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-[#7F151D] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B24] focus-visible:ring-offset-2"
              >
                <span aria-hidden="true">🛷</span>
                <span>
                  {enviando ? "Enviando al Polo Norte..." : "Enviar carta al Polo Norte"}
                </span>
              </button>
            </form>
          </section>

          {/* Panel Derecho: Buzón Postal Navideño */}
          <section
            aria-labelledby="titulo-buzon"
            className="lg:col-span-7 rounded-2xl border border-[#E5D5C0] bg-[#FFFDF9] shadow-sm overflow-hidden"
          >
            {/* Cabecera del buzón y pestañas */}
            <div className="border-b border-[#E5D5C0] bg-[#F7EFE2] px-5 pt-5 pb-0 sm:px-7">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                <div>
                  <h2
                    id="titulo-buzon"
                    className="font-serif text-xl sm:text-2xl font-bold text-[#144D35]"
                  >
                    Buzón Postal Navideño
                  </h2>
                  <p className="text-xs sm:text-sm text-[#574C43]">
                    Revisa la respuesta de Santa y las cartas enviadas recientemente.
                  </p>
                </div>
              </div>

              <div role="tablist" aria-label="Vistas del buzón" className="flex gap-2">
                <button
                  role="tab"
                  type="button"
                  aria-selected={pestanaActiva === "postal"}
                  onClick={() => setPestanaActiva("postal")}
                  className={`rounded-t-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#144D35] ${
                    pestanaActiva === "postal"
                      ? "bg-[#FFFDF9] text-[#9E1B24] border-t border-x border-[#E5D5C0] -mb-px"
                      : "text-[#574C43] hover:text-[#1F1A17] hover:bg-[#EFE3D0]"
                  }`}
                >
                  Postal de Santa
                </button>

                <button
                  role="tab"
                  type="button"
                  aria-selected={pestanaActiva === "recientes"}
                  onClick={() => setPestanaActiva("recientes")}
                  className={`inline-flex items-center gap-2 rounded-t-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#144D35] ${
                    pestanaActiva === "recientes"
                      ? "bg-[#FFFDF9] text-[#144D35] border-t border-x border-[#E5D5C0] -mb-px"
                      : "text-[#574C43] hover:text-[#1F1A17] hover:bg-[#EFE3D0]"
                  }`}
                >
                  <span>Cartas recientes</span>
                  <span className="rounded-full bg-[#144D35]/10 px-2 py-0.5 text-xs font-bold text-[#144D35]">
                    {cartasRecientes.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Contenido de las pestañas */}
            <div className="p-5 sm:p-7">
              {pestanaActiva === "postal" ? (
                enviando ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex flex-col items-center justify-center py-14 px-4 text-center"
                  >
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#FDF2F2] border border-[#FECACA] text-3xl animate-bounce">
                      🧝
                    </div>
                    <p className="font-serif text-xl font-bold text-[#9E1B24]">
                      Los elfos están entregando tu carta...
                    </p>
                    <p className="mt-2 max-w-sm text-sm text-[#574C43]">
                      Rodolfo está preparando el camino y Santa ya busca su pluma dorada para responderte.
                    </p>
                  </div>
                ) : postalActiva ? (
                  <div className="borde-postal-sombra">
                    <article className="borde-postal p-4 sm:p-5">
                      <div className="border-2 border-[#C8A878]/65 bg-[#FFFDF9] p-5 sm:p-7">
                        {/* Cabecera de la postal */}
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-[#D4C3AE] pb-4 mb-5">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-[#144D35]">
                              Correo Aéreo Oficial · Polo Norte
                            </p>
                            <p className="mt-1 text-xs text-[#6B5E52]">
                              {postalActiva.respuesta.fechaPoloNorte}
                            </p>
                          </div>

                          {/* Matasellos y sello postal perforado */}
                          <div className="flex items-center gap-2">
                            <div
                              aria-hidden="true"
                              className="hidden sm:flex h-12 w-12 flex-col items-center justify-center rounded-full border border-dashed border-[#8C7E70]/70 text-[7px] font-bold uppercase tracking-wider text-[#6B5E52] -rotate-12 select-none"
                            >
                              <span>Polo Norte</span>
                              <span className="text-[9px] text-[#9E1B24]">★</span>
                              <span>24 Dic</span>
                            </div>

                            <div className="sello-estampilla bg-[#9E1B24] p-1.5 rotate-2 shadow-xs">
                              <div className="flex flex-col items-center justify-center border border-[#FDF6EB]/70 bg-[#FDF6EB] px-2.5 py-1.5 text-center">
                                <span className="text-base leading-none" aria-hidden="true">
                                  🎅
                                </span>
                                <span className="mt-1 text-[9px] font-bold uppercase tracking-wider text-[#9E1B24]">
                                  Polo Norte
                                </span>
                                <span className="text-[8px] font-semibold uppercase tracking-wide text-[#144D35]">
                                  Certificado
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Mensaje manuscrito de Santa */}
                        <div className="space-y-4 text-[#2B211B]">
                          <p className="font-hand text-2xl sm:text-[28px] font-bold leading-snug text-[#9E1B24]">
                            {postalActiva.respuesta.saludo}
                          </p>
                          <p className="font-hand text-[22px] sm:text-2xl leading-[1.45] text-[#2B211B]">
                            {postalActiva.respuesta.cuerpo}
                          </p>
                          <p className="font-hand text-[22px] sm:text-2xl leading-[1.45] text-[#2B211B]">
                            {postalActiva.respuesta.despedida}
                          </p>
                          <p className="pt-2 font-hand text-2xl sm:text-[30px] font-bold tracking-wide text-[#144D35]">
                            {postalActiva.respuesta.firma}
                          </p>
                        </div>

                        {/* Referencia a la carta enviada */}
                        <div className="mt-6 rounded-lg border border-[#E8DEC8] bg-[#FAF3E8] p-4">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5E52] mb-1">
                            Tu carta recibida ({postalActiva.nombre} · {postalActiva.ciudad})
                          </p>
                          <p className="text-sm italic text-[#3D332B] leading-relaxed">
                            “{postalActiva.carta}”
                          </p>
                        </div>
                      </div>
                    </article>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D4C3AE] bg-[#FAF6EE] py-14 px-6 text-center">
                    <div className="mb-3 text-4xl" aria-hidden="true">
                      🎄
                    </div>
                    <h3 className="font-serif text-lg font-bold text-[#1F1A17]">
                      Tu postal de Santa aparecerá aquí
                    </h3>
                    <p className="mt-1.5 max-w-md text-sm text-[#574C43] leading-relaxed">
                      Completa el formulario de la izquierda y presiona{" "}
                      <strong className="text-[#9E1B24]">Enviar carta al Polo Norte</strong>{" "}
                      para recibir una respuesta personalizada desde el taller de Santa.
                    </p>
                  </div>
                )
              ) : (
                /* Pestaña: Cartas recientes */
                <div>
                  {cargandoRecientes ? (
                    <p className="py-10 text-center text-sm text-[#574C43]">
                      Cargando correspondencia reciente...
                    </p>
                  ) : cartasRecientes.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D4C3AE] bg-[#FAF6EE] py-12 px-6 text-center">
                      <div className="mb-3 text-3xl" aria-hidden="true">
                        📬
                      </div>
                      <h3 className="font-serif text-lg font-bold text-[#1F1A17]">
                        El buzón está esperando la primera carta
                      </h3>
                      <p className="mt-1 text-sm text-[#574C43]">
                        ¡Anímate a inaugurar el correo navideño escribiendo tu carta!
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-3.5 max-h-[540px] overflow-y-auto pr-1">
                      {cartasRecientes.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-xl border border-[#E5D5C0] bg-[#FAF6EE] p-4 transition-colors hover:border-[#C9B393]"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                            <div>
                              <span className="font-semibold text-[#1F1A17]">
                                {item.nombre}
                              </span>
                              <span className="mx-1.5 text-[#8C7E70]">·</span>
                              <span className="text-sm font-medium text-[#144D35]">
                                {item.ciudad}
                              </span>
                            </div>
                            <time
                              dateTime={item.creadaEn}
                              className="text-xs text-[#6B5E52]"
                            >
                              {formatearFechaHora(item.creadaEn)}
                            </time>
                          </div>

                          <p className="text-sm leading-relaxed text-[#29221D] mb-3">
                            “{item.carta}”
                          </p>

                          <button
                            type="button"
                            onClick={() => {
                              setPostalActiva(item);
                              setPestanaActiva("postal");
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E1B24] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B24] rounded"
                          >
                            <span>Ver postal de Santa</span>
                            <span aria-hidden="true">→</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
