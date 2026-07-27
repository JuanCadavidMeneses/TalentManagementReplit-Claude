# Prompt de build — Admin › Salary Calculator (solo Configuration, GEO-parametrizado)

**Proyecto:** Talent Management (Requisitions / Talent Pipeline / Approvals / Admin)
**Agente objetivo:** Claude/Codex en Replit, sobre el sistema de diseño iQor existente.
**Entregable:** Un nuevo **tab de Admin** llamado **Salary Calculator** que permite a un admin configurar el Offer Salary Calculator de forma independiente por GEO. Fase I: **dos GEOs — Philippines e India**. La arquitectura debe aceptar GEOs adicionales después sin refactorizar.

> **Alcance de esta versión:** el tab expone **únicamente la vista Configuration**. **No** se construye el sub-tab *Calculator* ni ninguna barra de sub-tabs. Al abrir el tab, el admin ve directamente la configuración del GEO seleccionado.

---

## 1. Objetivo

Agregar un tab de nivel superior a la sección Admin que hospede una **superficie de configuración del Salary Calculator parametrizada por GEO**. Cada GEO corre su **propio motor y su propia configuración** — Philippines usa un modelo **Verbal Offer**, India usa un modelo **CTC**. Los dos motores y sus payloads de configuración nunca deben mezclarse.

El tab expone, por GEO, **solo** la vista **Configuration**: los parámetros que alimentan el wizard del calculador. (El motor de cálculo lee esta configuración guardada, pero **no** se construye una UI de calculadora en esta entrega.)

---

## 2. Ubicación en la app

- **Sidebar izquierdo** (sin cambios): Requisitions, Talent Pipeline, Approvals, **Admin**.
- **Fila de tabs de Admin** actual: `TRIP Payment Details`, `TRIP Award Plans`, `Termination Rehire Eligibility`, `Offer Letters`.
- **Agregar un nuevo tab: `Salary Calculator`** al final de esa fila. Usar exactamente el mismo estilo de tab, tratamiento del subrayado activo, espaciado y tipografía que los tabs de Admin existentes. **No** modificar el shell de Admin compartido, el sidebar ni la top bar — solo agregar el tab y su panel.

---

## 3. Stack técnico (debe coincidir con el proyecto existente)

- **Frontend:** React 18 + TypeScript + Vite.
- **Librería UI:** los componentes del sistema de diseño **iQor** (ver sección 4). No usar MUI crudo ni recrear los componentes a mano.
- **Estilos:** tokens CSS de iQor vía `var(--*)` desde `iqor-tokens.css`, fuente autoritativa. **No hardcodear** hex, tamaños de fuente, spacing ni radios — usar las variables de token.
- **Estado/routing:** solo estado interno (patrón `viewMode` / `selectedPage` con `useState`/`useEffect`/`useMemo`/`useRef`). **Sin React Router.**
- **Backend:** Express.js + PostgreSQL + Drizzle ORM.
- **Íconos:** reusar el set de íconos iQor existente (`Icon` + `iconRegistry`, nombres semánticos). No introducir otra librería de íconos ni emojis.

---

## 4. Componentes del sistema de diseño iQor a utilizar

Componer la UI con estos componentes (no recrearlos). Props relevantes indicadas:

- **IqorTabs** — fila de tabs de Admin. `value`, `items: {value,label}[]`, `onChange(value)`. Reusa el subrayado animado del sistema.
- **IqorButton** — acciones. `intent` (`primary` / `neutral` / `error` / …), `variant` (`contained` / `outlined` / `text` / `tonal`), `size`, `startIcon`, `disabled`, `onClick`.
  - *Save changes* → `intent="primary" variant="contained"` con ícono Save.
  - *Reset to defaults* → `intent="neutral" variant="outlined"` con ícono Refresh.
  - *Add allowance* → `intent="primary" variant="outlined" size="small"` con ícono Add.
