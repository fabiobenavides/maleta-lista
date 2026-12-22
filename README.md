# Maleta Lista

[Español](#español) · [English](#english)

## Español

**App pública:** [Abrir Maleta Lista](https://fabiobenavides.github.io/maleta-lista/) · [English](https://fabiobenavides.github.io/maleta-lista/?lang=en)

Maleta Lista arma un checklist de viaje para cada persona y tramo. Sirve para viajes locales e internacionales, incluso cuando combinás avión, auto, bus, tren, ferry o crucero y visitás varios países. No requiere cuenta, backend ni IA.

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

### Datos y fuentes

- Los viajes, el checklist y la preferencia de idioma se guardan en el navegador con `localStorage`. No se sincronizan entre dispositivos ni dominios. No guardés números de pasaporte u otros datos sensibles.
- Al buscar una ciudad o consultar el pronóstico, el navegador envía la ciudad o sus coordenadas a [Open-Meteo](https://open-meteo.com/). La API gratuita es para [uso no comercial](https://open-meteo.com/en/terms). Los datos del pronóstico se usan bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Las señales meteorológicas se basan en el pronóstico. No son alertas oficiales ni se envían como notificaciones. La app enlaza a avisos oficiales y fuentes de viaje; no determina requisitos de entrada, tránsito o equipaje.
- La app no llama a modelos de IA ni consume tokens.

### Desarrollo local

La app usa HTML, CSS y módulos JavaScript, sin dependencias ni compilación. Serví la raíz del repositorio:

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

---

## English

**Live app:** [Open Maleta Lista in English](https://fabiobenavides.github.io/maleta-lista/?lang=en) · [Español](https://fabiobenavides.github.io/maleta-lista/)

Maleta Lista creates a travel checklist for each traveler and leg of the trip. Use it for domestic or international trips, including multi-country itineraries that combine flights, cars, buses, trains, ferries, or cruises. No account, backend, or AI required.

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

### Data and sources

- Trips, checklist progress, and the language preference are saved in the browser using `localStorage`. They do not sync across devices or domains. Do not store passport numbers or other sensitive information.
- When you search for a city or check the forecast, your browser sends the city or its coordinates to [Open-Meteo](https://open-meteo.com/). Its free API is for [non-commercial use](https://open-meteo.com/en/terms). Forecast data is used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Weather indicators are based on forecasts. They are not official warnings and are not sent as notifications. The app links to official warnings and travel sources; it does not determine entry, transit, or baggage requirements.
- The app does not call AI models or consume tokens.

### Local development

The app uses HTML, CSS, and JavaScript modules, with no dependencies or build step. Serve the root of the repository:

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
