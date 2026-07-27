# Talent Pipeline — Documentación completa

Módulo: `client/src/pages/recruiting/talent-pipeline/` (~19,000 líneas en 11 archivos)

## 1. Archivos y componentes

| Archivo | Líneas | Rol |
| :--- | ---: | :--- |
| `TalentPipeline.tsx` | 4,416 | Página principal: cards de tipología, cards de estatus, tabla de candidatos, Requisitions Finder, acciones masivas |
| `CandidateDetailPanel.tsx` | 2,490 | Panel fullscreen de detalle del candidato: tabs, stepper, modales, Requisitions Finder lateral + tarjeta de candidatos |
| `CandidateDetailView.tsx` | 4,502 | Vista de detalle extendida del candidato |
| `CandidatePortal.tsx` | 3,368 | Portal del candidato: Dashboard, Pre-Onboarding, Offers & Docs, Documents, Communication, Profile |
| `CandidatePrehirePage.tsx` | 1,277 | Formulario PreHire Validation |
| `PreOnboarding.tsx` | 967 | Formulario de pre-onboarding |
| `OfferCalculatorModal.tsx` | 629 | Calculadora de oferta verbal (2 pasos) |
| `PersonalInformation.tsx` | 496 | Formulario de información personal |
| `VerbalOfferPreviewModal.tsx` | 381 | Vista previa de oferta verbal (HTML via tokenEngine) |
| `CreateLegalOfferModal.tsx` | 366 | Formulario de oferta legal |
| `ChangePassword.tsx` | 163 | Cambio de contraseña del portal |

Componentes compartidos: `RequisitionWidget` (Requisitions Finder), `DataTable`, `FloatingActionBar`, `EditLayout` (con prop `sidePanel`), `IqorModal` / `IqorPrimaryButton` / `IqorSecondaryButton` / `IqorDangerButton`, `IqorCheckbox`, `SingleDatePicker`.

## 2. Tipologías (Pipeline Modes)

`type PipelineMode = 'Agent/Hourly' | 'Exempt' | 'Confidential' | 'NotAssigned'` (`TalentPipeline.tsx` L334)

- **Agent/Hourly** — flujo de documentos de oferta (offer-docs)
- **Exempt** — flujo de entrevistas (salaried)
- **Confidential** — como Exempt pero restringido
- **NotAssigned** — estado inicial

La selección de tipología controla qué status cards, sub-estatus, acciones y panel se muestran — los 4 selectores deben coincidir en `pipelineMode`.

## 3. Status Cards (colores por card)

`statusCards` (Agent/Hourly, L134–215) y `exemptStatusCards` (Exempt, L336–417):

| Label | Icono | Status | bgColor | textColor |
| :--- | :--- | :--- | :--- | :--- |
| Apply / Prescreening | AddEmployeeFilled | Prescreening | `--background-neutral-subtle` | `--text-primary-hard` |
| Preoffer Documents (A/H) | DirectorySearchBorderFilled | Preoffer Docs | `--background-neutral-soft` | `--text-primary-hard` |
| Recruiter Interview (Exempt) | DirectorySearchBorderFilled | Recruiter Interview | `--background-neutral-soft` | `--text-primary-hard` |
| Verbal Offer (A/H) | OrgChartBorderFilled | Verbal Offer | `--background-neutral-subtle` | `--text-primary-hard` |
| Manager Interview (Exempt) | OrgChartBorderFilled | Manager Interview | `--background-neutral-subtle` | `--text-primary-hard` |
| Offer (Legal) | ApprovalBorderFilled | Offer (Legal) | `--background-neutral-soft` | `--text-primary-hard` |
| PreOnboarding | GenerateLetterBorderFilled | PreOnboarding | `--background-neutral-subtle` | `--text-primary-hard` |
| Background Check | AdminBorderFilled | Background Check | `--background-neutral-soft` | `--text-primary-hard` |
| Prehire Validation | ReportingBorderFilled | PreHire Validation | `--background-neutral-subtle` | `--text-primary-hard` |
| Ready for Hire | PerformanceBorderFilled | Ready for Hire | `--background-neutral-soft` | `--text-primary-hard` |
| Hired | CareerBorderFilled | New Hire | `--background-neutral-subtle` | `--text-primary-hard` |
| Rejected / Withdraw | DeleteFilled | Rejected / Withdraw | `--background-error-subtle` | `--background-error-main` |

## 4. Tabla de candidatos

Columnas (`DataTable` + tipo `Candidate`): `fullName`, `candidateId`, `requisitionId`, `applicationId`, `status`, `subStatus`, `workLocation`, `targetHireDate`, `requisitionOwner`.

Filtros: búsqueda rápida (L509), geo (`selectedGeo`, L513), estatus (`selectedStatus`, L506), Requisitions Finder (typology/country/work location/profit center).

## 5. Acciones

**Masivas** (selección múltiple): Bulk Reject, Bulk Update Status (drag & drop entre columnas), Send Email.

**Por candidato**: Generate Verbal Offer (→ `OfferCalculatorModal` → `VerbalOfferPreviewModal`), Create Legal Offer (→ `CreateLegalOfferModal`), Send Email, Add Note, Initiate BGC, Reject, Open Prehire.

**Panel de detalle (floating / modales)**: Send Email (`emailTemplate`, `emailSubject`, `emailBody`), Add Note (`noteText` multiline), Upload Docs (dropzone), Initiate BGC (`bgcVendor`=Sterling, `bgcPackage`=Standard), Reject (`rejectReason` select + `selectedFeedback`).

