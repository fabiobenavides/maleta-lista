# Maleta Lista

[English](#english) · [Español](#español)

## English

**Live app:** [Open Maleta Lista in English](https://fabiobenavides.github.io/maleta-lista/?lang=en) · [Español](https://fabiobenavides.github.io/maleta-lista/)

Maleta Lista creates a travel checklist for each traveler and leg of the trip. Use it for domestic or international trips, including multi-country itineraries that combine flights, cars, buses, trains, ferries, or cruises. No account, backend, or AI required.

### Export or import one trip (JSON)

The gear next to the language selector groups trip editing, transfer and full backup actions. Select a trip for trip-specific actions; import and full backup remain available even before creating a trip.

Open a trip and choose **Settings (⚙) → Export this trip (JSON) → Export JSON**. The file contains only that trip, including its travelers, itinerary, saved forecasts, custom tasks, checklist mode, completed and hidden tasks. Your other trips, saved template library and language preference are excluded. In the receiving app choose **Settings (⚙) → Import trip**, select the JSON, review the summary, and choose **Import as copy**. A numbered name is suggested if a trip with the same name already exists; you may rename it before importing. The copy uses independent IDs and never replaces existing trips, templates or language. Use the full backup separately for complete restoration. The web downloads the file; Android can share it through compatible apps. Individual trip files are unencrypted, limited to 5 MB and incompatible with the full-restore import.

### Export a checklist as text

Select a trip and open **Settings (⚙) → Export checklist as text**. Choose the current view (including traveler, leg and pending-only filters) or the full checklist excluding hidden tasks. Preview plain text with the trip name, category headings, traveler/destination labels and markers `[x]` for completed or `[ ]` for pending tasks. Copy and paste it into SMS, WhatsApp, email or any other app; the Android APK also offers the system share sheet. Review names and task details before sharing. No internet is required to generate or copy text, and nothing is sent automatically. For preserving and restoring data, use JSON backup instead.

### Backup and restore

Use **Settings (⚙) → Export all (JSON)** to export all trips, travelers, legs, checklist completion and hidden tasks, saved forecasts, custom templates and language as a versioned JSON file. Web downloads the file; Android opens the system share sheet (including compatible file managers). To restore, choose **Settings (⚙) → Import full backup**, select your JSON file and explicitly confirm replacement of all existing data. Export current data first. Invalid, incompatible or oversized files (maximum 5 MB) are rejected. The unencrypted file contains personal information; share it only with trusted people. No server or AI is involved. A backup can be used across browsers, devices and the APK. The APK's share sheet/file picker are provided by Android; their destinations may need internet, but exporting/restoring local files does not.

### How to use it

1. **Create a trip.** Choose domestic or international. You can save multiple trips and switch between them.
2. **Add legs.** Enter the city, country, dates, transport, and activity. Choose the season or let the app estimate it from the hemisphere and date for destinations outside the tropics.
3. **Add travelers.** Use a name or nickname. Age and optional preferences tailor the checklist, for example for children or travelers who need mobility assistance.
4. **Review your checklist.** Check off tasks, add your own, and filter by traveler, leg, or outstanding tasks. You can also hide and restore suggestions.
5. **Check the weather.** On each leg, select **Find location for forecast** to choose the correct city, then **Check forecast**. Open-Meteo forecasts cover up to 16 days. If the trip is further away, check again closer to departure.
6. **Switch languages.** Use **Español / English** to change the interface, suggestions, and source labels without losing progress. Names and tasks you entered stay as written. You can also share a link with `?lang=en`.

Select **Load example** to try a flight to Panama and a ferry to Taboga Island.

### Trip templates

Open **Templates** to choose a starter list for a beach, hiking, or city trip, duplicate and adapt it, or create your own. **Create trip** from a template starts with only its tasks. **Add to current trip** keeps your existing tasks and adds the missing ones. Use **Edit trip** to enable automatic suggestions when you need them.

In the checklist, **Save this view as a template** copies the tasks visible with the current filters without their completion status. Custom templates are saved in the browser. Editing or deleting a template does not change trips that already used it. Copied text stays in the language in which you saved it.

### Install as an Android web application

Open Maleta Lista in Chrome and choose **⋮ → Install and create shortcut → Install** (the menu may vary). The manifest provides a custom icon and standalone display; no APK is needed. If only a shortcut is offered, that also works. Installation does not guarantee offline support. [Chrome help](https://support.google.com/chrome/answer/15085120?co=GENIE.Platform%3DAndroid&hl=en)

### Android APK (offline use)

In addition to GitHub Pages, you can build an Android app using Capacitor 8. Its HTML, CSS, JavaScript and icons are packaged inside the APK: trips, travelers, legs, templates and checklists work offline from the first launch. City lookup, forecast updates and external sources still need internet. Saved forecasts show their retrieval time and cannot update offline. The APK keeps its own storage separate from Chrome/GitHub Pages; existing trips do not transfer automatically.

#### Permanently signed APK and in-place updates (recommended for distribution)

Generate and safeguard your own Maleta Lista key once, configure the `android-release` environment in GitHub, then run **Android release APK** from `main`. Only the signed release artifact is intended for ongoing installation and updates. Follow the [bilingual setup, signing and one-time migration guide](docs/android-release-signing.md#english). Existing debug APKs signed with a different key require an external verified JSON backup and a one-time reinstall. Future releases keep the same app ID and certificate and increase the version code.

#### Option 1: build a debug APK using GitHub Actions

You do not need Android Studio or the SDK installed on your computer for this option.

1. Sign in to GitHub and open [Actions](https://github.com/fabiobenavides/maleta-lista/actions) in the repository.
2. Select the **Android APK** workflow.
3. Once the workflow is on the default branch, choose **Run workflow → main → Run workflow**. It also runs automatically on every push/merge to `main` and on pull requests targeting `main`.
4. Open the run for the desired branch and commit, wait for it to succeed, then download **maleta-lista-android-debug** under **Summary → Artifacts**.
5. Extract the ZIP: it contains `app-debug.apk`. Artifacts are retained for 14 days. While the change is only in a pull request, you can download the artifact from its successful run instead of dispatching the workflow from `main`.

#### Option 2: build a debug APK on Windows

Internet is required to download build dependencies. Install Node.js 24, JDK 21 and Android Studio with Android SDK API 36 and Build Tools 36.0.0, following the Capacitor 8 requirements ([requirements](https://capacitorjs.com/docs/v8/getting-started/environment-setup)). Set `JAVA_HOME` and `ANDROID_HOME`; accept SDK licenses and install the platform specified in `android-build/android/variables.gradle` after preparing the project.

After pulling the repository changes (`git pull` on `main` after merging, or check out the PR branch to test beforehand), run in PowerShell from the root:

```powershell
cd android-build
npm ci
npm run android:prepare
# Install compileSdkVersion from variables.gradle if needed.
npm run android:build
```

Find the APK at `android-build/android/app/build/outputs/apk/debug/app-debug.apk`. Preparation generates the Android project locally if missing without changing web assets.

#### Install, test and update

Copy only the APK built by your repository or your own local build to the phone, open it from the file manager and allow installation from that source if Android prompts. Google Play installation is not required.

**Testing and updates:** the Android APK workflow and local default build generate debug-signed test APKs only. These are not intended for distribution or updating the permanently signed release. Keep `dev.fabesa.maletalista` unchanged. A different debug certificate cannot update an existing installation. Do not uninstall without a verified external backup; use the signed release workflow described above for ongoing use. Test first launch, trip/template creation, checkmarks and reopening in airplane mode.

### Data and sources

- Trips, checklist progress, and the language preference are saved in the browser using `localStorage`. They do not sync across devices or domains. Do not store passport numbers or other sensitive information.
- When you search for a city or check the forecast, your browser sends the city or its coordinates to [Open-Meteo](https://open-meteo.com/). Its free API is for [non-commercial use](https://open-meteo.com/en/terms). Forecast data is used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Weather indicators are based on forecasts. They are not official warnings and are not sent as notifications. The app links to official warnings and travel sources; it does not determine entry, transit, or baggage requirements.
- The app does not call AI models or consume tokens.

### Local development

The web version uses HTML, CSS, and JavaScript modules, with no dependencies or build step. Serve the root of the repository:

```sh
python -m http.server 8000
```

Open [localhost:8000](http://localhost:8000). To test the checklist rules and both languages:

```sh
node check.mjs
```

### Free hosting

For a public repository, enable [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site): **Settings → Pages → Deploy from a branch → main → /(root) → Save**. The current version does not need API keys or environment variables.

If you used the app on another site or in another browser, your saved trips will not transfer automatically.

---

## Español

**App pública:** [Abrir Maleta Lista](https://fabiobenavides.github.io/maleta-lista/) · [English](https://fabiobenavides.github.io/maleta-lista/?lang=en)

Maleta Lista arma un checklist de viaje para cada persona y tramo. Sirve para viajes locales e internacionales, incluso cuando combinás avión, auto, bus, tren, ferry o crucero y visitás varios países. No requiere cuenta, backend ni IA.

### Exportar o importar un viaje individual (JSON)

El engranaje junto al selector de idioma agrupa edición de viajes, transferencia y respaldos completos. Seleccioná un viaje para las acciones individuales; las importaciones y el respaldo completo están disponibles aunque todavía no hayas creado uno.

Abrí un viaje y elegí **Configuración (⚙) → Exportar este viaje (JSON) → Exportar JSON**. El archivo contiene solo ese viaje, con sus viajeros, itinerario, pronósticos guardados, tareas propias, modo del checklist, tareas marcadas y ocultas. No incluye otros viajes, la biblioteca de plantillas ni el idioma. En la app del destinatario, elegí **Configuración (⚙) → Importar viaje**, seleccioná el JSON, revisá el resumen y elegí **Importar como copia**. Si ya existe un viaje con ese nombre, se sugiere uno numerado; podés cambiarlo antes de importar. La copia tiene identificadores independientes y no reemplaza viajes, plantillas ni idioma existentes. Usá el respaldo completo por separado para restaurar todos los datos. La web descarga el archivo; Android permite compartirlo con apps compatibles. El JSON no está cifrado, tiene un límite de 5 MB y no se puede importar como un respaldo completo.

### Exportar un checklist como texto

Seleccioná un viaje y abrí **Configuración (⚙) → Exportar checklist como texto**. Elegí la vista actual (con filtros por viajero, tramo o solo pendientes) o el checklist completo sin tareas ocultas. Revisá el texto con nombre del viaje, grupos, viajeros/destinos y marcas `[x]` para las tareas listas o `[ ]` para las pendientes. Copialo y pegalo en SMS, WhatsApp, correo u otra app; el APK también permite abrir el menú de compartir de Android. Revisá nombres y tareas antes de compartir. No requiere internet para generar o copiar el texto ni envía nada automáticamente. Para conservar y restaurar datos, usá el respaldo JSON.

### Copias de seguridad y restauración

Usá **Configuración (⚙) → Exportar todo (JSON)** para exportar todos los viajes, viajeros, tramos, tareas marcadas u ocultas, pronósticos guardados, plantillas propias e idioma en un JSON versionado. La web descarga el archivo; Android abre el menú de compartir (incluye administradores de archivos compatibles). Para restaurar, elegí **Configuración (⚙) → Importar respaldo completo**, seleccioná el archivo JSON y confirmá expresamente el reemplazo total. Exportá primero los datos actuales. Archivos inválidos, incompatibles o demasiado grandes (máximo 5 MB) se rechazan. El archivo no está cifrado y contiene información personal: compartilo solo con personas de confianza. No intervienen servidores ni IA. Podés usar el respaldo entre navegadores, dispositivos y el APK. Algunos destinos del menú de compartir requieren internet, pero exportar/restaurar archivos locales no.

### Cómo usarla

1. **Creá un viaje.** Elegí si es local o internacional. Podés guardar varios viajes y cambiar entre ellos.
2. **Agregá tramos.** Indicá ciudad, país, fechas, transporte y actividad. Podés elegir la temporada o dejar que la app estime la estación por hemisferio y fecha fuera de los trópicos.
3. **Agregá viajeros.** Usá un nombre o apodo. La edad y las preferencias opcionales ajustan el checklist, por ejemplo para menores o personas que necesitan asistencia de movilidad.
4. **Revisá el checklist.** Marcá tareas, agregá las tuyas y filtrá por viajero, tramo o pendientes. También podés ocultar y restaurar sugerencias.
5. **Consultá el clima.** En cada tramo, usá **Ubicar para el clima** para elegir la ciudad correcta y luego **Ver pronóstico**. El pronóstico de Open-Meteo cubre hasta 16 días. Si el viaje queda fuera de ese horizonte, consultá de nuevo cerca de la salida.
6. **Cambiá el idioma.** Usá el selector **Español / English** para cambiar la interfaz, las sugerencias y las fuentes sin perder el progreso. Los nombres y las tareas que escribiste quedan tal como los ingresaste. También podés compartir un enlace con `?lang=en`.

Podés explorar la app con **Cargar ejemplo**: incluye un vuelo a Panamá y un ferry a Isla Taboga.

### Plantillas de viaje

Abrí **Plantillas** para elegir una lista inicial de playa, senderismo o ciudad, duplicarla y adaptarla, o crear una propia. **Crear viaje** desde una plantilla empieza solo con esas tareas. **Agregar al viaje actual** conserva lo que ya tenés y agrega las tareas que faltan. En **Editar viaje** podés activar las sugerencias automáticas cuando las necesités.

Desde el checklist, **Guardar esta vista como plantilla** copia las tareas visibles con los filtros actuales, sin sus marcas. Las plantillas personales se guardan en el navegador. Editar o borrar una plantilla no altera los viajes que ya la usaron. Los textos copiados quedan en el idioma en que los guardaste.

### Instalar como aplicación web en Android

Abrí Maleta Lista en Chrome y tocá **⋮ → Instalar y crear acceso directo → Instalar** (el nombre puede variar según el navegador). La app tiene ícono propio y modo independiente; los datos se guardan en el mismo origen. No hace falta APK. Si tu navegador solo ofrece un acceso directo, también podés usarlo. La instalación no garantiza funcionamiento sin conexión. [Guía de Chrome](https://support.google.com/chrome/answer/15085120?co=GENIE.Platform%3DAndroid&hl=es-419)

### APK de Android (para usar sin internet)

Además de GitHub Pages, podés compilar una app Android con Capacitor 8. Los archivos HTML, CSS, JavaScript e íconos quedan dentro del APK: podés crear viajes, editar viajeros y tramos, usar plantillas y marcar el checklist desde el primer inicio sin internet. Buscar ciudades, actualizar el pronóstico y abrir fuentes externas sí requiere conexión. Los pronósticos guardados llevan su fecha de consulta y no se actualizan sin internet. El almacenamiento del APK es independiente de Chrome/GitHub Pages; tus viajes existentes no se transfieren automáticamente.

#### APK con firma permanente y actualizaciones sin desinstalar (recomendada para distribuir)

Generá y respaldá tu propia clave de Maleta Lista una sola vez, configurá el ambiente `android-release` en GitHub y ejecutá **Android release APK** desde `main`. Solo el artefacto release firmado se destina a instalar y actualizar de forma continua. Seguí la [guía bilingüe de configuración, firma y migración única](docs/android-release-signing.md#español). Un APK debug con otra firma requiere respaldo JSON externo verificado y una reinstalación por única vez. Los releases siguientes conservan el ID y certificado e incrementan el código de versión.

#### Opción 1: generar el APK debug en GitHub Actions

No necesitás instalar Android Studio ni el SDK en tu computadora para esta opción.

1. Iniciá sesión en GitHub y abrí [Actions](https://github.com/fabiobenavides/maleta-lista/actions) en el repositorio.
2. Seleccioná el workflow **Android APK**.
3. Cuando este workflow esté en la rama predeterminada, elegí **Run workflow → main → Run workflow**. También se ejecuta automáticamente en cada push/merge a `main` y en los pull requests dirigidos a `main`.
4. Abrí la ejecución correspondiente a la rama y commit deseados, esperá que finalice correctamente y, en **Summary → Artifacts**, descargá **maleta-lista-android-debug**.
5. Descomprimí el ZIP: contiene `app-debug.apk`. Los artefactos se conservan 14 días. Mientras el cambio esté únicamente en un pull request, podés descargar el artefacto de su ejecución exitosa en lugar de lanzar el workflow desde `main`.

#### Opción 2: generar el APK debug en Windows

Necesitás internet para descargar dependencias y compilar. Instalá Node.js 24, JDK 21 y Android Studio con SDK Android API 36 y Build Tools 36.0.0, según los requisitos de Capacitor 8 ([requisitos](https://capacitorjs.com/docs/v8/getting-started/environment-setup)). Configurá `JAVA_HOME` y `ANDROID_HOME`; en SDK Manager aceptá las licencias e instalá la plataforma indicada por `android-build/android/variables.gradle` después de preparar el proyecto.

Después de bajar los cambios del repo (`git pull` en `main` tras el merge, o la rama del PR para probarlo antes), ejecutá desde PowerShell en la raíz:

```powershell
cd android-build
npm ci
npm run android:prepare
# Instalá el compileSdkVersion de variables.gradle si aún no está instalado.
npm run android:build
```

El APK estará en `android-build/android/app/build/outputs/apk/debug/app-debug.apk`. La preparación genera el proyecto Android local cuando no existe; no necesita modificar los archivos de la web.

#### Instalar, probar y actualizar

Copiá únicamente el APK generado por tu repo o por tu propia compilación al teléfono, abrilo desde el administrador de archivos y permití la instalación desde esa fuente si Android lo solicita. No es necesario instalar desde Google Play.

**Pruebas y actualización:** el workflow Android APK y la compilación local predeterminada generan APK debug para pruebas. No se destinan a distribuir ni actualizar releases firmados permanentemente. Conservá el mismo ID (`dev.fabesa.maletalista`). Una firma debug distinta no puede actualizar la instalación existente. No desinstalés sin un respaldo externo verificado; utilizá el workflow de release firmado descrito arriba para uso continuado. Tras instalar, probá modo avión, primer arranque, crear un viaje y plantilla, marcar tareas y reabrir sin conexión.

### Datos y fuentes

- Los viajes, el checklist y la preferencia de idioma se guardan en el navegador con `localStorage`. No se sincronizan entre dispositivos ni dominios. No guardés números de pasaporte u otros datos sensibles.
- Al buscar una ciudad o consultar el pronóstico, el navegador envía la ciudad o sus coordenadas a [Open-Meteo](https://open-meteo.com/). La API gratuita es para [uso no comercial](https://open-meteo.com/en/terms). Los datos del pronóstico se usan bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Las señales meteorológicas se basan en el pronóstico. No son alertas oficiales ni se envían como notificaciones. La app enlaza a avisos oficiales y fuentes de viaje; no determina requisitos de entrada, tránsito o equipaje.
- La app no llama a modelos de IA ni consume tokens.

### Desarrollo local

La versión web usa HTML, CSS y módulos JavaScript, sin dependencias ni compilación. Serví la raíz del repositorio:

```sh
python -m http.server 8000
```

Abrí [localhost:8000](http://localhost:8000). Para probar las reglas del checklist y los idiomas:

```sh
node check.mjs
```

### Despliegue gratuito

En un repositorio público, activá [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site): **Settings → Pages → Deploy from a branch → main → /(root) → Save**. No se necesitan claves ni variables de entorno para la versión actual.

Si usaste la app en otro sitio o navegador, los viajes guardados no se transfieren automáticamente.
