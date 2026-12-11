# GitScope

**Vea su código a primera vista.** Un solo comando convierte cualquier repositorio git en un hermoso mapa HTML interactivo — sin instalaciones, sin red, sin cuenta.

[![node: >=18](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![dependencies: cero](https://img.shields.io/badge/dependencies-cero-brightgreen)](https://github.com/Feynman-13/gitscope)
[![works offline](https://img.shields.io/badge/network-none%20requerido-blueviolet)](https://github.com/Feynman-13/gitscope)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

> Cada repositorio tiene una historia oculta en su historial. GitScope la cuenta en una sola imagen — quién la construyó, de qué está hecho y dónde está la acción ahora mismo.

---

## El problema

Hereda un nuevo repositorio y se enfrenta a las preguntas habituales:

- ¿Qué lenguajes y frameworks está construido realmente este código?
- ¿Quién posee qué esquinas del código?
- ¿Qué archivos están cambiando más rápido — los puntos calientes reales?

Responder eso normalmente significa un montón de incantaciones `git log`, una hoja de cálculo, o un panel de control SaaS que quiere subir su código fuente. GitScope lo responde localmente, en segundos, con un solo archivo autónomo que puede abrir, buscar y compartir.

## Por qué GitScope

- **Cero configuración.** Node 18+ y git son todo lo que necesita. Sin `npm install`, sin paso de construcción, sin archivo de configuración.
- **Realmente privado.** Todo se ejecuta en su máquina. GitScope no hace llamadas de red y no recopila telemetría. Su código nunca sale de su disco.
- **Un solo archivo portátil.** El informe es un solo archivo HTML con todo el CSS, JS y datos incrustados. Ábrallo por correo electrónico, déjelo en un wiki, ábralo desde una USB — simplemente funciona, sin conexión.
- **Bonito por defecto.** Un informe interactivo oscuro/claro con barras de idioma animadas, un treemap de archivos, una línea de tiempo de actividad, una tabla de líderes de contribuyentes y más.
- **Diseñado para compartir.** Genere un póster SVG que crédite a GitScope y enlace de regreso al proyecto — un bucle de retroceso genuino y opt-in. Controla si incluirlo, cada vez.

## Quick start

```bash
git clone https://github.com/Feynman-13/gitscope.git
cd gitscope
node bin/gitscope.js /path/to/repo -o report.html
```

Abra `report.html` en cualquier navegador. Eso es todo.

¿Quieres más? Analice el directorio actual, exporte un póster y estadísticas sin formatear, y luego abra el resultado automáticamente:

```bash
node bin/gitscope.js . --poster poster.svg --json stats.json --open
```

GitScope también maneja los casos incómodos: repositorios vacíos, directorios que no son repositorios git, rutas con espacios e historiales muy grandes (`--max-files`).

## Banderas CLI

| Bandera | Argumento | Predeterminado | Qué hace |
| --- | --- | --- | --- |
| *(posicional)* | `<ruta-del-repo>` | `.` | Ruta del repositorio git a analizar |
| `-o`, `--output` | `<archivo>` | `gitscope-report.html` | Dónde escribir el informe HTML autónomo |
| `--poster` | `<archivo>` | — | También escribir un póster SVG de 1200×630 |
| `--json` | `<archivo>` | — | También exportar el análisis crudo como JSON |
| `--theme` | `oscuro\|claro` | `oscuro` | Tema inicial del informe |
| `--since` | `<días>` | `90` | Ventana de mirada atrás (en días) para puntos calientes |
| `--max-files` | `<n>` | `5000` | Tope de archivos analizados en repos muy grandes |
| `--open` | — | off | Abrir el informe final en el navegador por defecto |
| `-h`, `--help` | — | — | Imprimir uso y salir |

Códigos de salida: `0` éxito, `1` error de uso, `2` error de análisis — amistoso para scripting y CI.

## Lo que obtiene

El informe empaqueta la forma de un repositorio en una página desplazable:

- **Tarjetas de visión general** — confirmaciones, archivos, líneas de código, contribuyentes y lenguajes a primera vista.
- **Desglose de lenguajes** — barras animadas y un leyenda que muestra de qué está realmente hecho el código.
- **Treemap de archivos** — rectángulos dimensionados por líneas de código y coloreados por lenguaje; pase el ratón sobre cualquier bloque para su ruta, conteo de líneas, conteo de confirmaciones y volcadura.
- **Línea de tiempo de actividad** — un gráfico SVG de confirmaciones a lo largo de los últimos 12+ meses.
- **Tabla de líderes de contribuyentes** — avatares con iniciales clasificados por confirmaciones.
- **Puntos calientes** — los archivos que más se han cambiado recientemente, para que pueda detectar volcadura antes de que se convierta en deuda técnica.
- **Pistas de dependencia** — señales de `package.json`, `requirements.txt`, `Cargo.toml`, `go.mod` y `pyproject.toml`.
- **Buscar y filtrar** — encuentre un archivo al instante dentro del treemap.
- **Alternar oscuro/claro**, diseño responsive, y etiquetas accesibles en todo momento.

![Captura de pantalla del informe de GitScope](assets/screenshot.png)

*La captura de pantalla anterior fue generada por GitScope mismo desde un repositorio de muestra pequeño — vea el [demo en vivo](demo/report.html).*

### El póster compartido

![Póster de ejemplo](assets/poster-preview.png)

`--poster poster.svg` produce una tarjeta elegante de 1200×630 con el nombre del repositorio, estadísticas destacadas, barras de idiomas y un pie que dice **"Hecho con GitScope · github.com/Feynman-13/gitscope"**. Cuando comparte esa imagen en una entrada de blog, una presentación o un README, el crédito viaja con ella. Cualquier persona curiosa sobre cómo lo hizo tiene un camino directo de regreso al proyecto — un retroceso natural y opt-in en lugar de una demanda. Usted controla si incluirlo, cada vez.

¿Prefiere una etiqueta pequeña para su propio README? Use:

```markdown
[![mapa de repositorio por GitScope](https://raw.githubusercontent.com/Feynman-13/gitscope/main/assets/badge.svg)](https://github.com/Feynman-13/gitscope)
```

![Previsualización de la etiqueta](assets/badge.svg)

## Casos de uso

- **Onboarding.** Entregue a un nuevo compañero un mapa del código en lugar de una pared de enlaces. Verá los lenguajes, los archivos grandes y a quién preguntar, en cinco minutos.
- **Revisión de código y planificación.** Encuentre puntos calientes antes de un refactor. La lista "más cambiados recientemente" es una forma rápida de enfocar la atención donde el volcado es más alto.
- **Documentación.** Deje una instantánea actual en sus documentos de proyecto o wiki para que los lectores puedan orientarse sin clonar nada.
- **Portafolios y escritura.** Muestre la escala y la estructura de un proyecto con una visual limpia, y comparta el póster cuando publique un artículo.

## Úselo como una GitHub Action

El repositorio envía una acción compuesta, así que su CI puede generar un mapa en cada_push:

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0 # historia completa hace que la línea de tiempo y los puntos calientes sean significativos
- uses: Feynman-13/gitscope@v1
  with:
    repo-path: .
    output: gitscope-report.html
    poster: gitscope-poster.svg
- uses: actions/upload-artifact@v4
  with:
    name: repository-map
    path: |
      gitscope-report.html
      gitscope-poster.svg
```

El escribe la ruta del informe en su salida `report`, para que pueda publicar el archivo donde quiera.

## Aprenda más

- [Página de aterrizaje en vivo](docs/index.html), un [informe de muestra](demo/report.html) y un [repaso rápido en línea](docs/online.html) que mapea cualquier repositorio público de GitHub en su navegador.
- [Guía de contribución](CONTRIBUTING.md) — errores, ideas y solicitudes de incorporación de bienvenidos.
- [Notas de lanzamiento y intercambio](docs/LAUNCH.md) — cómo hablamos del proyecto de manera honesta.
- [Política de seguridad](SECURITY.md) y [Código de Conducta](CODE_OF_CONDUCT.md).

## Preguntas frecuentes (FAQ)

**¿Necesito instalar algo?**
Solo Node.js 18 o newer y git. No hay instalación de dependencias y ningún paso de construcción.

**¿GitScope envía mi código algún lugar?**
No. Funciona completamente offline con cero dependencias y sin telemetría. El HTML generado incrusta sus datos localmente y no carga nada de la red.

**¿Funcionará en un repositorio que no está comprobado, o uno vacío?**
Informes un error claro para una ruta que no sea un repositorio git, y produce un informe vacío sensato para un repositorio con ninguna confirmación.

**¿Puedo usarlo en CI?**
Sí. Los códigos de salida son estables (`0` ok, `1` error de uso, `2` error de análisis), y `--json` le da salida de máquina legible. Solo necesita que la historia git esté presente.

**¿Cómo cambio el aspecto inicial?**
Use `--theme light` o `--theme dark`. De cualquier manera, el informe incluye un alternador en la página.

**¿Puedo usarlo de forma programática?**
Sí. El paquete exporta `analyze`, `renderHtml`, `renderPoster`, `collectGitData`, y `run` desde `index.js`.

## Contribución

Las contribuciones son bienvenidas — desde informes de errores hasta correcciones de documentación hasta nuevas visualizaciones. Por favor, lea la [guía de contribución](CONTRIBUTING.md) y el [Código de Conducta](CODE_OF_CONDUCT.md) antes de comenzar. Ejecute `npm test` antes de abrir una solicitud de incorporación de cambios.

## Licencia

MIT © 2026 Feynman-13. Ver [LICENSE](LICENSE).