# Prompt para Replit — iQor "Offer Approval Workflow"

Copia y pega todo lo de abajo en el agente de Replit.

---

## Objetivo

Construye una aplicación web de una sola pantalla llamada **Offer Approval Workflow** (Talent Management de iQor): un dashboard donde un aprobador ve las solicitudes de aprobación de ofertas y puede **aprobar**, **denegar** o **cambiar de aprobador (delegar)**. Debe verse muy profesional, moderno, denso y escalable a cientos de solicitudes.

**Stack sugerido:** React + Vite + TypeScript, sin librería de UI externa (todo con CSS/estilos propios y variables CSS). No uses Material UI, Tailwind ni Bootstrap: replica los estilos con tokens CSS como abajo. Puede ser un solo `App.tsx` + componentes.

---

## 1. Fundamentos de marca y diseño (iQor Design System)

**Voz:** profesional, directa, cercana. Sentence case en todo (títulos, botones, nav). Sin emojis. Números en cifras.

**Tokens de color (define como variables CSS `:root`):**
```css
--navy-25:#f8f8f8; --navy-50:#e2e7ed; --navy-100:#b2bbc7; --navy-200:#8c9aab;
--navy-300:#596d85; --navy-400:#334b69; --navy-500:#001e44;   /* color ancla */
--grey-0:#ffffff; --grey-25:#fcfcfc; --grey-50:#f5f5f5; --grey-100:#f0f0f0;
--grey-200:#d9d9d9; --grey-300:#bdbdbd; --grey-400:#8c8c8c;
--red-500:#e53855; --red-600:#c62a45;           /* errores / denegar / overdue */
--green-500:#2f9e44; --green-600:#268239;        /* aprobar / completado */
--teal-500:#008b9e; --teal-600:#00707f;          /* paso actual / Offer Approval */
--yellow-500:#f2b705; --yellow-700:#8a6a00;      /* sent back */
--violet:#7048e8;                                /* Crossboarding (tag/data-viz) */
/* neutrales semánticos */
--text-primary:#001e44; --text-neutral-main:#334b69; --text-neutral-soft:#6b7787; --text-neutral-hard:#1a2b45;
--border-neutral-soft:#e2e7ed; --border-primary-soft:#b2bbc7;
--radius-16:16px; --radius-12:12px; --radius-8:8px; --radius-pill:999px;
--shadow-1:0 1px 2px rgba(0,0,0,.06); --shadow-3:0 6px 16px rgba(0,0,0,.12); --shadow-5:0 16px 40px rgba(0,0,0,.18);
```
La paleta extendida (green/teal/yellow/violet/red) tiene 3 tintes por color: `subtle` (fondo muy claro), `soft` (borde/fondo claro), `main` (color pleno), `hard` (texto oscuro). Genéralos con `color-mix` o valores manuales.

**Tipografía:** fuente **Aptos** (usa fallback `-apple-system, "Segoe UI", Roboto, sans-serif` si no está disponible). Pesos 400/500/600. Títulos 600, labels 12–13px, eyebrows en mayúsculas con letter-spacing 0.06–0.08em.

**Forma:** tarjetas radius 16, inputs radius 8, chips/botones/pills radius pill. Bordes 1px `--border-neutral-soft`. Sombras muy sutiles. Sin gradientes.

**Animación:** 120–200ms ease para hover/estado; 240–320ms para entradas (drawer, modal, toast) con `cubic-bezier(0.2,0,0,1)`.

**Iconos:** usa un set de contorno consistente (p. ej. lucide-react): check, x, edit/pencil, calendar, search, filter, chevron, warning, clock, users, chevron-right, expand/collapse. Tamaño 16–20px. Nunca emojis.

---

## 2. Layout general

Pantalla completa `height:100vh`, dos zonas:

**A) Sidebar izquierdo (rail colapsable)**
- Ancho 244px expandido / 72px colapsado, transición 220ms.
- Header: ícono circular de iQor (usa un placeholder circular navy con una "i" o "q") + texto en dos líneas **TALENT / MANAGEMENT** (navy-500, 600). Botón toggle (ícono sidebar) a la derecha del logo cuando está expandido; cuando está colapsado el toggle va centrado debajo del logo.
- Un solo ítem de navegación: **Offer approvals** (activo, fondo navy-500, texto blanco, ícono). En colapsado solo el ícono centrado con tooltip.

**B) Contenido principal (scroll propio)**
1. **Topbar:** barra de búsqueda global (pill gris claro), ícono de campana con badge, ícono de ayuda, avatar circular con iniciales.
2. **Título:** "Approvals dashboard" (h1 grande navy) + subtítulo "Offer template: Salaried / Non agent".
3. **Tab activo:** "Offer approval template" con un badge de conteo (círculo navy).
4. **Stat cards (3):** ver §3.
5. **Toolbar:** ver §4.
6. **Tabla de solicitudes:** ver §5.
7. **Drawer de detalle:** ver §6.
8. **Modales** de aprobar/denegar/delegar + **toast**: ver §7.

---

## 3. Stat cards (tarjetas de resumen / filtro rápido)

