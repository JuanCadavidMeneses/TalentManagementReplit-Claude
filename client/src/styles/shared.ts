import type { SxProps, Theme } from "@mui/material";
import { Typography } from "@mui/material";
import { createElement, type ReactElement } from "react";
import ArrowDropDownBorderFilledIcon from "@/assets/icons/ArrowDropDownBorderFilled.svg";
import ArrowDropUpBorderFilledIcon from "@/assets/icons/ArrowDropUpBorderFilled.svg";

/* Shared form helpers. The non-small input baseline lives in the MUI theme
 * (see `client/src/App.tsx`); this file only holds per-component pieces and
 * opt-in variants. */

/* Field label (rendered above the input). */
export const formFieldLabelSx: SxProps<Theme> = {
  color: "var(--text-primary-main)",
  mb: "var(--spacing-2)",
};

/* Convenience component for the standard external label. */
export const FormFieldLabel = ({
  text,
  required,
  error,
}: {
  text: string;
  required?: boolean;
  error?: boolean;
}): ReactElement =>
  createElement(
    Typography,
    {
      className: "font-style-9",
      sx: error
        ? { ...formFieldLabelSx, color: "var(--text-error-main)" }
        : formFieldLabelSx,
    },
    required &&
      createElement(
        "span",
        { style: { color: "var(--text-error-main)" } },
        "*"
      ),
    required && " ",
    text
  );

/* Helper text shown beneath an invalid field. */
export const formFieldErrorTextSx: SxProps<Theme> = {
  color: "var(--text-error-main)",
  mt: "var(--spacing-2)",
};

/* Ensure helper / error text reads as a full sentence by appending a trailing
 * period when the message doesn't already end with sentence punctuation. */
export const ensureTrailingPeriod = (message?: string | null): string => {
  if (!message) return "";
  const trimmed = message.trimEnd();
  if (!trimmed) return "";
  return /[.!?:]$/.test(trimmed) ? trimmed : `${trimmed}.`;
};

/* Convenience component for the field-level error message. */
export const FormFieldError = ({
  message,
}: {
  message?: string;
}): ReactElement | null =>
  message
    ? createElement(Typography, { className: "font-style-7", sx: formFieldErrorTextSx }, ensureTrailingPeriod(message))
    : null;

/* Custom dropdown chevron icon used by Select/TextField select. */
export const FormSelectIconComponent = (
  props: Record<string, unknown>
): ReactElement => {
  const { className, style, ...rest } = props as {
    className?: string;
    style?: React.CSSProperties;
    [key: string]: unknown;
  };
  const isOpen =
    typeof className === "string" && className.includes("MuiSelect-iconOpen");
  return createElement("img", {
    src: isOpen ? ArrowDropUpBorderFilledIcon : ArrowDropDownBorderFilledIcon,
    alt: "",
    className,
    ...rest,
    style: {
      ...(style || {}),
      width: "var(--spacing-20)",
      height: "var(--spacing-20)",
      transform: "none",
      pointerEvents: "none",
      marginLeft: "var(--spacing-2)",
      verticalAlign: "middle",
    },
  });
};

/* SelectProps for TextField select={true} matching the reference.
 * Popover paper padding is `var(--spacing-4)` per the iQor design rules in
 * `replit.md`. Item padding/radius/hover live in the MUI theme
 * (`MuiMenuItem`) so every MenuItem looks the same regardless of where it's
 * rendered (Select dropdown, standalone Menu, etc.). */
/* Shared paper style for iQor select dropdowns / menu popovers: paper
 * padding, radius, shadow, offset below the anchor, max height, and the
 * thin themed scrollbar. Reused by `formSelectProps` and standalone
 * Popover-based menus so they all look identical. */
