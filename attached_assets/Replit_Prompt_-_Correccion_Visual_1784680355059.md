# Prompt de corrección visual — iQor "Offer Approval Workflow"

Pega esto en el agente de Replit. **Solo corrige lo visual indicado; no cambies la lógica ni el layout que ya funciona.** El objetivo es que se vea idéntico al diseño de referencia iQor.

## Problema raíz (lo más importante)

Casi todos los **íconos se están renderizando como cuadros grises / círculos vacíos**. Hay que reemplazar TODOS esos placeholders por íconos reales de contorno (usa `lucide-react` u otro set SVG consistente, tamaño 16–20px, `stroke-width` ~2, color heredado con `currentColor`). Ningún ícono debe verse como un cuadrado gris.

Corrige cada uno de estos puntos:

### 1. Stat cards (Total pending / Offer approval / Crossboarding)
- El círculo de color de la izquierda debe contener un **ícono blanco** (no un círculo vacío):
  - Total pending → ícono de aprobación/checklist (p. ej. `ClipboardCheck`).
  - Offer approval → `CheckCircle`.
  - Crossboarding → `Users`.
- Círculo 40px, fondo color `main` del tema, ícono blanco centrado.

### 2. Barra de búsqueda
- El cuadro gris a la izquierda del input debe ser un **ícono de lupa** (`Search`), color gris suave.

### 3. Botón Filters
- El cuadro azul antes del texto "Filters" debe ser un **ícono de filtro** (`SlidersHorizontal` o `Filter`), color navy. El botón es pill slate (`--navy-100`), texto navy 600.

### 4. Columnas Initiated / Target hire
- El cuadro gris antes de cada fecha debe ser un **ícono de calendario** (`Calendar`), 15–16px, gris suave. Formato de fecha `MM/DD/YYYY`.

### 5. Hiring manager (avatar)
- El círculo navy debe mostrar las **iniciales del manager en blanco, centradas** (p. ej. "KU", "MC"), font 11px 600. Ahora se ven cortadas/encimadas con el nombre: dale al avatar `flex:none`, 26px, y separa el nombre con `gap:8px`.

### 6. Columna Approvals (stepper)
- Cada paso es un **círculo de 24px conectado por una línea** de ~2px (`--border-neutral-soft`). Corrige:
  - Paso **approved**: círculo verde con **ícono de check blanco dentro** (ahora se ve verde vacío).
  - Paso **current**: círculo teal con **número** y un halo/glow suave (`box-shadow:0 0 0 3px rgba(0,139,158,.18)`).
  - Pasos **pending/waiting**: círculo blanco, borde gris, **número** gris dentro.
  - **rejected**: rojo con x blanca. **sentback**: amarillo con ícono undo. **delegated**: gris.
  - Conector visible entre cada círculo (no pegados). Luego el texto resumen: "2 of 4 · Paolo Garcia", "Denied by Victor Tan" (rojo), o pill verde "Completed".

### 7. Botones de Actions (lo más visible)
- Ahora se ven como **cuadrados sólidos** verde/rojo/navy. Deben ser **3 botones circulares de 34px, estilo outline**, con su ícono dentro:
  - **Approve**: fondo verde muy claro (`green subtle`), borde verde `soft`, **ícono check verde**. Tooltip "Approve".
  - **Deny**: fondo blanco, borde rojo `soft`, **ícono x rojo**. Tooltip "Deny".
  - **Change approver**: fondo blanco, borde gris, **ícono lápiz navy**. Tooltip "Change approver".
  - Bordes `border-radius:50%`, separados con `gap:8px`, alineados a la derecha. Deben tener el glyph SVG, no un cuadro de color.

### 8. Encabezados de la tabla
- Fondo slate `--navy-100`, texto navy 600 mayúsculas. Cada columna ordenable muestra una **flecha ↑/↓** real (usa `ArrowUp`/`ArrowDown` o el carácter, pero consistente) a la derecha del label. "Actions" sin flecha.

### 9. Drawer de detalle (segunda captura)
- El **botón cerrar** (arriba a la derecha) es un cuadro gris → debe ser un **ícono X** (`X`) en botón redondo transparente con hover gris.
- **Timeline superior en una sola línea**: círculos 24px con conectores **flexibles (`flex:1`)** que llenan el ancho, nombre (12–13px 600 navy) + estado debajo. El paso approved con check, el current con número + glow. Todos los aprobadores visibles sin cortar ni scroll.
- Botón **"View offer letter"**: en el diseño de referencia es **verde** con ícono de documento (en tu captura salió navy) → fondo `--green-500`, texto blanco, ícono `FileText`, alto 36px, en su propia fila alineado a la derecha.
- Tab **Approvers**: en cada aprobador, círculo de estado (approved verde con check / current teal con número / waiting gris con número) y **línea vertical** conectora. Para el paso actual, botones **Deny** (outline rojo pill) y **Approve** (navy o verde sólido pill) alineados a la derecha. Los títulos de sección (Summary) en **negrita navy mayúsculas**.

## Estilo de referencia (recordatorio)
- Color ancla navy `#001e44`; verde aprobar `#2f9e44`; rojo denegar/overdue `#e53855`; teal paso actual `#008b9e`; amarillo sent back `#f2b705`; violet Crossboarding.
- Tipografía Aptos, pesos 400/500/600; radios 16/8/pill; sombras muy suaves; **sin emojis**; sentence case.

## Criterio de aceptación
Ningún ícono se ve como cuadro gris; los botones de acción son círculos outline con glyph; el stepper muestra check/número/glow correctos; los avatares muestran iniciales; y el drawer coincide con la referencia (cerrar = X, timeline en una línea, View offer letter verde, botones Deny/Approve correctos).
