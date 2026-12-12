# SPEC — La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web interactiva con temática navideña que permite a cualquier persona escribir una carta a Santa Claus desde su ciudad, recibir de inmediato una respuesta personalizada en formato de postal del Polo Norte y explorar las cartas enviadas recientemente en un buzón compartido.

El proyecto está pensado como una base limpia, responsiva y lista para producción en **Google Cloud Run**, preparada para evolucionar hacia respuestas generadas por inteligencia artificial y almacenamiento persistente.

---

## 2. Stack técnico

- **Framework:** Next.js `16.5.1` (App Router, Turbopack, `output: "standalone"`)
- **Lenguaje:** TypeScript `^5`
- **UI / Estilos:** React `19.3.1` y Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`)
- **Tipografías:** `Plus Jakarta Sans` y `Fraunces` vía `next/font/google`
- **Backend:** Route Handlers de Next.js (`src/app/api/carta/route.ts`)
- **Contenedor / Despliegue:** Docker multi-etapa (`node:20-alpine`) configurado para Google Cloud Run (`0.0.0.0:8080`)

---

## 3. Funcionalidades

### Formulario de envío
- Ubicado en el panel izquierdo de la interfaz principal (`src/app/page.tsx`).
- Incluye tres campos obligatorios: **Tu nombre**, **Tu ciudad** y **Tu carta para Santa**.
- Contador de caracteres en tiempo real con un límite máximo de **500 caracteres**.
- **Chips de sugerencias rápidas** que permiten insertar o complementar el texto de la carta con un clic.
- Validación tanto en cliente como en servidor, con mensajes de error claros y accesibles.
- Botón **"Enviar carta al Polo Norte"** que muestra el estado de carga *"Los elfos están entregando tu carta..."* mientras se procesa el envío.

### Postal de Santa
- Pestaña **"Postal de Santa"** en el buzón postal navideño (panel derecho).
- Muestra la respuesta de Santa en formato de postal aérea navideña (borde tricolor, sello postal del Polo Norte, fecha, saludo personalizado, cuerpo, despedida, firma y cita de la carta enviada).
- Si aún no se ha enviado ninguna carta, presenta un estado vacío que invita a usar el formulario.

### Cartas recientes
- Pestaña **"Cartas recientes"** con indicador de cantidad de cartas registradas.
- Consulta `GET /api/carta` al cargar la página y se actualiza inmediatamente al enviar una nueva carta.
- Lista las cartas más recientes (nombre, ciudad, fecha/hora y contenido) con un botón **"Ver postal de Santa"** para abrir cualquiera de ellas en la vista de postal.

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
    │   │   └── carta/
    │   │       └── route.ts    # Endpoints GET y POST /api/carta
    │   ├── globals.css         # Variables de color, fondo y estilo .borde-postal
    │   ├── layout.tsx          # Layout raíz (lang="es", fuentes y metadata)
    │   └── page.tsx            # Interfaz principal en dos paneles
    └── lib/
        └── santa.ts            # Lógica generarRespuesta({ nombre, ciudad, carta })
```

---

## 5. Cómo correr en local

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Iniciar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

3. **Verificar lint, tipos y build de producción (opcional):**
   ```bash
   npm run lint
   npx tsc --noEmit
   npm run build
   ```

4. **Probar el servidor standalone en local (simulando Cloud Run):**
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
  --port 8080
```

Si prefieres construir y probar la imagen Docker localmente antes de subirla:

```bash
docker build -t correspondencia-santa .
docker run -p 8080:8080 correspondencia-santa
```

---

## 7. Decisiones tomadas

- **Respuestas prediseñadas sin IA por ahora:** La función `generarRespuesta({ nombre, ciudad, carta })` en `src/lib/santa.ts` selecciona entre 5 plantillas cálidas en español (que mencionan a los elfos, a Rodolfo o al trineo, y agradecen la carta usando el nombre y la ciudad). Esto evita dependencias de API keys o costos externos en la primera versión y mantiene un contrato limpio para sustituirla después.
- **Almacenamiento en memoria del servidor:** Las cartas se guardan en un arreglo sobre `globalThis` en `src/app/api/carta/route.ts` (acotado a las últimas 50 entradas). Es ideal para demostraciones y desarrollo rápido sin base de datos, asumiendo que los datos se reinician si el contenedor se escala a cero o se redespliega.
- **Ejecución dinámica explícita en `GET /api/carta`:** Al estar `cacheComponents: true` habilitado en Next.js 16, el handler `GET` invoca `await connection()` de `next/server` para garantizar que la lista en memoria se lea en cada solicitud y no quede prerenderizada en build time.
- **Salida `standalone` en puerto `8080`:** Reduce el tamaño de la imagen Docker final y cumple con el puerto y host (`0.0.0.0`) esperados por Google Cloud Run.

---

## 8. Pendientes

- **Conectar un modelo de IA para que Santa responda:** Reemplazar la lógica de plantillas en `src/lib/santa.ts` por una llamada asíncrona a un LLM (por ejemplo, Gemini vía Vertex AI o Google GenAI SDK) que genere respuestas personalizadas según el contenido de cada carta, manteniendo moderación y tono familiar.
- **Guardar las cartas de forma permanente:** Sustituir el almacén en memoria en `src/app/api/carta/route.ts` por una base de datos persistente (como Cloud Firestore, Cloud SQL/PostgreSQL o Supabase) para conservar las cartas entre reinicios y múltiples instancias en Cloud Run.
- **Mejoras opcionales futuras:** Paginación o filtros en "Cartas recientes", envío de la postal por correo electrónico o descarga como imagen/PDF, y protección contra spam (rate limiting o Turnstile/reCAPTCHA).
