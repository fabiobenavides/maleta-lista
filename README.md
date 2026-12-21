# Maleta Lista

Maleta Lista arma un checklist de viaje para cada persona y tramo. Sirve para viajes locales e internacionales, incluso cuando combinás avión, auto, bus, tren, ferry o crucero y visitás varios países. No requiere cuenta, backend ni IA.

## Cómo usarla

1. **Creá un viaje.** Elegí si es local o internacional. Podés guardar varios viajes y cambiar entre ellos.
2. **Agregá tramos.** Indicá ciudad, país, fechas, transporte y actividad. Podés elegir la temporada o dejar que la app estime la estación por hemisferio y fecha fuera de los trópicos.
3. **Agregá viajeros.** Usá un nombre o apodo. La edad y las preferencias opcionales ajustan el checklist, por ejemplo para menores o personas que necesitan asistencia de movilidad.
4. **Revisá el checklist.** Marcá tareas, agregá las tuyas y filtrá por viajero, tramo o pendientes. También podés ocultar y restaurar sugerencias.
5. **Consultá el clima.** En cada tramo, usá **Ubicar para el clima** para elegir la ciudad correcta y luego **Ver pronóstico**. El pronóstico de Open-Meteo cubre hasta 16 días. Si el viaje queda fuera de ese horizonte, consultá de nuevo cerca de la salida.
6. **Cambiá el idioma.** Usá el selector **Español / English** para cambiar la interfaz, las sugerencias y las fuentes sin perder el progreso. Los nombres y las tareas que escribiste quedan tal como los ingresaste. También podés compartir un enlace con `?lang=en`.

Podés explorar la app con **Cargar ejemplo**: incluye un vuelo a Panamá y un ferry a Isla Taboga.

## Datos y fuentes

- Los viajes, el checklist y la preferencia de idioma se guardan en el navegador con `localStorage`. No se sincronizan entre dispositivos ni dominios. No guardés números de pasaporte u otros datos sensibles.
- Al buscar una ciudad o consultar el pronóstico, el navegador envía la ciudad o sus coordenadas a [Open-Meteo](https://open-meteo.com/). La API gratuita es para [uso no comercial](https://open-meteo.com/en/terms). Los datos del pronóstico se usan bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Las señales meteorológicas se basan en el pronóstico. No son alertas oficiales ni se envían como notificaciones. La app enlaza a avisos oficiales y fuentes de viaje; no determina requisitos de entrada, tránsito o equipaje.
- La app no llama a modelos de IA ni consume tokens.

## Desarrollo local

La app usa HTML, CSS y módulos JavaScript, sin dependencias ni compilación. Serví la raíz del repositorio:

```sh
python -m http.server 8000
```

Abrí [localhost:8000](http://localhost:8000). Para probar las reglas del checklist y los idiomas:

```sh
node check.mjs
```

## Despliegue gratuito

En un repositorio público, activá [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site): **Settings → Pages → Deploy from a branch → main → /(root) → Save**. Para este repositorio, la dirección esperada es `https://fabiobenavides.github.io/maleta-lista/`. No se necesitan claves ni variables de entorno para la versión actual.

La [publicación original en ChatGPT Sites](https://maleta-lista.sharktico.chatgpt.site) es independiente de este repositorio. Cambiar de dominio no mueve los viajes guardados.

