import React, { useState, useMemo, useEffect } from "react";
import { useLookup } from "@/hooks/useLookup";
import {
  Box,
  Paper,
  Chip,
  Typography,
  TextField,
  InputAdornment,
  Select,
  MenuItem,
  Divider,
} from "@mui/material";
import SearchBorderFilledIcon from "@/assets/icons/SearchBorderFilled.svg";
import DirectorySearchBorderFilledIcon from "@/assets/icons/DirectorySearchBorderFilled.svg";
import LeftSidebarCloseBorderFilledIcon from "@/assets/icons/LeftSidebarCloseBorderFilled.svg";
import ArrowDropDownBorderFilledIcon from "@/assets/icons/ArrowDropDownBorderFilled.svg";
import ArrowDropUpBorderFilledIcon from "@/assets/icons/ArrowDropUpBorderFilled.svg";
import ChevronRightBorderFilledUrl from "@/assets/icons/ChevronRightBorderFilled.svg?url";

const SelectDropdownIcon = (props: any) => {
  const { className, style, ...rest } = props;
  const isOpen = className?.includes("MuiSelect-iconOpen");

  return (
    <img
      src={isOpen ? ArrowDropUpBorderFilledIcon : ArrowDropDownBorderFilledIcon}
      alt=""
      className={className}
      {...rest}
      style={{
        ...style,
        width: "var(--spacing-20)",
        height: "var(--spacing-20)",
        transform: "none",
        pointerEvents: "none",
        marginLeft: "var(--spacing-2)",
        verticalAlign: "middle",
      }}
    />
  );
};

export interface Requisition {
  id: string;
  requisitionId: string;
  client: string;
  jobTitle: string;
  hiringManager: string;
  requisitionOwner: string;
  location: string;
  numberOfOpenings: string;
  candidates: string;
  hired: string;
  posting: string;
  status: string;
  requisitionCategory: string;
  requisitionType: string;
  employeeClass: string;
  legalEntity: string;
  vertical: string;
  profitCenter: string;
  functionalArea: string;
  functionalSubArea: string;
  costCenter: string;
  targetHireDate: string;
  targetedSalary: string;
  tier: string;
  isConfidential?: boolean;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

const typeBarColor: Record<string, string> = {
  "Agent/Hourly": "var(--background-extended-teal-main)",
  Exempt: "var(--background-extended-yellow-main)",
  Confidential: "var(--background-extended-orange-main)",
  "Contingent Worker": "var(--background-extended-violet-main)",
};

const typeAbbrev: Record<string, string> = {
  "Agent/Hourly": "AGT",
  Exempt: "EXM",
  Confidential: "CNF",
  "Contingent Worker": "CTW",
};

const typeBadge: Record<string, { bg: string; text: string }> = {
  "Agent/Hourly": {
    bg: "var(--background-extended-teal-soft)",
    text: "var(--text-extended-teal-main)",
  },
  Exempt: {
    bg: "var(--background-extended-yellow-soft)",
    text: "var(--text-extended-yellow-main)",
  },
  Confidential: {
    bg: "var(--background-extended-orange-soft)",
    text: "var(--text-extended-orange-main)",
  },
  "Contingent Worker": {
    bg: "var(--background-extended-violet-soft)",
    text: "var(--text-extended-violet-main)",
  },
};

type FilterTab = "all" | "agent" | "exempt" | "confidential";
type MainTab = "requisition" | "candidate";

interface CandidateFilterValues {
  name: string;
  email: string;
  candidateId: string;
  location: string;
  country: string;
  client: string[];
  functionalArea: string[];
}

interface CandidateFilterSetters {
  setName: (v: string) => void;
  setEmail: (v: string) => void;
  setCandidateId: (v: string) => void;
  setLocation: (v: string) => void;
  setCountry: (v: string) => void;
  setClient: (v: string[]) => void;
  setFunctionalArea: (v: string[]) => void;
}

interface CandidateFilterOptions {
  locations: string[];
  countries: string[];
  clients: string[];
  functionalAreas: string[];
}

interface RequisitionWidgetProps {
  title?: string;
  onRequisitionClick?: (requisition: Requisition) => void;
  onRequisitionIdClick?: (requisitionId: string) => void;
  selectedRequisitionId?: string | null;
  onClose?: () => void;
  candidateFilters?: CandidateFilterValues;
  candidateFilterSetters?: CandidateFilterSetters;
  candidateFilterOptions?: CandidateFilterOptions;
  fullWidth?: boolean;
  /** When true, render ONLY the requisitions list (no internal filter UI);
   *  filtering is driven by the external* props below. */
  listOnly?: boolean;
  externalTypology?: "Agent/Hourly" | "Exempt" | "Confidential" | null;
  externalCountry?: string;
  externalWorkLocation?: string;
  externalProfitCenter?: string;
  /** Optional map of requisitionId → candidate count, shown on each card. */
  candidateCounts?: Record<string, number>;
}

export function RequisitionWidget({
  title = "Requisition Finder",
  onRequisitionClick,
  onRequisitionIdClick,
  selectedRequisitionId,
  onClose,
  candidateFilters,
  candidateFilterSetters,
  candidateFilterOptions,
  fullWidth = false,
  listOnly = false,
  externalTypology = null,
  externalCountry = "",
  externalWorkLocation = "",
  externalProfitCenter = "",
  candidateCounts,
}: RequisitionWidgetProps) {
  const [mainTab, setMainTab] = useState<MainTab>("requisition");
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [countryFilter, setCountryFilter] = useState("all");
  const [workLocationFilter, setWorkLocationFilter] = useState("all");
  const [profitCenterFilter, setProfitCenterFilter] = useState("all");
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);