export const selectDropdownPaperSx = {
  padding: "var(--spacing-4)",
  maxHeight: "var(--spacing-288)",
  borderRadius: "var(--border-radius-16)",
  boxShadow: "var(--shadow-2)",
  mt: "var(--spacing-4)",
  scrollbarWidth: "thin",
  scrollbarColor: "var(--background-primary-soft) transparent",
  "&::-webkit-scrollbar": { width: "var(--spacing-4)", backgroundColor: "transparent" },
  "&::-webkit-scrollbar-track": { backgroundColor: "transparent", border: "none" },
  "&::-webkit-scrollbar-thumb": { backgroundColor: "var(--background-primary-soft)", borderRadius: "var(--border-radius-4)", border: "none" },
} as const;

export const formSelectProps = {
  IconComponent: FormSelectIconComponent,
  MenuProps: {
    PaperProps: {
      sx: {
        ...selectDropdownPaperSx,
        "& .MuiList-root": {
          display: "flex",
          flexDirection: "column",
          gap: "var(--spacing-4)",
          padding: 0,
        },
        /* Match `font-style-11` so Select dropdown items (e.g. Marital Status:
         * Single, Married, Divorced, Widowed) render at the same typography as
         * the input text. */
        "& .MuiMenuItem-root": {
          fontFamily: "var(--font-family)",
          fontSize: "var(--font-size-6)",
          fontWeight: "var(--font-weight-regular)",
          lineHeight: "var(--line-height-default)",
        },
      },
    },
  },
};

/* slotProps for Autocomplete that mirror the Select dropdown popover style:
 * same border radius, paper padding (`var(--spacing-4)` per replit.md), and
 * shadow. Item padding/radius/hover come from the MUI `MuiMenuItem`-style
 * rules applied here to `MuiAutocomplete-option` (Autocomplete options are
 * not MenuItems, so the theme rule doesn't reach them). */
export const formAutocompleteSlotProps = {
  paper: {
    sx: {
      padding: "var(--spacing-4)",
      borderRadius: "var(--border-radius-16)",
      boxShadow: "var(--shadow-2)",
      mt: "var(--spacing-4)",
    },
  },
  listbox: {
    sx: {
      padding: 0,
      maxHeight: "var(--spacing-288)",
      display: "flex",
      flexDirection: "column",
      gap: "var(--spacing-4)",
      scrollbarWidth: "thin",
      scrollbarColor: "var(--background-primary-soft) transparent",
      "&::-webkit-scrollbar": { width: "var(--spacing-4)", backgroundColor: "transparent" },
      "&::-webkit-scrollbar-track": { backgroundColor: "transparent", border: "none" },
      "&::-webkit-scrollbar-thumb": { backgroundColor: "var(--background-primary-soft)", borderRadius: "var(--border-radius-4)", border: "none" },
      "& .MuiAutocomplete-option": {
        /* Match `font-style-11` so Autocomplete option rows render at the same
         * typography as the input text. Options rendered via a custom
         * `renderOption` also carry `className="font-style-11"` directly; this
         * sx covers Autocompletes that use the default option rendering. */
        fontFamily: "var(--font-family)",
        fontSize: "var(--font-size-6)",
        fontWeight: "var(--font-weight-regular)",
        padding: "var(--spacing-12) !important",
        borderRadius: "var(--border-radius-8)",
        minHeight: "var(--spacing-40)",
        whiteSpace: "normal",
        wordBreak: "break-word",
        lineHeight: "var(--line-height-default)",
        "&:hover": {
          backgroundColor: "var(--action-primary-hovered)",
        },
        "&.Mui-focused": {
          backgroundColor: "var(--action-primary-hovered)",
        },
        '&[aria-selected="true"]': {
          backgroundColor: "var(--action-primary-selected)",
          color: "var(--text-softer) !important",
          "&:hover": {
            backgroundColor: "var(--action-primary-selected)",
          },
        },
      },
    },
  },
};

/* Opt-in error border for callers that don't drive error styling via the
 * TextField's `error` prop (the theme already handles `Mui-error`). */
export const formFieldErrorSx: SxProps<Theme> = {
  "& .MuiOutlinedInput-root .MuiOutlinedInput-notchedOutline": {
    borderColor: "var(--border-error-main)",
  },
  "& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline": {
    borderColor: "var(--border-error-main)",
  },
  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: "var(--border-error-main)",
  },
};

