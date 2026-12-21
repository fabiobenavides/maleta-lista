# Maleta Lista

Checklist de viaje por persona y por tramo. Permite organizar viajes locales o internacionales, consultar el pronóstico por destino y marcar o agregar tareas.

**App pública:** [Abrir Maleta Lista](https://maleta-lista.sharktico.chatgpt.site)

## Ejecutar localmente

HTML, CSS y JavaScript sin dependencias, backend ni pasos de compilación. Serví la raíz del repositorio por HTTP para que el navegador pueda cargar los módulos JavaScript:

```sh
python -m http.server 8000
```

Abrí [http://localhost:8000](http://localhost:8000) y elegí **Cargar ejemplo**.

## Verificar las reglas

```sh
node check.mjs
```

Los viajes se guardan en el navegador con `localStorage`. Cambiar de navegador o dominio no transfiere los datos. El clima y la búsqueda de ciudades requieren conexión y consultan [Open-Meteo](https://open-meteo.com/); la app no llama a modelos de IA. Las señales del pronóstico no sustituyen los avisos oficiales.

Este repositorio contiene el código fuente. La publicación actual de ChatGPT Sites sigue activa y no se actualiza automáticamente desde este repositorio.
