# SPEC — La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web interactiva con temática navideña que permite a cualquier persona escribir una carta a Santa Claus desde su ciudad, recibir de inmediato una respuesta personalizada en formato de postal del Polo Norte y explorar las cartas enviadas recientemente en un buzón compartido.

El proyecto está pensado como una base limpia, responsiva y lista para producción en **Google Cloud Run**, con respuestas generadas en tiempo real mediante **Vertex AI (Gemini)** y almacenamiento persistente en **Cloud Firestore**.

---

## 2. Stack técnico

- **Framework:** Next.js `16.5.1` (App Router, Turbopack, `output: "standalone"`)
- **Lenguaje:** TypeScript `^5`
- **UI / Estilos:** React `19.3.1` y Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`)
- **Tipografías:** `Plus Jakarta Sans`, `Fraunces` y `Caveat` vía `next/font/google`
- **Backend:** Route Handlers de Next.js (`src/app/api/carta/route.ts` y `src/app/api/cartas/route.ts`)
- **Base de datos:** Cloud Firestore (`@google-cloud/firestore` `^9.4.1`) con Application Default Credentials (ADC), colección `cartas`
- **IA / LLM:** `@google/genai` (`^3.11.0`) con **Vertex AI** (`vertexai: true`, proyecto configurado por `GOOGLE_CLOUD_PROJECT`, ubicación `global`, modelo `gemini-3.8-flash`)
- **Contenedor / Despliegue:** Docker multi-etapa (`node:20-alpine`) configurado para Google Cloud Run (`0.0.0.0:8080`)

---

## 3. Funcionalidades

### Formulario de envío
- Ubicado en el panel izquierdo de la interfaz principal (`src/app/page.tsx`).
- Incluye tres campos obligatorios: **Tu nombre**, **Tu ciudad** y **Tu carta para Santa**.
- Contador de caracteres en tiempo real con un límite máximo de **500 caracteres**.
- **Chips de sugerencias rápidas** que permiten insertar o complementar el texto de la carta con un clic.
- Validación tanto en cliente como en servidor, con mensajes de error claros y accesibles.
- Botón **"Enviar carta al Polo Norte"** que cambia a *"Enviando al Polo Norte..."* mientras el panel de la postal muestra el estado de carga *"Los elfos están entregando tu carta..."*.

### Postal de Santa
- Pestaña **"Postal de Santa"** en el buzón postal navideño (panel derecho).
- Muestra el campo `respuesta` generado por Santa Claus (renderizado con tipografía manuscrita y saltos de línea conservados) en formato de postal aérea navideña: borde perforado de papel antiguo (`borde-postal`), sello postal perforado del Polo Norte (`sello-estampilla`), matasellos, fecha formateada del Polo Norte y cita de la carta enviada.
- Si aún no se ha enviado ninguna carta, presenta un estado vacío que invita a usar el formulario.

### Cartas recientes
- Pestaña **"Cartas recientes"** con indicador de cantidad de cartas registradas.
- Consulta `GET /api/cartas` al cargar la página y al abrir la pestaña, y se actualiza inmediatamente al enviar una nueva carta.
- Lista las 20 cartas más recientes ordenadas por `createdAt` descendente (`id`, `nombre`, `ciudad`, `respuesta` y `createdAt`) con un botón **"Ver postal de Santa"** para abrir cualquiera de ellas en la vista de postal.

---

## 4. Estructura de archivos

```text
correspondencia-santa/
├── Dockerfile                  # Build multi-etapa para Cloud Run (0.0.0.0:8080)
├── .dockerignore               # Exclusiones para el contexto de Docker
├── .gcloudignore               # Exclusiones para despliegues con gcloud
├── .gitignore                  # Exclusiones estándar de Next.js y .env*
├── next.config.ts              # Configuración de Next.js (output: "standalone")
├── tsconfig.json               # Configuración TypeScript (alias @/* -> ./src/*)
├── package.json                # Dependencias y scripts (dev, build, start, lint)
├── public/                     # Recursos estáticos públicos
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── carta/
    │   │   │   └── route.ts    # Endpoint POST /api/carta (Vertex AI + guardado en Firestore)
    │   │   └── cartas/
    │   │       └── route.ts    # Endpoint GET /api/cartas (últimas 20 cartas en Firestore)
    │   ├── globals.css         # Variables de color, fondo y estilos de postal/estampilla
    │   ├── layout.tsx          # Layout raíz (lang="es", fuentes, NieveFondo y metadata)
    │   └── page.tsx            # Interfaz principal en dos paneles
    ├── components/
    │   └── NieveFondo.tsx      # Animación sutil de nieve en el fondo
    └── lib/
        ├── firestore.ts        # Cliente singleton de Firestore con ADC (solo servidor)
        └── santa.ts            # Plantillas iniciales (legado; actualmente sin uso en runtime)
