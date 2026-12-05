## ADDED Requirements

### Requirement: Recuperación de opciones de almacén

Los formularios de movimiento, ajuste, transferencia de stock y alta de lote con selección de posición SHALL distinguir una consulta de almacenes pendiente, fallida o vacía cuando carezcan de opciones. Una consulta fallida SHALL permitir volver a solicitar los almacenes dentro del borrador.

#### Scenario: Carga o ausencia de opciones

- **WHEN** la lista aún se está consultando o el servidor devuelve cero almacenes
- **THEN** el formulario SHALL informar del estado correspondiente y evitar abrir un selector vacío.

#### Scenario: Fallo temporal de consulta

- **WHEN** una consulta de almacenes falla y la persona vuelve a intentarla
- **THEN** el formulario SHALL conservar los datos ingresados y habilitar las opciones autorizadas cuando se recuperen.
