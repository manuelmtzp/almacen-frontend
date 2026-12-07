# Almacen Frontend (React)

Recreación en React del frontend original de control de almacén. Mantiene el
inicio de sesión, las cookies de sesión, la protección CSRF y las operaciones
de productos, clientes, direcciones y movimientos contra la API REST existente.

## Requisitos

- Node.js compatible con la versión instalada de Vite.
- El backend iniciado y accesible desde el navegador.

## Ejecución local

```powershell
npm install
npm run dev
```

Abre la URL que muestra Vite (por defecto, <http://localhost:5173>). El backend
debe permitir el origen del frontend en su configuración CORS.

En desarrollo, Vite envía `/almacen/*` al backend en
`http://127.0.0.1:8085`, evitando CORS y sin requerir cambios en Spring. Para
otros entornos, crea `.env.local` a partir de `.env.example` y asigna las URLs
absolutas en `VITE_API_BASE_URL` y `VITE_AUTH_BASE_URL`.

## Comandos

- `npm run dev`: inicia el servidor local de Vite.
- `npm run build`: genera los archivos de producción en `dist/`.
- `npm run preview`: sirve localmente la compilación de producción.
- `npm run lint`: analiza los archivos con Oxlint.
