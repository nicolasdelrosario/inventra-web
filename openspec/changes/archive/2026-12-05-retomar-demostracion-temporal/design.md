# Design

## Context

El proxy distingue las rutas públicas mediante la presencia de la cookie. El servidor verifica la firma, la membresía y el vencimiento en la base de datos. El vencimiento de la demo ya forma parte de la sesión resuelta.

## Goals

Permitir que el visitante vuelva a la demo vigente o cree una nueva después del vencimiento sin administrar cookies. Mantener las decisiones de acceso y el vencimiento en el servidor.

## Decisions

- El proxy permite que `/demo` llegue a la página, donde se resuelve si el visitante puede iniciar la demo o debe volver a su empresa.
- El controlador devuelve el vencimiento original cuando recibe una sesión demo vigente. La creación queda reservada a solicitudes sin sesión válida y sigue aplicando el límite por IP.
- El aviso reutiliza el formato local de fechas y marca el momento de vencimiento con un elemento `time`. El inicio de sesión muestra un enlace secundario si se puede iniciar la demo.

## Risks / Trade-offs

La continuidad de una solicitud repetida depende de que el navegador ya haya recibido la cookie. Una solicitud sin sesión todavía se procesa como una creación y queda sujeta a la cuota existente.
