# Diagramas de la plataforma escolar

U.E.P. Francisca Elena Burgos · 8 de diciembre de 2026 · Código revisado en `53095bb`

## Consultar

- [Flujos por módulo](Flujos-por-modulo.pdf) contiene un índice interactivo y 52 procesos. Seleccione el número al pie para regresar. Cada ficha identifica el actor, una decisión principal, los resultados, los datos y el código correspondiente.
- [Modelo entidad-relación general](Modelo-general.pdf) reúne 30 tablas de `public`, una de `aula_private` y la referencia a `auth.users`. También está disponible en [PNG](Modelo-general.png) y [SVG](Modelo-general.svg).
- [Diccionario de datos](Diccionario-de-datos.pdf) detalla campos, tipos, claves y nulabilidad. La primera página muestra vínculos que gestiona la aplicación. La última explica las restricciones repetidas del catálogo.
- [Descargar el paquete completo](Diagramas.zip) para obtener además cada flujo por separado en PDF, PNG y Mermaid.

## Cobertura

| Área | Fichas |
| --- | --- |
| Portal público | 01 a 05 |
| Acceso y cuentas | 06 a 11 |
| Enseñanza y evaluación | 12 a 24 |
| Comunicación y acompañamiento | 25 a 31 |
| Administración y servicios | 32 a 40 |
| Cafetín | 41 a 43 |
| Componentes complementarios | 44 a 50 |
| Servicios técnicos | 51 y 52 |

Un módulo puede ocupar varias fichas cuando intervienen distintos actores u operaciones. Los flujos describen las decisiones principales del código. Algunos componentes son complementarios o tienen integración parcial. En particular, el catálogo consultado no contenía `cafeteria_inventory`, `cafeteria_orders` ni `challenge_submissions`. Las becas y el inventario institucional usan almacenamiento del navegador.

El modelo físico agrupa las flechas que comparten origen y destino. Cada campo FK conserva su nombre y el signo ? indica que admite NULL. El archivo Mermaid separa los vínculos por campo. El catálogo documenta estructura y omite los registros personales.

## Editar y reconstruir

Abra [los flujos](Flujos-por-modulo.drawio) o [el modelo y el mapa lógico](Modelo-general.drawio) en diagrams.net. Cada pestaña es editable. También puede modificar el [modelo Mermaid](Modelo-general.mmd).

Para regenerar la entrega, edite las fuentes en `fuentes/` y ejecute desde esta carpeta con Python 3.11 o posterior y PyMuPDF 1.28.2.

```sh
python -m pip install PyMuPDF==1.28.2
python fuentes/generar.py
```

El generador funciona sin conexión a la base. Sobrescribe los documentos derivados, incluidos los archivos draw.io. Guarde aparte cualquier edición manual. Si cambia el esquema o el número de procesos, ajuste también las posiciones, las leyendas y las comprobaciones del generador.

En `flujos.txt` cada línea de proceso contiene título, actor, código, datos, dos pasos, decisión, dos ramas de cuatro campos y una nota. En `esquema.txt` cada fila contiene tabla, descripción y campos. El signo > introduce destinos de claves foráneas. Los tipos abreviados, claves compuestas y pares únicos se definen en el generador.
