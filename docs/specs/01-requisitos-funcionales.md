# 01 — Especificación de Requisitos Funcionales

**Estado:** Aprobado  
**Metodología:** Specification-Driven Development (SDD)

## 1. Decisiones confirmadas

| ID | Tema | Decisión confirmada |
|----|------|---------------------|
| **P-01** | Canon y traducción | Canon protestante de 66 libros, numeración de versículos según **Reina-Valera 1960 (RVR1960)**. |
| **P-02** | Relectura | Cada lectura se guarda como evento independiente en el historial; el progreso total cuenta únicamente **versículos únicos** leídos. |
| **P-03** | Estados de lectura | `Leído`, `En progreso`, `Relectura`. |
| **P-04** | Edición y borrado | Se permite editar y eliminar registros históricos con confirmación previa (eliminación física en SQLite). |
| **P-05** | Alcance del registro | Cada registro pertenece estrictamente a **un solo capítulo**, con un rango `versículo inicial` – `versículo final`. |
| **P-06** | Cálculo de progreso | Mostrar **ambos** indicadores: porcentaje de **versículos únicos leídos** y cantidad/porcentaje de **capítulos 100% completados**. |
| **P-07** | Idioma | Español estándar, con abreviaturas cortas para vistas compactas. |
| **P-08** | Navegador objetivo | Google Chrome en escritorio (`file://`). |
| **T-01** | Persistencia y SQLite | `sql-asm.js` (SQLite local compatible con `file://`) + IndexedDB para persistencia automática + exportación/importación de archivos `.sqlite`. |

> **Nota de escalabilidad:** En esta primera etapa la aplicación operará exclusivamente en el computador local del usuario. El diseño desacoplado y el uso de un archivo SQLite estándar facilitan una futura migración a backend, sincronización o versión web sin reescribir la lógica de dominio.

## 2. Requisitos funcionales (MVP)

- **RF-01 — Catálogo jerárquico:** Permitir explorar la estructura `Biblia → Testamento → Libro → Capítulo`, mostrando el total de capítulos y versículos de cada nivel (RVR1960).
- **RF-02 — Registro de lectura:** Crear un registro seleccionando libro, capítulo, versículo inicial, versículo final, fecha de lectura (`YYYY-MM-DD`) y estado (`Leído`, `En progreso`, `Relectura`). Campo opcional de notas.
- **RF-03 — Validación estricta:**
  - `verse_start >= 1`
  - `verse_end >= verse_start`
  - `verse_end <= verse_count` del capítulo seleccionado en el catálogo.
  - Fecha de lectura obligatoria en formato ISO válido (`YYYY-MM-DD`).
- **RF-04 — Referencia bíblica automática:** Generar y almacenar la referencia legible en español (ej. `Juan 3:16`, `Salmos 23:1-6`).
- **RF-05 — Historial de lectura:** Listar todos los registros ordenados por fecha de lectura descendente, con filtros por testamento, libro, estado y rango de fechas.
- **RF-06 — Edición y eliminación:** Editar registros existentes o eliminarlos previa confirmación explícita del usuario. Tras cada cambio se recalcula el progreso y se persiste en IndexedDB.
- **RF-07 — Cálculo de progreso:**
  - Fusión de intervalos numéricos de versículos leídos por capítulo (sin doble conteo).
  - Un capítulo se considera **100% completado** únicamente cuando la unión de sus intervalos cubre desde el versículo `1` hasta `verse_count`.
  - Agregar el progreso en cascada para libro, testamento y Biblia completa.
  - Los registros no implican lectura de contenido anterior ni posterior.
- **RF-08 — Respaldo y restauración:** Exportar la base de datos SQLite como archivo local `.sqlite` e importar un respaldo previo validando su integridad y versión de esquema antes de sobrescribir los datos actuales.
