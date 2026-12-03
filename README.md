# Postulaciones ECR

CRM personal para personas que buscan trabajo: registrá cada postulación, qué CV enviaste, en qué etapa está cada proceso y cuándo hacer seguimiento.

Está hecha con **Expo + React Native**: el mismo código corre como **app de escritorio (web instalable)**, **iOS** y **Android**, lista para publicarse en App Store y Google Play.

## Funcionalidades

| Sección | Qué hace |
|---|---|
| **Inicio** | Métricas (enviadas, procesos activos, tasa de respuesta y de entrevistas), seguimientos pendientes, embudo por estado y rendimiento de cada CV. |
| **Postulaciones** | Lista con búsqueda, filtros por estado y por CV enviado, y orden por actividad, fecha, seguimiento o empresa. |
| **Tablero** | Vista tipo pipeline (Guardada → Postulada → En revisión → Entrevista → Prueba técnica → Oferta / Rechazada). En celular se recorre por etapa. |
| **Detalle** | Cambio de estado con historial automático, fecha del próximo seguimiento, CV enviado, notas y una línea de tiempo con notas, mails, entrevistas y seguimientos. El botón "Escribir seguimiento" arma un mail listo para enviar. |
| **Mis CVs** | Versiones del CV con archivo adjunto (PDF/Word) o link de Drive/Canva, y estadísticas de en qué postulaciones se usó cada una y cuántas avanzaron. |
| **Importar** | **Link de la oferta** (Workday, LinkedIn, Greenhouse, Lever, Indeed, Computrabajo, Bumeran, ZonaJobs o el sitio de la empresa): completa empresa, puesto y fuente. **Mail**: pegás el mail y detecta empresa, puesto y si es una confirmación, entrevista, prueba, oferta o rechazo. Después actualiza una postulación existente o crea una nueva. **CSV**: importa planillas de Excel o Google Sheets. |
| **Ajustes** | Respaldo y restauración (.json), exportación a CSV para Excel, datos de ejemplo y borrado total. |

Los datos se guardan **solo en el dispositivo** (AsyncStorage / localStorage). No hay cuentas ni servidor.

## Integraciones: qué hay y qué falta

- ✅ **Workday / LinkedIn / otros portales por link**: Workday no tiene una API pública para candidatos (cada empresa tiene su propio portal), así que se toman los datos del link de la oferta y de los mails de confirmación.
- ✅ **Mails copiando y pegando**: funciona con Gmail, Outlook o cualquier otro correo.
- 🔜 **Lectura automática de Gmail / Outlook**: necesita un backend con OAuth y pasar la verificación de seguridad de Google y Microsoft para leer correos. El parser (`src/lib/parsers.ts`) ya está preparado para recibir esos mails.

## Desarrollo

```bash
npm install
npm run web        # abre la app en el navegador (modo escritorio)
npm start          # QR para probar en el celular con Expo Go
npm run typecheck
npm run lint
```

### Escritorio

```bash
npm run build:web  # genera /dist (sitio estático, SPA) y lo deja listo para Netlify
```

Podés subir `dist/` a cualquier hosting estático (Netlify, Vercel, Cloudflare Pages, EAS Hosting) y configurar que todas las rutas apunten a `index.html`.

Usá siempre `npm run build:web` y no `npx expo export` directo. El script `scripts/fix-web-build.js` mueve los archivos que Expo deja en `dist/assets/node_modules/` a `dist/assets/vendor/`: Netlify no publica carpetas llamadas `node_modules`, y sin ese paso no cargan las imágenes ni las fuentes. Los íconos son SVG (lucide) y las fuentes están en `assets/fonts`.

**Publicar en Netlify:** creá una cuenta gratis (sin cuenta, Netlify borra el sitio al rato), corré `npm run build:web` y arrastrá la carpeta `dist` a https://app.netlify.com/drop. El archivo `public/_redirects` ya viene incluido, así que recargar páginas como `/tablero` funciona sin "Page not found". Para actualizar el sitio, volvé a generar `dist` y arrastrala en **Deploys**.

Desde Chrome o Edge se puede **instalar como aplicación de escritorio** (ícono "Instalar" en la barra de direcciones), porque incluye un manifiesto web. Si más adelante hace falta un instalador `.exe` / `.dmg`, se puede envolver este mismo build con Electron o Tauri.

### App Store y Google Play

Ya están configurados `app.json` (bundle id `com.ecracademy.postulaciones`) y `eas.json`.

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform all --profile production
npx eas-cli@latest submit --platform ios      # requiere cuenta de Apple Developer
npx eas-cli@latest submit --platform android  # requiere cuenta de Google Play Console
```

Antes de publicar en las tiendas vas a necesitar una política de privacidad y las capturas de pantalla para cada tienda.

## Estructura

```
src/
  app/                 Rutas (Expo Router)
    (main)/            Secciones con barra lateral (escritorio) o barra inferior (celular)
    postulacion/       Detalle y formulario de postulación
    cv/                Formulario de CV
  components/          UI reutilizable (shell, tarjetas, campos)
  constants/           Paleta ECR Academy, estados, fuentes
  lib/                 Parsers de links y mails, CSV, fechas, archivos
  store/               Estado global persistente (zustand)
```
