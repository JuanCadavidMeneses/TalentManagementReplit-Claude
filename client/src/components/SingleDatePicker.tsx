import { Box, Typography, Popover } from "@mui/material";
import { format, addDays, subDays, isSameDay, startOfDay } from "date-fns";
import { StaticDatePicker } from "@mui/x-date-pickers/StaticDatePicker";
import { PickerDay, PickerDayProps } from "@mui/x-date-pickers/PickerDay";
import { useState, useRef, useMemo } from "react";

import CalendarBorderFilledIcon from "@/assets/icons/CalendarBorderFilled.svg";
import ChevronLeftBorderFilledIcon from "@/assets/icons/ChevronLeftBorderFilled.svg";
import ChevronRightBorderFilledIcon from "@/assets/icons/ChevronRightBorderFilled.svg";

export interface FilterOption {
  key: string;
  label: string;
}

export type DateValue = Date | string | null | undefined;

interface SingleDatePickerProps {
  value: DateValue;
  /**
   * Receives the new value in the same shape as `value`:
   * - If `value` was a string (or empty), emits an ISO `YYYY-MM-DD` string (or `""` when cleared).
   * - Otherwise emits a `Date | null`.
   */
  onChange: (value: any) => void;
  isSelected?: boolean;
  placeholder?: string;
  filterOptions?: FilterOption[];
  selectedFilter?: string;
  onFilterChange?: (filterKey: string) => void;
  variant?: "filter" | "input";
  error?: boolean;
  disabled?: boolean;
  size?: "small" | "medium";
  minDate?: DateValue;
  maxDate?: DateValue;
  popoverZIndex?: number;
}

/**
 * Parse a value (Date | "YYYY-MM-DD" string | null) into a Date or null.
 * Strings are parsed as local dates (not UTC) to avoid off-by-one timezone issues.
 */