```

---

## 5. Cómo correr en local

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar proyecto de Google Cloud y credenciales (ADC):**
   El endpoint `POST /api/carta` utiliza `@google/genai` con `vertexai: true` (ubicación `global`) y el proyecto configurado mediante la variable de entorno `GOOGLE_CLOUD_PROJECT`. Crea un archivo `.env.local` con tu proyecto y asegúrate de tener Application Default Credentials activas en local:
   ```env
   GOOGLE_CLOUD_PROJECT=tu-project-id
   ```
   ```bash
   gcloud auth application-default login
   ```

3. **Iniciar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

4. **Verificar lint, tipos y build de producción (opcional):**
   ```bash
   npm run lint
   npx tsc --noEmit
   npm run build
   ```

5. **Probar el servidor standalone en local (simulando Cloud Run):**
   ```bash
   PORT=8080 HOSTNAME=0.0.0.0 node .next/standalone/server.js
   ```

---

## 6. Cómo desplegar en Cloud Run

El proyecto incluye `output: "standalone"` en `next.config.ts`, `Dockerfile`, `.dockerignore` y `.gcloudignore`, por lo que puede desplegarse directamente desde el código fuente con Google Cloud CLI:

```bash
gcloud run deploy correspondencia-santa \
  --source . \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars GOOGLE_CLOUD_PROJECT=tu-project-id
```

Si prefieres construir y probar la imagen Docker localmente antes de subirla:

```bash
docker build -t correspondencia-santa .
docker run -p 8080:8080 -e GOOGLE_CLOUD_PROJECT=tu-project-id correspondencia-santa
```

---

## 7. Decisiones tomadas

- **Respuestas generadas con Gemini en Vertex AI:** El endpoint `POST /api/carta` (`src/app/api/carta/route.ts`) inicializa de forma perezosa el SDK `@google/genai` (`obtenerClienteGenAI()`) configurado con `vertexai: true`, `project: process.env.GOOGLE_CLOUD_PROJECT`, `location: "global"` y la constante `MODEL = "gemini-3.8-flash"`. Recibe `{ nombre, ciudad, carta }` y devuelve `{ respuesta, carta }`, donde `respuesta` es el texto personalizado generado por Santa Claus en español.
- **Persistencia en Cloud Firestore con ADC:** `POST /api/carta` guarda cada carta en la colección `cartas` (`nombre`, `ciudad`, `carta`, `respuesta` y `createdAt` con `FieldValue.serverTimestamp()`) mediante `@google-cloud/firestore` solo en el servidor. Si falla la escritura en Firestore, el error se registra en logs (`console.error`) y la respuesta de Santa se devuelve igualmente al usuario.
- **Listado de cartas recientes en `GET /api/cartas`:** Consulta las 20 cartas más recientes ordenadas por `createdAt` descendente proyectando únicamente `id`, `nombre`, `ciudad`, `respuesta` y `createdAt`, con ejecución dinámica en cada solicitud.
- **Salida `standalone` en puerto `8080`:** Reduce el tamaño de la imagen Docker final y cumple con el puerto y host (`0.0.0.0`) esperados por Google Cloud Run.

---

## 8. Pendientes

- **Limpieza y mejoras opcionales futuras:** Retirar `src/lib/santa.ts` si ya no se necesita como respaldo de plantillas, agregar paginación o filtros en "Cartas recientes", envío de la postal por correo electrónico o descarga como imagen/PDF, y protección contra spam (rate limiting o Turnstile/reCAPTCHA).
