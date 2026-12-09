# Errores cuánticos

Revisión de errores conceptuales en tres vídeos de divulgación sobre física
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
    youtube-player.js   envoltorio de la API del reproductor de YouTube
    viewer.js           selector, reproductor, línea de tiempo y lista de errores
    tour.js             tutorial (saltable y repetible)
    main.js             arranque, portada y navegación
```

Sin dependencias ni paso de compilación: son archivos estáticos. Los scripts
son clásicos (no módulos ES) para que la página también funcione abierta desde
disco, y se cargan en orden al final de `index.html`.

## Desarrollo

```
python3 -m http.server          # http://localhost:8000, con reproductor de YouTube
git push                        # GitHub Pages publica la rama main en un minuto
```

GitHub Pages deja que los navegadores guarden los archivos 10 minutos. Al
cambiar CSS, JS o datos, sube el número `?v=` de sus enlaces en `index.html`
para que se descarguen de nuevo.