function toDate(value: DateValue): Date | null {
  if (value == null || value === "") return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

function toIsoDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function SingleDatePicker({
  value,
  onChange,
  isSelected = false,
  placeholder = "MM/DD/YYYY",
  filterOptions,
  selectedFilter,
  onFilterChange,
  variant = "filter",
  error = false,
  disabled = false,
  size = "medium",
  minDate,
  maxDate,
  popoverZIndex,
}: SingleDatePickerProps) {
  const minDateObj = useMemo(() => toDate(minDate), [minDate]);
  const maxDateObj = useMemo(() => toDate(maxDate), [maxDate]);
  const buttonRef = useRef<HTMLDivElement>(null);
  const [calendarAnchor, setCalendarAnchor] = useState<null | HTMLElement>(null);

  const selectedDate = useMemo(() => toDate(value), [value]);
  const [displayMonth, setDisplayMonth] = useState<Date>(selectedDate || new Date());

  const calendarOpen = Boolean(calendarAnchor);
  const isStringValue = typeof value === "string";
  const [draftText, setDraftText] = useState<string | null>(null);
  const draftRef = useRef<string | null>(null);
  const skipBlurCommitRef = useRef(false);

  const setDraft = (v: string | null) => {
    draftRef.current = v;
    setDraftText(v);
  };

  const parseManualDate = (text: string): Date | null => {
    const trimmed = text.trim();
    if (!trimmed) return null;
    const mdY = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/.exec(trimmed);
    if (mdY) {
      const d = new Date(Number(mdY[3]), Number(mdY[1]) - 1, Number(mdY[2]));
      if (!isNaN(d.getTime()) && d.getMonth() === Number(mdY[1]) - 1 && d.getDate() === Number(mdY[2])) return d;
      return null;
    }
    return toDate(trimmed);
  };

  const withinBounds = (d: Date): boolean => {
    if (minDateObj && startOfDay(d) < startOfDay(minDateObj)) return false;
    if (maxDateObj && startOfDay(d) > startOfDay(maxDateObj)) return false;
    return true;
  };

  const commitDraft = () => {
    const draft = draftRef.current;
    if (draft === null) return;
    const trimmed = draft.trim();
    if (trimmed === "") {
      emit(null);
    } else {
      const parsed = parseManualDate(trimmed);
      if (parsed && withinBounds(parsed)) emit(parsed);
    }
    setDraft(null);
  };

  const emit = (next: Date | null) => {
    if (isStringValue) {
      onChange(next ? toIsoDateString(next) : "");
    } else {
      onChange(next);
    }
  };

  const handleDatePickerClick = (event: React.MouseEvent<HTMLElement>) => {
    if (disabled) return;
    event.preventDefault();
    event.stopPropagation();
    setCalendarAnchor(buttonRef.current);
    setDisplayMonth(selectedDate || new Date());
  };

  const handleContainerClick = (event: React.MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    const isNavigationButton = target.closest("[data-navigation-button]");
    if (!isNavigationButton && !calendarOpen) {
      handleDatePickerClick(event);
    }
  };

  const handleCalendarClose = () => setCalendarAnchor(null);

  const handleCalendarDateSelect = (date: Date | null) => {
    if (!date) return;
    emit(date);
    handleCalendarClose();
  };

  const handlePreviousDay = () => {
    if (disabled) return;
    if (selectedDate) emit(subDays(selectedDate, 1));
  };

  const handleNextDay = () => {
    if (disabled) return;
    if (selectedDate) emit(addDays(selectedDate, 1));
  };

  const handleFilterSelect = (filterKey: string) => {
    if (onFilterChange) onFilterChange(filterKey);
  };

  const CustomDay = (props: PickerDayProps) => {
    const { day, ...other } = props;
    const today = startOfDay(new Date());
    const isToday = isSameDay(day as Date, today);
    const isDaySelected = selectedDate && isSameDay(day as Date, selectedDate);
    const isDisabled = Boolean(other.disabled);

    let backgroundColor = "transparent";
    let textColor = "var(--text-primary-main)";
    let hoverBgColor = "var(--action-primary-hovered)";

    if (isDaySelected) {
      backgroundColor = "var(--action-primary-selected)";
      textColor = "var(--text-softer)";
      hoverBgColor = "var(--action-primary-selected)";
    }

    if (isDisabled) {
      textColor = "var(--text-disabled)";
      hoverBgColor = "transparent";
    }

    return (
      <Box sx={{ position: "relative", display: "inline-flex", width: "var(--spacing-32)", height: "var(--spacing-32)"}}>
        <PickerDay
          className={isToday ? "font-style-8" : "font-style-7"}
          {...other}
          day={day}
          sx={{
            width: "var(--spacing-32)",
            height: "var(--spacing-32)",
            minWidth: "var(--spacing-32)",
            minHeight: "var(--spacing-32)",
            maxWidth: "var(--spacing-32)",
            maxHeight: "var(--spacing-32)",
            flex: "0 0 var(--spacing-32)",
            padding: 0,
            margin: 0,
            color: textColor,
            backgroundColor,
            border: "none",
            borderRadius: "var(--border-radius-pill)",
            position: "relative",
            zIndex: 2,
            boxSizing: "border-box",
            "&:hover": {
              backgroundColor: hoverBgColor,
              color: isDisabled ? "var(--text-disabled)" : "var(--text-primary-main)",
              border: "none",
            },
            "&.MuiPickersDay-today": { border: "none" },
            "&.Mui-disabled": {
              color: "var(--text-disabled)",
              cursor: "not-allowed",
              pointerEvents: "auto",
            },
            ...(isToday && {
              "&::after": {
                content: '""',
                position: "absolute",
                bottom: "var(--spacing-2)",
                left: "50%",
                transform: "translateX(-50%)",
                width: "var(--spacing-2)",
                height: "var(--spacing-2)",
                borderRadius: "var(--border-radius-pill)",
                backgroundColor: "var(--border-primary-main)",
                zIndex: 2,
              },
            }),
          }}
        />
      </Box>
    );
  };

  const hasFilterPanel = filterOptions && filterOptions.length > 0;

  const inputHeight = size === "small" ? "var(--spacing-40)" : "var(--spacing-48)";

  return (
    <>
      {variant === "input" ? (
        <Box
          ref={buttonRef}
          sx={{
            height: inputHeight,
            width: "100%",
            borderRadius: "var(--border-radius-8)",
            border: error
              ? "var(--stroke-1) solid var(--text-error-main)"
              : "var(--stroke-1) solid var(--border-primary-soft)",
            backgroundColor: "transparent",
            boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            cursor: disabled ? "not-allowed" : "text",
            opacity: disabled ? 0.6 : 1,
            padding: "var(--spacing-12)",
            "&:hover": {
              borderColor: error ? "var(--border-error-main)" : "var(--border-primary-soft)",
            },
          }}
          data-testid="single-date-picker__input-container"
        >
          <Box
            component="input"
            type="text"
            className="font-style-11"
            disabled={disabled}
            value={draftText !== null ? draftText : selectedDate ? format(selectedDate, "MMM d, yyyy") : ""}
            placeholder={placeholder}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDraft(e.target.value)}
            onFocus={() => {
              if (draftRef.current === null) {
                setDraft(selectedDate ? format(selectedDate, "MM/dd/yyyy") : "");
              }
            }}
            onBlur={() => {
              if (skipBlurCommitRef.current) {
                skipBlurCommitRef.current = false;
                return;
              }
              commitDraft();
            }}
            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
              if (e.key === "Enter") {
                commitDraft();
                skipBlurCommitRef.current = true;
                (e.target as HTMLInputElement).blur();
              }
              if (e.key === "Escape") {
                setDraft(null);
                skipBlurCommitRef.current = true;
                (e.target as HTMLInputElement).blur();
              }
            }}
            data-testid="single-date-picker__manual-input"
            sx={{
              color: "var(--text-primary-main)",
              "&::placeholder": { color: "var(--text-primary-soft)", opacity: 1 },
              flex: 1,
              minWidth: 0,
              border: "none",
              outline: "none",
              background: "transparent",
              padding: 0,
              cursor: disabled ? "not-allowed" : "text",
            }}
          />
          <Box
            onClick={(e: React.MouseEvent<HTMLElement>) => {
              if (disabled) return;
              e.preventDefault();
              e.stopPropagation();
              setCalendarAnchor(buttonRef.current);
              setDisplayMonth(selectedDate || new Date());
            }}
            data-testid="single-date-picker__calendar-toggle"
            sx={{
              width: "var(--spacing-20)",
              height: "var(--spacing-20)",
              flexShrink: 0,
              cursor: disabled ? "not-allowed" : "pointer",
              backgroundColor: "var(--icon-primary-main)",
              mask: `url("${CalendarBorderFilledIcon}") no-repeat center`,
              maskSize: "contain",
              WebkitMask: `url("${CalendarBorderFilledIcon}") no-repeat center`,
              WebkitMaskSize: "contain",
            }}
          />
        </Box>
      ) : (
        <Box
          ref={buttonRef}
          onClick={handleContainerClick}
          sx={{
            padding: "var(--spacing-8) var(--spacing-12)",
            height: "var(--spacing-44)",
            borderRadius: "var(--border-radius-pill)",
            border: isSelected
              ? "var(--stroke-2) solid var(--action-primary-selected)"
              : "var(--stroke-1) solid var(--border-primary-main)",
            backgroundColor: isSelected
              ? "var(--action-primary-selected)"
              : "transparent",
            boxSizing: "border-box",
            flexDirection: "row",
            justifyContent: "center",
            alignItems: "center",
            display: "flex",
            cursor: disabled ? "not-allowed" : "pointer",
            opacity: disabled ? 0.6 : 1,
            transition: "all 0.2s ease-in-out",
            "&:hover": {
              backgroundColor: isSelected
                ? "var(--action-primary-selected)"
                : "var(--action-primary-hovered)",
              borderColor: isSelected
                ? "var(--action-primary-selected)"
                : "var(--border-primary-main)",
            },
          }}
          data-testid="single-date-picker__filter-container"
        >
          <Box
            data-navigation-button
            data-testid="single-date-picker__previous-day-button"
            onClick={(e) => {
              e.stopPropagation();
              handlePreviousDay();
            }}
            sx={{
              width: "var(--spacing-24)",
              height: "var(--spacing-24)",
              backgroundColor: isSelected ? "var(--icon-softer)" : "var(--icon-primary-main)",
              mask: `url("${ChevronLeftBorderFilledIcon}") no-repeat center`,
              maskSize: "contain",
              WebkitMask: `url("${ChevronLeftBorderFilledIcon}") no-repeat center`,
              WebkitMaskSize: "contain",
              cursor: "pointer",
              opacity: selectedDate ? 1 : 0.3,
            }}
          />

          <Box
            sx={{
              justifyContent: "center",
              alignItems: "center",
              gap: "var(--spacing-4)",
              display: "flex",
              flex: 1,
              padding: "0 var(--spacing-8)",
            }}
          >
            <Typography className="font-style-9"
              sx={{
                color: isSelected ? "var(--text-softer)" : "var(--text-primary-main)",
                letterSpacing: "0",
                pointerEvents: "none",
              }}
            >
              {selectedDate ? format(selectedDate, "MMM d, yyyy") : placeholder}
            </Typography>
          </Box>

          <Box
            data-navigation-button
            data-testid="single-date-picker__next-day-button"
            onClick={(e) => {
              e.stopPropagation();
              handleNextDay();
            }}
            sx={{
              width: "var(--spacing-24)",
              height: "var(--spacing-24)",
              backgroundColor: isSelected ? "var(--icon-softer)" : "var(--icon-primary-main)",
              mask: `url("${ChevronRightBorderFilledIcon}") no-repeat center`,
              maskSize: "contain",
              WebkitMask: `url("${ChevronRightBorderFilledIcon}") no-repeat center`,
              WebkitMaskSize: "contain",
              cursor: "pointer",
              opacity: selectedDate ? 1 : 0.3,
            }}
          />
        </Box>
      )}

      <Popover
        open={calendarOpen}
        anchorEl={calendarAnchor}
        onClose={handleCalendarClose}
        data-testid="single-date-picker__popover"
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        style={popoverZIndex !== undefined ? { zIndex: popoverZIndex } : undefined}
        slotProps={{
          paper: {
            sx: {
              overflow: "visible",
              mt: "var(--spacing-4)",
              padding: "var(--spacing-24)",
              backgroundColor: "var(--background-paper-main)",
              borderRadius: "var(--border-radius-16)",
              boxShadow: "var(--shadow-2)",
              width: "auto",
            },
          },
        }}
      >
        <Box sx={{ display: "flex", gap: "var(--spacing-24)", alignItems: "flex-start" }}>
          {hasFilterPanel && (
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: "var(--spacing-24)",
                width: "var(--spacing-144)",
              }}
            >
              <Typography className="font-style-10" sx={{ color: "var(--text-primary-main)" }}>
                Filter By Date Type
              </Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-8)" }}>
                {filterOptions!.map((option) => (
                  <Box
                    key={option.key}
                    onClick={() => handleFilterSelect(option.key)}
                    data-testid={`single-date-picker__filter-option-${option.key}`}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      cursor: "pointer",
                      px: "var(--spacing-16)",
                      py: "var(--spacing-8)",
                      borderRadius: "var(--border-radius-8)",
                      backgroundColor:
                        selectedFilter === option.key
                          ? "var(--action-primary-selected)"
                          : "transparent",
                      transition: "all 0.2s ease",
                      "&:hover": {
                        backgroundColor:
                          selectedFilter === option.key
                            ? "var(--action-primary-selected)"
                            : "var(--action-primary-hovered)",
                      },
                    }}
                  >
                    <Typography
                      className={selectedFilter === option.key ? "font-style-10" : "font-style-9"}
                      sx={{
                        color:
                          selectedFilter === option.key
                            ? "var(--text-softer)"
                            : "var(--text-primary-soft)",
                      }}
                    >
                      {option.label}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          )}

          <Box className="font-style-7">
            <StaticDatePicker
              value={selectedDate || displayMonth}
              onChange={handleCalendarDateSelect}
              displayStaticWrapperAs="desktop"
              minDate={minDateObj || undefined}
              maxDate={maxDateObj || undefined}
              onMonthChange={(newMonth: Date) => setDisplayMonth(newMonth)}
              slots={{
                day: CustomDay,
                actionBar: () => null,
                leftArrowIcon: () => (
                  <Box
                    sx={{
                      width: "var(--spacing-16)",
                      height: "var(--spacing-16)",
                      backgroundColor: "var(--icon-primary-main)",
                      mask: `url("${ChevronLeftBorderFilledIcon}") no-repeat center`,
                      maskSize: "contain",
                      WebkitMask: `url("${ChevronLeftBorderFilledIcon}") no-repeat center`,
                      WebkitMaskSize: "contain",
                    }}
                  />
                ),
                rightArrowIcon: () => (
                  <Box
                    sx={{
                      width: "var(--spacing-16)",
                      height: "var(--spacing-16)",
                      backgroundColor: "var(--icon-primary-main)",
                      mask: `url("${ChevronRightBorderFilledIcon}") no-repeat center`,
                      maskSize: "contain",
                      WebkitMask: `url("${ChevronRightBorderFilledIcon}") no-repeat center`,
                      WebkitMaskSize: "contain",
                    }}
                  />
                ),
              }}
              sx={{
                backgroundColor: "transparent",
                "& .MuiPickersLayout-root": { backgroundColor: "transparent" },
                "& .MuiPickersLayout-contentWrapper": { backgroundColor: "transparent" },
                "& .MuiDateCalendar-root": {
                  width: "auto",
                  maxHeight: "none",
                  backgroundColor: "transparent",
                },
                "& .MuiPickerStaticWrapper-root": { backgroundColor: "transparent" },
                "& .MuiPickersCalendarHeader-root": {
                  paddingLeft: 0,
                  paddingRight: 0,
                  marginTop: 0,
                  marginBottom: "var(--spacing-12)",
                },
                "& .MuiDayCalendar-header": { justifyContent: "space-around" },
                "& .MuiDayCalendar-weekDayLabel": {
                  width: "var(--spacing-32)",
                  height: "var(--spacing-32)",
                  margin: 0,
                  color: "var(--text-disabled)",
                  textTransform: "uppercase",
                },
                "& .MuiDayCalendar-slideTransition": { minHeight: "var(--spacing-224)"},
                "& .MuiPickersDay-root": {
                  width: "var(--spacing-32)",
                  height: "var(--spacing-32)",
                  minWidth: "var(--spacing-32)",
                  minHeight: "var(--spacing-32)",
                  maxWidth: "var(--spacing-32)",
                  maxHeight: "var(--spacing-32)",
                  flex: "0 0 var(--spacing-32)",
                  padding: 0,
                  margin: 0,
                  borderRadius: "var(--border-radius-pill)",
                },
                "& .MuiDayCalendar-weekContainer": {
                  margin: 0,
                  justifyContent: "space-around",
                },
                "& .MuiPickersCalendarHeader-label": {
                  color: "var(--text-primary-main)",
                },
                "& .MuiIconButton-root": {
                  width: "var(--spacing-32)",
                  height: "var(--spacing-32)",
                  borderRadius: "var(--border-radius-pill)",
                  backgroundColor: "transparent",
                  "&:hover": { backgroundColor: "var(--action-primary-hovered)" },
                },
                "& .MuiSvgIcon-root": { fill: "var(--icon-primary-main)" },
              }}
            />
          </Box>
        </Box>
      </Popover>
    </>
  );
}
