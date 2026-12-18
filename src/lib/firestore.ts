import { Firestore } from "@google-cloud/firestore";

const globalParaFirestore = globalThis as typeof globalThis & {
  __firestoreSanta?: Firestore;
};

export function obtenerFirestore(): Firestore {
  if (!globalParaFirestore.__firestoreSanta) {
    globalParaFirestore.__firestoreSanta = new Firestore(
      process.env.GOOGLE_CLOUD_PROJECT
        ? { projectId: process.env.GOOGLE_CLOUD_PROJECT }
        : undefined
    );
  }
  return globalParaFirestore.__firestoreSanta;
}
