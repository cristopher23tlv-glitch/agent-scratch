# Propuesta: interfaz Angular de chat para clientes

## Motivo

El agente ya expone una API conversacional, pero no tiene una interfaz gráfica para
clientes. Se propone un frontend Angular que permita mantener una conversación y ver
las respuestas a medida que llegan.

## Alcance del cambio

- Crear una interfaz de chat de cliente en Angular, separada de la API Python existente.
- Usar `POST /chat/stream` y conservar el `session_id` durante la conversación activa.
- Mostrar respuestas, citas y estados de error de forma comprensible.
- Incluir una acción para empezar una conversación nueva.
- Reutilizar la identidad visual de Banco Demo y los tokens globales existentes,
  según las decisiones de `design.md`.
- Respetar accesibilidad básica y distintos tamaños de pantalla.

## Fuera de alcance

- Interfaz de asesor y aprobación/rechazo de acciones sensibles.
- Cambios a los endpoints, prompts, tools o comportamiento del agente.
- Recuperar conversaciones anteriores desde el servidor.
- Inicio de sesión, autorización o configuración de identidad del cliente.
- Cambiar la identidad o la paleta global del sitio, o incorporar una biblioteca
  visual o animaciones nuevas sin una decisión explícita.

## Capacidad afectada

- `client-chat`: conversación del cliente con el agente desde una interfaz Angular.
