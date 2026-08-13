import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Select,
  MenuItem,
  Switch,
  TextField,
  Autocomplete,
  RadioGroup,
  Radio,
  FormControlLabel,
  IconButton,
  Checkbox,
  ListItemText,
} from "@mui/material";
import { IqorCheckbox } from "@/components/IqorCheckbox";
import CloseBorderFilledIconUrl from "@/assets/icons/CloseBorderFilled.svg?url";
import {
  formSwitchSx,
  formSelectProps,
  FormSelectIconComponent,
  formRadioSx,
  formRadioLabelSx,
} from "@/styles/shared";
import { IqorPrimaryButton, IqorSecondaryButton } from "@/components/iqorDialog";
import SingleDatePicker from "@/components/SingleDatePicker";
import { useLookup } from "@/hooks/useLookup";

const SelectDropdownIcon = FormSelectIconComponent;

interface Requisition {
  id: string;
  requisitionId: string;
  client: string;
  jobTitle: string;
  hiringManager: string;
  requisitionOwner: string;
  location: string;
  status: string;
  profitCenter?: string;
  costCenter?: string;
  [key: string]: any;
}

export interface RequisitionsFilterValues {
  requisitionId: string;
  jobTitle: string;
  jobRequisitionStatus: string[];
  jobPostingStatus: string[];
  targetHireDateFrom: string;
  targetHireDateTo: string;
  workLocation: string[];
  hiringManager: string;
  requisitionOwner: string;
  profitCenterClient: string;
  profitCenter: string;
  costCenter: string;
  requisitionOriginator: string;
  openRequisitionsInMyOrg: boolean;
}

export function createDefaultFilters(): RequisitionsFilterValues {
  return {
    requisitionId: "",
    jobTitle: "",
    jobRequisitionStatus: [],
    jobPostingStatus: [],
    targetHireDateFrom: "",
    targetHireDateTo: "",
    workLocation: [],
    hiringManager: "",
    requisitionOwner: "",
    profitCenterClient: "all",
    profitCenter: "all",
    costCenter: "all",
    requisitionOriginator: "",
    openRequisitionsInMyOrg: false,
  };
}

export const defaultFilterValues: RequisitionsFilterValues = createDefaultFilters();

export function countActiveFilters(filters: RequisitionsFilterValues): number {
  let n = 0;
  (Object.keys(defaultFilterValues) as (keyof RequisitionsFilterValues)[]).forEach((k) => {
    const a = filters[k];
    const b = defaultFilterValues[k];
    if (Array.isArray(a)) {
      if (a.length > 0) n += 1;
    } else if (a !== b) {
      n += 1;
    }
  });
  return n;
}

export function isDefaultFilters(filters: RequisitionsFilterValues): boolean {
  return countActiveFilters(filters) === 0;
}

interface FoundationObjectOption {
  objectType: string;
  code: string;
  name: string;
  parentCode?: string | null;
}

interface RequisitionsFilterWidgetProps {
  filters: RequisitionsFilterValues;
  onFilterChange: (filters: RequisitionsFilterValues) => void;
  onApply: () => void;
  onClear: () => void;
  onClose?: () => void;
  requisitions: Requisition[];
  foundationObjects?: FoundationObjectOption[];
}

