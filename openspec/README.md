# OpenSpec en Inventra

Cada cambio del proyecto se documenta aquí antes de implementarse.

| Carpeta | Contenido |
| --- | --- |
| [`specs/`](specs/) | Comportamiento vigente, organizado por capacidad. |
| [`changes/`](changes/) | Cambios en curso: propuesta, diseño, especificación y tareas. |
| [`changes/archive/`](changes/archive/) | Cambios completados, con la fecha de cierre. |

El contexto y las reglas de redacción están en [`config.yaml`](config.yaml).

## Flujo

```sh
openspec new change <cambio>
openspec status --change <cambio>
openspec validate --all --strict --no-interactive
openspec archive <cambio>
```

1. Crea la propuesta con su alcance, lo que queda fuera y los criterios de aceptación.
2. Implementa y marca cada tarea al verificarla.
3. Valida y archiva. El CLI incorpora los requisitos a `specs/`.
