import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Box, CircularProgress, Snackbar, Typography } from "@mui/material";
import CalculatorBorderFilledIcon from "@/assets/icons/CalculatorBorderFilled.svg?url";
import RefreshBorderFilledIcon from "@/assets/icons/RefreshBorderFilled.svg?url";
import SaveBorderFilledIcon from "@/assets/icons/SaveBorderFilled.svg?url";
import {
  IqorModal,
  IqorPrimaryButton,
  IqorSecondaryButton,
  IqorDangerButton,
} from "@/components/iqorDialog";
import SalaryCalculatorPhl, { phlFormErrors } from "./SalaryCalculatorPhl";
import SalaryCalculatorInd, { indFormErrors } from "./SalaryCalculatorInd";
import {
  GEO_META,
  MaskIcon,
  indConfigToForm,
  indFormToConfig,
  phlConfigToForm,
  phlFormToConfig,
  type IndConfigForm,
  type PhlConfigForm,
  type SalaryCalcGeo,
} from "./salaryCalculatorShared";

const GEO_ORDER: SalaryCalcGeo[] = ["PHL", "IND"];

type GeoForm =
  | { geo: "PHL"; form: PhlConfigForm }
  | { geo: "IND"; form: IndConfigForm };

function buildForm(geo: SalaryCalcGeo, config: unknown): GeoForm {
  return geo === "PHL"
    ? { geo: "PHL", form: phlConfigToForm(config) }
    : { geo: "IND", form: indConfigToForm(config) };
}

function formToConfig(geoForm: GeoForm) {
  return geoForm.geo === "PHL" ? phlFormToConfig(geoForm.form) : indFormToConfig(geoForm.form);
}

