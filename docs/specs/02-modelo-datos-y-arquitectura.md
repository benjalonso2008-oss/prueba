# 02 — Modelo de Datos y Arquitectura Técnica

**Estado:** Aprobado  
**Protocolo objetivo:** `file://` (Google Chrome, offline, sin build)

## 1. Modelo de datos (SQLite)

Separación estricta entre el **catálogo bíblico** (referencia estática) y los **registros personales** (datos mutables).

### A. Catálogo bíblico (RVR1960, 66 libros)

```sql
CREATE TABLE testaments (
    id INTEGER PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,      -- 'AT', 'NT'
    name TEXT NOT NULL,             -- 'Antiguo Testamento', 'Nuevo Testamento'
    sort_order INTEGER NOT NULL
);

CREATE TABLE books (
    id INTEGER PRIMARY KEY,
    testament_id INTEGER NOT NULL REFERENCES testaments(id),
    code TEXT NOT NULL UNIQUE,      -- 'GEN', 'EXO', ..., 'REV'
    name TEXT NOT NULL,             -- 'Génesis', ...
    abbrev TEXT NOT NULL,           -- 'Gén.', ...
    sort_order INTEGER NOT NULL,
    chapter_count INTEGER NOT NULL
);

CREATE TABLE chapters (
    id INTEGER PRIMARY KEY,
    book_id INTEGER NOT NULL REFERENCES books(id),
    chapter_number INTEGER NOT NULL,
    verse_count INTEGER NOT NULL,
    UNIQUE(book_id, chapter_number)
);
```

### B. Registros personales de lectura

```sql
CREATE TABLE reading_statuses (
    id INTEGER PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,      -- 'READ', 'IN_PROGRESS', 'REREAD'
    label TEXT NOT NULL             -- 'Leído', 'En progreso', 'Relectura'
);

CREATE TABLE reading_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_id INTEGER NOT NULL REFERENCES books(id),
    chapter_id INTEGER NOT NULL REFERENCES chapters(id),
    verse_start INTEGER NOT NULL CHECK (verse_start >= 1),
    verse_end INTEGER NOT NULL CHECK (verse_end >= verse_start),
    reference_text TEXT NOT NULL,
    read_date TEXT NOT NULL,        -- ISO 'YYYY-MM-DD'
    status_id INTEGER NOT NULL REFERENCES reading_statuses(id),
    notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT
);

CREATE INDEX idx_reading_logs_chapter ON reading_logs(chapter_id);
CREATE INDEX idx_reading_logs_date ON reading_logs(read_date DESC);
```

### C. Metadatos del sistema

```sql
CREATE TABLE schema_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
-- Claves iniciales: schema_version = '1', canon_version = 'RVR1960'
```

## 2. Arquitectura modular (sin `type="module"` ni `fetch()`)

Para compatibilidad total con `file://`, los scripts se cargan con etiquetas `<script>` clásicas bajo un único espacio de nombres global: `window.BibleTracker`.

```text
/
├── agents.md
├── index.html
├── docs/specs/
│   ├── 01-requisitos-funcionales.md
│   ├── 02-modelo-datos-y-arquitectura.md
│   └── 03-criterios-aceptacion.md
├── assets/
│   ├── css/
│   │   ├── tokens.css          # Variables visuales
│   │   └── app.css             # Layout y componentes
│   └── vendor/
│       └── sql-asm.js          # SQLite local en JS puro (sin fetch ni CORS)
└── js/
    ├── core/
    │   ├── config.js           # Constantes y versión de esquema
    │   └── events.js           # Bus de eventos simple
    ├── db/
    │   ├── sqlite-client.js    # Apertura, queries y exportación binaria
    │   ├── persistence.js      # Guardado/carga del Uint8Array en IndexedDB
    │   ├── schema.js           # DDL y migraciones
    │   └── seed-catalog.js     # Catálogo RVR1960 (66 libros y conteo de versículos)
    ├── repositories/
    │   ├── catalog-repo.js     # Consultas de solo lectura
    │   └── reading-repo.js     # CRUD de reading_logs
    ├── domain/
    │   ├── reference-parser.js # Formateo y validación de referencias
    │   └── progress-engine.js  # Fusión de intervalos y cálculo de avance
    ├── services/
    │   ├── reading-service.js  # Casos de uso y reglas de negocio
    │   └── backup-service.js   # Exportación/importación .sqlite
    └── ui/
        ├── app.js              # Coordinación de vistas
        └── views/              # Resumen, registro, historial, respaldo
```

## 3. Flujo de persistencia y respaldo

1. **Inicio:** `persistence.js` intenta cargar el `Uint8Array` guardado en IndexedDB.
   - Si existe, `sqlite-client.js` abre la base con `new SQL.Database(bytes)`.
   - Si no existe, crea la base vacía, ejecuta `schema.js` y pobla `seed-catalog.js`.
2. **Escritura:** Tras cada `INSERT`, `UPDATE` o `DELETE`, `persistence.js` persiste el `db.export()` actualizado en IndexedDB.
3. **Exportación:** Descarga directa del `Uint8Array` como `biblia-respaldo-YYYY-MM-DD.sqlite`.
4. **Importación:** Lee el archivo con `FileReader`, valida que SQLite pueda abrirlo y que contenga `schema_meta`, solicita confirmación y reemplaza la base en memoria e IndexedDB.