Fila de 3 tarjetas compactas (grid 3 columnas, gap 12, alto ~64px). Cada una es un botón clickable que filtra la tabla:
- Layout horizontal: **ícono circular de color (40px, fondo color `main`, ícono blanco)** + **label (14px, 600, color del tema)** + spacer + (opcional pill roja "N Overdue") + **número grande (26px, 700)**.
- Fondo de tarjeta: tinte `subtle` del color; borde 1px `soft`. Activa: borde 2px `main` + sombra.
- Las tres:
  1. **Total pending** — tema navy — ícono aprobación — cuenta total. Badge "N Overdue" si hay vencidas.
  2. **Offer approval** — tema teal — ícono check-circle — cuenta de tipo "Offer Approval".
  3. **Crossboarding** — tema violet — ícono users — cuenta de tipo "Crossboarding".
- Al hacer click, filtra la tabla por esa categoría (toggle "all"/tipo).

---

## 4. Toolbar

Fila con `justify-content:space-between`:
- **Búsqueda** (izquierda, ancho fijo ~420px, pill blanco borde soft, alto 44px): ícono lupa + input "Search by applicant, job title, offer ID, or approver". Filtra por nombre/puesto/offer ID/aprobador.
- **Botón Filters** (derecha, pill slate `--navy-100`, texto navy 600, ícono filtro, alto 44px): abre el modal de filtros. Muestra un punto rojo si hay filtros activos.
- **No hay dropdown de Sort** — el orden se hace desde los encabezados de la tabla (§5).

**Modal de Filtros** (§7 estilo): grid de 6 campos → Request type, Status, Hiring manager, Location, Target hire date, Recruiter (selects/inputs). Botones "Reset" y "Apply filters".

---

## 5. Tabla de solicitudes (lo central)

Tabla tipo data-grid, **una fila por solicitud**, con scroll horizontal si la pantalla es angosta (min-width ~1180px del grid interno; nunca cortar texto: preferir scroll).

**Encabezado (sticky, fondo slate `--navy-100`, texto navy 600 mayúsculas):** cada columna es un botón de orden con flecha ↑/↓ (excepto Actions). Al hacer click ordena asc/desc por esa columna.
Columnas (grid): 
`Applicant | Initiated | Target hire | Hiring manager | Approvals | Status | Actions`
con anchos aprox: `minmax(200px,1.3fr) minmax(104px,.55fr) minmax(104px,.55fr) minmax(140px,.85fr) minmax(280px,2fr) minmax(110px,.6fr) 126px`, gap 12.

**Cada fila:**
- Borde izquierdo 4px con color de acento según tipo (violet=Crossboarding, teal=Offer Approval). Zebra: filas alternas fondo `--grey-50`.
- **Applicant:** nombre (16px, 600, navy, clickable → abre drawer) en línea 1; en línea 2 un **chip de tipo** pequeño (pill, tinte del acento) + puesto (12px gris, con elipsis).
- **Initiated / Target hire:** cada una en su columna, ícono calendario + fecha `MM/DD/YYYY`.
- **Hiring manager:** avatar circular 26px navy con iniciales + nombre.
- **Approvals (columna ancha):** un **stepper compacto horizontal** = círculos de estado (24px) conectados por líneas, seguido de un **resumen** de texto:
  - Estados de cada paso: `approved` (círculo verde con check), `current` (círculo teal con glow, número), `pending`/`waiting` (círculo blanco borde gris con número), `rejected` (rojo con x), `sentback` (amarillo con ícono undo), `delegated` (gris).
  - Cada círculo tiene tooltip "Nombre — Estado" y, si la fila está pendiente y el paso es accionable, es clickable → abre "cambiar aprobador".
  - **Resumen:** si todos aprobaron (o status Approved) → pill verde **"Completed"**; si fue denegado → "Denied by {nombre}" en rojo; si no → texto "{orden} of {total} · {nombre del aprobador pendiente}" (añade "· Sent back" si ese paso está devuelto).
- **Status:** texto de antigüedad tipo "Pending 5d 22h"; rojo con ícono warning si está vencida (> umbral, p. ej. 120h), gris con ícono reloj si no.
- **Actions (alineado a la derecha):** solo si la solicitud está **pendiente y no completada**, muestra 3 botones circulares 34px tipo outline:
  - **Approve** (verde: fondo verde subtle, borde verde soft, check verde) — tooltip "Approve".
  - **Deny** (rojo: fondo blanco, borde rojo soft, x roja) — tooltip "Deny".
  - **Change approver** (navy: fondo blanco, borde gris, ícono lápiz) — tooltip "Change approver". Solo si es delegable.
  - Si está **Completed**, no se muestran acciones.

**Paginación (footer de la tabla, alineado a la derecha):**
`Rows per page: [10 ▾]  ·  1–10 of N  ·  ‹  ›`
- Select de tamaño de página (10/25/50).
- Rango "inicio–fin of total".
- Botones prev/next (circulares 34px), deshabilitados en los extremos.

---

## 6. Drawer de detalle (se abre al click en el nombre)

Panel deslizante desde la derecha, ancho `min(820px, 68vw)`, overlay navy semitransparente, animación slide-in 280ms.

