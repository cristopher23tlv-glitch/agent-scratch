# Tareas: interfaz Angular de chat para clientes

## Aclaraciones previas

- [x] Crear el workspace Angular en `frontend/` con Angular CLI 22.3.0 y npm.
- [ ] Confirmar qué versiones de Node deben soportarse o fijarse para el equipo.
- [x] Acordar la paleta global y la dirección visual de Banco Demo; reutilizar los
  tokens de `frontend/src/styles.css`.
- [x] Definir la composición del chat sencillo y sus elementos principales en
  `design.md`.
- [x] Definir el proxy de desarrollo de `/chat/stream` a la API local en
  `http://127.0.0.1:8000`.
- [ ] Definir enrutamiento de API y autenticación para producción.

## Implementación

- [x] Inicializar el proyecto Angular independiente de la API Python.
- [x] Implementar el adaptador para `POST /chat/stream` y el procesamiento incremental
  de SSE, incluyendo respuestas HTTP de error y eventos `error`.
- [x] Implementar estado de conversación en memoria, envío de mensajes y comienzo de
  una conversación nueva.
- [x] Crear los componentes de conversación, burbujas de mensaje, entrada de texto,
  estado de envío y estado de error.
- [x] Renderizar gradualmente el texto de `delta` y finalizarlo con los datos de
  `end`; mostrar las citas asociadas a la respuesta.
- [x] Excluir de la vista los eventos internos de tools, sus argumentos y resultados,
  y no exponer acciones para aprobar o rechazar.
- [x] Aplicar las decisiones visuales aprobadas, diseño adaptable y navegación por
  teclado con estados accesibles.

## Verificación

- [x] Confirmar que el scaffold inicial compila (`npm run build`) y que sus pruebas
  base pasan (`npm test -- --watch=false`).
- [x] Probar conversación nueva y turnos posteriores con el mismo `session_id`.
- [x] Probar respuesta en streaming, citas, error HTTP, evento `error` y stream
  interrumpido.
- [x] Verificar que la vista no renderiza datos internos de tools ni llama a
  `/chat/actions`.
- [ ] Validar el backend primero con `uv run python dev/chat.py` y después probar la
  interfaz Angular contra la API local, conservando el `.env` actual. Pendiente:
  el backend no respondió en `127.0.0.1:8000` durante esta validación.
- [x] No iniciar mocks ni reemplazar `.env` durante la implementación.
- [x] Ejecutar las pruebas y el build del frontend; el workspace no define un script
  de lint.
