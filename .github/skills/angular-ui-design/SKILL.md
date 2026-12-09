---
name: angular-ui-design
description: Ayuda a especificar el estilo visual y las reglas de interfaz para el frontend Angular de este proyecto, sin implementar componentes.
---

# Angular UI Design

Usa esta guia cuando el usuario solicite definir o modificar el estilo visual de la
interfaz Angular.

## Alcance

- Trabaja sobre especificaciones y decisiones de diseno, no sobre codigo de interfaz,
  salvo que el usuario solicite expresamente implementarlas.
- Registra decisiones aprobadas en el `design.md` del cambio OpenSpec correspondiente.
- Si una decision afecta el comportamiento observable, refleja el requisito en
  `specs/<capability>/spec.md`.
- Usa `templates/design-brief.md` para recoger las decisiones visuales.

## Criterios

- No inventes marca, paleta, tipografia, referencias visuales ni animaciones. Solicita
  esas decisiones cuando sean necesarias y aun no esten definidas.
- Mantén la interfaz coherente con los tokens globales de `frontend/src/styles.css`:
  fondo frio claro, tipografia oscura y acentos en degradado cian-azul-magenta.
- La direccion visual es original para Banco Demo. No uses logotipos o recursos de
  Credicorp ni reproduzcas exactamente su composicion o identidad visual.
- Distingue las decisiones confirmadas de las preguntas pendientes.
- Considera estados, responsive, accesibilidad y consistencia entre componentes al
  preparar la especificacion.
- Mantén Angular como tecnologia del frontend; no prescribas bibliotecas de UI o CSS
  sin una decision del usuario.
