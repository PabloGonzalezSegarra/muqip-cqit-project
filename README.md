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
  img/                  carteles de los vídeos e icono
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

## Añadir o quitar vídeos

Todo el contenido está en `assets/data/videos.js`; no hay que tocar nada más.

- **Añadir:** copia la plantilla de la cabecera del archivo al final de la
  lista y rellena `youtubeId`, `title` y los errores. El recorrido sigue el
  orden de la lista. Lo demás es opcional: sin `poster` se usa la miniatura
  de YouTube y sin `duration` la barra se dibuja cuando carga el vídeo.
- **Quitar:** borra el objeto del vídeo de la lista.
- **Fórmulas:** la afirmación y la corrección admiten LaTeX, que se muestra
  con KaTeX: `$...$` dentro del texto y `$$...$$` en bloque. En el archivo
  cada barra invertida va doble, por ejemplo `"$\\hbar/2$"`.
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
