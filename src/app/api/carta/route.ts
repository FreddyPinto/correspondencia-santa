import { connection, NextResponse } from "next/server";
import { generarRespuesta, type RespuestaSanta } from "@/lib/santa";

export interface CartaGuardada {
  id: string;
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: RespuestaSanta;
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

  const respuesta = generarRespuesta({
    nombre: nombreLimpio,
    ciudad: ciudadLimpia,
    carta: cartaLimpia,
  });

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
      carta: nuevaCarta,
      respuesta,
    },
    { status: 201 }
  );
}
