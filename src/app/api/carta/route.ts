import { GoogleGenAI } from "@google/genai";
import { connection, NextResponse } from "next/server";

const MODEL = "gemini-3.8-flash";

const project = process.env.GOOGLE_CLOUD_PROJECT;
if (!project) {
  throw new Error("Falta la variable de entorno GOOGLE_CLOUD_PROJECT.");
}

const ai = new GoogleGenAI({
  vertexai: true,
  project,
  location: "global",
});

export interface CartaGuardada {
  id: string;
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
  creadaEn: string;
}

const MAX_CARACTERES_CARTA = 500;
const MAX_CARTAS_EN_MEMORIA = 50;

const globalParaCartas = globalThis as typeof globalThis & {
  __cartasSanta?: CartaGuardada[];
};

function obtenerAlmacenCartas(): CartaGuardada[] {
  if (!globalParaCartas.__cartasSanta) {
    globalParaCartas.__cartasSanta = [];
  }
  return globalParaCartas.__cartasSanta;
}

export async function GET() {
  await connection();
  const cartas = obtenerAlmacenCartas();
  return NextResponse.json({ cartas }, { status: 200 });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud debe ser un JSON válido." },
      { status: 400 }
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { error: "Formato de solicitud inválido." },
      { status: 400 }
    );
  }

  const { nombre, ciudad, carta } = body as Record<string, unknown>;

  if (
    typeof nombre !== "string" ||
    typeof ciudad !== "string" ||
    typeof carta !== "string"
  ) {
    return NextResponse.json(
      { error: "Los campos nombre, ciudad y carta deben ser texto." },
      { status: 400 }
    );
  }

  const nombreLimpio = nombre.trim();
  const ciudadLimpia = ciudad.trim();
  const cartaLimpia = carta.trim();

  if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
    return NextResponse.json(
      {
        error:
          "Por favor completa los tres campos: Tu nombre, Tu ciudad y Tu carta para Santa.",
      },
      { status: 400 }
    );
  }

  if (cartaLimpia.length > MAX_CARACTERES_CARTA) {
    return NextResponse.json(
      {
        error: `La carta no puede superar los ${MAX_CARACTERES_CARTA} caracteres.`,
      },
      { status: 400 }
    );
  }

  let respuesta: string | undefined;
  try {
    const prompt = `Eres Santa Claus respondiendo desde tu taller en el Polo Norte.
Has recibido una carta de ${nombreLimpio}, quien te escribe desde ${ciudadLimpia}.

Carta recibida:
"${cartaLimpia}"

Escribe una respuesta cálida, mágica, entrañable y festiva en español, dirigida personalmente a ${nombreLimpio} mencionando su ciudad (${ciudadLimpia}) y haciendo referencia a lo que escribió en su carta. Incluye un saludo inicial, el cuerpo de la respuesta, una despedida navideña y tu firma como Santa Claus desde el Polo Norte. No uses formato Markdown.`;

    const result = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
    });

    respuesta = result.text?.trim();
  } catch (error) {
    console.error("Error al generar la respuesta de Santa con Vertex AI:", error);
    return NextResponse.json(
      {
        error:
          "No se pudo conectar con el taller de Santa en este momento. Inténtalo de nuevo.",
      },
      { status: 500 }
    );
  }

  if (!respuesta) {
    return NextResponse.json(
      {
        error:
          "Santa no pudo redactar su respuesta en este momento. Inténtalo de nuevo.",
      },
      { status: 502 }
    );
  }

  const nuevaCarta: CartaGuardada = {
    id: crypto.randomUUID(),
    nombre: nombreLimpio,
    ciudad: ciudadLimpia,
    carta: cartaLimpia,
    respuesta,
    creadaEn: new Date().toISOString(),
  };

  const almacen = obtenerAlmacenCartas();
  almacen.unshift(nuevaCarta);
  if (almacen.length > MAX_CARTAS_EN_MEMORIA) {
    almacen.length = MAX_CARTAS_EN_MEMORIA;
  }

  return NextResponse.json(
    {
      respuesta,
      carta: nuevaCarta,
    },
    { status: 201 }
  );
}
