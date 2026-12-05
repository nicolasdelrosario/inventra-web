# Demostración temporal Specification

## Purpose

Permite que visitantes prueben Inventra con información ficticia en espacios efímeros aislados, sin crear cuentas públicas ni entrar en contacto con datos de clientes.

## Requirements

### Requirement: Crear espacio ficticio independiente

El sistema MUST crear para cada sesión pública un espacio demo nuevo, con identidad aleatoria no reutilizable y datos exclusivamente sintéticos.

#### Scenario: Dos visitantes crean una demo

- **WHEN** dos visitantes inician demos concurrentemente
- **THEN** reciben espacios distintos y ninguna sesión puede consultar ni mutar el espacio de la otra

#### Scenario: Datos iniciales de demo

- **WHEN** una demo nueva queda disponible
- **THEN** contiene catálogos, campos personalizados, productos y variantes, proveedores, almacenes, lotes y ejemplos de entradas, salidas, transferencias, ajustes y órdenes de compra parciales y completas

#### Scenario: Acceso a demo desde la landing

- **WHEN** el despliegue ha configurado la cabecera de IP confiable
- **THEN** la portada ofrece un enlace a `/demo` sin requerir una cuenta

#### Scenario: Demo no disponible para la solicitud

- **WHEN** la solicitud de la página de demo no puede resolverse a una IP confiable
- **THEN** la página explica la indisponibilidad y ofrece inicio de sesión y contacto sin mostrar un botón para iniciar la demo

#### Scenario: Límite al iniciar la demo

- **WHEN** el servidor responde `429` con un tiempo de espera válido
- **THEN** la página indica cuánto esperar para volver a intentar

### Requirement: Coherencia de inventario demo
El sistema MUST crear y modificar datos de demo mediante las reglas y servicios existentes para mantener coherencia entre existencias, reservas, lotes, valoración, movimientos y kardex.

#### Scenario: Operación de inventario en demo
- **WHEN** el visitante registra una operación permitida
- **THEN** el stock, lotes, kardex, auditoría y vistas derivadas reflejan la operación conforme a las reglas ordinarias

#### Scenario: Dashboard y alertas útiles
- **WHEN** se muestra dashboard, reportes o alertas de demo
- **THEN** existen datos sintéticos que permiten ver bajo stock y lotes próximos a vencer sin datos reales

### Requirement: Límites y caducidad

El sistema MUST limitar la creación a 3 demos confirmadas por IP en una ventana móvil de una hora cuando exista una IP de cliente configurada como confiable, y cada espacio MUST limitarse a 100 productos, 500 movimientos y 10 almacenes. Cada demo MUST expirar a las 2 horas de su creación.

#### Scenario: Cuota de creación excedida

- **WHEN** tres creaciones desde una IP confiable siguen dentro de la ventana
- **THEN** el sistema rechaza nuevas creaciones sin persistir espacios ni extender la espera
- **AND** responde `429` con `Retry-After` hasta que venza el evento más antiguo de la ventana

#### Scenario: Falla de la carga inicial

- **WHEN** la creación falla al cargar los datos de una demo
- **THEN** el sistema revierte todo el espacio y conserva el cupo de esa IP para reintentar

#### Scenario: Cuotas del espacio excedidas

- **WHEN** una operación superaría el límite de productos, movimientos o almacenes
- **THEN** se rechaza sin persistir cambios parciales

#### Scenario: Demo expirada

- **WHEN** una sesión solicita el espacio después de 2 horas
- **THEN** el servidor deniega acceso y el proceso automático de limpieza elimina el espacio y sus datos asociados sin tocar otros tenants

#### Scenario: Limpieza programada en Vercel

- **WHEN** Vercel ejecuta el schedule de limpieza con `CRON_SECRET`
- **THEN** envía un `POST` autenticado cada 15 minutos y el servicio elimina únicamente demos vencidas en lotes seguros

### Requirement: Impedir efectos externos
El sistema MUST identificar el contexto demo en el servidor y MUST NOT enviar correos, aceptar invitaciones ni ejecutar cambios de credenciales o efectos externos reales desde ese contexto.

#### Scenario: Acción externa desde demo
- **WHEN** una sesión demo solicita una invitación, correo o cambio de credenciales
- **THEN** el servidor rechaza la operación antes de ejecutar efectos externos o mutaciones

#### Scenario: Aviso visible de temporalidad
- **WHEN** un visitante usa el espacio demo
- **THEN** la interfaz identifica claramente que es una demostración temporal y comunica su caducidad

### Requirement: Continuidad de la demostración

El sistema MUST decidir el acceso a la página de demo a partir de la sesión verificada en el servidor. Una sesión demo vigente MUST conservar su espacio y vencimiento ante solicitudes repetidas de inicio. La interfaz del espacio demo MUST mostrar su fecha y hora de vencimiento.

#### Scenario: Retomar una demo vigente

- **WHEN** un visitante con una demo vigente abre `/demo` o vuelve a solicitar el inicio
- **THEN** el sistema MUST conservar el espacio y su fecha de vencimiento
- **AND** una solicitud repetida MUST conservar el cupo de creación y la cookie de sesión

#### Scenario: Abrir la demo con una cookie vencida

- **WHEN** un visitante abre `/demo` con una cookie que ya no corresponde a una sesión vigente
- **THEN** el sistema MUST mostrar el mismo flujo que a un visitante sin sesión, sujeto a la disponibilidad y a la cuota de creación

#### Scenario: Abrir la demo con una sesión de empresa

- **WHEN** una persona con sesión regular abre `/demo`
- **THEN** el sistema MUST dirigirla a su empresa activa o al selector de empresas si todavía no eligió una

#### Scenario: Acceder a la demo desde el inicio de sesión

- **WHEN** el inicio de sesión se muestra a un visitante sin sesión vigente y la solicitud tiene una IP confiable
- **THEN** la interfaz MUST ofrecer un enlace para probar la demo

#### Scenario: Consultar cuándo vence la demo

- **WHEN** un visitante está en el área de una demo vigente
- **THEN** el aviso MUST mostrar la fecha y hora de vencimiento en la zona horaria de Lima e indicar que los datos se eliminan al vencer
