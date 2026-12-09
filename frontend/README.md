# Frontend

Aplicación demostrativa de Banco Demo, construida con Angular 22. Incluye la página
principal y el chat de atención al cliente.

## Desarrollo local

Desde la raíz del repositorio, inicia la API local:

```powershell
uv run uvicorn agent.infrastructure.bootstrap:create_app --factory --reload
```

En otra terminal, desde `frontend/`:

```powershell
npm start
```

Abre `http://localhost:4200/chat`. Angular reenvía `/chat/stream` a la API local en
`http://127.0.0.1:8000`.

Para verificar el agente desde la consola:

```powershell
uv run --env-file .env python dev/chat.py
```

La autenticación y el enrutamiento de producción siguen pendientes.

## Validación

```powershell
npm run build
npm test -- --watch=false
```

## Estructura

- `src/app/features/home/`: página principal pública.
- `src/app/features/chat/`: chat del cliente y adaptador SSE.
- `src/app/app.routes.ts`: rutas de la aplicación.
- `src/styles.css`: estilos y ajustes globales.

El alcance del chat está definido en `../openspec/changes/client-chat/`.
