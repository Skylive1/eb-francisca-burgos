# Diagramas del colegio · 8 de diciembre de 2026

Para ver el sistema en conjunto, abre el **[modelo entidad–relación del proyecto](Modelo-tecnico.pdf)**. Reúne las 24 entidades y las 27 referencias identificadas en las operaciones comprobadas. Seis tablas aparecen separadas porque carecen de relaciones declaradas con las demás en este modelo. La revisión corresponde al código `d2434be`.

[Descargar el paquete completo](Diagramas.zip) · [Consultar la evidencia de las 46 fichas anteriores](Verificacion.pdf)

## Flujos por módulo

| Documento | Alcance | Editable |
| --- | --- | --- |
| [Portal y API](Flujos-por-modulo.pdf) | Ocho recorridos públicos. Cada ficha termina en el último paso comprobado. | [draw.io](Flujos-por-modulo.drawio) |
| [Operaciones por rol](Operaciones-SQL.pdf) | Dieciséis recorridos comprobados en Supabase con transacciones revertidas. Queda pendiente recorrer los paneles con cuentas de ensayo. | [draw.io](Operaciones-SQL.drawio) |

El ZIP incluye cada flujo por separado en PDF, PNG y SVG. Los índices de los dos libros permiten abrir cada ficha. Retos y gestión del cafetín quedan fuera del proyecto.

## Entidades y relaciones

- **Modelo del proyecto** en [PDF](Modelo-tecnico.pdf), [PNG](Modelo-tecnico.png), [SVG](Modelo-tecnico.svg), [draw.io](Modelo-tecnico.drawio) y [Mermaid](Modelo-tecnico.mmd). El [diccionario](Diccionario-de-datos.pdf) detalla campos, claves, nulabilidad y restricciones repetidas. El modelo se limita a las operaciones con evidencia.
- **Vista pública de la portada** en [PDF](Modelo-general.pdf), [PNG](Modelo-general.png), [SVG](Modelo-general.svg), [draw.io](Modelo-general.drawio) y [Mermaid](Modelo-general.mmd). Noticias y eventos se consultan por separado. El nombre de archivo se conserva para mantener los enlaces anteriores.

## Qué se comprobó

- Noticias respondió 200 con JSON. Contacto y Admisiones rechazaron cuerpos vacíos con 400. La inserción de admisión se verificó por SQL y se revirtió. No se presentó una solicitud real ni se envió su aviso.
- Contacto preparó la plantilla original de EmailJS. La prueba directa desde servidor recibió 403 antes del envío. El formulario utiliza el SDK de navegador. Quedan pendientes su confirmación y la recepción en el buzón.
- Los listados de materias identifican la relación del instructor. La consulta anónima devuelve 401 y ya no presenta la ambigüedad anterior. Falta comprobar los listados con sesión.
- Administración puede cambiar los lapsos. Se verificaron el bloqueo de escritura docente en un lapso cerrado y la lectura del alumno. Los tres lapsos quedaron abiertos como antes de la prueba. Revisión admite escritura docente mientras haya algún lapso abierto.
- Pasaron la compilación, 23 pruebas automatizadas y la comprobación local de la API. Las pruebas de acceso público confirmaron 20 lecturas denegadas y tres rechazos de operaciones protegidas. Véase la guía de seguridad en `docs/SEGURIDAD-AULA.md` del repositorio.

## Regeneración

Con Python 3.11 o posterior y PyMuPDF 1.28.2, ejecutar `python fuentes/generar.py` desde esta carpeta. Guardar antes las ediciones manuales de draw.io. El generador usa la evidencia de [flujos](fuentes/flujos.txt), [operaciones](fuentes/operaciones.txt), [esquema](fuentes/esquema.txt) y [revisión](fuentes/revision.txt). Para repetir las pruebas del sistema, seguir la guía de seguridad.
