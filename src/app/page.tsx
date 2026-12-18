"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

interface CartaItem {
  id: string;
  nombre: string;
  ciudad: string;
  carta?: string;
  respuesta: string;
  createdAt: string;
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

function formatearFechaPoloNorte(iso: string): string {
  try {
    const fecha = new Intl.DateTimeFormat("es-ES", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(iso));
    return `Polo Norte, ${fecha}`;
  } catch {
    return "Polo Norte";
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

  const cargarCartasRecientes = useCallback(async () => {
    try {
      const res = await fetch("/api/cartas", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { cartas?: CartaItem[] };
      if (Array.isArray(data.cartas)) {
        setCartasRecientes(data.cartas);
      }
    } catch {
      // Silenciamos errores de red para no bloquear la escritura
    } finally {
      setCargandoRecientes(false);
    }
  }, []);

  useEffect(() => {
    let cancelado = false;

    async function cargarInicial() {
      try {
        const res = await fetch("/api/cartas", { cache: "no-store" });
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

    void cargarInicial();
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
        respuesta?: string;
        carta?: CartaItem;
        error?: string;
      };

      const respuestaTexto =
        typeof data.respuesta === "string"
          ? data.respuesta
          : data.carta?.respuesta;

      if (!res.ok || !respuestaTexto) {
        setErrorFormulario(
          data.error ?? "No pudimos entregar tu carta. Inténtalo de nuevo."
        );
        return;
      }

      const nuevaPostal: CartaItem = data.carta ?? {
        id: crypto.randomUUID(),
        nombre: nombreLimpio,
        ciudad: ciudadLimpia,
        carta: cartaLimpia,
        respuesta: respuestaTexto,
        createdAt: new Date().toISOString(),
      };

      setPostalActiva(nuevaPostal);
      setCartasRecientes((prev) => [nuevaPostal, ...prev].slice(0, 20));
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
      <header className="border-b border-[#B88A36]/45 bg-[#FAF2E1]/90 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/60 bg-[#7B1620] text-[#FAF2E1] shadow-sm text-xl"
            >
              ✉️
            </div>
            <div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#6E131C]">
                La Correspondencia de Santa
              </h1>
              <p className="text-sm text-[#4D3E32]">
                Oficina Postal del Polo Norte · Servicio Expreso de Renos y Elfos
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full border border-[#B88A36]/70 bg-[#F3E4C8] px-3.5 py-1.5 text-xs font-semibold text-[#123D2B]">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#1B573D]" />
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
            className="lg:col-span-5 rounded-2xl border border-[#C8A45D]/70 bg-[#FAF2E1] p-5 sm:p-7 shadow-sm"
          >
            <div className="mb-5">
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#123D2B] border border-[#123D2B]/20 bg-[#E2ECE4] px-2.5 py-1 rounded-md mb-2">
                Paso 1 · Escribe tu mensaje
              </span>
              <h2
                id="titulo-formulario"
                className="font-serif text-xl sm:text-2xl font-bold text-[#1F1712]"
              >
                Tu carta para Santa
              </h2>
              <p className="mt-1 text-sm text-[#4D3E32]">
                Cuéntale a Santa quién eres, desde qué ciudad escribes y qué deseas esta Navidad.
              </p>
            </div>

            <form onSubmit={manejarEnvio} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="nombre"
                  className="block text-sm font-semibold text-[#1F1712] mb-1.5"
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
                  className="w-full rounded-xl border border-[#C4A676] bg-[#FFFBF2] px-3.5 py-2.5 text-base text-[#1F1712] placeholder:text-[#73604E] focus:border-[#7B1620] focus:outline-none focus:ring-2 focus:ring-[#B88A36]/35"
                />
              </div>

              <div>
                <label
                  htmlFor="ciudad"
                  className="block text-sm font-semibold text-[#1F1712] mb-1.5"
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
                  className="w-full rounded-xl border border-[#C4A676] bg-[#FFFBF2] px-3.5 py-2.5 text-base text-[#1F1712] placeholder:text-[#73604E] focus:border-[#7B1620] focus:outline-none focus:ring-2 focus:ring-[#B88A36]/35"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="carta"
                    className="block text-sm font-semibold text-[#1F1712]"
                  >
                    Tu carta para Santa
                  </label>
                  <span
                    className={`text-xs font-medium ${
                      caracteresRestantes <= 40
                        ? "text-[#7B1620] font-semibold"
                        : "text-[#5C4B3B]"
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
                  className="w-full resize-y rounded-xl border border-[#C4A676] bg-[#FFFBF2] px-3.5 py-2.5 text-base leading-relaxed text-[#1F1712] placeholder:text-[#73604E] focus:border-[#7B1620] focus:outline-none focus:ring-2 focus:ring-[#B88A36]/35"
                />
              </div>

              {/* Chips de sugerencias rápidas */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#7A5608] mb-2">
                  Sugerencias rápidas
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGERENCIAS_RAPIDAS.map((sugerencia, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => aplicarSugerencia(sugerencia)}
                      className="text-left rounded-full border border-[#C8A45D]/75 bg-[#F3E4C8] px-3 py-1.5 text-xs font-medium text-[#2C221A] transition-colors hover:border-[#7B1620]/60 hover:bg-[#EAD4AE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B1620]"
                    >
                      + {sugerencia.length > 44 ? `${sugerencia.slice(0, 44)}…` : sugerencia}
                    </button>
                  ))}
                </div>
              </div>

              {errorFormulario && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#B91C1C]/40 bg-[#FDF0F0] px-4 py-3 text-sm font-medium text-[#7B1620]"
                >
                  {errorFormulario}
                </div>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#B88A36]/60 bg-[#7B1620] px-5 py-3.5 text-base font-semibold text-[#FFFBF2] shadow-sm transition-colors hover:bg-[#5E1018] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A36] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF2E1]"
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
            className="lg:col-span-7 rounded-2xl border border-[#C8A45D]/70 bg-[#FAF2E1] shadow-sm overflow-hidden"
          >
            {/* Cabecera del buzón y pestañas */}
            <div className="border-b border-[#C8A45D]/50 bg-[#F3E4C8] px-5 pt-5 pb-0 sm:px-7">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                <div>
                  <h2
                    id="titulo-buzon"
                    className="font-serif text-xl sm:text-2xl font-bold text-[#123D2B]"
                  >
                    Buzón Postal Navideño
                  </h2>
                  <p className="text-xs sm:text-sm text-[#4D3E32]">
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
                  className={`rounded-t-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#123D2B] ${
                    pestanaActiva === "postal"
                      ? "bg-[#FAF2E1] text-[#7B1620] border-t border-x border-[#C8A45D]/70 -mb-px"
                      : "text-[#4D3E32] hover:text-[#1F1712] hover:bg-[#EAD7B4]"
                  }`}
                >
                  Postal de Santa
                </button>

                <button
                  role="tab"
                  type="button"
                  aria-selected={pestanaActiva === "recientes"}
                  onClick={() => {
                    setPestanaActiva("recientes");
                    void cargarCartasRecientes();
                  }}
                  className={`inline-flex items-center gap-2 rounded-t-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#123D2B] ${
                    pestanaActiva === "recientes"
                      ? "bg-[#FAF2E1] text-[#123D2B] border-t border-x border-[#C8A45D]/70 -mb-px"
                      : "text-[#4D3E32] hover:text-[#1F1712] hover:bg-[#EAD7B4]"
                  }`}
                >
                  <span>Cartas recientes</span>
                  <span className="rounded-full bg-[#123D2B]/12 px-2 py-0.5 text-xs font-bold text-[#123D2B]">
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
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#F5E6D6] border border-[#B88A36]/70 text-3xl animate-bounce">
                      🧝
                    </div>
                    <p className="font-serif text-xl font-bold text-[#7B1620]">
                      Los elfos están entregando tu carta...
                    </p>
                    <p className="mt-2 max-w-sm text-sm text-[#4D3E32]">
                      Rodolfo está preparando el camino y Santa ya busca su pluma dorada para responderte.
                    </p>
                  </div>
                ) : postalActiva ? (
                  <div className="borde-postal-sombra">
                    <article className="borde-postal p-4 sm:p-5">
                      <div className="border-2 border-[#B88A36]/75 bg-[#FFFBF2] p-5 sm:p-7">
                        {/* Cabecera de la postal */}
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-[#C4A676] pb-4 mb-5">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-[#123D2B]">
                              Correo Aéreo Oficial · Polo Norte
                            </p>
                            <p className="mt-1 text-xs font-medium text-[#7A5608]">
                              {formatearFechaPoloNorte(postalActiva.createdAt)}
                            </p>
                          </div>

                          {/* Matasellos y sello postal perforado */}
                          <div className="flex items-center gap-2">
                            <div
                              aria-hidden="true"
                              className="hidden sm:flex h-12 w-12 flex-col items-center justify-center rounded-full border border-dashed border-[#7A5608]/70 text-[7px] font-bold uppercase tracking-wider text-[#5C4B3B] -rotate-12 select-none"
                            >
                              <span>Polo Norte</span>
                              <span className="text-[9px] text-[#7B1620]">★</span>
                              <span>24 Dic</span>
                            </div>

                            <div className="sello-estampilla bg-[#7B1620] p-1.5 rotate-2 shadow-xs">
                              <div className="flex flex-col items-center justify-center border border-[#B88A36]/80 bg-[#FAF2E1] px-2.5 py-1.5 text-center">
                                <span className="text-base leading-none" aria-hidden="true">
                                  🎅
                                </span>
                                <span className="mt-1 text-[9px] font-bold uppercase tracking-wider text-[#7B1620]">
                                  Polo Norte
                                </span>
                                <span className="text-[8px] font-semibold uppercase tracking-wide text-[#123D2B]">
                                  Certificado
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Mensaje manuscrito de Santa */}
                        <div className="space-y-4 text-[#1F1712]">
                          <p className="whitespace-pre-line font-hand text-[22px] sm:text-2xl leading-[1.5] text-[#241A13]">
                            {postalActiva.respuesta}
                          </p>
                        </div>

                        {/* Referencia a la carta enviada */}
                        {postalActiva.carta && (
                          <div className="mt-6 rounded-lg border border-[#C8A45D]/60 bg-[#F3E4C8]/75 p-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#7A5608] mb-1">
                              Tu carta recibida ({postalActiva.nombre} · {postalActiva.ciudad})
                            </p>
                            <p className="text-sm italic text-[#2C221A] leading-relaxed">
                              “{postalActiva.carta}”
                            </p>
                          </div>
                        )}
                      </div>
                    </article>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#B88A36]/75 bg-[#F5E8CE]/70 py-14 px-6 text-center">
                    <div className="mb-3 text-4xl" aria-hidden="true">
                      🎄
                    </div>
                    <h3 className="font-serif text-lg font-bold text-[#1F1712]">
                      Tu postal de Santa aparecerá aquí
                    </h3>
                    <p className="mt-1.5 max-w-md text-sm text-[#4D3E32] leading-relaxed">
                      Completa el formulario de la izquierda y presiona{" "}
                      <strong className="text-[#7B1620]">Enviar carta al Polo Norte</strong>{" "}
                      para recibir una respuesta personalizada desde el taller de Santa.
                    </p>
                  </div>
                )
              ) : (
                /* Pestaña: Cartas recientes */
                <div>
                  {cargandoRecientes ? (
                    <p className="py-10 text-center text-sm text-[#4D3E32]">
                      Cargando correspondencia reciente...
                    </p>
                  ) : cartasRecientes.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#B88A36]/75 bg-[#F5E8CE]/70 py-12 px-6 text-center">
                      <div className="mb-3 text-3xl" aria-hidden="true">
                        📬
                      </div>
                      <h3 className="font-serif text-lg font-bold text-[#1F1712]">
                        El buzón está esperando la primera carta
                      </h3>
                      <p className="mt-1 text-sm text-[#4D3E32]">
                        ¡Anímate a inaugurar el correo navideño escribiendo tu carta!
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-3.5 max-h-[540px] overflow-y-auto pr-1">
                      {cartasRecientes.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-xl border border-[#C8A45D]/65 bg-[#FFFBF2]/90 p-4 transition-colors hover:border-[#B88A36]"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                            <div>
                              <span className="font-semibold text-[#1F1712]">
                                {item.nombre}
                              </span>
                              <span className="mx-1.5 text-[#7A5608]">·</span>
                              <span className="text-sm font-medium text-[#123D2B]">
                                {item.ciudad}
                              </span>
                            </div>
                            <time
                              dateTime={item.createdAt}
                              className="text-xs text-[#5C4B3B]"
                            >
                              {formatearFechaHora(item.createdAt)}
                            </time>
                          </div>

                          <p className="text-sm leading-relaxed text-[#241A13] mb-3 line-clamp-3">
                            {item.respuesta}
                          </p>

                          <button
                            type="button"
                            onClick={() => {
                              setPostalActiva(item);
                              setPestanaActiva("postal");
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7B1620] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B1620] rounded"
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
