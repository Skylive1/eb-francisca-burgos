# Instalación en Francisco · 10 de diciembre de 2026

Proyecto Supabase `tuxjcgefwoeyfkjbraur`. Se usó la sesión autorizada del panel. Primero se ensayó la transacción completa con reversión. Después se instaló la actualización de `aula-segura`, se comprobó su código tras recargar y se confirmaron las tres migraciones juntas. Una consulta independiente verificó que los cambios persistieran.

| Migración aplicada | Comprobación |
|---|---|
| `20261210133000_matricula_bienestar.sql` | Las funciones de matrícula y seguimiento están disponibles para sesiones autenticadas y denegadas al acceso anónimo. Conservan la comprobación administrativa interna. |
| `20261210140000_cuestionarios.sql` | Una clave separada. Ninguna solución en las preguntas que recibe el estudiante. La transacción cotejó las respuestas originales y la nota del intento histórico. Se rechazó el permiso de escritura directa de intentos. |
| `20261210153000_pagos.sql` | Se conservaron los dos movimientos. Los dos contenedores privados siguen sin acceso público. |

Se encontraron las 16 políticas previstas. En una transacción de solo lectura se simuló el rol autenticado con un perfil estudiantil existente. La consulta confirmó que no veía claves, reportes de Bienestar, pagos de otra cuenta ni archivos del contenedor de inscripciones. No se copiaron expedientes al repositorio ni se enviaron correos durante esta operación.

## Continuidad

- **No reaplicar estos archivos en Francisco.** Se ejecutaron en el editor SQL. Antes del cambio no existía la tabla de historial de Supabase CLI. No se creó un historial artificial. Conciliar los seis archivos con el esquema real antes de automatizar migraciones. Para repetir las comprobaciones usar [la consulta de solo lectura](../tests/verificar-instalacion.sql).
- Se retiró la regla temporal de Vercel. Quienes ya tenían el portal abierto deben recargarlo para usar el nuevo método de entrega de cuestionarios.
- La simulación SQL no cubre un inicio de sesión de extremo a extremo. Quedan por probar con cuentas autorizadas las cargas, la entrega simultánea, las notificaciones y el ciclo de credenciales. La prueba de correo sigue aplazada.
- Revocar la clave antigua de Gemini y configurar el tutor en el servidor. Revisar por separado la función heredada `clever-action`. No se modificó. El modelo de datos anterior aún requiere incorporar `quiz_keys`.
