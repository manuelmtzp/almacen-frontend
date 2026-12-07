# Almacen Frontend

Interfaz independiente en HTML, CSS y JavaScript. Consume la API REST del backend.

## Requisitos

- Python 3 o una extension de servidor estatico para VS Code.
- El backend iniciado y accesible en la URL configurada en `config.js`.

## Ejecucion local

Desde esta carpeta, inicia un servidor estatico:

```powershell
python -m http.server 5500 --bind 127.0.0.1
```

Abre <http://127.0.0.1:5500> en el navegador. No abras `index.html` directamente como archivo, porque el navegador bloquearia las llamadas a la API.

Para usar otro backend, actualiza `apiBaseUrl` en `config.js`. El backend debe permitir el origen donde se sirve esta interfaz mediante `app.cors.allowed-origins`.
