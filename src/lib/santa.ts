export interface CartaInput {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface RespuestaSanta {
  saludo: string;
  cuerpo: string;
  despedida: string;
  firma: string;
  fechaPoloNorte: string;
}

type PlantillaSanta = (input: CartaInput) => Omit<RespuestaSanta, "fechaPoloNorte">;

const PLANTILLAS: PlantillaSanta[] = [
  ({ nombre, ciudad }) => ({
    saludo: `Querido/a ${nombre} de ${ciudad}:`,
    cuerpo:
      `¡Jo, jo, jo! Acabo de recibir tu carta junto a la chimenea del Polo Norte y me ha llenado el corazón de alegría. Muchas gracias por tomarte el tiempo de escribirme desde ${ciudad}. Los elfos del taller ya están envolviendo ilusiones con papel dorado, y Rodolfo practica cada noche con su nariz brillante para guiar nuestro trineo hasta tu hogar.`,
    despedida:
      "Sigue compartiendo tu bondad y tu sonrisa con quienes te rodean. ¡Nos vemos muy pronto bajo el cielo estrellado de Nochebuena!",
    firma: "Con todo mi cariño, Santa Claus",
  }),
  ({ nombre, ciudad }) => ({
    saludo: `¡Hola, ${nombre}! Saludos hasta ${ciudad}:`,
    cuerpo:
      `Gracias de corazón por tu hermosa carta. Cuando llegó al buzón nevado del Polo Norte, los elfos hicieron una pausa con su chocolate caliente para celebrar tu mensaje. Rodolfo ya tiene las riendas listas y el trineo brilla como nunca para volar directo hacia ${ciudad} en la noche más mágica del año.`,
    despedida:
      "Mantén viva la ilusión y recuerda que los mejores regalos siempre nacen del cariño y la generosidad.",
    firma: "Tu amigo del Polo Norte, Santa Claus",
  }),
  ({ nombre, ciudad }) => ({
    saludo: `Estimado/a ${nombre} (en ${ciudad}):`,
    cuerpo:
      `¡Qué emoción leer tu carta! Te agradezco muchísimo por tus palabras y por recordar la magia de la Navidad desde ${ciudad}. Aquí en el taller, los elfos cantan villancicos mientras revisan la lista de deseos, y Rodolfo no deja de dar saltos de entusiasmo pensando en el gran viaje del trineo.`,
    despedida:
      "Te envío un abrazo enorme, tan cálido como un suéter tejido en el Polo Norte. ¡Felices fiestas!",
    firma: "Con afecto navideño, Santa Claus",
  }),
  ({ nombre, ciudad }) => ({
    saludo: `Muy querido/a ${nombre} de ${ciudad}:`,
    cuerpo:
      `Acabo de guardar tu carta en mi libro especial de recuerdos. Gracias por escribirme con tanto cariño desde ${ciudad}. Los elfos han estado trabajando con muchísima dedicación en el taller y me aseguran que el trineo estará en perfectas condiciones, con Rodolfo al frente iluminando el camino entre las nubes.`,
    despedida:
      "Que la paz, la música y la alegría iluminen cada rincón de tu casa esta Navidad.",
    firma: "Siempre tuyo, Santa Claus",
  }),
  ({ nombre, ciudad }) => ({
    saludo: `¡Jo, jo, jo! Para ${nombre}, hasta ${ciudad}:`,
    cuerpo:
      `Muchas gracias por enviarme tu carta al Polo Norte. Me dio muchísimo gusto saber de ti y de cómo se vive el espíritu navideño en ${ciudad}. Mientras te escribo esta postal, los elfos cargan los últimos paquetes y Rodolfo alista sus cascabeles para que el trineo despegue puntual.`,
    despedida:
      "Nunca dejes de soñar en grande ni de cuidar a los que quieres. ¡Feliz Navidad!",
    firma: "Con magia y gratitud, Santa Claus",
  }),
];

/**
 * Selecciona un índice determinista-variado en función del contenido de la carta
 * para dar variedad entre envíos distintos sin requerir aún un modelo de IA.
 */
function seleccionarIndicePlantilla({ nombre, ciudad, carta }: CartaInput): number {
  const semilla = `${nombre.trim()}|${ciudad.trim()}|${carta.trim()}`;
  let hash = 0;
  for (let i = 0; i < semilla.length; i++) {
    hash = (hash * 31 + semilla.charCodeAt(i)) >>> 0;
  }
  return hash % PLANTILLAS.length;
}

/**
 * Genera una respuesta cálida y festiva de Santa Claus.
 * Diseñada con una interfaz simple para poder reemplazarse fácilmente
 * por una llamada a un modelo de IA en el futuro.
 */
export function generarRespuesta(input: CartaInput): RespuestaSanta {
  const nombreLimpio = input.nombre.trim();
  const ciudadLimpia = input.ciudad.trim();
  const cartaLimpia = input.carta.trim();

  const indice = seleccionarIndicePlantilla({
    nombre: nombreLimpio,
    ciudad: ciudadLimpia,
    carta: cartaLimpia,
  });

  const plantilla = PLANTILLAS[indice];
  const contenido = plantilla({
    nombre: nombreLimpio,
    ciudad: ciudadLimpia,
    carta: cartaLimpia,
  });

  const fechaPoloNorte = new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return {
    ...contenido,
    fechaPoloNorte: `Polo Norte, ${fechaPoloNorte}`,
  };
}
