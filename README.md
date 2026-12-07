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

Cada seccion vive en su propio fragmento HTML dentro de `pages/`; los modulos `js/` separan autenticacion, acceso a API y presentacion. Los estilos estan en `styles/main.css`.

El inicio de sesion usa cookies de sesion HttpOnly y proteccion CSRF; no guarda contrasenas ni tokens en el navegador. Para usar otro backend, actualiza `apiBaseUrl` y `authBaseUrl` en `config.js`. El backend debe permitir el origen del frontend en `app.cors.allowed-origins`.

Los usuarios autenticados pueden consultar, insertar, actualizar y eliminar registros de productos, clientes y movimientos. Las operaciones de escritura requieren CSRF. Registrar, actualizar o eliminar movimientos ajusta el stock. El backend debe estar iniciado y las contrasenas existentes de `usuarios.pclave` deben migrarse a BCrypt antes de permitir el inicio de sesion.

Al editar un cliente, el boton **Editar direcciones** permite crear, actualizar o eliminar sus direcciones y asignarles un codigo de un caracter. El codigo `P` identifica la principal; no se reemplaza automaticamente una principal existente.