**Header (padding 22–24px):**
- Nombre (24px 600 navy) + puesto + chip de tipo.
- Botón cerrar (x) arriba a la derecha.
- Botón **"View offer letter"** (verde, 36px, ícono) en su propia fila alineado a la derecha.
- **Timeline de aprobación en UNA sola línea, siempre visible y ajustado al ancho** (sin scroll, sin cortar nombres): círculos de estado (24px) con **conectores flexibles (`flex:1`)** que absorben el espacio, y a la derecha de cada círculo el nombre (12–13px 600 navy) + estado (11px, color del estado). Todos los aprobadores caben en la línea.
- Tabs: **Summary** | **Approvers** (underline animado navy).

**Tab Summary:**
- Sección "REQUISITION DETAILS (reqId)" — grid 3 columnas de campos: **títulos en negrita navy (11px 700 mayúsculas)** y valor debajo (14px). Campos: Job title, Hiring manager, Work location, Profit center, Cost center, Tier level.
- Sección "OFFER DETAILS" — grid 3 col: Offer creation date, Targeted salary (formato moneda PHP), Payroll pay frequency, Letter pay frequency, Target hire date, Offer expiry date, Requisition ID, Request type, Rehire.
- Sección "COMPENSATION COMPONENTS" — mini-tabla (Component | Amount | Payout) con filas zebra.

**Tab Approvers:** timeline vertical con cada aprobador: círculo de estado, nombre, fecha de recepción/decisión, comentario (si hay, en cita), y para el paso actual los botones **Approve / Deny** (Deny outline rojo, Approve primario verde, alineados a la derecha).

---

## 7. Modales y toast

**Estilo modal:** overlay `rgba(0,30,68,.6)`, tarjeta blanca centrada radius 16, sombra 5, animación entrada. Header con título 20px 600 navy, cuerpo, footer con acciones (primario a la derecha).

- **Approve (2 pasos):** paso 1 confirma + textarea de comentario opcional (máx 288 chars, contador); paso 2 confirmación. Al confirmar avanza la cadena al siguiente aprobador y muestra toast "Offer for {nombre} approved. Moved to next step."
- **Deny:** textarea de comentario (motivo) obligatorio; al confirmar marca la cadena como rejected.
- **Change approver (delegar):** input/autocomplete para elegir reemplazo desde un directorio; valida que no sea alguien ya en la cadena ni el creador; campo de motivo. Al confirmar reemplaza al aprobador en esa posición (estado `delegated`).
- **Toast:** aparece abajo-centro, verde (success) / rojo (error), auto-oculta ~3.5s.

---

## 8. Modelo de datos (mock, mínimo 12 registros)

Array de solicitudes; cada una:
```ts
{
  id, offerId, applicantName, jobTitle,
  requestType: 'Offer Approval' | 'Crossboarding',
  template, targetedSalary, currency:'PHP', payFrequency, letterPayFrequency, outsideBand,
  initiated, targetHire, offerCreationDate, offerExpiryDate,
  isRehire, hiringManager, createdBy, recruiter,
  requisitionId, location, profitCenter, costCenter, tier,
  approvalStatus: 'Pending'|'Approved'|'Rejected', pendingHours,
  chain: [ { order, fullName, state:'approved'|'current'|'pending'|'rejected'|'sentback'|'delegated', actionDate?, receivedDate?, comment? } ],
  comp: [ { component, amount } ],
}
```
Incluye variedad: distintos tipos, cadenas de 2–4 pasos, algunas vencidas (pendingHours alto), una con paso `sentback`, una `Approved` (Completed). Nombres y datos ficticios (ubicaciones Filipinas: Manila, Cebu City, Davao, Santa Rosa).

---

## 9. Lógica clave

- **Filtrado:** por stat card activa (tipo), por texto de búsqueda, y por el modal de filtros; recalcula conteos de las stat cards.
- **Orden:** por columna (applicant, created/initiated, target hire, manager, progreso de aprobación, status/pendingHours) con dirección asc/desc.
- **Paginación:** slice por página; al cambiar tamaño/filtro vuelve a página 0; clamp de página.
- **Completed:** `approvalStatus==='Approved'` o todos los pasos `approved` → pill "Completed" y sin acciones. En progreso (incluye sentback/pending) → muestra aprobador pendiente y conserva acciones.
- **Acciones** mutan el estado local (avanzar/rechazar/delegar la cadena) y muestran toast.

---

## 10. Criterios de aceptación

1. Todo cabe/es legible: en pantallas anchas la tabla se ve completa; en angostas hace scroll horizontal sin cortar texto.
2. Las stat cards, búsqueda pill y botón Filters slate se ven compactos y como un data-grid profesional.
3. El stepper de aprobación es claro (estados con color + tooltips) y el resumen dice el aprobador que falta o "Completed".
4. Aprobar/Denegar/Cambiar aprobador funcionan y actualizan la cadena + toast.
5. El drawer muestra el timeline en una sola línea siempre visible, títulos en negrita, y todas las secciones de detalle.
6. Estética iQor: navy ancla, Aptos, radios/ sombras suaves, sin emojis, sentence case.