## 6. CandidateDetailPanel — estructura

- **Tabs**: Summary, Interview/Assessments, Notes/Comms, Documents, Offers/BGC, Audit.
- **Info band**: `fullName`, `candidateId`, `status`, `subStatus`, `workLocation`, contacto.
- **Stepper** (según `pipelineMode`):
  - AGENT_PIPELINE: Apply → Preoffer → Verbal → Legal → PreOnboard → BGC → PreHire → Ready → Hired
  - EXEMPT_PIPELINE: Apply → Recruiter → Manager → Legal → PreOnboard → BGC → PreHire → Ready → Hire
- **Layout de 3 columnas** (fullscreen): Requisitions Finder (288px) | tarjeta Candidates (240px, aparece al seleccionar una req; nombre clickable + candidateId; cambia el candidato activo) | contenido de tabs.

## 7. Formularios — campos y acciones

### OfferCalculatorModal (oferta verbal, 2 pasos)
Market Segment (select), Previous Hourly Rate (number), Increase % (number), Location / Account / Employee Class (selects), WAH / BYOD (checkboxes), Template (select). Acciones: Next, Back, Generate Verbal Offer.

### CreateLegalOfferModal
Template (select), Pay Frequency (select), Targeted Salary (number), Job Title (text), Hire Date (date), Rehire (radio), Approvers (multi-select). Acciones: Cancel, Generate Legal Offer.

### VerbalOfferPreviewModal
Vista previa HTML read-only (tokenEngine). Acciones: Go Back, Close, Download PDF, Generate Letter.

### PersonalInformation
Email (requerido), Legal First/Middle/Last Name (requeridos), Phone (dígitos máx. por país), Preferred Contact Method (select), Address Line 1/2/3, City, State, Zip, Education Level (select). Acción: Save.

### PreOnboarding
Gender, Marital Status, Primary/Secondary Language, Date of Birth, Birth Country, National IDs (SSS, TIN, PhilHealth, Pag-IBIG), Emergency Contacts (Name, Relationship, Phone, Email). Acciones: Proceed/Save.

### CandidatePrehirePage
Hire Date (date), Department Code, Job Title, Pay Grade, Work Mode (select), Trainer (select), Competency Indicator (select), Nesting/Training Start & End Dates. Acciones: Edit, Save, PreHire Validation Complete (genera Domain ID `iqor.nombre.apellido`).

### CandidatePortal
Secciones: Dashboard, Pre-Onboarding (tareas), Offers & Docs (firmas), Documents (upload), Communication (emails), Profile, Change Password. Acciones: Accept/Reject Offer, Upload, Sign.

### ChangePassword
Current Password, New Password, Confirm New Password (todos requeridos). Acciones: Cancel, Change Password.

## 8. Estatus y sub-estatus (`client/src/types/candidate.ts`)

**CandidateStatus** (L1–13): `Prescreening`, `Preoffer Docs`, `Verbal Offer`, `Recruiter Interview`, `Manager Interview`, `Offer (Legal)`, `PreOnboarding`, `Background Check`, `PreHire Validation`, `Ready for Hire`, `New Hire`, `Rejected / Withdraw`.

**AGENT_SUBSTATUS_MAP** (L146–157): `Apply / Prescreening`, `In Review`, `Verbal offer extended`, `Offer accepted`, `Onboarding started`, `Background passed`, `Validation complete`, etc.

**EXEMPT_SUBSTATUS_MAP** (L160–171): `Interview scheduled`, `Interview passed`, `Cleared`, `Hire`, etc.

**DocumentStatus** (L173): `Pending (11)`, `Pending (2)`, `Completed`, `N/A`.
**DocumentUploadStatus** (L320): `Pending`, `Uploaded`, `Approved`, `Rejected`.

## 9. Estilos (reglas del design system)

Fuente: `client/src/styles/iqor_tokens_V1.5.css`. Solo tokens semánticos (nunca paleta cruda):

- **Backgrounds**: `--background-neutral-subtle`, `--background-neutral-soft`, `--background-primary-main`, `--background-primary-soft`, `--background-error-subtle`, `--background-paper-main`, `--background-info-subtle`.
- **Texto**: `--text-primary-main`, `--text-primary-hard`, `--text-primary-soft`, `--text-neutral-main`, `--text-disabled`.
- **Bordes**: `--border-neutral-soft`, `--border-primary-main`, `--border-primary-soft`.
- **Iconos**: `--icon-primary-main`, `--icon-neutral-main` — SVGs monocromos vía `mask-image` (`import icon from '@/assets/icons/X.svg?url'`).
- **Acciones**: `--action-primary-hovered`, `--action-primary-hovered-surface`.
- **Tipografía**: clases `.font-style-*` (no `variant` de MUI): `.font-style-22` títulos de página, `.font-style-18` headings, `.font-style-12` labels semi-bold, `.font-style-11` tabs, `.font-style-9` body, `.font-style-7` metadata.
- **Spacing**: `--spacing-2/4/8/10/12/16/24/40/...`; radios `--border-radius-4/8/10/16/pill`; sombras `--shadow-1..5`.
- **Popovers/Menus**: padding interno `--spacing-4`, ítems con `--border-radius-8`, hover `--action-primary-hovered`.
- MUI sin ThemeProvider — estilos base en CSS + `StyledEngineProvider injectFirst`.
- `data-testid` obligatorio en todos los elementos significativos: `{componente}__{elemento}` en kebab-case.
