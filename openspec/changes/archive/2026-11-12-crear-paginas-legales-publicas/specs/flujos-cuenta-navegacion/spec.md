## MODIFIED Requirements

### Requirement: La navegación solo ofrece destinos funcionales aprobados
La aplicación SHALL ocultar o retirar controles de navegación cuyo destino o acción no esté implementado y aprobado. No SHALL presentar un control inerte como si completara una operación. Las páginas legales SHALL describir Inventra con el contacto oficial y SHALL NOT afirmar prácticas, garantías o datos de terceros no verificados.

#### Scenario: Destino de configuración de inventario no está disponible
- **WHEN** el destino de configuración de inventario no existe o no está aprobado
- **THEN** la navegación SHALL omitir el enlace en lugar de dirigir a una ruta inexistente

#### Scenario: Acción de cuenta no está definida
- **WHEN** la acción de cuenta carece de flujo de destino aprobado
- **THEN** la interfaz SHALL ocultar o retirar el control y no SHALL mostrarlo como acción operativa

#### Scenario: Borradores legales en revisión
- **WHEN** se preparan términos o privacidad para las páginas públicas
- **THEN** el sistema SHALL ofrecerlos en `/terminos` y `/privacidad`, describir Inventra y usar los datos de contacto configurados en el sitio.

#### Scenario: Publicar contenido legal
- **WHEN** se publican las páginas genéricas de términos y privacidad
- **THEN** SHALL estar accesibles con o sin sesión, enlazadas desde el footer y SHALL NOT afirmar prácticas operativas, garantías o detalles de terceros que no estén verificados.
