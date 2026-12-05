## Design

Acceso lee `TEST_ACCESS_DATABASE_URL` y Recuperación HTTP lee `TEST_RECOVERY_HTTP_DATABASE_URL`. Las variables específicas prevalecen sobre `TEST_DATABASE_URL`, que conserva su función para las invocaciones focalizadas previas y las suites multiempresa. Cada suite mantiene los controles de loopback, nombre de base y autorización de preparación. Para Recuperación HTTP también se conserva el opt-in dedicado.

La prueba de restablecimiento por SMTP comprueba la redirección del selector de empresa a la creación cuando la cuenta carece de membresías, conforme al flujo de onboarding vigente.

La prueba del enlace de recuperación usa `RECOVERY_HANDOFF_TEST_URL` contra un servidor local. Para usar HTTP, el servidor se ejecuta en modo desarrollo y su `APP_URL` coincide con ese origen.
