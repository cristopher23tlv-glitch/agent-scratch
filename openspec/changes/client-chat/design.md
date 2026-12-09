# Diseño: interfaz Angular de chat para clientes

## Contexto

La API FastAPI ya ofrece `POST /chat/stream` como Server-Sent Events (SSE). El
frontend será un consumidor separado de esa API; no se modifica el backend en este
cambio.

## Scaffold del frontend

- Ubicación: `frontend/`, como workspace independiente de Python.
- Generado con Angular CLI 22.3.0 y npm; el proyecto usa la API standalone de Angular,
  routing y Vitest.
- El workspace ya contiene una landing pública de Banco Demo y sus tokens visuales
  globales. El chat se implementa en `frontend/src/app/features/chat/` y el proxy local
  se configura en `frontend/proxy.conf.json`; la autenticación y el enrutamiento de
  producción siguen pendientes.

## Decisiones de diseño

1. **Audiencia:** cliente del banco. La interfaz del asesor se especificará en otro
   cambio.
2. **Transporte:** enviar `{ "message": "...", "session_id": "..." }` a
   `POST /chat/stream`. El primer pedido omite `session_id`; el evento `start`
   entrega el identificador que se envía en los turnos posteriores.
3. **Streaming:** interpretar eventos SSE `start`, `intent`, `delta`, `end` y
   `error`. Procesar `tool_call` y `tool_result` únicamente para mantener el flujo;
   no mostrar sus nombres, argumentos ni resultados internos al cliente.
4. **Ciclo de sesión:** mantener el identificador y los mensajes en el estado de la
   aplicación mientras la página está abierta. Al empezar una conversación nueva,
   limpiar ese estado y omitir `session_id` en el siguiente pedido. No se presupone
   un endpoint para listar o recuperar mensajes.
5. **Citas:** mostrar las citas que llegan en `end`, asociando fuente y sección con
   la respuesta del agente.
6. **Acciones sensibles:** no llamar a `POST /chat/actions` ni presentar controles de
   aprobación. `pending_action` no se renderiza como datos operativos; la respuesta
   natural del agente informa al cliente del estado.
7. **Estilo visual:** seguir los tokens compartidos de `frontend/src/styles.css`:
   fondo frío claro, tipografía oscura y acentos cian-azul-magenta. El símbolo del
   logo y el favicon usan el degradado de acento. La identidad es original para Banco
   Demo; no se usan recursos de Credicorp ni se reproduce su composición exacta.
   Consultar la skill `angular-ui-design` para decisiones nuevas.
8. **Experiencia del chat:** implementar un chat sencillo de atención al cliente con
   patrones de interacción familiares, sin copiar la interfaz de Copilot, ChatGPT o
   Gemini. La ruta será `/chat`, con cabecera de Banco Demo y acción para iniciar una
   conversación nueva, historial central de mensajes, bienvenida cuando esté vacío,
   mensajes diferenciados por emisor, citas bajo la respuesta y compositor fijo al
   pie. No incluir barra lateral, selector de modelos, carga de archivos ni controles
   de tools.
9. **Desarrollo local:** el navegador usará la ruta relativa `/chat/stream`. El
   servidor Angular de desarrollo reenviará únicamente `/chat/stream` a la API local
   en `http://127.0.0.1:8000`; la ruta de página `/chat` debe seguir resolviendo
   dentro de Angular. La autenticación y el enrutamiento de API para producción
   siguen pendientes.

## Comportamiento ante errores

- Si el servidor devuelve un error HTTP antes de iniciar el stream, mostrar un estado
  de error entendible y permitir volver a enviar.
- Si llega el evento SSE `error`, o el stream termina antes de `end`, marcar la
  respuesta como incompleta y permitir un nuevo intento. No reintentar
  automáticamente.
- Mantener visible el mensaje que envió el cliente tras un fallo, sin presentarlo
  como una respuesta completada.
- No guardar mensajes ni identificadores en almacenamiento persistente del navegador
  en esta versión.

## Desarrollo y prueba local

- Probar la interfaz contra la API local iniciada con
  `uv run uvicorn agent.infrastructure.bootstrap:create_app --factory --reload`.
- Mantener la configuración que ya usa el proyecto en `.env`; no reemplazarla por
  `.env.example` ni iniciar los mocks como parte del flujo habitual.
- Usar `uv run python dev/chat.py` como verificación de referencia para confirmar que
  el backend conversacional funciona con la configuración actual antes de probar la
  interfaz.
- Ejecutar Angular en su servidor de desarrollo y dirigir las solicitudes al backend
  local mediante proxy o la configuración de origen que se defina al implementarlo.
- Los mocks de Foundry y MCP quedan como una alternativa explícita para pruebas
  aisladas, no como requisito del flujo local normal.

## Restricciones y preguntas pendientes

- Confirmar qué versiones de Node se deben soportar o fijar para el equipo; el
  scaffold se generó con Node 26.13.0.
- Definir el enrutamiento de API y la autenticación para producción. La configuración
  local usa el proxy de Angular y no requiere CORS en el navegador; el frontend no debe
  asumir que la API está abierta en producción.
- Confirmar la presentación final de las citas si el contrato de citas cambia.

## Contrato de integración actual

- Solicitud: `POST /chat/stream` con `message` y `session_id` opcional.
- Eventos: `start` (`session_id`), `tool_call`, `tool_result`, `intent`, `delta`,
  `end` (respuesta final) y `error`.
- Respuesta final: incluye `answer`, `session_id`, `citations` y campos opcionales
  como `pending_action` y `blocked`.
- Límite actual del mensaje: de 1 a 2000 caracteres tras eliminar espacios
  exteriores.