- **IqorTextField** — inputs numéricos y de texto. `label`, `value`, `onChange(e)`, `intent` (`default` / `error` / `success` / `warning`), `helperText`, `startAdornment`, `endAdornment` (para `%`, `hrs`, `₹`, `₹/mo`), `disabled`, `fullWidth`, `type`.
- **IqorSwitch** — toggle "Salary input" de cada segmento. `intent="success"`, `checked`, `onChange(e, checked)`. Muestra "Activated" (verde) / "Deactivated" (gris) al lado.
- **IqorSelect** — dropdowns de Currency y Frequency en Allowances. `options: (string | {value,label})[]`, `value`, `onChange(value, option)`.
- **IqorAlert** — banner de validación (`intent="error"`) cuando hay campos inválidos que bloquean Save.
- **IqorCard / IqorPaper** — superficies de las tarjetas de sección.
- **IqorModal / IqorDialog** — diálogos de confirmación (eliminar allowance, reset, descartar cambios al cambiar de GEO).
- **IqorSnackbar** (o toast con tokens) — feedback "Saved".
- **Íconos** (del set iQor): `Calculator`, `Save`, `Refresh`, `Add`, `Delete`, `Warning`, `InfoRounded`, `CheckCircle`, `Admin`, `Lock`, `Notifications`, `Help`, `Settings`, `Search`, `OrgChart`, `ListView`.

### Instrucción de diseño
Usar la guía de **frontend-design** de Claude para composición, jerarquía, ritmo de spacing e interacción — pero **todo valor visual** (color, escala tipográfica, radio, spacing, sombra) debe resolver a un token de iQor. El resultado debe verse nativo a las pantallas de Admin existentes, no como otro lenguaje visual.

---

## 5. Tokens de diseño clave (de `iqor-tokens.css`)

