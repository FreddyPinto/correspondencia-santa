# La Correspondencia de Santa 🎅✉️

Aplicación web interactiva con temática navideña en la que cualquier persona puede escribir una carta a Santa Claus desde su ciudad, recibir una respuesta personalizada en formato de postal del Polo Norte generada con **Gemini en Vertex AI** y explorar las cartas recientes en un buzón compartido respaldado por **Cloud Firestore**.

Este proyecto fue desarrollado durante el evento colaborativo entre **Google** y **Código Facilito**: [**12 días de Gemini**](https://codigofacilito.com/gemini).

---

## 🌐 URL en producción

- **Producción (Google Cloud Run):** https://correspondencia-santa-804971886758.us-central1.run.app

---

## ✨ Funcionalidades

- **Formulario de envío (`src/app/page.tsx`):**
  - Campos obligatorios: **Tu nombre**, **Tu ciudad** y **Tu carta para Santa** (máximo 500 caracteres con contador en tiempo real; nombre y ciudad con `maxLength={80}` en cliente).
  - Chips de **sugerencias rápidas** para iniciar o complementar la carta con un clic.
  - Validación en cliente y servidor con mensajes de error accesibles (`role="alert"`).
  - Estados de carga mientras se genera y entrega la respuesta (*"Enviando al Polo Norte..."* / *"Los elfos están entregando tu carta..."*).
- **Postal de Santa:**
  - Muestra la respuesta personalizada generada por Gemini con tipografía manuscrita (`Caveat`), saltos de línea conservados, fecha del Polo Norte, matasellos, sello postal perforado y borde estilo papel antiguo.
  - Al enviar una carta nueva, también incluye la cita del mensaje original enviado.
- **Cartas recientes:**
  - Lista las **20 cartas más recientes** obtenidas desde `GET /api/cartas`, ordenadas por `createdAt` descendente.
  - Permite abrir cualquiera en la pestaña **Postal de Santa** mediante el botón **"Ver postal de Santa"**.
  - Se carga al iniciar la página, al abrir la pestaña y se actualiza inmediatamente tras enviar una carta.
- **Ambiente navideño:**
  - Paleta de papel antiguo y componentes de postal en `src/app/globals.css`.
  - Animación ligera de nieve en el fondo (`src/components/NieveFondo.tsx`) con transformaciones CSS en GPU, menos copos en móvil y desactivada con `prefers-reduced-motion: reduce`.

---

## 🛠️ Stack técnico

- **Framework:** Next.js `16.5.1` (App Router, Turbopack, `output: "standalone"`, `cacheComponents: true`, `partialPrefetching: true`)
- **UI y estilos:** React `19.3.1`, TypeScript `^5`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`)
- **Tipografías:** `Plus Jakarta Sans`, `Fraunces` y `Caveat` vía `next/font/google`
- **IA generativa:** `@google/genai` `^3.11.0` usando **Vertex AI** (`vertexai: true`, `location: "global"`, modelo `gemini-3.8-flash`)
- **Servicio de datos:** Cloud Firestore (`@google-cloud/firestore` `^9.4.1`) en modo **Native**, colección `cartas`
- **Despliegue:** Contenedor Docker multi-etapa (`node:20-alpine`, `0.0.0.0:8080`) en **Google Cloud Run** (`us-central1`)

---

## 🗄️ Servicio de datos

- **Base de datos:** **Cloud Firestore (modo Native)**
- **Colección:** `cartas`
- **Acceso:** Exclusivamente desde el servidor mediante un cliente singleton en `src/lib/firestore.ts` con Application Default Credentials (ADC) y `projectId` opcional tomado de `GOOGLE_CLOUD_PROJECT`.

### Esquema de documento en `cartas`

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `nombre` | `string` | Nombre de quien escribe la carta |
| `ciudad` | `string` | Ciudad desde la que escribe |
| `carta` | `string` | Texto original enviado (máximo 500 caracteres) |
| `respuesta` | `string` | Respuesta generada por Santa Claus con Gemini |
| `createdAt` | `Timestamp` | Marca de tiempo asignada con `FieldValue.serverTimestamp()` |

> **Nota:** `GET /api/cartas` proyecta únicamente `nombre`, `ciudad`, `respuesta` y `createdAt` (junto con el `id` del documento), omitiendo `carta` en el listado público. En `POST /api/carta`, si falla la escritura en Firestore, el error se registra con `console.error` y la respuesta de Santa se devuelve igualmente con un `id` temporal generado con `crypto.randomUUID()`.

---

## 🧠 System Prompt (`SANTA_SYSTEM_PROMPT`)

El código actual **no define una constante llamada `SANTA_SYSTEM_PROMPT`** ni utiliza el parámetro separado `systemInstruction`. En su lugar, la instrucción de sistema y los datos de la carta se construyen juntos en el *template literal* `prompt` dentro de `src/app/api/carta/route.ts` (líneas 92–98) y se envían directamente en `contents` a `ai.models.generateContent({ model: MODEL, contents: prompt })`.

Este es el **texto exacto** que utiliza la aplicación:

```text
Eres Santa Claus respondiendo desde tu taller en el Polo Norte.
Has recibido una carta de ${nombreLimpio}, quien te escribe desde ${ciudadLimpia}.

Carta recibida:
"${cartaLimpia}"

Escribe una respuesta cálida, mágica, entrañable y festiva en español, dirigida personalmente a ${nombreLimpio} mencionando su ciudad (${ciudadLimpia}) y haciendo referencia a lo que escribió en su carta. Incluye un saludo inicial, el cuerpo de la respuesta, una despedida navideña y tu firma como Santa Claus desde el Polo Norte. No uses formato Markdown.
```

---

## 🔌 Endpoints de la API

### `POST /api/carta`

Valida la entrada, genera la respuesta de Santa con Vertex AI (`gemini-3.8-flash`) e intenta guardar el documento en la colección `cartas` de Firestore.

- **Body (JSON):**
  ```json
  {
    "nombre": "Sofía Martínez",
    "ciudad": "Monterrey",
    "carta": "Querido Santa, este año me esforcé mucho..."
  }
  ```
- **Respuesta `201 Created`:**
  ```json
  {
    "respuesta": "Querida Sofía...",
    "carta": {
      "id": "...",
      "nombre": "Sofía Martínez",
      "ciudad": "Monterrey",
      "carta": "Querido Santa, este año me esforcé mucho...",
      "respuesta": "Querida Sofía...",
      "createdAt": "2026-12-18T19:00:00.000Z"
    }
  }
  ```
- **Errores:** `400` (JSON inválido, tipos incorrectos, campos vacíos o más de 500 caracteres), `500` (error de conexión o configuración con Vertex AI / `GOOGLE_CLOUD_PROJECT`) y `502` (respuesta vacía del modelo).

### `GET /api/cartas`

Consulta de forma dinámica (`await connection()`) las 20 cartas más recientes en `cartas`, ordenadas por `createdAt` descendente.

- **Respuesta `200 OK`:**
  ```json
  {
    "cartas": [
      {
        "id": "...",
        "nombre": "Sofía Martínez",
        "ciudad": "Monterrey",
        "respuesta": "Querida Sofía...",
        "createdAt": "2026-12-18T19:00:00.000Z"
      }
    ]
  }
  ```
- **Errores:** `500` si falla la consulta a Firestore.

---

## 📁 Estructura del proyecto

```text
correspondencia-santa/
├── Dockerfile                # Build multi-etapa para Cloud Run (node:20-alpine, puerto 8080)
├── .dockerignore             # Exclusiones del contexto Docker
├── .gcloudignore             # Exclusiones para despliegues con gcloud
├── next.config.ts            # Configuración de Next.js (output: "standalone", Turbopack)
├── package.json              # Dependencias y scripts
├── SPEC.md                   # Especificación técnica inicial del proyecto
├── public/                   # Recursos estáticos
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── carta/
    │   │   │   └── route.ts  # POST /api/carta (Vertex AI Gemini + escritura en Firestore)
    │   │   └── cartas/
    │   │       └── route.ts  # GET /api/cartas (últimas 20 cartas de Firestore)
    │   ├── globals.css       # Tema de papel antiguo, bordes perforados y animación de nieve
    │   ├── layout.tsx        # Layout raíz (lang="es", fuentes Google y NieveFondo)
    │   └── page.tsx          # Interfaz principal en dos paneles
    ├── components/
    │   └── NieveFondo.tsx    # Fondo animado de copos de nieve en CSS
    └── lib/
        ├── firestore.ts      # Cliente singleton de Cloud Firestore con ADC
        └── santa.ts          # Plantillas locales iniciales (legado; sin uso en runtime)
```

---

## 🚀 Desarrollo local

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno y credenciales

Crea un archivo `.env.local` con tu ID de proyecto de Google Cloud:

```env
GOOGLE_CLOUD_PROJECT=tu-project-id
```

Inicia sesión con Application Default Credentials (ADC) para acceder a Vertex AI y Cloud Firestore desde local:

```bash
gcloud auth application-default login
```

### 3. Ejecutar el servidor de desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en el navegador.

### 4. Comandos útiles

```bash
npm run lint         # Ejecutar ESLint
npx tsc --noEmit     # Verificar tipos con TypeScript
npm run build        # Compilar para producción (salida standalone)
npm run start        # Iniciar el servidor de Next.js
```

Para probar localmente la salida `standalone` (igual que en Cloud Run):

```bash
PORT=8080 HOSTNAME=0.0.0.0 node .next/standalone/server.js
```

---

## ☁️ Despliegue en Google Cloud Run

Con la configuración de `Dockerfile` y `output: "standalone"` en `next.config.ts`, puedes desplegar directamente desde el código fuente con `gcloud`:

```bash
gcloud run deploy correspondencia-santa \
  --source . \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars GOOGLE_CLOUD_PROJECT=tu-project-id
```

Asegúrate de que la cuenta de servicio de Cloud Run tenga permisos para invocar **Vertex AI** y leer/escribir en **Cloud Firestore**.

Si prefieres construir y probar la imagen Docker localmente:

```bash
docker build -t correspondencia-santa .
docker run -p 8080:8080 -e GOOGLE_CLOUD_PROJECT=tu-project-id correspondencia-santa
```

---

## 🙌 Créditos

Proyecto creado en el marco de [**12 días de Gemini**](https://codigofacilito.com/gemini), evento colaborativo entre **Google** y **Código Facilito**.