export default function SalaryCalculator() {
  const [selectedGeo, setSelectedGeo] = useState<SalaryCalcGeo>("PHL");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [draft, setDraft] = useState<GeoForm | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [saving, setSaving] = useState(false);
  const [successToast, setSuccessToast] = useState("");
  const [errorToast, setErrorToast] = useState("");
  const [pendingGeo, setPendingGeo] = useState<SalaryCalcGeo | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingDeleteAllowance, setPendingDeleteAllowance] = useState<string | null>(null);
  const requestSeq = useRef(0);

  const loadGeo = async (geo: SalaryCalcGeo) => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch(`/api/admin/salary-config/${geo}`);
      if (!res.ok) throw new Error(`Failed to load configuration (${res.status})`);
      const row = await res.json();
      if (seq !== requestSeq.current) return;
      const form = buildForm(geo, row.config);
      setDraft(form);
      setSavedSnapshot(JSON.stringify(form.form));
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setLoadError(err instanceof Error ? err.message : "Failed to load configuration");
      setDraft(null);
      setSavedSnapshot("");
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  };

  useEffect(() => {
    loadGeo(selectedGeo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedGeo]);

  const dirty = useMemo(
    () => !!draft && JSON.stringify(draft.form) !== savedSnapshot,
    [draft, savedSnapshot],
  );

  const errors = useMemo(() => {
    if (!draft) return {};
    return draft.geo === "PHL" ? phlFormErrors(draft.form) : indFormErrors(draft.form);
  }, [draft]);

  const hasErrors = Object.keys(errors).length > 0;

  const handleGeoClick = (geo: SalaryCalcGeo) => {
    if (geo === selectedGeo) return;
    if (dirty) {
      setPendingGeo(geo);
    } else {
      setSelectedGeo(geo);
    }
  };

  const handleSave = async () => {
    if (!draft || hasErrors || !dirty) return;
    const seq = requestSeq.current;
    const geo = draft.geo;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/salary-config/${geo}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: formToConfig(draft) }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Save failed (${res.status})`);
      }
      const row = await res.json();
      if (seq !== requestSeq.current) return;
      const form = buildForm(geo, row.config);
      setDraft(form);
      setSavedSnapshot(JSON.stringify(form.form));
      setSuccessToast("Saved");
    } catch (err) {
      if (seq === requestSeq.current) {
        setErrorToast(err instanceof Error ? err.message : "Save failed");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetConfirmed = async () => {
    setConfirmReset(false);
    if (!draft) return;
    try {
      const res = await fetch(`/api/admin/salary-config/${draft.geo}/defaults`);
      if (!res.ok) throw new Error(`Failed to load defaults (${res.status})`);
      const body = await res.json();
      setDraft(buildForm(draft.geo, body.config));
    } catch (err) {
      setErrorToast(err instanceof Error ? err.message : "Failed to load defaults");
    }
  };

  const handleDeleteAllowanceConfirmed = () => {
    if (!draft || draft.geo !== "PHL" || !pendingDeleteAllowance) {
      setPendingDeleteAllowance(null);
      return;
    }
    setDraft({
      geo: "PHL",
      form: {
        ...draft.form,
        allowances: draft.form.allowances.filter((a) => a.id !== pendingDeleteAllowance),
      },
    });
    setPendingDeleteAllowance(null);
  };

  const meta = GEO_META[selectedGeo];

  return (
    <Box
      data-testid="salary-calculator__root"
      sx={{
        flex: 1,
        minHeight: 0,
        overflow: "auto",
        backgroundColor: "var(--background-paper-subtle)",
        padding: "var(--spacing-24)",
      }}
    >
      <Box sx={{ width: "100%", display: "flex", flexDirection: "column", gap: "var(--spacing-24)" }}>
        {/* Header */}
        <Box
          data-testid="salary-calculator__header"
          sx={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "var(--spacing-24)",
            flexWrap: "wrap",
          }}
        >
          <Box sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)" }}>
              <MaskIcon
                url={CalculatorBorderFilledIcon}
                size="var(--spacing-24)"
                color="var(--icon-primary-main)"
                testId="salary-calculator__header-icon"
              />
              <Typography className="font-style-16" sx={{ color: "var(--text-primary-main)" }}>
                Salary Calculator
              </Typography>
              <Box
                data-testid="salary-calculator__geo-badge"
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-4)",
                  backgroundColor: "var(--background-primary-subtle)",
                  borderRadius: "var(--border-radius-pill)",
                  padding: "var(--spacing-2) var(--spacing-10)",
                }}
              >
                <Typography className="font-style-8" sx={{ color: "var(--text-primary-main)" }}>
                  {meta.badge}
                </Typography>
                <Typography className="font-style-8" sx={{ color: "var(--text-primary-main)" }}>
                  {meta.country}
                </Typography>
              </Box>
            </Box>
            <Typography
              className="font-style-9"
              data-testid="salary-calculator__subtitle"
              sx={{ color: "var(--text-neutral-main)" }}
            >
              GEO-parameterized — each country runs its own independent engine and configuration.
            </Typography>
          </Box>

          {/* GEO selector */}
          <Box
            data-testid="salary-calculator__geo-selector"
            sx={{ display: "flex", gap: "var(--spacing-12)" }}
          >
            {GEO_ORDER.map((geo) => {
              const g = GEO_META[geo];
              const active = geo === selectedGeo;
              return (
                <Box
                  key={geo}
                  component="button"
                  type="button"
                  data-testid={`salary-calculator__geo-card-${geo.toLowerCase()}`}
                  onClick={() => handleGeoClick(geo)}
                  sx={{
                    cursor: "pointer",
                    textAlign: "left",
                    minWidth: "var(--spacing-160)",
                    padding: "var(--spacing-12) var(--spacing-16)",
                    borderRadius: "var(--border-radius-12)",
                    backgroundColor: "var(--background-paper-main)",
                    border: active
                      ? "var(--stroke-2) solid var(--border-primary-main)"
                      : "var(--stroke-1) solid var(--border-neutral-soft)",
                    boxShadow: active ? "var(--shadow-2)" : "none",
                    opacity: active ? 1 : 0.7,
                    "&:hover": { opacity: 1 },
                    "&:focus-visible": {
                      outline: "var(--stroke-2) solid var(--border-primary-soft)",
                      outlineOffset: "var(--spacing-2)",
                    },
                  }}
                >
                  <Typography className="font-style-10" sx={{ color: "var(--text-primary-main)" }}>
                    {g.country}
                  </Typography>
                  <Typography
                    className="font-style-6"
                    sx={{ color: "var(--text-neutral-main)", letterSpacing: "0.06em" }}
                  >
                    {g.engineLabel}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </Box>

        {/* Configuration header row */}
        <Box
          data-testid="salary-calculator__config-header"
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "var(--spacing-16)",
            flexWrap: "wrap",
          }}
        >
          <Box>
            <Typography className="font-style-14" sx={{ color: "var(--text-primary-main)" }}>
              Salary Calculator Configuration
            </Typography>
            <Typography className="font-style-9" sx={{ color: "var(--text-neutral-main)" }}>
              Configure parameters used by the Offer Salary Calculator wizard.
            </Typography>
          </Box>
          <Box sx={{ display: "flex", gap: "var(--spacing-8)" }}>
            <IqorSecondaryButton
              data-testid="salary-calculator__reset-button"
              onClick={() => setConfirmReset(true)}
              disabled={loading || !draft}
              startIcon={
                <MaskIcon
                  url={RefreshBorderFilledIcon}
                  size="var(--spacing-16)"
                  color={loading || !draft ? "var(--icon-disabled)" : "var(--icon-primary-main)"}
                />
              }
              sx={{ border: "var(--stroke-1) solid var(--border-neutral-soft)", whiteSpace: "nowrap" }}
            >
              Reset to Defaults
            </IqorSecondaryButton>
            <IqorPrimaryButton
              data-testid="salary-calculator__save-button"
              onClick={handleSave}
              disabled={!dirty || hasErrors || saving || loading}
              startIcon={
                <MaskIcon
                  url={SaveBorderFilledIcon}
                  size="var(--spacing-16)"
                  color={
                    !dirty || hasErrors || saving || loading
                      ? "var(--icon-disabled)"
                      : "var(--icon-softer)"
                  }
                />
              }
              sx={{ whiteSpace: "nowrap" }}
            >
              {saving ? "Saving…" : "Save Changes"}
            </IqorPrimaryButton>
          </Box>
        </Box>

        {/* Validation banner */}
        {hasErrors && (
          <Alert
            severity="error"
            data-testid="salary-calculator__validation-banner"
            sx={{ borderRadius: "var(--border-radius-8)" }}
          >
            Some fields are invalid. Fix the highlighted fields to enable Save.
          </Alert>
        )}

        {/* Body */}
        {loading ? (
          <Box
            data-testid="salary-calculator__loading"
            sx={{ display: "flex", justifyContent: "center", padding: "var(--spacing-64)" }}
          >
            <CircularProgress size={32} sx={{ color: "var(--icon-primary-main)" }} />
          </Box>
        ) : loadError ? (
          <Alert
            severity="error"
            data-testid="salary-calculator__load-error"
            sx={{ borderRadius: "var(--border-radius-8)" }}
            action={
              <IqorSecondaryButton
                data-testid="salary-calculator__retry-button"
                onClick={() => loadGeo(selectedGeo)}
              >
                Retry
              </IqorSecondaryButton>
            }
          >
            {loadError}
          </Alert>
        ) : draft?.geo === "PHL" ? (
          <SalaryCalculatorPhl
            form={draft.form}
            errors={errors}
            onChange={(next) => setDraft({ geo: "PHL", form: next })}
            onDeleteAllowance={(id) => setPendingDeleteAllowance(id)}
          />
        ) : draft?.geo === "IND" ? (
          <SalaryCalculatorInd
            form={draft.form}
            errors={errors}
            onChange={(next) => setDraft({ geo: "IND", form: next })}
          />
        ) : null}
      </Box>

      {/* Unsaved changes guard */}
      <IqorModal
        open={!!pendingGeo}
        onClose={() => setPendingGeo(null)}
        title="Unsaved changes"
        testId="salary-calculator__discard-dialog"
        hideCloseButton
        bodySx={{ padding: "var(--spacing-24)" }}
        actions={
          <>
            <IqorSecondaryButton
              data-testid="salary-calculator__discard-keep-button"
              onClick={() => setPendingGeo(null)}
              sx={{ border: "var(--stroke-1) solid var(--border-neutral-soft)" }}
            >
              Keep editing
            </IqorSecondaryButton>
            <IqorDangerButton
              data-testid="salary-calculator__discard-confirm-button"
              onClick={() => {
                if (pendingGeo) setSelectedGeo(pendingGeo);
                setPendingGeo(null);
              }}
            >
              Discard changes
            </IqorDangerButton>
          </>
        }
      >
        <Typography className="font-style-9" sx={{ color: "var(--text-primary-main)" }}>
          You have unsaved changes for {GEO_META[selectedGeo].country}. Switching GEO will discard
          them.
        </Typography>
      </IqorModal>

      {/* Reset confirmation */}
      <IqorModal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset to defaults"
        testId="salary-calculator__reset-dialog"
        hideCloseButton
        bodySx={{ padding: "var(--spacing-24)" }}
        actions={
          <>
            <IqorSecondaryButton
              data-testid="salary-calculator__reset-cancel-button"
              onClick={() => setConfirmReset(false)}
              sx={{ border: "var(--stroke-1) solid var(--border-neutral-soft)" }}
            >
              Cancel
            </IqorSecondaryButton>
            <IqorPrimaryButton
              data-testid="salary-calculator__reset-confirm-button"
              onClick={handleResetConfirmed}
            >
              Reset
            </IqorPrimaryButton>
          </>
        }
      >
        <Typography className="font-style-9" sx={{ color: "var(--text-primary-main)" }}>
          This restores the default configuration for {meta.country} in the editor. Nothing is
          persisted until you press Save Changes.
        </Typography>
      </IqorModal>

      {/* Delete allowance confirmation */}
      <IqorModal
        open={!!pendingDeleteAllowance}
        onClose={() => setPendingDeleteAllowance(null)}
        title="Remove allowance"
        testId="salary-calculator__delete-allowance-dialog"
        hideCloseButton
        bodySx={{ padding: "var(--spacing-24)" }}
        actions={
          <>
            <IqorSecondaryButton
              data-testid="salary-calculator__delete-allowance-cancel-button"
              onClick={() => setPendingDeleteAllowance(null)}
              sx={{ border: "var(--stroke-1) solid var(--border-neutral-soft)" }}
            >
              Cancel
            </IqorSecondaryButton>
            <IqorDangerButton
              data-testid="salary-calculator__delete-allowance-confirm-button"
              onClick={handleDeleteAllowanceConfirmed}
            >
              Remove
            </IqorDangerButton>
          </>
        }
      >
        <Typography className="font-style-9" sx={{ color: "var(--text-primary-main)" }}>
          Remove this allowance from the list? It will be deleted when you save.
        </Typography>
      </IqorModal>

      <Snackbar
        open={!!successToast}
        autoHideDuration={4000}
        onClose={() => setSuccessToast("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSuccessToast("")}
          severity="success"
          sx={{ width: "100%" }}
          data-testid="salary-calculator__success-alert"
        >
          {successToast}
        </Alert>
      </Snackbar>
      <Snackbar
        open={!!errorToast}
        autoHideDuration={6000}
        onClose={() => setErrorToast("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setErrorToast("")}
          severity="error"
          sx={{ width: "100%" }}
          data-testid="salary-calculator__error-alert"
        >
          {errorToast}
        </Alert>
      </Snackbar>
    </Box>
  );
}