export function RequisitionsFilterWidget({
  filters,
  onFilterChange,
  onApply,
  onClear,
  onClose,
}: RequisitionsFilterWidgetProps) {
  const { options: workLocationLookup } = useLookup("work_location");
  const { options: profitCenterLookup } = useLookup("profit_center");
  const { options: clientLookup } = useLookup("client");
  const { options: costCenterLookup } = useLookup("cost_center");
  const { options: postingStatusLookup } = useLookup("posting_status");

  const postingStatusOptions = useMemo(
    () =>
      postingStatusLookup
        .map((o) => o.name)
        .filter((n): n is string => typeof n === "string" && n.length > 0),
    [postingStatusLookup],
  );

  const workLocationOptions = useMemo(
    () =>
      workLocationLookup
        .map((o) => ({ code: o.code, name: o.name, label: o.name }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [workLocationLookup],
  );

  const clients = useMemo(
    () =>
      clientLookup
        .map((o) => ({ code: o.code, name: o.name || o.code }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [clientLookup],
  );

  const profitCenters = useMemo(
    () =>
      profitCenterLookup
        .map((o) => ({ code: o.code, name: o.name || o.code }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [profitCenterLookup],
  );

  const costCenters = useMemo(() => {
    const seen = new Set<string>();
    return costCenterLookup
      .map((o) => ({ code: o.code, name: o.name || o.code }))
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter((o) => {
        if (seen.has(o.name)) return false;
        seen.add(o.name);
        return true;
      });
  }, [costCenterLookup]);

  const [statusOptions, setStatusOptions] = useState<string[]>([]);
  const [jobTitleOptions, setJobTitleOptions] = useState<string[]>([]);
  const [hiringManagerOptions, setHiringManagerOptions] = useState<string[]>([]);
  const [requisitionOwnerOptions, setRequisitionOwnerOptions] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/foundation-objects?type=requisition_status")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (cancelled) return;
        const names = (data as Array<{ name: string }>)
          .map((o) => o.name)
          .filter((n): n is string => typeof n === "string" && n.length > 0);
        setStatusOptions(Array.from(new Set(names)));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchDistinct = async () => {
      try {
        const [jtRes, hmRes, roRes] = await Promise.all([
          fetch("/api/requisitions/distinct-values?field=jobTitle"),
          fetch("/api/requisitions/distinct-values?field=hiringManager"),
          fetch("/api/requisitions/distinct-values?field=requisitionOwner"),
        ]);
        if (jtRes.ok) {
          const data = await jtRes.json();
          if (!cancelled && Array.isArray(data)) {
            const names = (data as Array<unknown>)
              .map((item) => {
                if (typeof item === "string") return item;
                if (item && typeof item === "object") {
                  const obj = item as { name?: string };
                  return typeof obj.name === "string" ? obj.name : "";
                }
                return "";
              })
              .filter((n) => n.length > 0);
            setJobTitleOptions(Array.from(new Set(names)).sort((a, b) => a.localeCompare(b)));
          }
        }
        if (hmRes.ok) {
          const data = await hmRes.json();
          if (!cancelled && Array.isArray(data)) {
            setHiringManagerOptions((data as string[]).filter((s) => typeof s === "string" && s.length > 0));
          }
        }
        if (roRes.ok) {
          const data = await roRes.json();
          if (!cancelled && Array.isArray(data)) {
            setRequisitionOwnerOptions((data as string[]).filter((s) => typeof s === "string" && s.length > 0));
          }
        }
      } catch (error) {
        console.error("Error fetching distinct requisition values:", error);
      }
    };
    fetchDistinct();
    return () => {
      cancelled = true;
    };
  }, []);

  const [dateRangeError, setDateRangeError] = useState("");

  const update = (key: keyof RequisitionsFilterValues, value: any) => {
    if (key === "targetHireDateFrom" || key === "targetHireDateTo") {
      setDateRangeError("");
    }
    onFilterChange({ ...filters, [key]: value });
  };

  const handleApply = () => {
    if (
      filters.targetHireDateFrom &&
      filters.targetHireDateTo &&
      filters.targetHireDateFrom > filters.targetHireDateTo
    ) {
      setDateRangeError("Target Hire Date (From) cannot be later than Target Hire Date (To).");
      return;
    }
    setDateRangeError("");
    onApply();
  };

  /* Use the shared form styling tokens so inputs in the Advanced Search
   * modal match the iQor styling on Requisition Detail (48px height, theme
   * border, popover padding/item radius, hover background, etc.).
   *
   * Width is fixed by the 2-column grid the body uses with min-width:0 on
   * each cell, so the input box itself never grows with content. We
   * additionally truncate long typed values inside the `<input>` itself so
   * they render with an ellipsis when not focused, instead of being
   * clipped flush against the edge or pushing the caret out of view. All
   * input text/placeholders/values render with `font-style-9` for
   * consistency across TextField, Select, Autocomplete, DatePicker, and
   * Radio controls. */
  /* All inputs in Advanced Search share the theme's 48px baseline
   * (`MuiOutlinedInput` in `App.tsx`). We don't override the height here —
   * instead we just enforce ellipsis truncation on the value so long text
   * never breaks the layout. */
  /* Standard input padding for the Advanced Search drawer: 12px horizontal,
   * 8px vertical. Applied uniformly on TextField, Select, and Autocomplete
   * so every field has the same internal rhythm. */
  const inputPaddingSx = {
    paddingLeft: 'var(--spacing-12)',
    paddingRight: 'var(--spacing-12)',
    paddingTop: 'var(--spacing-8)',
    paddingBottom: 'var(--spacing-8)',
  };
  const textFieldSx = {
    '& .MuiInputBase-input': {
      ...inputPaddingSx,
      textOverflow: 'ellipsis',
      overflow: 'hidden',
      whiteSpace: 'nowrap',
    },
  };
  const selectSx = {
    "& .MuiSelect-select": {
      ...inputPaddingSx,
      overflow: "hidden",
      whiteSpace: "nowrap",
      textOverflow: "ellipsis",
      display: "flex",
      alignItems: "center",
    },
  };
  /* Autocomplete normalization.
   *
   * The global theme intentionally lets Autocomplete grow vertically as
   * selected chips wrap (`height: auto, minHeight: 48px, flexWrap: wrap,
   * paddingTop/Bottom: 4px`). Inside Advanced Search we render a single-
   * line summary ("All" / "N selected" / a single label) instead of chips,
   * so we want the SAME height and behavior as a Select / TextField —
   * fixed 48px, no wrap, no extra padding. This override scopes that
   * normalization to the widget without touching the rest of the app. */
  const autocompleteSx = {
    '& .MuiOutlinedInput-root': {
      height: 'var(--spacing-48)',
      minHeight: 'var(--spacing-48)',
      maxHeight: 'var(--spacing-48)',
      /* Zero padding on all four sides of the input wrapper — the inner
       * `.MuiAutocomplete-input` carries its own horizontal padding
       * (`var(--spacing-12)` below) so text never sits flush against
       * the border, while the wrapper itself stays at a clean
       * 48px box with no extra vertical or horizontal padding.
       *
       * `!important` is required because the global MuiAutocomplete
       * theme override in App.tsx targets
       * `.MuiOutlinedInput-root:not(.MuiInputBase-sizeSmall)` with
       * `paddingTop: var(--spacing-4)` / `paddingBottom: var(--spacing-4)`,
       * and the `:not()` pseudo makes that descendant selector more
       * specific than our plain `& .MuiOutlinedInput-root` rule. Without
       * !important the wrapper keeps the 4px vertical padding from the
       * theme and the inspector still shows non-zero pt/pb. */
      padding: '0 !important',
      flexWrap: 'nowrap',
      rowGap: 0,
      /* Clip anything that would otherwise spill below the box —
       * the multi-select Work Location renders a custom single-line
       * span via renderTags PLUS the native input still occupies space,
       * and without clipping the input's placeholder can leak below
       * the border. */
      overflow: 'hidden',
    },
    /* End-adornment (clear "X" + dropdown chevron) sits in the right
     * gutter; give it the same iqor horizontal spacing it would have
     * gotten from the default MUI 9px padding, just expressed in tokens. */
    '& .MuiAutocomplete-endAdornment': {
      right: 'var(--spacing-8)',
    },
    '& .MuiAutocomplete-input': {
      /* Restore px:12 py:8 text padding via iqor tokens now that the
       * wrapper has zero padding. The global theme pins this to
       * `padding: 0 !important`, so we have to override with !important
       * too. Matches `inputPaddingSx` used on TextField and Select. */
      paddingLeft: 'var(--spacing-12) !important',
      paddingRight: 'var(--spacing-12) !important',
      paddingTop: 'var(--spacing-8) !important',
      paddingBottom: 'var(--spacing-8) !important',
      textOverflow: 'ellipsis',
      overflow: 'hidden',
      whiteSpace: 'nowrap',
      /* Let the input shrink to 0 when a renderTags span is already
       * showing the summary ("6 selected"), so the input never pushes
       * the summary out or wraps to a second line. */
      minWidth: '0 !important',
    },
  };

  /* Body-level enforcement of font-style-11 on every input descendant.
   * Covers MUI TextField/Select/Autocomplete inputs, native input fallbacks,
   * Autocomplete chip tags, the SingleDatePicker's input (which is a plain
   * Box and doesn't accept className from the outside), and the radio
   * labels. Mirrors the values from `.font-style-11` in iqor_tokens_V1.5.css
   * (font-size-6 / 16px, regular weight). */
  const fontStyle11Sx = {
    fontFamily: 'var(--font-family) !important',
    fontSize: 'var(--font-size-6) !important',
    fontWeight: 'var(--font-weight-regular) !important',
    lineHeight: 'var(--line-height-default) !important',
  };
  const bodyTypographySx = {
    '& .MuiInputBase-input': fontStyle11Sx,
    '& .MuiInputBase-input::placeholder': { ...fontStyle11Sx, opacity: 1 },
    '& .MuiSelect-select': fontStyle11Sx,
    '& .MuiAutocomplete-input': fontStyle11Sx,
    '& .MuiAutocomplete-tag': fontStyle11Sx,
    '& .MuiFormControlLabel-label': fontStyle11Sx,
    '& input[placeholder]': fontStyle11Sx,
    /* SingleDatePicker uses .font-style-11 internally — same as the
     * standard we want here, so no override needed. Listed for clarity. */
    '& .font-style-11': fontStyle11Sx,
  };

  /* iQor scrollbar style: transparent track + no border, thumb in
   * --background-primary-soft. Matches the pattern in DataTable.tsx so the
   * Advanced Search drawer feels native to the rest of the app. */
  const bodyScrollbarSx = {
    '&::-webkit-scrollbar': {
      width: 'var(--spacing-4)',
      backgroundColor: 'transparent',
    },
    '&::-webkit-scrollbar-track': {
      backgroundColor: 'transparent',
      border: 'none',
    },
    '&::-webkit-scrollbar-thumb': {
      backgroundColor: 'var(--background-primary-soft)',
      borderRadius: 'var(--border-radius-4)',
      border: 'none',
    },
    scrollbarWidth: 'thin' as const,
    scrollbarColor: 'var(--background-primary-soft) transparent',
  };
  /* Select dropdown menu props — inherit the iqor popover paper from
   * `formSelectProps.MenuProps` and add the iQor scrollbar style so the
   * Select dropdown's scroll affordance matches the Autocomplete listbox
   * and the drawer body: transparent track + no border, thumb in
   * --background-primary-soft, width var(--spacing-4). */
  const selectMenuProps = {
    ...formSelectProps.MenuProps,
    PaperProps: {
      ...formSelectProps.MenuProps.PaperProps,
      sx: {
        ...formSelectProps.MenuProps.PaperProps.sx,
        "&::-webkit-scrollbar": {
          width: "var(--spacing-4)",
          backgroundColor: "transparent",
        },
        "&::-webkit-scrollbar-track": {
          backgroundColor: "transparent",
          border: "none",
        },
        "&::-webkit-scrollbar-thumb": {
          backgroundColor: "var(--background-primary-soft)",
          borderRadius: "var(--border-radius-4)",
          border: "none",
        },
        scrollbarWidth: "thin",
        scrollbarColor: "var(--background-primary-soft) transparent",
      },
    },
  };

  /* Select-dropdown list items match font-style-11 in full — same
   * family / size / weight / line-height tokens as the Autocomplete
   * options and the input text, so every text surface in the drawer
   * reads at the same rhythm. */
  const compactMenuItemSx = {
    py: "var(--spacing-8)",
    px: "var(--spacing-12)",
    minHeight: "var(--spacing-40)",
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-6)",
    fontWeight: "var(--font-weight-regular)",
    lineHeight: "var(--line-height-default)",
  } as const;
  const compactCheckboxSx = {
    p: "var(--spacing-4)",
    "& .MuiSvgIcon-root": { fontSize: "var(--font-size-8)" },
  } as const;
  const compactListItemTextSx = {
    "& .MuiTypography-root": {
      fontFamily: "var(--font-family)",
      fontSize: "var(--font-size-6)",
      fontWeight: "var(--font-weight-regular)",
      lineHeight: "var(--line-height-default)",
    },
  } as const;
  /* Autocomplete dropdown popover, styled exclusively with iqor tokens.
   *
   * Paper: matches the iQor popover convention from replit.md — inner
   * padding, border radius, shadow, and gap from the trigger all use
   * iqor tokens (no raw values).
   *
   * Listbox / options: each option is the standard 40px row with
   * iqor spacing, font-style-9 sizing, an 8px border radius, and the
   * --action-primary-hovered hover/focus background that every iqor
   * popover/menu uses (replit.md §6). Selected rows use
   * --action-primary-selected with --text-softer for contrast, mirroring
   * the global MuiMenuItem theme rule so Select dropdowns and
   * Autocomplete dropdowns look identical. */
  const compactAutocompleteSlotProps = {
    paper: {
      sx: {
        padding: "var(--spacing-4)",
        borderRadius: "var(--border-radius-16)",
        boxShadow: "var(--shadow-2)",
        mt: "var(--spacing-4)",
        backgroundColor: "var(--background-paper-main)",
      },
    },
    listbox: {
      sx: {
        padding: 0,
        maxHeight: "var(--spacing-288)",
        display: "flex",
        flexDirection: "column",
        gap: "var(--spacing-4)",
        /* iQor scrollbar — same pattern as bodyScrollbarSx above and
         * DataTable.tsx: transparent track, no border, thumb in
         * --background-primary-soft, width var(--spacing-4). */
        "&::-webkit-scrollbar": {
          width: "var(--spacing-4)",
          backgroundColor: "transparent",
        },
        "&::-webkit-scrollbar-track": {
          backgroundColor: "transparent",
          border: "none",
        },
        "&::-webkit-scrollbar-thumb": {
          backgroundColor: "var(--background-primary-soft)",
          borderRadius: "var(--border-radius-4)",
          border: "none",
        },
        scrollbarWidth: "thin",
        scrollbarColor: "var(--background-primary-soft) transparent",
        "& .MuiAutocomplete-option": {
          minHeight: "var(--spacing-40)",
          py: "var(--spacing-8)",
          px: "var(--spacing-12)",
          fontFamily: "var(--font-family)",
          fontSize: "var(--font-size-6)",
          fontWeight: "var(--font-weight-regular)",
          lineHeight: "var(--line-height-default)",
          color: "var(--text-primary-main)",
          borderRadius: "var(--border-radius-8)",
          "&:hover": {
            backgroundColor: "var(--action-primary-hovered)",
          },
          "&.Mui-focused": {
            backgroundColor: "var(--action-primary-hovered)",
          },
          /* Selected option: --action-primary-selected is a soft/light
           * blue token, so pairing it with --text-softer (near-white)
           * fails WCAG contrast — the row reads as faint ghost text
           * (see attached_assets/image_1779940046387.png). Use
           * --text-primary-main (dark navy) for AA-compliant contrast
           * on the light selected background, and keep the same
           * background on hover so the selection stays visible while
           * the cursor moves over it. */
          '&[aria-selected="true"]': {
            backgroundColor: "var(--action-primary-selected)",
            color: "var(--text-primary-main)",
            "&:hover": {
              backgroundColor: "var(--action-primary-selected)",
              color: "var(--text-primary-main)",
            },
            "&.Mui-focused": {
              backgroundColor: "var(--action-primary-selected)",
              color: "var(--text-primary-main)",
            },
          },
        },
        "& .MuiAutocomplete-option .MuiCheckbox-root": {
          p: "var(--spacing-4)",
        },
        "& .MuiAutocomplete-option .MuiSvgIcon-root": {
          fontSize: "var(--font-size-8)",
        },
        "& .MuiAutocomplete-option .MuiTypography-root": {
          fontFamily: "var(--font-family)",
          fontSize: "var(--font-size-6)",
          fontWeight: "var(--font-weight-regular)",
          color: "inherit",
        },
      },
    },
  } as const;

  const ACRONYMS = new Set([
    "AT&T", "USA", "USAA", "PHL", "PH", "UK", "EU", "US", "TX", "DC",
    "DIRECTV", "FEDEX", "UPS", "IBM", "HP", "GE", "BMW", "AAA", "HSBC",
    "AMC", "ATM", "BPO", "CRM", "DSL", "ESPN", "KFC", "LG", "NFL",
    "NBA", "MLB", "TV", "AC", "DC", "QA", "QC", "HR", "IT", "AI",
  ]);
  const toTitleCase = (s: string): string => {
    if (!s || s !== s.toUpperCase()) return s;
    return s
      .toLowerCase()
      .split(/(\s+|-|\/)/)
      .map((part) => {
        const upper = part.toUpperCase();
        if (ACRONYMS.has(upper)) return upper;
        if (!/[a-z]/i.test(part)) return part;
        return part.charAt(0).toUpperCase() + part.slice(1);
      })
      .join("");
  };

  const labelSx = {
    color: "var(--text-primary-main)",
    mb: "var(--spacing-4)",
  };

  /* `minWidth: 0` on the cell is critical: without it, a long typed value
   * (or a long Select renderValue / Autocomplete tag) will push the grid
   * column wider than its 1fr share, making the two columns visually
   * uneven. With `minWidth: 0`, the grid honours the 1fr 1fr split and
   * the inputs ellipsis-truncate their content instead of growing. */
  const fieldBox = (label: string, control: React.ReactNode) => (
    <Box sx={{ minWidth: 0, width: '100%' }}>
      <Typography className="font-style-9" sx={labelSx}>{label}</Typography>
      {control}
    </Box>
  );

  const renderFreeSoloAutocomplete = (args: {
    value: string;
    options: string[];
    placeholder: string;
    testId: string;
    onChange: (v: string) => void;
  }) => {
    const { value, options, placeholder, testId, onChange } = args;
    const trimmed = (value || "").trim();
    const finalOptions =
      trimmed && !options.includes(trimmed) ? [trimmed, ...options] : options;
    return (
      <Autocomplete
        freeSolo
        fullWidth
        options={finalOptions}
        value={value || null}
        onChange={(_e, v) => onChange((v ?? "") as string)}
        onInputChange={(_e, newInput, reason) => {
          if (reason === "input") onChange(newInput);
          if (reason === "clear") onChange("");
        }}
        isOptionEqualToValue={(opt, val) => opt === val}
        sx={autocompleteSx}
        slotProps={compactAutocompleteSlotProps}
        renderInput={(params) => (
          <TextField
            {...params}
            placeholder={placeholder}
            sx={textFieldSx}
            inputProps={{ ...params.inputProps, "data-testid": testId, className: "font-style-9" }}
          />
        )}
      />
    );
  };

  return (
    <Paper
      elevation={0}
      data-testid="requisitions-filter-widget__root"
      sx={{
        width: "100%",
        maxWidth: "100%",
        backgroundColor: "var(--background-paper-main)",
        display: "flex",
        flexDirection: "column",
        flex: 1,
        minHeight: 0,
        overflow: "hidden",
      }}
    >
      <Box
        data-testid="requisitions-filter-widget__header"
        sx={{
          p: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--spacing-8)",
        }}
      >
        <Typography
          className="font-style-16"
          sx={{ color: "var(--text-primary-main)" }}
          data-testid="requisitions-filter-widget__title"
        >
          Advanced Filters
        </Typography>
        {onClose && (
          <IconButton
            onClick={onClose}
            aria-label="close"
            data-testid="requisitions-filter-widget__close-button"
            sx={{ p: "var(--spacing-4)" }}
          >
            <Box
              component="span"
              sx={{
                display: "inline-block",
                width: "var(--spacing-24)",
                height: "var(--spacing-24)",
                minWidth: "var(--spacing-24)",
                minHeight: "var(--spacing-24)",
                flexShrink: 0,
                backgroundColor: "var(--icon-primary-main)",
                mask: `url("${CloseBorderFilledIconUrl}") no-repeat center`,
                WebkitMask: `url("${CloseBorderFilledIconUrl}") no-repeat center`,
                maskSize: "contain",
                WebkitMaskSize: "contain",
              }}
            />
          </IconButton>
        )}
      </Box>

      <Box
        data-testid="requisitions-filter-widget__body"
        sx={{
          p: 0,
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gridAutoRows: "min-content",
          alignItems: "start",
          alignContent: "start",
          columnGap: "var(--spacing-16)",
          rowGap: "var(--spacing-12)",
          mt: "var(--spacing-16)",
          mb: "var(--spacing-12)",
          ...bodyScrollbarSx,
          ...bodyTypographySx,
        }}
      >

        {fieldBox("Requisition ID", (
          <TextField
            value={filters.requisitionId}
            onChange={(e) => update("requisitionId", e.target.value)}
            fullWidth
            placeholder="Requisition ID"
            sx={textFieldSx}
            inputProps={{
              "data-testid": "requisitions-filter-widget__requisition-id-input",
              className: "font-style-9",
            }}
          />
        ))}

        {fieldBox("Job Title", renderFreeSoloAutocomplete({
          value: filters.jobTitle,
          options: jobTitleOptions,
          placeholder: "Job Title",
          testId: "requisitions-filter-widget__job-title-input",
          onChange: (v) => update("jobTitle", v),
        }))}

        {fieldBox("Requisition Status", (
          <Select
            multiple
            value={filters.jobRequisitionStatus}
            onChange={(e) => {
              const raw = e.target.value as string[];
              if (raw.includes("__all__")) {
                update("jobRequisitionStatus", []);
                return;
              }
              update("jobRequisitionStatus", raw);
            }}
            fullWidth
            sx={selectSx}
            IconComponent={SelectDropdownIcon}
            MenuProps={selectMenuProps}
            displayEmpty
            data-testid="requisitions-filter-widget__status-select"
            renderValue={(val) => {
              const arr = (val as string[]) || [];
              return (
                <span
                  className="font-style-9"
                  style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                >
                  {arr.length === 0 ? "All" : arr.join(", ")}
                </span>
              );
            }}
          >
            <MenuItem value="__all__" data-testid="requisitions-filter-widget__status-option-all" sx={compactMenuItemSx}>
              <IqorCheckbox checked={filters.jobRequisitionStatus.length === 0} sx={compactCheckboxSx} />
              <ListItemText primary="All" sx={compactListItemTextSx} />
            </MenuItem>
            {statusOptions.map((s) => (
              <MenuItem key={s} value={s} data-testid={`requisitions-filter-widget__status-option-${s}`} sx={compactMenuItemSx}>
                <IqorCheckbox checked={filters.jobRequisitionStatus.includes(s)} sx={compactCheckboxSx} />
                <ListItemText primary={s} sx={compactListItemTextSx} />
              </MenuItem>
            ))}
          </Select>
        ))}

        {fieldBox("Job Posting Status", (
          <Select
            multiple
            value={filters.jobPostingStatus}
            onChange={(e) => {
              const raw = e.target.value as string[];
              if (raw.includes("__all__")) {
                update("jobPostingStatus", []);
                return;
              }
              update("jobPostingStatus", raw);
            }}
            fullWidth
            sx={selectSx}
            IconComponent={SelectDropdownIcon}
            MenuProps={selectMenuProps}
            displayEmpty
            data-testid="requisitions-filter-widget__posting-status-select"
            renderValue={(val) => {
              const arr = (val as string[]) || [];
              return (
                <span
                  className="font-style-9"
                  style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                >
                  {arr.length === 0 ? "All" : arr.join(", ")}
                </span>
              );
            }}
          >
            <MenuItem value="__all__" data-testid="requisitions-filter-widget__posting-status-option-all" sx={compactMenuItemSx}>
              <IqorCheckbox checked={filters.jobPostingStatus.length === 0} sx={compactCheckboxSx} />
              <ListItemText primary="All" sx={compactListItemTextSx} />
            </MenuItem>
            {postingStatusOptions.map((s) => (
              <MenuItem key={s} value={s} data-testid={`requisitions-filter-widget__posting-status-option-${s}`} sx={compactMenuItemSx}>
                <IqorCheckbox checked={filters.jobPostingStatus.includes(s)} sx={compactCheckboxSx} />
                <ListItemText primary={s} sx={compactListItemTextSx} />
              </MenuItem>
            ))}
          </Select>
        ))}


        {fieldBox("Target Hire Date (From)", (
          <Box data-testid="requisitions-filter-widget__target-hire-from-wrapper">
            <SingleDatePicker
              variant="input"
              value={filters.targetHireDateFrom}
              onChange={(v) => update("targetHireDateFrom", typeof v === "string" ? v : "")}
              placeholder="MM/DD/YYYY"
            />
          </Box>
        ))}

        {fieldBox("Target Hire Date (To)", (
          <Box data-testid="requisitions-filter-widget__target-hire-to-wrapper">
            <SingleDatePicker
              variant="input"
              value={filters.targetHireDateTo}
              onChange={(v) => update("targetHireDateTo", typeof v === "string" ? v : "")}
              placeholder="MM/DD/YYYY"
            />
            {dateRangeError && (
              <Typography
                className="font-style-7"
                sx={{ color: 'var(--text-error-main)', mt: 'var(--spacing-4)' }}
                data-testid="requisitions-filter-widget__target-hire-date-error"
              >
                {dateRangeError}
              </Typography>
            )}
          </Box>
        ))}


        {fieldBox("Work Location", (
          <Select
            multiple
            value={filters.workLocation}
            onChange={(e) => {
              const raw = e.target.value as string[];
              if (raw.includes("__all__")) {
                update("workLocation", []);
                return;
              }
              update("workLocation", raw);
            }}
            fullWidth
            sx={selectSx}
            IconComponent={SelectDropdownIcon}
            MenuProps={selectMenuProps}
            displayEmpty
            data-testid="requisitions-filter-widget__work-location-select"
            renderValue={(val) => {
              const arr = (val as string[]) || [];
              const labels = arr
                .map((code) => workLocationOptions.find((o) => o.code === code)?.label || code);
              return (
                <span
                  className="font-style-9"
                  style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                >
                  {labels.length === 0 ? "All" : labels.join(", ")}
                </span>
              );
            }}
          >
            <MenuItem value="__all__" data-testid="requisitions-filter-widget__work-location-option-all" sx={compactMenuItemSx}>
              <IqorCheckbox checked={filters.workLocation.length === 0} sx={compactCheckboxSx} />
              <ListItemText primary="All" sx={compactListItemTextSx} />
            </MenuItem>
            {workLocationOptions.map((o) => (
              <MenuItem key={o.code} value={o.code} data-testid={`requisitions-filter-widget__work-location-option-${o.code}`} sx={compactMenuItemSx}>
                <IqorCheckbox checked={filters.workLocation.includes(o.code)} sx={compactCheckboxSx} />
                <ListItemText primary={o.label} sx={compactListItemTextSx} />
              </MenuItem>
            ))}
          </Select>
        ))}

        {fieldBox("Profit Center Client", (
          <Autocomplete
            fullWidth
            sx={autocompleteSx}
            options={clients}
            getOptionLabel={(o) => toTitleCase(o.name)}
            isOptionEqualToValue={(opt, val) => opt.code === val.code}
            value={filters.profitCenterClient === "all" ? null : (clients.find((c) => c.code === filters.profitCenterClient) || null)}
            onChange={(_e, v) => update("profitCenterClient", v ? v.code : "all")}
            renderOption={(props, option) => {
              const { key, ...rest } = props as React.HTMLAttributes<HTMLLIElement> & { key: React.Key };
              return (
                <li
                  key={key}
                  {...rest}
                  data-testid={`requisitions-filter-widget__profit-center-client-option-${option.code}`}
                >
                  {toTitleCase(option.name)}
                </li>
              );
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="All Clients"
                inputProps={{
                  ...params.inputProps,
                  "data-testid": "requisitions-filter-widget__profit-center-client-input",
                  className: "font-style-9",
                }}
              />
            )}
            slotProps={compactAutocompleteSlotProps}
            data-testid="requisitions-filter-widget__profit-center-client-select"
          />
        ))}

        {fieldBox("Profit Center", (
          <Autocomplete
            fullWidth
            sx={autocompleteSx}
            options={profitCenters}
            getOptionLabel={(o) => toTitleCase(o.name)}
            isOptionEqualToValue={(opt, val) => opt.code === val.code}
            value={filters.profitCenter === "all" ? null : (profitCenters.find((p) => p.code === filters.profitCenter) || null)}
            onChange={(_e, v) => update("profitCenter", v ? v.code : "all")}
            renderOption={(props, option) => {
              const { key, ...rest } = props as React.HTMLAttributes<HTMLLIElement> & { key: React.Key };
              return (
                <li
                  key={key}
                  {...rest}
                  data-testid={`requisitions-filter-widget__profit-center-option-${option.code}`}
                >
                  {toTitleCase(option.name)}
                </li>
              );
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="All Profit Centers"
                inputProps={{
                  ...params.inputProps,
                  "data-testid": "requisitions-filter-widget__profit-center-input",
                  className: "font-style-9",
                }}
              />
            )}
            slotProps={compactAutocompleteSlotProps}
            data-testid="requisitions-filter-widget__profit-center-select"
          />
        ))}

        {fieldBox("Cost Center", (
          <Autocomplete
            fullWidth
            sx={autocompleteSx}
            options={costCenters}
            getOptionLabel={(o) => toTitleCase(o.name)}
            isOptionEqualToValue={(opt, val) => opt.name === val.name}
            value={filters.costCenter === "all" ? null : (costCenters.find((c) => c.name === filters.costCenter) || null)}
            onChange={(_e, v) => update("costCenter", v ? v.name : "all")}
            renderOption={(props, option) => {
              const { key, ...rest } = props as React.HTMLAttributes<HTMLLIElement> & { key: React.Key };
              return (
                <li
                  key={key}
                  {...rest}
                  data-testid={`requisitions-filter-widget__cost-center-option-${option.code}`}
                >
                  {toTitleCase(option.name)}
                </li>
              );
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="All Cost Centers"
                inputProps={{
                  ...params.inputProps,
                  "data-testid": "requisitions-filter-widget__cost-center-input",
                  className: "font-style-9",
                }}
              />
            )}
            slotProps={compactAutocompleteSlotProps}
            data-testid="requisitions-filter-widget__cost-center-select"
          />
        ))}


        {fieldBox("Hiring Manager", renderFreeSoloAutocomplete({
          value: filters.hiringManager,
          options: hiringManagerOptions,
          placeholder: "Hiring Manager",
          testId: "requisitions-filter-widget__hiring-manager-input",
          onChange: (v) => update("hiringManager", v),
        }))}

        {fieldBox("Requisition Owner", renderFreeSoloAutocomplete({
          value: filters.requisitionOwner,
          options: requisitionOwnerOptions,
          placeholder: "Requisition Owner",
          testId: "requisitions-filter-widget__requisition-owner-input",
          onChange: (v) => update("requisitionOwner", v),
        }))}

        {fieldBox("Requisition Originator", renderFreeSoloAutocomplete({
          value: filters.requisitionOriginator,
          options: requisitionOwnerOptions,
          placeholder: "Requisition Originator's Domain ID",
          testId: "requisitions-filter-widget__requisition-originator-input",
          onChange: (v) => update("requisitionOriginator", v),
        }))}

        {fieldBox(
          "Open Requisitions in My Org",
          <RadioGroup
            row
            value={filters.openRequisitionsInMyOrg ? "yes" : "no"}
            onChange={(e) => update("openRequisitionsInMyOrg", e.target.value === "yes")}
            data-testid="requisitions-filter-widget__open-requisitions-radio-group"
            sx={{ gap: "var(--spacing-16)", ml: 0, mr: 0 }}
          >
            <FormControlLabel
              value="yes"
              control={<Radio size="small" sx={formRadioSx} data-testid="requisitions-filter-widget__open-requisitions-radio-yes" />}
              label="Yes"
              slotProps={{ typography: { className: "font-style-9" } }}
              sx={{ ...formRadioLabelSx, ml: 0, mr: 0 }}
            />
            <FormControlLabel
              value="no"
              control={<Radio size="small" sx={formRadioSx} data-testid="requisitions-filter-widget__open-requisitions-radio-no" />}
              label="No"
              slotProps={{ typography: { className: "font-style-9" } }}
              sx={{ ...formRadioLabelSx, ml: 0, mr: 0 }}
            />
          </RadioGroup>
        )}
      </Box>

      <Box
        data-testid="requisitions-filter-widget__footer"
        sx={{
          p: 0,
          display: "flex",
          justifyContent: "flex-end",
          gap: "var(--spacing-8)",
        }}
      >
        <IqorSecondaryButton
          onClick={() => { setDateRangeError(""); onClear(); }}
          sx={{
            whiteSpace: 'nowrap',
            backgroundColor: 'var(--background-secondary-soft)',
            color: 'var(--text-secondary-hard)',
            '& .MuiButton-endIcon': { color: 'var(--text-secondary-hard)' },
            '&:hover': {
              backgroundColor: 'var(--action-secondary-hovered)',
              color: 'var(--text-secondary-hard)',
            },
          }}
          data-testid="requisitions-filter-widget__clear-all-button"
        >
          Clear All
        </IqorSecondaryButton>
        <IqorPrimaryButton
          onClick={handleApply}
          data-testid="requisitions-filter-widget__apply-search-button"
        >
          Apply Search
        </IqorPrimaryButton>
      </Box>
    </Paper>
  );
}


export interface ApplyRequisitionsFiltersOptions<T> {
  /**
   * Optional resolver returning the canonical client { code, name } for a
   * requisition. Used to match the Profit Center Client filter against the
   * client derived from the requisition's profit_center foundation object,
   * instead of the raw req.client column (which may be either a code or a
   * name depending on origin).
   */
  resolveClient?: (req: T) => { code: string; name: string };
}

export function applyRequisitionsFilters<T extends Record<string, any>>(
  requisitions: T[],
  filters: RequisitionsFilterValues,
  options: ApplyRequisitionsFiltersOptions<T> = {},
): T[] {
  return requisitions.filter((req) => {
    if (
      filters.requisitionId &&
      !req.requisitionId.toLowerCase().includes(filters.requisitionId.toLowerCase())
    ) {
      return false;
    }

    if (filters.jobRequisitionStatus.length > 0 && !filters.jobRequisitionStatus.includes(req.status)) {
      return false;
    }

    if (filters.jobPostingStatus.length > 0) {
      const labels: string[] = (req.postingStatusLabels && req.postingStatusLabels.length > 0)
        ? req.postingStatusLabels
        : ["Not Posted"];
      if (!filters.jobPostingStatus.some((s) => labels.includes(s))) {
        return false;
      }
    }

    if (filters.workLocation.length > 0) {
      const selectedSet = new Set(filters.workLocation.map((v) => String(v).toLowerCase()));
      const candidates = [req.workLocation, req.location, req.onsiteAtLocation]
        .filter(Boolean)
        .map((v: string) => String(v).toLowerCase());
      const matched = candidates.some((c) => selectedSet.has(c));
      if (!matched) return false;
    }

    if (
      filters.hiringManager &&
      !(req.hiringManager || "").toLowerCase().includes(filters.hiringManager.toLowerCase())
    ) {
      return false;
    }

    if (
      filters.requisitionOwner &&
      !(req.requisitionOwner || "").toLowerCase().includes(filters.requisitionOwner.toLowerCase())
    ) {
      return false;
    }

    if (
      filters.jobTitle &&
      !(req.jobTitle || "").toLowerCase().includes(filters.jobTitle.toLowerCase())
    ) {
      return false;
    }

    if (filters.profitCenterClient !== "all") {
      const selected = String(filters.profitCenterClient).trim().toLowerCase();
      const resolved = options.resolveClient ? options.resolveClient(req) : null;
      const reqClientCode = String(resolved?.code ?? req.client ?? "").trim().toLowerCase();
      const reqClientName = String(resolved?.name ?? "").trim().toLowerCase();
      const rawReqClient = String(req.client ?? "").trim().toLowerCase();
      if (
        reqClientCode !== selected &&
        reqClientName !== selected &&
        rawReqClient !== selected
      ) {
        return false;
      }
    }

    if (filters.profitCenter !== "all" && req.profitCenter !== filters.profitCenter) {
      return false;
    }

    if (filters.costCenter !== "all" && req.costCenter !== filters.costCenter) {
      return false;
    }

    if (
      filters.requisitionOriginator &&
      !(req.requisitionOriginator || req.requisitionOwner || "").toLowerCase().includes(filters.requisitionOriginator.toLowerCase())
    ) {
      return false;
    }

    if (filters.targetHireDateFrom) {
      const t = req.targetHireDate ? new Date(req.targetHireDate) : null;
      if (!t || Number.isNaN(t.getTime())) return false;
      const from = new Date(filters.targetHireDateFrom + "T00:00:00");
      if (t < from) return false;
    }

    if (filters.targetHireDateTo) {
      const t = req.targetHireDate ? new Date(req.targetHireDate) : null;
      if (!t || Number.isNaN(t.getTime())) return false;
      const to = new Date(filters.targetHireDateTo + "T23:59:59");
      if (t > to) return false;
    }

    if (filters.openRequisitionsInMyOrg) {
      if (req.status !== "Open") return false;
    }

    return true;
  });
}
