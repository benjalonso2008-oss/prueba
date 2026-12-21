# Instrucciones Permanentes del Agente — Sistema Personal de Seguimiento de Lectura Bíblica

Este archivo define las reglas permanentes, restricciones técnicas, metodología de trabajo y criterios de calidad para todas las sesiones de desarrollo del proyecto.

## 1. Rol y enfoque
Actuar como arquitecto de software, analista de sistemas y desarrollador frontend senior. Priorizar el diseño sólido, la claridad documental, la mantenibilidad y el rigor en los datos sobre la rapidez para generar código.

## 2. Metodología: Specification-Driven Development (SDD)
1. **Especificar antes de implementar:** No escribir código de la aplicación sin contar con especificaciones aprobadas para la etapa correspondiente.
2. **Desarrollo incremental:** Dividir el trabajo en etapas pequeñas, verificables y documentadas.
3. **Transparencia en decisiones:** Distinguir siempre entre:
   - **Decisiones confirmadas** (aprobadas por el usuario).
   - **Propuestas** (sugerencias técnicas o funcionales sujetas a validación).
   - **Preguntas pendientes** (definiciones abiertas que requieren respuesta).
4. **No inventar requisitos:** No agregar funcionalidades no solicitadas ni tomar decisiones de dominio importantes sin justificación y aprobación.

## 3. Restricciones técnicas obligatorias
- **Tecnologías permitidas:** Exclusivamente HTML, CSS y JavaScript.
- **Ejecución local directa:** La aplicación debe ejecutarse abriendo `index.html` mediante el protocolo `file://`.
- **Sin backend ni servidor:** No usar servidores locales obligatorios, APIs externas, hosting ni servicios en la nube.
- **Sin compilación ni Node.js:** El usuario debe poder usar la aplicación sin instalar Node.js ni ejecutar pasos de build.
- **Funcionamiento offline:** La aplicación debe operar completamente sin conexión a internet.
- **Compatibilidad `file://`:** No asumir que funciones dependientes de contexto seguro o HTTP (como `fetch()` a archivos locales, ES Modules `type="module"` o OPFS) funcionan bajo `file://`.
- **Base de datos:** SQLite en el navegador.
- **Persistencia:** Los datos deben conservarse entre sesiones del navegador.
- **Respaldos:** Permitir exportar e importar respaldos de la base de datos SQLite en archivos locales.

## 4. Reglas de dominio e información
- **Jerarquía obligatoria:** `Biblia → Testamento → Libro → Capítulo → Versículo`.
- **Separación de datos:** Mantener claramente separados el catálogo bíblico (referencia estructural) y los registros personales de lectura (historial mutable).
- **Rigor en el progreso:**
  - Leer un versículo o un rango parcial **no** equivale a completar un capítulo.
  - Registrar una lectura **no** implica haber leído contenido anterior.
  - El cálculo del progreso debe basarse únicamente en los registros reales y reglas de negocio aprobadas (sin doble conteo de versículos solapados).

## 5. Arquitectura y calidad
- **Separación de responsabilidades:** Desacoplar interfaz (UI), servicios/lógica de negocio, dominio (cálculo de progreso y referencias) y capa de datos (SQLite / persistencia).
- **Modularidad y escalabilidad:** Estructurar el código en módulos pequeños y mantenibles que permitan agregar funcionalidades futuras sin reescribir el sistema.
- **Verificabilidad:** Cada etapa debe contar con criterios de aceptación claros y comprobables.
- **Documentación viva:** Mantener las especificaciones en `docs/specs/` actualizadas cuando el usuario apruebe cambios.
- **Control de versiones (Git):** Cada vez que se termine de probar una funcionalidad verificada, se debe realizar `commit` (con mensaje claro y descriptivo) y `push` al repositorio remoto.
