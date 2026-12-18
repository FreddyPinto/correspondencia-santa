import { Timestamp } from "@google-cloud/firestore";
import { connection, NextResponse } from "next/server";
import { obtenerFirestore } from "@/lib/firestore";

const LIMITE_CARTAS = 20;

export interface CartaPublica {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string;
}

export async function GET() {
  await connection();
  try {
    const db = obtenerFirestore();
    const snapshot = await db
      .collection("cartas")
      .orderBy("createdAt", "desc")
      .limit(LIMITE_CARTAS)
      .select("nombre", "ciudad", "respuesta", "createdAt")
      .get();

    const cartas: CartaPublica[] = snapshot.docs.map((doc) => {
      const data = doc.data() as {
        nombre?: unknown;
        ciudad?: unknown;
        respuesta?: unknown;
        createdAt?: unknown;
      };

      let createdAtIso = "";
      if (data.createdAt instanceof Timestamp) {
        createdAtIso = data.createdAt.toDate().toISOString();
      } else if (data.createdAt instanceof Date) {
        createdAtIso = data.createdAt.toISOString();
      } else if (typeof data.createdAt === "string") {
        createdAtIso = data.createdAt;
      }

      return {
        id: doc.id,
        nombre: typeof data.nombre === "string" ? data.nombre : "",
        ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
        respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
        createdAt: createdAtIso,
      };
    });

    return NextResponse.json({ cartas }, { status: 200 });
  } catch (error) {
    console.error("Error al consultar las cartas recientes en Firestore:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar las cartas recientes en este momento." },
      { status: 500 }
    );
  }
}