  const { options: countryOptions } = useLookup("country");
  const { options: workLocationOptions } = useLookup("work_location");
  const { options: profitCenterOptions } = useLookup("profit_center");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRequisitions = async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/requisitions");
        if (res.ok) {
          const data = await res.json();
          setRequisitions(data);
        }
      } catch (error) {
        console.error("Error fetching requisitions:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRequisitions();
  }, []);

  const activeRequisitions = requisitions.filter(
    (r) => r.status === "Open",
  );

  // Map work_location code -> its parent country code (foundation objects),
  // so a requisition's country can be resolved from its work location.
  const workLocationCountry = useMemo(() => {
    const map = new Map<string, string>();
    for (const wl of workLocationOptions) {
      if (wl.code) map.set(wl.code, (wl.parentCode || "").trim());
    }
    return map;
  }, [workLocationOptions]);

  const countryNameByCode = useMemo(() => {
    const map = new Map<string, string>();
    for (const co of countryOptions) {
      if (co.code) map.set(co.code.toUpperCase(), co.name || co.code);
    }
    return map;
  }, [countryOptions]);

  const resolveReqCountry = (req: Requisition): string => {
    const code = ((req.workLocation as string) || "").trim();
    if (!code) return "";
    return workLocationCountry.get(code) || "";
  };

  const filteredRequisitions = useMemo(() => {
    // In listOnly mode the filters come from the host page (Talent Pipeline
    // top cards + Table Filters); otherwise they come from the widget's own UI.
    const effTab: FilterTab = listOnly
      ? externalTypology === "Agent/Hourly"
        ? "agent"
        : externalTypology === "Exempt"
          ? "exempt"
          : externalTypology === "Confidential"
            ? "confidential"
            : "all"
      : filterTab;
    const effSearch = listOnly ? "" : searchQuery;
    const effCountry = listOnly ? externalCountry || "all" : countryFilter;
    const effWorkLocation = listOnly
      ? externalWorkLocation || "all"
      : workLocationFilter;
    const effProfitCenter = listOnly
      ? externalProfitCenter || "all"
      : profitCenterFilter;

    return activeRequisitions.filter((req) => {
      const cat = req.requisitionCategory || "";
      const isConfidential = req.isConfidential === true || cat === "Confidential";
      const matchesFilter =
        effTab === "all" ||
        (effTab === "agent" && cat === "Agent/Hourly" && !isConfidential) ||
        (effTab === "exempt" && cat === "Exempt" && !isConfidential) ||
        (effTab === "confidential" && isConfidential);

      const q = effSearch.toLowerCase();
      const matchesSearch =
        effSearch === "" ||
        req.requisitionId.toLowerCase().includes(q) ||
        (req.client || "").toLowerCase().includes(q) ||
        (req.jobTitle || "").toLowerCase().includes(q);

      const matchesCountry =
        effCountry === "all" ||
        resolveReqCountry(req).toUpperCase() === effCountry.toUpperCase();
      // Work location is matched against both the requisition's work-location
      // code AND its location name, because the host filter value can be either
      // (candidate work_location values are a mix of codes and city names).
      const wl = effWorkLocation.toUpperCase();
      const matchesWorkLocation =
        effWorkLocation === "all" ||
        ((req.workLocation as string) || "").toUpperCase() === wl ||
        ((req.location as string) || "").toUpperCase() === wl;
      const matchesProfitCenter =
        effProfitCenter === "all" ||
        (req.profitCenter || "").toUpperCase() === effProfitCenter.toUpperCase();

      return (
        matchesFilter &&
        matchesSearch &&
        matchesCountry &&
        matchesWorkLocation &&
        matchesProfitCenter
      );
    });
  }, [
    activeRequisitions,
    filterTab,
    searchQuery,
    countryFilter,
    workLocationFilter,
    profitCenterFilter,
    workLocationCountry,
    listOnly,
    externalTypology,
    externalCountry,
    externalWorkLocation,
    externalProfitCenter,
  ]);

  const svgIcon = (src: string, size: number, color: string) => ({
    display: "inline-block",
    width: size,
    height: size,
    minWidth: size,
    minHeight: size,
    flexShrink: 0,
    backgroundColor: color,
    mask: `url("${src}") no-repeat center`,
    maskSize: "contain",
    WebkitMask: `url("${src}") no-repeat center`,
    WebkitMaskSize: "contain",
  });

  const candidateTextFieldSx = {
    "& .MuiOutlinedInput-root": {
      height: "var(--spacing-40)",
      backgroundColor: "transparent",
      borderRadius: "var(--border-radius-8)",
      border: "var(--stroke-1) solid var(--border-primary-soft)",
      "& fieldset": { border: "none" },
      "&:hover": { borderColor: "var(--border-primary-soft)" },
      "&.Mui-focused": { borderColor: "var(--border-primary-soft)" },
    },
    "& .MuiInputBase-input": {
      color: "var(--text-primary-main)",
      padding: "var(--spacing-8) var(--spacing-12)",
    },
    "& .MuiInputBase-input::placeholder": {
      color: "var(--text-primary-soft)",
      opacity: 1,
    },
  };

  const selectSx = {
    "& .MuiOutlinedInput-notchedOutline": { border: "none" },
    height: "var(--spacing-40)",
    borderRadius: "var(--border-radius-8)",
    border: "var(--stroke-1) solid var(--border-primary-soft)",
    backgroundColor: "transparent",
    "&:hover": {
      borderColor: "var(--border-primary-soft)",
    },
    "&.Mui-focused": {
      borderColor: "var(--border-primary-soft)",
    },
    "& .MuiSelect-select": {
      padding: "var(--spacing-8) var(--spacing-12)",
    },
    "& .MuiSelect-icon": {
      color: "var(--icon-primary-main)",
    },
  };

  const selectMenuProps = {
    anchorOrigin: {
      vertical: "bottom" as const,
      horizontal: "left" as const,
    },
    transformOrigin: {
      vertical: "top" as const,
      horizontal: "left" as const,
    },
    PaperProps: {
      sx: {
        padding: "var(--spacing-8)",
        maxHeight: "var(--spacing-288)",
        borderRadius: "var(--border-radius-16)",
        boxShadow: "var(--shadow-2)",
        mt: "var(--spacing-4)",
        "& .MuiMenuItem-root": {
          padding: "var(--spacing-8)",
          borderRadius: "var(--border-radius-8)",
        },
      },
    },
  };

  return (
    <Box
      data-testid="requisition-widget__root"
      sx={{
        width: fullWidth ? "100%" : "var(--spacing-288)",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        overflow: "visible",
        /* iQor breakpoint: md (56.25rem / 900px) */
        "@media (max-width: 56.25rem)": {
          width: "calc(100vw - 2 * var(--spacing-12))",
          maxWidth: "calc(100vw - 2 * var(--spacing-24))",
          height: "auto",
          boxSizing: "border-box",
        },
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: fullWidth ? "100%" : "var(--spacing-288)",
          borderRadius: "var(--border-radius-12)",
          backgroundColor: "var(--background-paper-main)",
          border: fullWidth ? "none" : "var(--stroke-1) solid var(--border-primary-subtle)",
          position: "relative",
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          maxHeight: "100%",
          /* iQor breakpoint: md (56.25rem / 900px) */
          "@media (max-width: 56.25rem)": {
            width: "100%",
            maxWidth: "100%",
            minWidth: 0,
            boxSizing: "border-box",
            maxHeight: "none",
            overflow: "visible",
          },
        }}
      >
        {/* Header (listOnly — Talent Pipeline finder) */}
        {listOnly && (
        <Box
          data-testid="requisition-widget__listonly-header"
          sx={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            px: "var(--spacing-16)",
            pt: "var(--spacing-16)",
            pb: "var(--spacing-12)",
            borderRadius: "var(--border-radius-12) var(--border-radius-12) 0 0",
          }}
        >
          <Typography
            className="font-style-14"
            data-testid="requisition-widget__listonly-title"
            sx={{ color: "var(--text-primary-main)" }}
          >
            Requisitions Finder
          </Typography>
          <Typography
            className="font-style-8"
            data-testid="requisition-widget__listonly-count"
            sx={{
              color: "var(--text-secondary-main)",
              textTransform: "uppercase",
              letterSpacing: "var(--letter-spacing-expanded, 0.05em)",
            }}
          >
            {filteredRequisitions.length}
          </Typography>
        </Box>
        )}

        {/* Header */}
        {!listOnly && (
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            px: "var(--spacing-16)",
            py: "var(--spacing-12)",
            borderRadius: "var(--border-radius-12) var(--border-radius-12) 0 0",
          }}
        >
          <Typography
            className="font-style-14"
            sx={{ color: "var(--text-primary-main)" }}
          >
            {title}
          </Typography>
          {onClose && (
            <Box
              onClick={onClose}
              data-testid="requisition-widget__close-button"
              sx={{
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "var(--spacing-28)",
                height: "var(--spacing-28)",
                borderRadius: "var(--border-radius-24)",
                transition: "background-color 0.15s ease",
                "&:hover": {
                  backgroundColor: "var(--background-neutral-subtle)",
                },
              }}
            >
              <Box
                component="img"
                src={LeftSidebarCloseBorderFilledIcon}
                alt="Close panel"
                sx={{
                  width: "var(--spacing-20)",
                  height: "var(--spacing-20)",
                  pointerEvents: "none",
                }}
              />
            </Box>
          )}
        </Box>
        )}

        {/* Tab Header */}
        {!listOnly && (
        <Box
          sx={{
            display: "flex",
            borderBottom: "var(--stroke-2) solid var(--border-primary-subtle)",
          }}
        >
          {(["requisition", "candidate"] as MainTab[]).map((tab) => (
            <Box
              key={tab}
              onClick={() => setMainTab(tab)}
              data-testid={`requisition-widget__main-tab-${tab}`}
              sx={{
                flex: 1,
                textAlign: "center",
                py: "var(--spacing-8)",
                cursor: "pointer",
                borderBottom:
                  mainTab === tab
                    ? "var(--stroke-3) solid var(--background-secondary-main)"
                    : "var(--stroke-3) solid transparent",
                transition: "border-color 0.2s ease",
              }}
            >
              <Typography
                className={mainTab === tab ? "font-style-10" : "font-style-9"}
                sx={{
                  color:
                    mainTab === tab
                      ? "var(--text-primary-main)"
                      : "var(--text-primary-soft)",
                }}
              >
                {tab === "requisition" ? "Requisition Filters" : "Candidate Filters"}
              </Typography>
            </Box>
          ))}
        </Box>
        )}

        {mainTab === "candidate" && candidateFilters && candidateFilterSetters && (
          <Box
            sx={{
              flex: 1,
              overflowY: "auto",
              p: "var(--spacing-16)",
              display: "flex",
              flexDirection: "column",
              gap: "var(--spacing-12)",
              "&::-webkit-scrollbar": { width: "var(--spacing-4)", backgroundColor: "transparent" },
              "&::-webkit-scrollbar-track": { backgroundColor: "transparent", border: "none" },
              "&::-webkit-scrollbar-thumb": { backgroundColor: "var(--background-primary-soft)", borderRadius: "var(--border-radius-4)", border: "none" },
              scrollbarWidth: "thin",
              scrollbarColor: "var(--background-primary-soft) transparent",
            }}
          >
            <Box>
              <Typography className="font-style-7" sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-4)" }}>Name</Typography>
              <TextField
                placeholder="Search names"
                value={candidateFilters.name}
                onChange={(e) => candidateFilterSetters.setName(e.target.value)}
                size="small"
                fullWidth
                inputProps={{ className: "font-style-9" }}
                sx={candidateTextFieldSx}
                data-testid="requisition-widget__candidate-name-input"
              />
            </Box>
            <Box>
              <Typography className="font-style-7" sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-4)" }}>Email</Typography>
              <TextField
                placeholder="Search email"
                value={candidateFilters.email}
                onChange={(e) => candidateFilterSetters.setEmail(e.target.value)}
                size="small"
                fullWidth
                inputProps={{ className: "font-style-9" }}
                sx={candidateTextFieldSx}
                data-testid="requisition-widget__candidate-email-input"
              />
            </Box>
            <Box>
              <Typography className="font-style-7" sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-4)" }}>Candidate ID</Typography>
              <TextField
                placeholder="Search IDs"
                value={candidateFilters.candidateId}
                onChange={(e) => candidateFilterSetters.setCandidateId(e.target.value)}
                size="small"
                fullWidth
                inputProps={{ className: "font-style-9" }}
                sx={candidateTextFieldSx}
                data-testid="requisition-widget__candidate-id-input"
              />
            </Box>
            <Box>
              <Typography className="font-style-7" sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-4)" }}>Location</Typography>
              <Select
                value={candidateFilters.location || "all"}
                onChange={(e) => candidateFilterSetters.setLocation(e.target.value === "all" ? "" : e.target.value)}
                size="small"
                fullWidth
                sx={selectSx}
                displayEmpty
                IconComponent={SelectDropdownIcon}
                MenuProps={selectMenuProps}
                data-testid="requisition-widget__candidate-location-select"
                renderValue={(val) => <span className="font-style-9">{val === "all" ? "All Locations" : val}</span>}
              >
                <MenuItem value="all" data-testid="requisition-widget__candidate-location-option-all">All Locations</MenuItem>
                {(candidateFilterOptions?.locations || []).map((loc) => (
                  <MenuItem key={loc} value={loc} data-testid={`requisition-widget__candidate-location-option-${loc}`}>{loc}</MenuItem>
                ))}
              </Select>
            </Box>
            <Box>
              <Typography className="font-style-7" sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-4)" }}>Country</Typography>
              <Select
                value={candidateFilters.country || "all"}
                onChange={(e) => candidateFilterSetters.setCountry(e.target.value === "all" ? "" : e.target.value)}
                size="small"
                fullWidth
                sx={selectSx}
                displayEmpty
                IconComponent={SelectDropdownIcon}
                MenuProps={selectMenuProps}
                data-testid="requisition-widget__candidate-country-select"
                renderValue={(val) => <span className="font-style-9">{val === "all" ? "All Countries" : val}</span>}
              >
                <MenuItem value="all" data-testid="requisition-widget__candidate-country-option-all">All Countries</MenuItem>
                {(candidateFilterOptions?.countries || []).map((c) => (
                  <MenuItem key={c} value={c} data-testid={`requisition-widget__candidate-country-option-${c}`}>{c}</MenuItem>
                ))}
              </Select>
            </Box>
            <Box>
              <Typography className="font-style-7" sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-4)" }}>Client</Typography>
              <Select
                value={candidateFilters.client}
                onChange={(e) => {
                  candidateFilterSetters.setClient(e.target.value as string[]);
                }}
                size="small"
                fullWidth
                multiple
                sx={selectSx}
                displayEmpty
                IconComponent={SelectDropdownIcon}
                MenuProps={selectMenuProps}
                data-testid="requisition-widget__candidate-client-select"
                renderValue={(selected) => {
                  const arr = selected as string[];
                  return arr.length === 0 ? <span className="font-style-9">Filter by Client...</span> : <span className="font-style-9">{arr.join(", ")}</span>;
                }}
              >
                {(candidateFilterOptions?.clients || []).map((c) => (
                  <MenuItem key={c} value={c} data-testid={`requisition-widget__candidate-client-option-${c}`}>{c}</MenuItem>
                ))}
              </Select>
            </Box>
            <Box>
              <Typography className="font-style-7" sx={{ color: "var(--text-primary-main)", mb: "var(--spacing-4)" }}>Functional Area</Typography>
              <Select
                value={candidateFilters.functionalArea}
                onChange={(e) => {
                  candidateFilterSetters.setFunctionalArea(e.target.value as string[]);
                }}
                size="small"
                fullWidth
                multiple
                sx={selectSx}
                displayEmpty
                IconComponent={SelectDropdownIcon}
                MenuProps={selectMenuProps}
                data-testid="requisition-widget__candidate-functional-area-select"
                renderValue={(selected) => {
                  const arr = selected as string[];
                  return arr.length === 0 ? <span className="font-style-9">Select areas...</span> : <span className="font-style-9">{arr.join(", ")}</span>;
                }}
              >
                {(candidateFilterOptions?.functionalAreas || []).map((a) => (
                  <MenuItem key={a} value={a} data-testid={`requisition-widget__candidate-functional-area-option-${a}`}>{a}</MenuItem>
                ))}
              </Select>
            </Box>
          </Box>
        )}

        {mainTab === "candidate" && !candidateFilters && (
          <Box
            sx={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "var(--spacing-8)",
              p: "var(--spacing-32)",
            }}
          >
            <Box sx={svgIcon(DirectorySearchBorderFilledIcon, 48, "var(--icon-primary-subtle)")} />
            <Typography
              className="font-style-11"
              sx={{ color: "var(--text-primary-soft)", textAlign: "center" }}
            >
              Candidate filters coming soon
            </Typography>
          </Box>
        )}

        {/* Filters Section */}
        {(listOnly || mainTab === "requisition") && (<>
        {!listOnly && (
        <Box
          sx={{
            p: "var(--spacing-16)",
            display: "flex",
            flexDirection: "column",
            gap: "var(--spacing-12)",
            flexShrink: 0,
          }}
        >
          {/* Search Input */}
          <TextField
            placeholder="Search by ID, title, client"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            size="small"
            fullWidth
            inputProps={{ className: "font-style-9" }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Box sx={svgIcon(SearchBorderFilledIcon, 16, "var(--icon-primary-soft)")} />
                  </InputAdornment>
                ),
              },
            }}
            sx={candidateTextFieldSx}
            data-testid="requisition-widget__search-input"
          />

          {/* Requisitions Finder filters: Country / Work Location / Profit Center */}
          <Select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            size="small"
            fullWidth
            sx={selectSx}
            displayEmpty
            IconComponent={SelectDropdownIcon}
            MenuProps={selectMenuProps}
            data-testid="requisition-widget__country-select"
            renderValue={(val) => {
              const opt = countryOptions.find((o) => o.code === val);
              return (
                <span className="font-style-9">
                  {val === "all" || !opt ? "Country" : opt.name}
                </span>
              );
            }}
          >
            <MenuItem value="all" data-testid="requisition-widget__country-option-all">All Countries</MenuItem>
            {countryOptions.map((o) => (
              <MenuItem key={o.code} value={o.code} data-testid={`requisition-widget__country-option-${o.code}`}>
                {o.name}
              </MenuItem>
            ))}
          </Select>

          <Select
            value={workLocationFilter}
            onChange={(e) => setWorkLocationFilter(e.target.value)}
            size="small"
            fullWidth
            sx={selectSx}
            displayEmpty
            IconComponent={SelectDropdownIcon}
            MenuProps={selectMenuProps}
            data-testid="requisition-widget__work-location-select"
            renderValue={(val) => {
              const opt = workLocationOptions.find((o) => o.code === val);
              return (
                <span className="font-style-9">
                  {val === "all" || !opt ? "Work Location" : opt.name}
                </span>
              );
            }}
          >
            <MenuItem value="all" data-testid="requisition-widget__work-location-option-all">All Work Locations</MenuItem>
            {workLocationOptions.map((o) => (
              <MenuItem key={o.code} value={o.code} data-testid={`requisition-widget__work-location-option-${o.code}`}>
                {o.name}
              </MenuItem>
            ))}
          </Select>

          <Select
            value={profitCenterFilter}
            onChange={(e) => setProfitCenterFilter(e.target.value)}
            size="small"
            fullWidth
            sx={selectSx}
            displayEmpty
            IconComponent={SelectDropdownIcon}
            MenuProps={selectMenuProps}
            data-testid="requisition-widget__profit-center-select"
            renderValue={(val) => {
              const opt = profitCenterOptions.find((o) => o.code === val);
              return (
                <span className="font-style-9">
                  {val === "all" || !opt ? "Profit Center" : opt.name}
                </span>
              );
            }}
          >
            <MenuItem value="all" data-testid="requisition-widget__profit-center-option-all">All Profit Centers</MenuItem>
            {profitCenterOptions.map((o) => (
              <MenuItem key={o.code} value={o.code} data-testid={`requisition-widget__profit-center-option-${o.code}`}>
                {o.name}
              </MenuItem>
            ))}
          </Select>

          {/* Type Filter Tabs */}
          <Box sx={{ display: "flex", gap: "var(--spacing-12)", alignItems: "center", flexWrap: "wrap" }}>
            {([
              { key: "all", label: "All" },
              { key: "agent", label: "Agent / Hourly" },
              { key: "exempt", label: "Exempt/Salaried" },
              { key: "confidential", label: "Confidential" },
            ] as { key: FilterTab; label: string }[]).map((tab) => (
              <Typography
                key={tab.key}
                onClick={() => setFilterTab(tab.key)}
                data-testid={`requisition-widget__filter-tab-${tab.key}`}
                className={filterTab === tab.key ? "font-style-10" : "font-style-9"}
                sx={{
                  cursor: "pointer",
                  color:
                    filterTab === tab.key
                      ? "var(--text-primary-main)"
                      : "var(--text-primary-soft)",
                  borderBottom:
                    filterTab === tab.key
                      ? "var(--stroke-2) solid var(--text-primary-main)"
                      : "var(--stroke-2) solid transparent",
                  pb: "var(--spacing-4)",
                  transition: "all 0.2s ease",
                  "&:hover": {
                    color: "var(--text-primary-main)",
                  },
                }}
              >
                {tab.label}
              </Typography>
            ))}
          </Box>

          <Divider sx={{ borderColor: "var(--border-primary-subtle)" }} />

          {/* Results Count */}
          <Typography
            className="font-style-8"
            sx={{
              color: "var(--text-secondary-main)",
              textTransform: "uppercase",
              letterSpacing: "var(--letter-spacing-expanded, 0.05em)",
            }}
          >
            {filteredRequisitions.length}
          </Typography>
        </Box>
        )}

        {/* Requisition Cards */}
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            px: "var(--spacing-16)",
            pt: "var(--spacing-16)",
            pb: "var(--spacing-16)",
            /* iQor breakpoint: md (56.25rem / 900px) */
            "@media (max-width: 56.25rem)": {
              overflowY: "visible",
              flex: "none",
              width: "100%",
              maxWidth: "100%",
              boxSizing: "border-box",
            },
            "&::-webkit-scrollbar": {
              width: 0,
              backgroundColor: "transparent",
            },
            "&::-webkit-scrollbar-track": {
              backgroundColor: "transparent",
            },
            "&::-webkit-scrollbar-thumb": {
              backgroundColor: "transparent",
            },
            scrollbarWidth: "none",
          }}
        >
          {loading ? (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                py: "var(--spacing-32)",
              }}
            >
              <Typography
                className="font-style-9"
                sx={{ color: "var(--text-primary-soft)" }}
              >
                Loading...
              </Typography>
            </Box>
          ) : filteredRequisitions.length === 0 ? (
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                minHeight: "var(--spacing-192)",
                gap: "var(--spacing-8)",
              }}
            >
              <Box
                sx={svgIcon(DirectorySearchBorderFilledIcon, 48, "var(--icon-primary-subtle)")}
              />
              <Typography
                className="font-style-11"
                sx={{
                  color: "var(--text-primary-soft)",
                  textAlign: "center",
                }}
              >
                No requisitions found
              </Typography>
              <Typography
                className="font-style-7"
                sx={{
                  color: "var(--text-primary-soft)",
                  textAlign: "center",
                }}
              >
                Try adjusting your filters or search query.
              </Typography>
            </Box>
          ) : (
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: "var(--spacing-8)",
              }}
            >
              {filteredRequisitions.map((req) => {
                const cat = req.requisitionCategory || "Agent/Hourly";
                const barColor = typeBarColor[cat] || "var(--background-primary-soft)";
                const openings = parseInt(req.numberOfOpenings, 10) || 0;
                const isSelected = selectedRequisitionId === req.requisitionId;
                const countryCode = resolveReqCountry(req);
                const countryName = countryNameByCode.get(countryCode.toUpperCase()) || countryCode;
                const candidateCount = candidateCounts?.[req.requisitionId];
                const subtitleParts = [countryName, req.location, req.profitCenter].filter(Boolean);

                return (
                  <Box
                    key={req.id}
                    onClick={() => onRequisitionClick?.(req)}
                    sx={{
                      display: "flex",
                      backgroundColor: isSelected ? "var(--background-secondary-subtle)" : "var(--background-paper-main)",
                      borderRadius: "var(--border-radius-8)",
                      border: isSelected
                        ? "var(--stroke-2) solid var(--border-primary-main)"
                        : "var(--stroke-1) solid var(--border-primary-subtle)",
                      overflow: "hidden",
                      cursor: onRequisitionClick ? "pointer" : "default",
                      transition: "all 0.2s ease",
                      boxShadow: isSelected
                        ? "0 0 0 3px color-mix(in srgb, var(--border-primary-main) 15%, transparent)"
                        : "none",
                      "&:hover": {
                        boxShadow: isSelected
                          ? "0 0 0 3px color-mix(in srgb, var(--border-primary-main) 22%, transparent)"
                          : "0 2px 8px color-mix(in srgb, var(--text-harder) 8%, transparent)",
                      },
                    }}
                    data-testid={`requisition-widget__req-card-${req.requisitionId}`}
                  >
                    {/* Left colored vertical bar */}
                    <Box
                      sx={{
                        width: "var(--spacing-4)",
                        flexShrink: 0,
                        backgroundColor: barColor,
                      }}
                    />

                    {/* Card Content */}
                    <Box
                      sx={{
                        flex: 1,
                        px: "var(--spacing-12)",
                        py: "var(--spacing-10)",
                        display: "flex",
                        flexDirection: "column",
                        gap: "var(--spacing-4)",
                        minWidth: 0,
                      }}
                    >
                      {/* Top Row: Req ID chip + Openings pill */}
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "var(--spacing-8)",
                        }}
                      >
                        <Box
                          component="span"
                          className="font-style-9"
                          onClick={(e: React.MouseEvent) => {
                            e.stopPropagation();
                            onRequisitionIdClick?.(req.requisitionId);
                          }}
                          data-testid={`requisition-widget__req-id-chip-${req.requisitionId}`}
                          sx={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "var(--spacing-4)",
                            padding: "var(--spacing-2) var(--spacing-8)",
                            borderRadius: "var(--border-radius-pill)",
                            border: "var(--stroke-1) solid var(--border-secondary-soft)",
                            backgroundColor: "var(--background-secondary-subtle)",
                            color: "var(--text-secondary-main)",
                            lineHeight: 1.4,
                            cursor: onRequisitionIdClick ? "pointer" : "default",
                            transition: "background-color 0.15s ease, border-color 0.15s ease",
                            ...(onRequisitionIdClick
                              ? {
                                  "&:hover": {
                                    backgroundColor: "var(--background-secondary-soft)",
                                    borderColor: "var(--border-secondary-main)",
                                  },
                                }
                              : {}),
                          }}
                        >
                          {req.requisitionId}
                          {onRequisitionIdClick && (
                            <Box
                              component="span"
                              aria-hidden="true"
                              sx={{
                                display: "inline-block",
                                width: "var(--spacing-12)",
                                height: "var(--spacing-12)",
                                minWidth: "var(--spacing-12)",
                                minHeight: "var(--spacing-12)",
                                flexShrink: 0,
                                backgroundColor: "var(--text-secondary-main)",
                                mask: `url("${ChevronRightBorderFilledUrl}") no-repeat center`,
                                maskSize: "contain",
                                WebkitMask: `url("${ChevronRightBorderFilledUrl}") no-repeat center`,
                                WebkitMaskSize: "contain",
                              }}
                            />
                          )}
                        </Box>

                      </Box>

                      {/* Job Title — full, no truncation */}
                      <Typography
                        className="font-style-12"
                        sx={{ color: "var(--text-primary-main)" }}
                      >
                        {req.jobTitle}
                      </Typography>

                      {/* Country • Work Location • Profit Center */}
                      {subtitleParts.length > 0 && (
                        <Typography
                          className="font-style-7"
                          sx={{ color: "var(--text-primary-soft)" }}
                        >
                          {subtitleParts.join(" • ")}
                        </Typography>
                      )}

                      {/* Openings + Candidates chips */}
                      <Box sx={{ display: "flex", gap: "var(--spacing-4)", flexWrap: "wrap" }}>
                        <Chip
                          label={`${openings} ${openings === 1 ? "Opening" : "Openings"}`}
                          size="small"
                          className="font-style-7"
                          data-testid={`requisition-widget__openings-chip-${req.requisitionId}`}
                          sx={{
                            backgroundColor: "var(--background-info-soft)",
                            color: "var(--text-info-main)",
                            borderRadius: "var(--border-radius-pill)",
                            height: "var(--spacing-20)",
                            "& .MuiChip-label": { px: "var(--spacing-8)", color: "inherit" },
                          }}
                        />
                        <Chip
                          label={`${candidateCount ?? 0} ${(candidateCount ?? 0) === 1 ? "Candidate" : "Candidates"}`}
                          size="small"
                          className="font-style-7"
                          data-testid={`requisition-widget__candidates-chip-${req.requisitionId}`}
                          sx={{
                            backgroundColor: "var(--background-success-soft)",
                            color: "var(--text-success-main)",
                            borderRadius: "var(--border-radius-pill)",
                            height: "var(--spacing-20)",
                            "& .MuiChip-label": { px: "var(--spacing-8)", color: "inherit" },
                          }}
                        />
                      </Box>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          )}
        </Box>
        </>)}
      </Paper>
    </Box>
  );
}
