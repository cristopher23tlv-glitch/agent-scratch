# OpenSpec

Este directorio sigue la estructura de OpenSpec. Cada cambio propuesto vive bajo
`changes/<change-id>/`; las especificaciones vigentes se mantienen en `specs/`.
El primer cambio especificado es `client-chat`.

```text
openspec/
├── changes/
│   └── <change-id>/
│       ├── proposal.md
│       ├── design.md
│       ├── tasks.md
│       └── specs/
│           └── <capability>/
│               └── spec.md
└── specs/
    └── <capability>/
        └── spec.md
```

- `changes/<change-id>/proposal.md`: motivo y alcance del cambio.
- `changes/<change-id>/design.md`: decisiones de diseño e implementacion.
- `changes/<change-id>/tasks.md`: tareas de ejecucion.
- `changes/<change-id>/specs/`: cambios propuestos a los requisitos de capacidades.
- `specs/`: especificaciones vigentes del producto.

Los documentos `proposal.md`, `design.md` y `tasks.md` son archivos dentro de cada
cambio, no carpetas independientes. Al completar un cambio, se incorporan sus
especificaciones a `specs/` y se archiva el cambio segun el flujo de OpenSpec.

Las guias reutilizables para definir el estilo visual de la interfaz Angular viven en
`.github/skills/angular-ui-design/`. La guia y su plantilla son estructuras pendientes
de completar con las decisiones de diseño del proyecto.