/* Radio / Checkbox / Switch standard styles. */
export const formRadioSx: SxProps<Theme> = {
  p: "var(--spacing-4)",
  "&.Mui-checked": { color: "var(--background-primary-main)" },
};

export const formRadioLabelSx: SxProps<Theme> = {
  marginLeft: 0,
  "& .MuiFormControlLabel-label": {
    color: "var(--text-primary-main)",
  },
};

export const formCheckboxSx: SxProps<Theme> = {
  p: "var(--spacing-4)",
  "&.Mui-checked": { color: "var(--background-primary-main)" },
};

export const formCheckboxLabelSx: SxProps<Theme> = {
  marginLeft: 0,
  "& .MuiFormControlLabel-label": {
    color: "var(--text-primary-main)",
  },
};

export const formSwitchSx: SxProps<Theme> = {
  "& .MuiSwitch-switchBase.Mui-checked": {
    color: "var(--background-primary-main)",
  },
  "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
    backgroundColor: "var(--background-primary-main)",
  },
};

/* Autocomplete wrapper styling — chip layout differs from a plain TextField,
 * so this matches the 48px height and centers chips/placeholder. Input
 * padding itself is set in the theme. */
export const formAutocompleteSx: SxProps<Theme> = {
  "& .MuiOutlinedInput-root": {
    height: "auto",
    minHeight: "var(--spacing-48)",
    paddingTop: "var(--spacing-4)",
    paddingBottom: "var(--spacing-4)",
    paddingLeft: "var(--spacing-12)",
    paddingRight: "var(--spacing-12)",
    alignItems: "center",
    flexWrap: "wrap",
    rowGap: "var(--spacing-4)",
  },
  "& .MuiAutocomplete-input": {
    color: "var(--text-primary-main)",
  },
  "& .MuiAutocomplete-input::placeholder": {
    color: "var(--text-primary-soft)",
    opacity: 1,
  },
  "& .MuiAutocomplete-tag": {
    margin: "var(--spacing-2)",
    borderRadius: "var(--border-radius-pill)",
    height: "var(--spacing-24)",
    "& .MuiChip-label": {
      paddingLeft: "var(--spacing-8)",
      paddingRight: "var(--spacing-8)",
    },
    "& .MuiChip-deleteIcon": {
      marginRight: "var(--spacing-4)",
    },
  },
};

/* Empty back-compat exports — the baseline now lives in the theme. Kept so
 * existing `sx={formFieldSx}` call sites keep compiling. The theme already
 * gives multiline TextFields the right padding (wrapper `padding: 0` + inner
 * input `padding: var(--spacing-12)`), so multilines align horizontally with
 * single-line fields by default; this helper only nudges the wrapper to
 * top-align rows so multi-line content reads naturally. */
export const formFieldSx: SxProps<Theme> = {};
export const formMultilineFieldSx: SxProps<Theme> = {
  "& .MuiOutlinedInput-root.MuiInputBase-multiline": {
    alignItems: "flex-start",
  },
};
export const formSelectSx: SxProps<Theme> = {};

/* Back-compat re-export for callers that compose the checkbox style. */
export const modalCheckboxSx = formCheckboxSx;

/* Error variant for standalone Selects. */
export const modalSelectErrorSx: SxProps<Theme> = {
  borderRadius: "var(--border-radius-8)",
  height: "var(--spacing-48)",
  border: "var(--stroke-1) solid var(--border-error-main)",
  "& .MuiOutlinedInput-notchedOutline": { border: "none" },
  "&:hover .MuiOutlinedInput-notchedOutline": { border: "none" },
  "&.Mui-focused .MuiOutlinedInput-notchedOutline": { border: "none" },
  "& .MuiSelect-select": {
    padding: "var(--spacing-12)",
    color: "var(--text-primary-main)",
  },
};
