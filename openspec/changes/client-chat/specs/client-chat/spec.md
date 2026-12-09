## ADDED Requirements

### Requirement: Conversación de cliente

El frontend SHALL permitir al cliente conversar con el agente mediante la API
existente, mostrando los mensajes enviados y la respuesta correspondiente.

#### Scenario: Enviar el primer mensaje

- WHEN el cliente envía un mensaje no vacío de hasta 2000 caracteres
- THEN el frontend envía `POST /chat/stream` sin `session_id`
- AND muestra el mensaje del cliente y el estado de respuesta en curso

#### Scenario: Continuar una conversación

- WHEN la API entrega un `session_id` en el evento `start`
- THEN el frontend conserva ese identificador mientras la conversación esté activa
- AND lo incluye en los siguientes pedidos de esa conversación

#### Scenario: Iniciar una conversación nueva

- WHEN el cliente elige iniciar una conversación nueva
- THEN el frontend limpia los mensajes y el identificador de sesión activos
- AND el siguiente mensaje inicia una sesión sin `session_id`

### Requirement: Respuesta progresiva y final

El frontend SHALL mostrar progresivamente el texto recibido en los eventos `delta` y
tratar el evento `end` como el cierre de una respuesta completada.

#### Scenario: Recibir una respuesta en streaming

- WHEN llegan uno o más eventos `delta`
- THEN el texto se agrega a la respuesta en curso sin esperar a que finalice el stream
- AND al recibir `end` la respuesta deja el estado de carga

#### Scenario: Mostrar citas

- WHEN el evento `end` incluye citas
- THEN el frontend muestra la fuente y sección de cada cita asociadas a la respuesta
- AND no inventa citas ni enlaces que no estén en la respuesta de la API

### Requirement: Protección de información operativa

El frontend SHALL mantener ocultos al cliente los datos internos de ejecución de tools
y no ofrecer acciones de aprobación del asesor.

#### Scenario: La API emite eventos de tools

- WHEN el stream contiene eventos `tool_call` o `tool_result`
- THEN el frontend no muestra sus argumentos, nombres ni resultados internos en la
  conversación del cliente

#### Scenario: La respuesta contiene una acción pendiente

- WHEN la respuesta final incluye `pending_action`
- THEN el frontend no presenta controles para aprobar o rechazarla
- AND no envía solicitudes a `POST /chat/actions`

### Requirement: Manejo de fallos de conversación

El frontend SHALL informar cuando no se complete una respuesta y permitir al cliente
intentar enviar un mensaje de nuevo sin hacer reintentos automáticos.

#### Scenario: Error antes de iniciar el stream

- WHEN `POST /chat/stream` devuelve un error HTTP
- THEN el frontend informa que no pudo obtener respuesta
- AND conserva el texto escrito para que el cliente pueda volver a intentarlo

#### Scenario: Error o interrupción durante el stream

- WHEN el frontend recibe el evento `error` o el stream termina sin evento `end`
- THEN marca la respuesta como incompleta
- AND no la presenta como una respuesta finalizada
- AND permite un nuevo intento sin reenviar automáticamente

### Requirement: Uso accesible y adaptable

El frontend SHALL permitir el uso de las funciones principales de chat con teclado y
presentar estados de carga y error de forma perceptible.

#### Scenario: Operar el chat con teclado

- WHEN el cliente navega la interfaz usando teclado
- THEN puede llegar al campo de mensaje, enviar un mensaje e iniciar una conversación
  nueva
- AND el foco visible indica el control activo

#### Scenario: Usar la interfaz en una pantalla estrecha

- WHEN el cliente usa el chat en una pantalla estrecha
- THEN los mensajes y controles principales permanecen utilizables sin desplazamiento
  horizontal de la página