- **Fuente:** `var(--font-family)` (stack Aptos).
- **Navy primario:** `var(--navy-500)` (#001E44) — bandas de header de sección y botones primarios.
- **Rojo de marca:** `var(--red-500)` (#E53855) — solo acentos, no para bandas.
- **Superficies:** tarjetas sobre `var(--grey-0)`; fondo de app `var(--navy-25)` / `var(--background-paper-subtle)`.
- **Banda de header de sección** (barra navy, texto blanco): fondo `var(--navy-500)`, texto `var(--grey-0)`.
- **Bordes:** `var(--border-neutral-soft)` inputs/tarjetas; `var(--border-primary-subtle)` énfasis.
- **Radios:** tarjetas `var(--border-radius-16)`; inputs `var(--border-radius-8)`; pills/botones `var(--border-radius-pill)`.
- **Spacing:** ritmo 8 / 12 / 16 / 24; base 4px con tokens `--spacing-*`.
- **Sombras:** tarjetas `var(--shadow-1)`; selector GEO activo `var(--shadow-2)`; modal/toast `var(--shadow-5)`.
- **Éxito (toggles "activated"):** `var(--text-success-main)`.
- **Callout de notas:** ámbar — fondo `var(--background-warning-soft)`, texto `var(--text-warning-hard)`, borde `var(--border-warning-soft)`, con acento izquierdo de 4px.

---

## 6. Arquitectura de información del tab

Al abrir el tab `Salary Calculator`:

### 6.1 Header persistente (arriba del panel)
- Ícono Calculator + título **Salary Calculator** + un **badge de GEO** pequeño (bandera + país) que refleja el GEO seleccionado.
- Subtítulo: *"GEO-parameterized — each country runs its own independent engine and configuration."*
- **Selector de GEO (arriba a la derecha):** dos tarjetas seleccionables lado a lado. Cada tarjeta muestra la bandera, el país (bold) y el label del motor debajo:
  - **Philippines — VERBAL OFFER**
  - **India — CTC MODEL**
  - La tarjeta activa está resaltada (borde navy 2px + `--shadow-2`); la inactiva atenuada. Seleccionar un GEO intercambia **todo** el cuerpo de Configuration y el badge del header. Es un cambio de contexto duro — ningún campo de un GEO se filtra al otro.

### 6.2 Cuerpo de Configuration (directo, sin sub-tabs)
- **No hay sub-tabs.** Debajo del header viene directamente la configuración del GEO activo.
- Fila de encabezado: título **Salary Calculator Configuration** + helper *"Configure parameters used by the Offer Salary Calculator wizard."* A la derecha: **Reset to defaults** (outlined) y **Save Changes** (primary navy).

---

## 7. Philippines — Configuration (motor Verbal Offer)

### 7.1 Market Segments
Tarjeta **Market Segments**, helper: *"Defines candidate categories and the default salary increase % each one receives."* Una fila por segmento: nombre (bold) + descripción (texto secundario), un **Default Increase %** (IqorTextField numérico, `endAdornment="%"`) y un **Salary input** (IqorSwitch `success`) con label "Activated"/"Deactivated". Cuando el toggle está en "Deactivated", el campo Default Increase % queda **disabled/atenuado**.

Datos semilla:

| Segment | Description | Default Increase % | Salary input |
|---|---|---|---|
| Fresher | No previous employment | 0 | deactivated |
| Adapter | Non-BPO background | 0 | deactivated |
| Shifter | BPO background | 10 | activated |
| Rehire | iQor revolving door policy | 0 | activated |

### 7.2 Time Multipliers
Tarjeta **Time Multipliers**, helper: *"Used to convert hourly rates to daily, monthly, and yearly equivalents."* Tres IqorTextField en fila:
- Hours per Day = `8`
- Days per Month = `22`
- Days per Year = `262`

### 7.3 Allowances
Tarjeta **Allowances**, helper: *"Recurring or one-time allowances added to the offer breakdown."* Arriba a la derecha: **Add Allowance** (IqorButton outlined con ícono Add). Cada allowance es una fila editable: **Name** (IqorTextField), **Amount** (IqorTextField), **Currency** (IqorSelect, default PHP), **Frequency** (IqorSelect: Monthly / One-time) y un ícono **delete** (trash) que elimina la fila con confirmación ligera (IqorModal/IqorDialog).

Datos semilla (PHP / Monthly):

| Name | Amount |
|---|---|
| WAH (Work at Home) | 3000 |
| BYOD (Bring Your Own Device) | 1800 |
| Rice Allowance | 2000 |
| Clothing Allowance | 500 |
| Laundry Allowance | 650 |

"Add Allowance" agrega una fila vacía editable.

---

## 8. India — Configuration (motor CTC)

Nota bajo el título de India (callout informativo): *"These settings apply to both Calculator A and Calculator B simultaneously."* Cada grupo es una tarjeta con una **banda de header navy** (texto blanco) seguida de un cuerpo con inputs (IqorTextField).

### 8.1 Hours & Salary Structure
- Working Hours / Month = `198` (`endAdornment="hrs"`)
- Basic (% of Monthly Base) = `50` (`%`)
- Adhoc (% of Basic) = `50` (`%`)
- HRA (% of Basic) = `50` (`%`)

### 8.2 Provident Fund
- PF Contribution Rate = `12` (`%`)
- PF Threshold = `15000` (`startAdornment="₹"`)

### 8.3 ESIC
- ESIC Gross Threshold = `21000` (`₹`)
- ESIC Employee Rate = `0.75` (`%`)
- ESIC Employer Rate = `3.25` (`%`)

### 8.4 Gratuity & Statutory Bonus
- Gratuity Rate = `4.8` (`%`)
- Statutory Bonus Rate = `8.33` (`%`)
- Bonus Cap (Basic ≤) = `21000` (`₹`)

### 8.5 Insurance (Fixed Monthly Amounts)
- Accidental Insurance = `13` (`₹/mo`)
- Term Insurance = `173.75` (`₹/mo`)

### 8.6 Business Rules & Notes (callout ámbar, read-only)
- HRA is 50% of Basic — confirmed business rule.
- PF has no statutory contribution cap. When Basic > PF Threshold, 12% applies to the full Basic amount.
- ESIC Employee contribution is included inside the CTC total.
- Net In Hand does not subtract TDS or Professional Tax (out of scope by design).
- To reproduce the source workbook exactly: set Accidental Insurance to ₹12.50.

---

## 9. Independencia de GEO (RESTRICCIÓN DURA)

- Cada GEO tiene su **propio registro de configuración y su propio motor**. Los campos de Philippines (Market Segments, Time Multipliers, Allowances) **no** deben aparecer en India, y los de India (PF, ESIC, Gratuity, Insurance, estructura salarial) **no** deben aparecer en Philippines.
- Cambiar el selector de GEO intercambia completamente el schema de configuración y el payload persistido. Ningún campo, default ni edición sin guardar puede filtrarse entre GEOs.
- Agregar un GEO futuro debe significar agregar un nuevo registro de config + descriptor de motor, **no** editar la lógica del GEO existente. Estructurar el código con GEO como parámetro de primera clase (ej. `geoCode: 'PHL' | 'IND'`) y schema por GEO data-driven.

---

## 10. Modelo de datos (Drizzle / PostgreSQL)

```
salary_calculator_config
  id            serial PK
  geo_code      text  not null   -- 'PHL' | 'IND'
  engine_type   text  not null   -- 'VERBAL_OFFER' | 'CTC'
  config        jsonb not null   -- schema específico por GEO (secciones 7 y 8)
  updated_by    text
  updated_at    timestamp default now()
  unique(geo_code)
```

- **PHL `config`:** `{ marketSegments: [...], timeMultipliers: {...}, allowances: [...] }`
- **IND `config`:** `{ hoursSalaryStructure: {...}, providentFund: {...}, esic: {...}, gratuityBonus: {...}, insurance: {...} }`
- Sembrar ambos GEOs con los defaults de las secciones 7 y 8 en el primer arranque.
- Endpoints Express: `GET /api/admin/salary-config/:geo`, `PUT /api/admin/salary-config/:geo`. Validar `geo_code` en el servidor contra el set permitido.

---

## 11. Save / Reset / validación

- **Save Changes:** persiste la config del GEO actual vía PUT. Muestra snackbar de éxito ("Saved") y marca el form limpio. **Disabled** mientras esté limpio o inválido.
- **Reset to Defaults:** revierte el GEO actual a los defaults semilla tras confirmar (IqorDialog). Solo afecta al GEO actual; luego Save persiste.
- **Validación (con `intent="error"` + `helperText` por campo, y banner IqorAlert):**
  - Porcentajes: 0–100, hasta 2 decimales.
  - Montos: números no negativos; India usa `₹`, Philippines usa la moneda de la fila (default PHP).
  - Hours/Day, Days/Month, Days/Year: enteros positivos.
  - Bloquear Save y mostrar errores inline cuando sea inválido.
- **Guard de cambios sin guardar:** si el admin cambia de GEO con ediciones sucias, mostrar diálogo "Discard changes / Keep editing".

---

## 12. Criterios de aceptación

1. Aparece un nuevo tab `Salary Calculator` en la fila de Admin, con estilo idéntico a los tabs existentes.
2. El selector de GEO alterna limpio entre Philippines (Verbal Offer) e India (CTC); badge del header y cuerpo actualizan, con cero fuga entre GEOs.
3. **Solo** se muestra la vista Configuration — **no** hay sub-tab Calculator ni barra de sub-tabs.
4. Philippines renderiza Market Segments (con toggle de activación por segmento), Time Multipliers y la tabla editable de Allowances con Add/Delete — con los defaults de la sección 7.
5. India renderiza los cinco grupos de parámetros + el callout de Business Rules & Notes — con los defaults de la sección 8.
6. Save persiste por GEO a PostgreSQL vía Drizzle y sobrevive al reload; Reset restaura solo los defaults de ese GEO.
7. Todo valor visual resuelve a un token de `iqor-tokens.css`; se usan los componentes iQor listados; sin React Router; shell/sidebar sin tocar.

---

## 13. Puntos a CONFIRMAR antes del build final

1. **Monedas del dropdown de Allowances (PHL)** — ¿solo PHP, o incluir otras (ej. USD, INR)?
2. **Reset en Philippines** — India lo tiene; ¿Philippines también, por paridad? (asumido sí)
3. **Quién puede editar** — ¿solo rol Admin, o permiso específico de Salary Calculator? Definir el gate para visibilidad del tab y el endpoint PUT.
4. **Set de frecuencias de Allowance** — ¿además de Monthly y One-time, algo más (Annual)?
5. **Campos de auditoría** — ¿`updated_by` / historial de cambios se muestra en UI o queda backend-only por ahora?
