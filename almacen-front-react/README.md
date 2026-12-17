# Almacen Frontend (React)

Recreación en React del frontend original de control de almacén. Permite
consultar productos, clientes, direcciones y movimientos sin iniciar sesión;
las operaciones de escritura requieren una sesión autenticada y protección CSRF.

## Requisitos

- Node.js compatible con la versión instalada de Vite.
- El backend iniciado y accesible desde el navegador.

## Ejecución local

```powershell
npm install
npm run dev           este  codigo levanta el puerto 5173 si no levanta
                      por bloqueo hay que substituir por otro como...
npm run dev -- --port 3000
```

Abre la URL que muestra Vite (por defecto, <http://127.0.0.1:5173>). En modo
anónimo se pueden consultar los datos; pulsa **LOGIN** para habilitar las
operaciones de escritura.

En desarrollo, Vite envía `/almacen/*` al backend en
`http://127.0.0.1:8086`, evitando CORS. Para otros entornos, crea `.env.local`
a partir de `.env.example`, asigna las URLs absolutas en `VITE_API_BASE_URL` y
`VITE_AUTH_BASE_URL`, y permite el origen del frontend en la configuración CORS
del backend.

## Comandos

- `npm run dev`: inicia el servidor local de Vite.
- `npm run build`: genera los archivos de producción en `dist/`.
- `npm run preview`: sirve localmente la compilación de producción.
- `npm run lint`: analiza los archivos con Oxlint.
