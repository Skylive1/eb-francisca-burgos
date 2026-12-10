# Cuestionarios y calificación

Francisco ya tiene aplicada la migración `20261210140000_cuestionarios.sql`. En otros entornos coordina su instalación con la actualización de los portales. El cliente anterior deja de poder guardar intentos directamente.

El editor envía preguntas y opciones. Antes de guardar, PostgreSQL separa las soluciones en `quiz_keys`, vinculada por `quiz_id` a `tasks.id`. La política de lectura comprueba al docente asignado y la revisión de la actividad. El estudiante recibe preguntas y opciones. Al responder, `submit_quiz` verifica la matrícula, la revisión y las opciones, calcula el resultado y registra el intento y su auditoría. Solo admite un intento por estudiante y actividad. Una edición concurrente obliga a recargar.

Los intentos anteriores conservan su nota y quedan con `graded_on_server=false`. Una respuesta que ya se compartió con clientes antiguos puede seguir siendo conocida. Para evaluaciones sensibles, prepara preguntas nuevas. La duración mostrada no equivale a un límite de tiempo controlado por el servidor.

Antes de instalar, respalda la base y ensaya con una copia. Revisa ejercicios sin solución válida y pares repetidos de estudiante y cuestionario. Si falla la conversión o el índice único, resuelve los casos con el docente sin descartar intentos y repite la migración completa. Evita volver al cliente antiguo o restaurar permisos de escritura directa.

La prueba `tests/quizzes.sql` se ejecuta en la base desechable de `tests/isolated-db.cjs`. Tras desplegar, comprueba con dos sesiones de ensayo la edición, la entrega, el rechazo de un segundo intento y la invisibilidad de las claves para el estudiante.
