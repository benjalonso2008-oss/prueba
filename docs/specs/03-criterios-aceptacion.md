# 03 — Criterios de Aceptación (MVP)

**Estado:** Aprobado

Cada criterio debe comprobarse manualmente abriendo `index.html` directamente en Google Chrome mediante `file://` y sin conexión a internet.

- **CA-01 (Arranque local offline):** Al abrir `index.html` con doble clic (`file://`), la aplicación carga sin errores en la consola de DevTools y muestra los 2 testamentos y 66 libros (RVR1960).
- **CA-02 (Progreso parcial estricto):** Al registrar `Génesis 1:1-5` con estado `Leído`, el progreso del capítulo 1 (31 versículos) muestra `5 / 31` (`16.1%`) y `0` capítulos completados.
- **CA-03 (Sin doble conteo):** Al registrar `Génesis 1:4-10`, el historial muestra **2 registros**, mientras que el progreso único del capítulo refleja `10 / 31` versículos (`32.3%`).
- **CA-04 (Capítulo completado):** Al cubrir todos los versículos de un capítulo (ej. `Salmos 117:1-2` o completar `Génesis 1:11-31` tras lo anterior), el contador de capítulos completados se incrementa en `1`.
- **CA-05 (Validación de límites):** Al intentar registrar un versículo mayor al total del capítulo (ej. `Génesis 1:1-50`) o `versículo final < versículo inicial`, el sistema rechaza la operación con un mensaje claro.
- **CA-06 (Edición y borrado):** Al editar el rango o eliminar un registro previa confirmación, el historial y los indicadores de progreso se recalculan inmediatamente.
- **CA-07 (Persistencia entre sesiones):** Al cerrar y volver a abrir la pestaña/navegador en `file://`, los registros y el progreso permanecen intactos.
- **CA-08 (Respaldo y restauración):** Al exportar `.sqlite`, eliminar los registros (o limpiar IndexedDB) e importar el archivo exportado, el historial y el progreso se restauran exactamente igual.
