# Errores cuánticos

Revisión de errores conceptuales en vídeos de divulgación sobre física
cuántica. Cada error aparece marcado en la línea de tiempo del vídeo, con su
gravedad, la afirmación tal como se dice, la corrección y las fuentes.

## Cómo verlo

- **En línea:** <https://pablogonzalezsegarra.github.io/muqip-cqit-project/>
- **En local:** abre `index.html` con el navegador. YouTube no reproduce
  vídeos dentro de una página abierta como archivo, así que en ese caso la web
  enlaza a la versión en línea y cada error se puede abrir en YouTube en el
  segundo exacto. Para probarla con el reproductor, sírvela con
  `python3 -m http.server`.

Hace falta conexión a internet: los vídeos se cargan desde YouTube.

## Estructura

```
index.html              la web
assets/
  css/main.css          estilos
  data/videos.js        contenido: vídeos, errores, correcciones y fuentes
  img/                  icono; figuras/ con las figuras de las explicaciones
  js/
    config.js           ajustes (dirección pública de la web)
    utils.js            utilidades comunes
    content.js          comprueba y completa los datos de videos.js
    youtube-player.js   envoltorio de la API del reproductor de YouTube
    viewer.js           selector, reproductor, línea de tiempo y lista de errores
    tour.js             tutorial (saltable y repetible)
    main.js             arranque, portada y navegación
```

Sin dependencias ni paso de compilación: son archivos estáticos. Los scripts
son clásicos (no módulos ES) para que la página también funcione abierta desde
disco, y se cargan en orden al final de `index.html`.

## Añadir o quitar vídeos y errores

Todo el contenido está en `assets/data/videos.js`; la cabecera del archivo
documenta cada campo e incluye una plantilla. No hay que tocar nada más.

- **Vídeos:** se añaden al final de `VIDEOS` (el recorrido sigue ese orden)
  o se borran. Obligatorios: `youtubeId`, `title` y los errores. Sin `poster`
  se usa la miniatura de YouTube; sin `duration`, la barra se dibuja cuando
  YouTube da la duración.
- **Tipos de error:** `CATEGORIES` define cada tipo (código, nombre, texto
  original y color). Cada error lleva su `category`; la gravedad
  (`severity`: error grave o imprecisión) es opcional.
- **Intervalos:** `intervals` admite uno o varios tramos del vídeo; cada tramo
  es una marca en la barra y la pausa guiada se detiene al final de cada uno.
- **Textos:** `claim` (cita), `claimTranslation` (traducción aproximada),
  `explanation` (por qué es incorrecto), `correctPart` (lo que sí es correcto
  o cómo decirlo bien, con su rótulo en `correctPartLabel`), `checkedIn` y
  `sources`. En `explanation` los párrafos se separan con una línea en blanco,
  las líneas que empiezan por `- ` forman una lista y `*texto*` va en cursiva.
- **Fórmulas:** LaTeX con KaTeX: `$...$` o `\(...\)` dentro del texto y
  `$$...$$` o `\[...\]` en bloque. En el archivo cada barra invertida va
  doble, por ejemplo `"$\\hbar/2$"`.
- **Figuras:** se guardan como SVG en `assets/img/figuras/` y se colocan con
  un párrafo `[[figure:ID]]` en la explicación; `figures` asocia cada ID con
  su archivo y su texto alternativo. Una figura TikZ se convierte compilándola
  con la clase `standalone` (`pdflatex`) y pasando el PDF a SVG con
  `pdftocairo -svg`.
- **Comprobar:** abre la web y mira la consola del navegador; si algún dato
  está mal, aparece un aviso `[videos.js]` y ese vídeo o error se omite en
  lugar de romper la página.

## Desarrollo

```
python3 -m http.server          # http://localhost:8000, con reproductor de YouTube
git push                        # GitHub Pages publica la rama main en un minuto
```

GitHub Pages deja que los navegadores guarden los archivos 10 minutos. Al
cambiar CSS, JS o datos, sube el número `?v=` de sus enlaces en `index.html`
para que se descarguen de nuevo.
