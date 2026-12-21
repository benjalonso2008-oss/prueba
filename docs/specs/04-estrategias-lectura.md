# 04 — Especificación de Estrategias de Lectura

**Estado:** Aprobado (PE-01 y PE-02 confirmadas)

## 1. Objetivo
Permitir definir, almacenar y alternar entre **múltiples estrategias de lectura** (planes de ordenamiento por etapas y libros), manteniendo intacto el historial y el progreso real registrado en `reading_logs`.

## 2. Decisiones confirmadas
- Una estrategia define el **orden sugerido y la agrupación en etapas** de los libros bíblicos.
- El usuario puede registrar **diferentes estrategias** y cambiar la estrategia activa en cualquier momento.
- **Rigor de progreso:** Cambiar de estrategia **no** modifica ni borra los registros de lectura. El avance de cada etapa y libro de la estrategia se calcula exclusivamente a partir de `reading_logs` (versículos únicos y capítulos completados).

## 3. Estrategia inicial incluida (semilla)
**Nombre:** *Plan por Etapas (Jesús → Historia → Madurez)*  
Cubre los 66 libros del canon RVR1960 distribuidos en 7 etapas:

1. **Etapa 1 — Jesús y la Iglesia:** Juan, Marcos, Lucas, Mateo, Hechos.
2. **Etapa 2 — Fundamentos de la fe:** Romanos, Efesios, Filipenses, Colosenses, Gálatas, Santiago, 1 Pedro, 1 Juan.
3. **Etapa 3 — Sabiduría y vida espiritual:** Salmos, Proverbios, Job, Eclesiastés, Cantares, Lamentaciones.
4. **Etapa 4 — Pentateuco:** Génesis, Éxodo, Levítico, Números, Deuteronomio.
5. **Etapa 5 — Historia de Israel:** Josué, Jueces, Rut, 1 Samuel, 2 Samuel, 1 Reyes, 2 Reyes, 1 Crónicas, 2 Crónicas, Esdras, Nehemías, Ester.
6. **Etapa 6 — Los Profetas:** Isaías, Jeremías, Ezequiel, Daniel, Oseas, Joel, Amós, Abdías, Jonás, Miqueas, Nahúm, Habacuc, Sofonías, Hageo, Zacarías, Malaquías.
7. **Etapa 7 — Madurez cristiana y Apocalipsis:** 1 Corintios, 2 Corintios, 1 Tesalonicenses, 2 Tesalonicenses, 1 Timoteo, 2 Timoteo, Tito, Filemón, Hebreos, 2 Pedro, 2 Juan, 3 Juan, Judas, Apocalipsis.

## 4. Modelo de datos propuesto (SQLite)

```sql
CREATE TABLE IF NOT EXISTS reading_strategies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    is_active INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS strategy_stages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    strategy_id INTEGER NOT NULL REFERENCES reading_strategies(id) ON DELETE CASCADE,
    stage_order INTEGER NOT NULL,
    name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS strategy_books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stage_id INTEGER NOT NULL REFERENCES strategy_stages(id) ON DELETE CASCADE,
    book_id INTEGER NOT NULL REFERENCES books(id),
    sort_order INTEGER NOT NULL,
    UNIQUE(stage_id, book_id)
);
```

- La estrategia activa se marca con `is_active = 1` (o se almacena su `id` en `schema_meta` como `active_strategy_id`).
- Una migración incremental en `schema.js` creará estas tablas sin afectar las bases existentes en IndexedDB.

## 5. Propuesta de UI (nueva pestaña "Estrategias")
- Selector de estrategia activa (lista de estrategias registradas).
- Vista de etapas en orden con progreso por **etapa** y por **libro** (versículos únicos `%` y capítulos completados `X/Y`).
- Indicador de **siguiente libro/capítulo pendiente** según la estrategia activa.
- Botón **+ Nueva estrategia** para crear estrategias personalizadas (nombre, etapas y selección ordenada de libros).
- Exportación/importación `.sqlite` ya incluye automáticamente estas tablas.

## 6. Criterios de aceptación
- **CA-E01:** Al abrir la app, existe al menos la estrategia inicial *Plan por Etapas* con sus 7 etapas y 66 libros en el orden exacto.
- **CA-E02:** El progreso mostrado en cada etapa refleja exactamente el avance real de `reading_logs` (sin doble conteo).
- **CA-E03:** Al crear una segunda estrategia y activarla, cambia el orden visual y el siguiente libro sugerido, **sin perder ni alterar** el historial de lectura.
- **CA-E04:** Al cerrar y reabrir Chrome, la estrategia activa y las estrategias personalizadas persisten en IndexedDB.
- **CA-E05:** Al exportar e importar `.sqlite`, se conservan todas las estrategias y la estrategia activa.

## 7. Preguntas pendientes
- **PE-01:** ¿Además de seleccionar la estrategia activa y ver el progreso por etapas, quieres poder **crear/editar estrategias personalizadas** directamente desde la interfaz en esta misma etapa?
- **PE-02:** ¿Te sirve que en *Resumen* se muestre una tarjeta con el **siguiente libro pendiente** según la estrategia activa?
