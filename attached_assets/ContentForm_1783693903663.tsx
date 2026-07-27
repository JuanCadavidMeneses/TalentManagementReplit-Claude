import {
  Box,
  Card,
  CardContent,
  Typography,
  Divider,
  FormControl,
  Select,
  MenuItem,
  FormControlLabel,
  Checkbox,
  TextField,
  TextFieldProps,
  TablePagination,
  Button,
  Radio,
  RadioGroup,
  Chip,
  Autocomplete,
  IconButton,
} from "@mui/material";
import {
  useGridApiContext,
  useGridSelector,
  gridPaginationModelSelector,
  gridRowCountSelector,
} from "@mui/x-data-grid";
import CheckBoxBlankBorderFilledIcon from "@/assets/icons/CheckBoxBlankBorderFilled.svg";
import CheckBoxFilledIcon from "@/assets/icons/CheckBoxFilled.svg";
import CheckBoxPartialFilledIcon from "@/assets/icons/CheckBoxPartialFilled.svg";
import ChevronLeftBorderFilledIcon from "@/assets/icons/ChevronLeftBorderFilled.svg";
import ChevronRightBorderFilledIcon from "@/assets/icons/ChevronRightBorderFilled.svg";
import ArrowDropDownBorderFilledIcon from "@/assets/icons/ArrowDropDownBorderFilled.svg";
import ArrowDropUpBorderFilledIcon from "@/assets/icons/ArrowDropUpBorderFilled.svg";
import GenerateLetterFilledIcon from "@/assets/icons/GenerateLetterFilled.svg";
import EditFilledIcon from "@/assets/icons/EditFilled.svg";
import PlayFilledIcon from "@/assets/icons/PlayFilled.svg";
import DeleteBorderFilledIcon from "@/assets/icons/DeleteBorderFilled.svg";
import BookMarkBorderFilledIcon from "@/assets/icons/BookMarkBorderFilled.svg";
import CloseSmallFilledIcon from "@/assets/icons/CloseSmallFilled.svg";
import SuccessBorderFilledIcon from "@/assets/icons/SuccessBorderFilled.svg";
import { ReactNode } from "react";
import {
  Control,
  Controller,
  FieldValues,
  Path,
} from "react-hook-form";
import SingleDatePicker from "./SingleDatePicker";
import SingleDateTimePicker from "./SingleDateTimePicker";

interface Option {
  value: string;
  label: string;
}

const IqorCheckboxIcon = () => (
  <img src={CheckBoxBlankBorderFilledIcon} alt="" style={{ width: 20, height: 20 }} />
);
const IqorCheckboxCheckedIcon = () => (
  <img src={CheckBoxFilledIcon} alt="" style={{ width: 20, height: 20 }} />
);
const IqorCheckboxIndeterminateIcon = () => (
  <img src={CheckBoxPartialFilledIcon} alt="" style={{ width: 20, height: 20 }} />
);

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
        width: 20,
        height: 20,
        transform: "none",
        pointerEvents: "none",
        marginLeft: 2,
        verticalAlign: "middle",
      }}
    />
  );
};

function CustomDataGridPagination() {
  const apiRef = useGridApiContext();
  const paginationModel = useGridSelector(apiRef, gridPaginationModelSelector);
  const rowCount = useGridSelector(apiRef, gridRowCountSelector);

  return (
    <TablePagination
      component="div"
      count={rowCount}
      page={paginationModel.page}
      onPageChange={(event, newPage) => {
        apiRef.current.setPage(newPage);
      }}
      rowsPerPage={paginationModel.pageSize}
      onRowsPerPageChange={(event) => {
        apiRef.current.setPageSize(parseInt(event.target.value, 10));
      }}
      rowsPerPageOptions={[10, 25, 50, 100]}
      SelectProps={{
        IconComponent: SelectDropdownIcon,
        sx: {
          "& .MuiSelect-select": {
            display: "flex",
            alignItems: "center",
          },
        },
      }}
      slotProps={{
        actions: {
          previousButton: {
            children: (
              <Box
                component="img"
                src={ChevronLeftBorderFilledIcon}
                alt="Previous"
                sx={{
                  width: "var(--spacing-16)",
                  height: "var(--spacing-16)",
                  filter: "var(--icon-filter-primary-main)",
                }}
              />
            ),
          },
          nextButton: {
            children: (
              <Box
                component="img"
                src={ChevronRightBorderFilledIcon}
                alt="Next"
                sx={{
                  width: "var(--spacing-16)",
                  height: "var(--spacing-16)",
                  filter: "var(--icon-filter-primary-main)",
                }}
              />
            ),
          },
        },
      }}
      sx={{
        fontFamily: "var(--font-family)",
        fontSize: "var(--font-size-5)",
        color: "var(--text-primary-main)",
        "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
          fontFamily: "var(--font-family)",
          fontSize: "var(--font-size-5)",
          color: "var(--text-primary-main)",
        },
        "& .MuiTablePagination-select": {
          fontFamily: "var(--font-family)",
          fontSize: "var(--font-size-5)",
        },
      }}
    />
  );
}

interface FormSectionProps {
  title?: string;
  titleAction?: ReactNode;
  children: ReactNode;
  variant?: "default" | "paper";
}

function FormSection({
  title,
  titleAction,
  children,
  variant = "default",
}: FormSectionProps) {
  return (
    <Card
      sx={{
        bgcolor:
          variant === "paper"
            ? "var(--background-paper-main)"
            : "var(--background-paper-default)",
        borderRadius: "var(--border-radius-10)",
        border: "var(--stroke-1) solid var(--border-primary-subtle)",
        boxShadow: "none",
        flexShrink: 0,
      }}
    >
      <CardContent
        sx={{
          p: "var(--spacing-24)",
          "&:last-child": { pb: "var(--spacing-24)" },
          display: "flex",
          flexDirection: "column",
          gap: "var(--spacing-16)",
        }}
      >
        {(title || titleAction) && (
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            {title && (
              <Typography
                variant="subtitle2"
                className="font-style-14"
                sx={{ color: "var(--text-primary-main)", mb: 0 }}
              >
                {title}
              </Typography>
            )}
            {titleAction}
          </Box>
        )}
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--spacing-16)",
          }}
        >
          {children}
        </Box>
      </CardContent>
    </Card>
  );
}

interface FormSectionContentProps {
  title?: string;
  children: ReactNode;
  showDivider?: boolean;
  required?: boolean;
}

function FormSectionContent({
  title,
  children,
  showDivider = false,
  required = false,
}: FormSectionContentProps) {
  return (
    <>
      {showDivider && (
        <Divider sx={{ borderColor: "var(--border-neutral-soft)" }} />
      )}
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--spacing-16)",
        }}
      >
        {title && (
          <Typography
            variant="subtitle2"
            className="font-style-14"
            sx={{
              color: "var(--text-primary-main)",
              mb: 0,
            }}
          >
            {title}
          </Typography>
        )}
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--spacing-16)",
          }}
        >
          {children}
        </Box>
      </Box>
    </>
  );
}

interface FormCardProps {
  children: ReactNode;
  variant?: "default" | "paper";
}

function FormCard({ children, variant = "paper" }: FormCardProps) {
  return (
    <Card
      sx={{
        bgcolor:
          variant === "paper"
            ? "var(--background-paper-main)"
            : "var(--background-paper-default)",
        borderRadius: "var(--border-radius-10)",
        border: "var(--stroke-1) solid var(--border-primary-subtle)",
        boxShadow: "none",
        flexShrink: 0,
      }}
    >
      <CardContent
        sx={{
          p: "var(--spacing-24)",
          "&:last-child": { pb: "var(--spacing-24)" },
          display: "flex",
          flexDirection: "column",
          gap: "var(--spacing-16)",
        }}
      >
        {children}
      </CardContent>
    </Card>
  );
}

interface ControlledSelectProps<T extends FieldValues> {
  name: Path<T>;
  control: Control<T>;
  label: string;
  options: Option[];
  placeholder?: string;
  customOptions?: Option[];
  showCreateOption?: boolean;
  onCreateClick?: () => void;
  maxHeight?: number;
  required?: boolean;
}

function ControlledSelect<T extends FieldValues>({
  name,
  control,
  label,
  options,
  placeholder,
  customOptions = [],
  showCreateOption = false,
  onCreateClick,
  maxHeight,
  required = false,
}: ControlledSelectProps<T>) {
  const allOptions = [...options, ...customOptions];

  const getOptionLabel = (value: string) => {
    const option = allOptions.find((o) => o.value === value);
    return option ? option.label : value;
  };

  return (
    <Box>
      <Typography
        className="font-style-9"
        sx={{
          color: "var(--text-primary-main)",
          mb: "var(--spacing-4)",
        }}
      >
        {required && <Box component="span" sx={{ color: "var(--text-error-main)" }}>*</Box>}{required && " "}{label}
      </Typography>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <FormControl fullWidth size="small">
            <Select
              {...field}
              displayEmpty
              IconComponent={SelectDropdownIcon}
              MenuProps={{
                anchorOrigin: {
                  vertical: "bottom",
                  horizontal: "left",
                },
                transformOrigin: {
                  vertical: "top",
                  horizontal: "left",
                },
                PaperProps: {
                  sx: {
                    padding: "var(--spacing-8)",
                    maxHeight: maxHeight || 300,
                    borderRadius: "var(--border-radius-16)",
                    boxShadow: "var(--shadow-2)",
                    mt: "var(--spacing-4)",
                    "& .MuiMenuItem-root": {
                      padding: "var(--spacing-8)",
                      borderRadius: "var(--border-radius-8)",
                    },
                  },
                },
              }}
              sx={{
                "& .MuiOutlinedInput-notchedOutline": { border: "none" },
                height: "var(--spacing-48)",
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
                  padding: "var(--spacing-12)",
                  color: field.value
                    ? "var(--text-primary-main)"
                    : "var(--text-primary-soft)",
                },
                "& .MuiSelect-icon": {
                  color: "var(--icon-primary-main)",
                },
              }}
              renderValue={(val) => {
                if (!val) return <span className="font-style-11">{placeholder || `Select ${label.toLowerCase()}`}</span>;
                return <span className="font-style-11">{getOptionLabel(val as string)}</span>;
              }}
            >
              {allOptions.map((option) => (
                <MenuItem
                  key={option.value}
                  value={option.value}
                  sx={{
                    padding: "var(--spacing-8) var(--spacing-12)",
                    "&:hover": {
                      backgroundColor: "var(--action-primary-hovered)",
                    },
                    "&.Mui-selected": {
                      backgroundColor: "var(--action-primary-selected)",
                      color: "var(--text-softer)",
                      "&:hover": {
                        backgroundColor: "var(--action-primary-selected)",
                        color: "var(--text-softer)",
                      },
                    },
                  }}
                >
                  {option.label}
                </MenuItem>
              ))}
              {showCreateOption && [
                <Divider key="divider" sx={{ my: 1 }} />,
                <MenuItem
                  key="create-new"
                  value="create-new"
                  sx={{
                    color: "var(--blue-600)",
                    padding: "var(--spacing-8) var(--spacing-12)",
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    onCreateClick?.();
                  }}
                >
                  + Create new
                </MenuItem>,
              ]}
            </Select>
          </FormControl>
        )}
      />
    </Box>
  );
}

interface ControlledCheckboxProps<T extends FieldValues> {
  name: Path<T>;
  control: Control<T>;
  label: string;
  labelFontSize?: string;
}

function ControlledCheckbox<T extends FieldValues>({
  name,
  control,
  label,
  labelFontSize = "var(--font-size-5)",
}: ControlledCheckboxProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <FormControlLabel
          control={
            <Checkbox
              {...field}
              checked={field.value as boolean}
              icon={<IqorCheckboxIcon />}
              checkedIcon={<IqorCheckboxCheckedIcon />}
              indeterminateIcon={<IqorCheckboxIndeterminateIcon />}
              sx={{
                p: "var(--spacing-4)",
              }}
            />
          }
          label={label}
          sx={{
            "& .MuiFormControlLabel-label": {
              fontFamily: "var(--font-family)",
              fontSize: labelFontSize,
            },
          }}
        />
      )}
    />
  );
}

interface ControlledDatePickerProps<T extends FieldValues> {
  name: Path<T>;
  control: Control<T>;
  label: string;
  placeholder?: string;
  validateNotPast?: boolean;
  pastDateErrorMessage?: string;
  required?: boolean;
}

function ControlledDatePicker<T extends FieldValues>({
  name,
  control,
  label,
  validateNotPast = false,
  pastDateErrorMessage = "Date can't be older than current date",
  required = false,
}: ControlledDatePickerProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => {
        const dateValue = field.value ? new Date(field.value as string) : null;

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const isPastDate = validateNotPast && dateValue && dateValue < today;

        return (
          <Box>
            <Typography
              className="font-style-9"
              sx={{
                color: isPastDate ? "var(--red-600)" : "var(--text-primary-main)",
                mb: "var(--spacing-4)",
              }}
            >
              {required && <Box component="span" sx={{ color: "var(--text-error-main)" }}>*</Box>}{required && " "}{label}
            </Typography>
            <Box
              sx={{
                "& .MuiOutlinedInput-root": isPastDate
                  ? {
                      borderColor: "var(--red-600)",
                      "& fieldset": { borderColor: "var(--red-600)" },
                      "&:hover fieldset": { borderColor: "var(--red-600)" },
                      "&.Mui-focused fieldset": {
                        borderColor: "var(--red-600)",
                      },
                    }
                  : {},
              }}
            >
              <SingleDatePicker
                value={field.value ? (field.value as string) : ""}
                onChange={(next: string) => field.onChange(next)}
                variant="input"
              />
            </Box>
            {isPastDate && (
              <Typography
                className="font-style-11"
                sx={{
                  color: "var(--red-600)",
                  mt: "var(--spacing-2)",
                }}
              >
                {pastDateErrorMessage}
              </Typography>
            )}
          </Box>
        );
      }}
    />
  );
}

interface ControlledNumberInputProps<T extends FieldValues> {
  name: Path<T>;
  control: Control<T>;
  label: string;
  min?: number;
  max?: number;
}

function ControlledNumberInput<T extends FieldValues>({
  name,
  control,
  label,
  min,
  max,
}: ControlledNumberInputProps<T>) {
  return (
    <Box>
      <Typography
        className="font-style-9"
        sx={{
          color: "var(--text-primary-main)",
          mb: "var(--spacing-4)",
        }}
      >
        {label}
      </Typography>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <TextField
            {...field}
            type="number"
            size="small"
            fullWidth
            inputProps={{ min, max, className: "font-style-11" }}
            sx={{
              "& .MuiOutlinedInput-root": {
                height: "var(--spacing-48)",
                borderRadius: "var(--border-radius-8)",
                border: "var(--stroke-1) solid var(--border-primary-soft)",
                backgroundColor: "transparent",
                "& fieldset": { border: "none" },
                "&:hover": { borderColor: "var(--border-primary-soft)" },
                "&.Mui-focused": { borderColor: "var(--border-primary-soft)" },
              },
              "& .MuiInputBase-input": {
                color: "var(--text-primary-main)",
                padding: "var(--spacing-12)",
              },
            }}
          />
        )}
      />
    </Box>
  );
}

interface LabeledTextFieldProps {
  label: string;
  textFieldProps?: Omit<TextFieldProps, "label">;
  required?: boolean;
}

function LabeledTextField({
  label,
  textFieldProps = {},
  required = false,
}: LabeledTextFieldProps) {
  return (
    <Box sx={{ mb: "var(--spacing-16)" }}>
      <Typography
        className="font-style-9"
        component="label"
        sx={{
          display: "block",
          color: "var(--text-primary-main)",
          mb: "var(--spacing-4)",
          lineHeight: "var(--line-height-2)",
        }}
      >
        {label}
        {required && (
          <Typography
            className="font-style-9"
            component="span"
            sx={{
              color: "var(--background-primary-main)",
              ml: "var(--spacing-2)",
            }}
          >
            *
          </Typography>
        )}
      </Typography>
      <TextField
        fullWidth
        {...textFieldProps}
        inputProps={{ className: "font-style-11", ...textFieldProps.inputProps }}
        sx={{
          "& .MuiOutlinedInput-root": {
            height: textFieldProps.multiline ? "auto" : "var(--spacing-48)",
            backgroundColor: "transparent",
            borderRadius: "var(--border-radius-8)",
            border: "var(--stroke-1) solid var(--border-primary-soft)",
            "& fieldset": { border: "none" },
            "&:hover": { borderColor: "var(--border-primary-soft)" },
            "&.Mui-focused": { borderColor: "var(--border-primary-soft)" },
            "&.Mui-error": { borderColor: "var(--background-primary-main)" },
          },
          "& .MuiInputBase-input": {
            color: "var(--text-primary-main)",
            padding: "var(--spacing-12)",
          },
          "& .MuiInputBase-input::placeholder": {
            color: "var(--text-primary-soft)",
            opacity: 1,
          },
          ...textFieldProps.sx,
        }}
      />
    </Box>
  );
}

interface AIToolsSectionProps {
  showOptimize?: boolean;
  optimizeDisabled?: boolean;
  generateLabel?: string;
}

const iconStyle = (iconUrl: string) => ({
  width: "var(--spacing-8)",
  height: "var(--spacing-8)",
  backgroundColor: "var(--icon-primary-main)",
  mask: `url("${iconUrl}") no-repeat center`,
  maskSize: "contain",
  WebkitMask: `url("${iconUrl}") no-repeat center`,
  WebkitMaskSize: "contain",
});

const buttonStyle = {
  textTransform: "none",
  borderColor: "var(--border-primary-main)",
  borderWidth: 1,
  color: "var(--text-primary-main)",
  borderRadius: "var(--border-radius-8)",
};

function AIToolsSection({
  showOptimize = true,
  optimizeDisabled = true,
  generateLabel = "Generate",
}: AIToolsSectionProps) {
  return (
    <FormSection title="AI Tools">
      <Box sx={{ display: "flex", gap: "var(--spacing-4)", flexWrap: "wrap" }}>
        <Button
          size="small"
          variant="outlined"
          startIcon={<Box sx={iconStyle(GenerateLetterFilledIcon)} />}
          sx={buttonStyle}
        >
          {generateLabel}
        </Button>
        <Button
          size="small"
          variant="outlined"
          startIcon={<Box sx={iconStyle(EditFilledIcon)} />}
          sx={buttonStyle}
        >
          Enhance
        </Button>
        {showOptimize && (
          <Button
            size="small"
            variant="outlined"
            disabled={optimizeDisabled}
            startIcon={<Box sx={iconStyle(PlayFilledIcon)} />}
            sx={buttonStyle}
          >
            Optimize
          </Button>
        )}
      </Box>
    </FormSection>
  );
}

const ASSIGNMENT_TYPES = [
  "State",
  "Work Location",
  "Country",
  "Profit Center",
  "Cost Center",
  "Functional Area",
  "Vertical",
  "Profit Center Client",
  "Domain ID",
];

const radioSx = {
  p: "var(--spacing-4)",
  "&.Mui-checked": { color: "var(--background-primary-main)" },
};

const radioLabelSx = {
  "& .MuiFormControlLabel-label": {
    color: "var(--text-primary-main)",
  },
};

const sectionLabelSx = {
  fontFamily: "var(--font-family)",
  fontSize: "var(--font-size-4)",
  fontWeight: "var(--font-weight-semi-bold)" as const,
  color: "var(--text-primary-main)",
  mb: "var(--spacing-2)",
};

const sectionInputSx = {
  "& .MuiOutlinedInput-root": {
    height: "var(--spacing-48)",
    borderRadius: "var(--border-radius-8)",
    border: "var(--stroke-1) solid var(--border-primary-soft)",
    backgroundColor: "transparent",
    "& fieldset": { border: "none" },
    "&:hover": { borderColor: "var(--border-primary-soft)" },
    "&.Mui-focused": { borderColor: "var(--border-primary-soft)" },
  },
  "& .MuiInputBase-input": {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-6)",
    fontWeight: "var(--font-weight-regular)",
    color: "var(--text-primary-main)",
    padding: "var(--spacing-12)",
  },
  "& .MuiInputBase-input::placeholder": {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-6)",
    fontWeight: "var(--font-weight-regular)",
    color: "var(--text-primary-soft)",
    opacity: 1,
  },
};

const sectionSelectSx = {
  height: "var(--spacing-48)",
  borderRadius: "var(--border-radius-8)",
  border: "var(--stroke-1) solid var(--border-primary-soft)",
  backgroundColor: "transparent",
  "& .MuiOutlinedInput-notchedOutline": { border: "none" },
  "&:hover": { borderColor: "var(--border-primary-soft)" },
  "&.Mui-focused": { borderColor: "var(--border-primary-soft)" },
  "& .MuiSelect-select": {
    display: "flex",
    alignItems: "center",
    py: 0,
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-6)",
    fontWeight: "var(--font-weight-regular)",
  },
};

interface ContentInformationSectionProps {
  title: string;
  onTitleChange: (value: string) => void;
  templateName: string;
}

function ContentInformationSection({
  title,
  onTitleChange,
  templateName,
}: ContentInformationSectionProps) {
  return (
    <FormSection title="Content Information">
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-16)" }}>
        <Box>
          <Typography sx={sectionLabelSx}>
            <Box component="span" sx={{ color: "var(--text-extended-red-main)", mr: "var(--spacing-2)" }}>*</Box>
            Title
          </Typography>
          <TextField
            fullWidth
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Enter send name..."
            inputProps={{ className: "font-style-11" }}
            sx={sectionInputSx}
          />
        </Box>
        <Box>
          <Typography sx={sectionLabelSx}>Template</Typography>
          <TextField
            fullWidth
            value={templateName}
            disabled
            inputProps={{ className: "font-style-11" }}
            sx={{
              ...sectionInputSx,
              "& .MuiOutlinedInput-root": {
                ...sectionInputSx["& .MuiOutlinedInput-root"],
                backgroundColor: "var(--background-neutral-soft)",
              },
              "& .Mui-disabled": {
                WebkitTextFillColor: "var(--text-primary-main)",
              },
            }}
          />
        </Box>
      </Box>
    </FormSection>
  );
}

interface AssignmentRow {
  id: string;
  type: string;
  values: string[];
}

interface PopulationAssignmentSectionProps {
  assignmentMode: "all" | "favorite" | "custom";
  onAssignmentModeChange: (mode: "all" | "favorite" | "custom") => void;
  assignmentRows: AssignmentRow[];
  onAssignmentRowsChange: (rows: AssignmentRow[]) => void;
  assignmentTypeOptions: Record<string, string[]>;
  matchingEmployeeCount: number;
  onSaveAsFavorite?: () => void;
  onViewList?: () => void;
  favoriteListOptions?: string[];
  selectedFavoriteList?: string;
  onFavoriteListChange?: (value: string) => void;
  onEditFavorite?: (name: string) => void;
  onDeleteFavorite?: (name: string) => void;
  favoriteContent?: ReactNode;
  titleAction?: ReactNode;
}

function PopulationAssignmentSection({
  assignmentMode,
  onAssignmentModeChange,
  assignmentRows,
  onAssignmentRowsChange,
  assignmentTypeOptions,
  matchingEmployeeCount,
  onSaveAsFavorite,
  onViewList,
  favoriteListOptions = [],
  selectedFavoriteList = "",
  onFavoriteListChange,
  onEditFavorite,
  onDeleteFavorite,
  favoriteContent,
  titleAction,
}: PopulationAssignmentSectionProps) {
  const handleAddRow = () => {
    onAssignmentRowsChange([
      ...assignmentRows,
      { id: crypto.randomUUID(), type: "", values: [] },
    ]);
  };

  const handleRemoveRow = (id: string) => {
    onAssignmentRowsChange(assignmentRows.filter((r) => r.id !== id));
  };

  const handleTypeChange = (id: string, type: string) => {
    onAssignmentRowsChange(
      assignmentRows.map((r) => (r.id === id ? { ...r, type, values: [] } : r))
    );
  };

  const handleValuesChange = (id: string, values: string[]) => {
    onAssignmentRowsChange(
      assignmentRows.map((r) => (r.id === id ? { ...r, values } : r))
    );
  };

  const usedTypes = assignmentRows.map((r) => r.type).filter(Boolean);

  return (
    <FormSection title="Population Assignment" titleAction={titleAction}>

      {favoriteContent}

      {false && (
        <Box sx={{ display: "none" }}>
          {assignmentRows.map((row, index) => (
            <Box key={row.id} sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
              <Box sx={{ display: "flex", gap: "var(--spacing-12)", alignItems: "flex-start" }}>
                <Box sx={{ flex: 1 }}>
                  <Typography sx={sectionLabelSx}>
                    {index === 0 && <Box component="span" sx={{ color: "var(--text-extended-red-main)", mr: "var(--spacing-2)" }}>*</Box>}
                    Assignment Type
                  </Typography>
                  <FormControl fullWidth size="small">
                    <Select
                      value={row.type}
                      displayEmpty
                      IconComponent={SelectDropdownIcon}
                      onChange={(e) => handleTypeChange(row.id, e.target.value)}
                      sx={sectionSelectSx}
                      renderValue={(val) => {
                        if (!val) return <span className="font-style-11" style={{ color: "var(--text-primary-soft)" }}>Select type...</span>;
                        return <span className="font-style-11">{val}</span>;
                      }}
                    >
                      {ASSIGNMENT_TYPES.filter(
                        (t) => !usedTypes.includes(t) || t === row.type
                      ).map((type) => (
                        <MenuItem key={type} value={type} sx={{ fontFamily: "var(--font-family)", fontSize: "var(--font-size-5)" }}>
                          {type}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography sx={sectionLabelSx}>{row.type || "Value"}</Typography>
                  <Autocomplete
                    multiple
                    options={row.type ? (assignmentTypeOptions[row.type] || []) : []}
                    value={row.values}
                    onChange={(_, newVal) => handleValuesChange(row.id, newVal)}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        placeholder={row.values.length === 0 ? (row.type ? `Enter ${row.type}` : "Select values...") : ""}
                        sx={{
                          ...sectionInputSx,
                          "& .MuiOutlinedInput-root": {
                            ...sectionInputSx["& .MuiOutlinedInput-root"],
                            height: "var(--spacing-48)",
                            padding: "var(--spacing-4) var(--spacing-8)",
                          },
                          "& .MuiInputBase-input": {
                            ...sectionInputSx["& .MuiInputBase-input"],
                            padding: "var(--spacing-2) 0",
                            minWidth: 60,
                          },
                        }}
                      />
                    )}
                    renderTags={() => null}
                    sx={{
                      "& .MuiAutocomplete-tag": { display: "none" },
                    }}
                  />
                </Box>
                {assignmentRows.length > 1 && (
                  <IconButton
                    onClick={() => handleRemoveRow(row.id)}
                    sx={{ mt: "var(--spacing-24)", p: "var(--spacing-4)" }}
                  >
                    <Box
                      component="img"
                      src={DeleteBorderFilledIcon}
                      alt="Remove"
                      sx={{ width: "var(--spacing-16)", height: "var(--spacing-16)" }}
                    />
                  </IconButton>
                )}
              </Box>
              {row.values.length > 0 && (
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: "var(--spacing-4)", pl: "var(--spacing-2)" }}>
                  {row.values.map((val) => (
                    <Chip
                      key={val}
                      label={val}
                      size="small"
                      onDelete={() => handleValuesChange(row.id, row.values.filter((v) => v !== val))}
                      deleteIcon={
                        <Box
                          component="img"
                          src={CloseSmallFilledIcon}
                          alt="Remove"
                          sx={{ width: 18, height: 18 }}
                        />
                      }
                      sx={{
                        fontFamily: "var(--font-family)",
                        fontSize: "var(--font-size-5)",
                        height: "var(--spacing-24)",
                        borderRadius: "var(--border-radius-98)",
                        backgroundColor: "var(--blue-50)",
                        color: "var(--blue-800)",
                        border: "var(--stroke-1) solid var(--blue-200)",
                        "& .MuiChip-deleteIcon": {
                          color: "var(--blue-400)",
                          "&:hover": { color: "var(--blue-600)" },
                        },
                      }}
                    />
                  ))}
                </Box>
              )}
            </Box>
          ))}

          <Button
            variant="outlined"
            onClick={handleAddRow}
            sx={{
              textTransform: "none",
              color: "var(--blue-600)",
              fontFamily: "var(--font-family)",
              fontSize: "var(--font-size-5)",
              fontWeight: "var(--font-weight-medium)",
              borderRadius: "var(--border-radius-98)",
              border: "var(--stroke-1) solid var(--blue-200)",
              backgroundColor: "var(--blue-50)",
              px: "var(--spacing-16)",
              height: "var(--spacing-40)",
              alignSelf: "flex-start",
              "&:hover": {
                backgroundColor: "var(--blue-100)",
                border: "var(--stroke-1) solid var(--blue-200)",
              },
            }}
          >
            + New Assignment Filter
          </Button>

          <Box
            sx={{
              backgroundColor: "var(--green-50)",
              borderRadius: "var(--border-radius-8)",
              px: "var(--spacing-16)",
              py: "var(--spacing-12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Typography className="font-style-11" sx={{ color: "var(--green-800)", fontWeight: "var(--font-weight-semi-bold)" }}>
              {matchingEmployeeCount} Employee{matchingEmployeeCount !== 1 ? "s" : ""} match these conditions.
            </Typography>
            <Box sx={{ display: "flex", gap: "var(--spacing-8)" }}>
              <Button
                variant="outlined"
                size="small"
                onClick={onSaveAsFavorite}
                startIcon={
                  <Box
                    component="img"
                    src={BookMarkBorderFilledIcon}
                    alt=""
                    sx={{ width: 16, height: 16 }}
                  />
                }
                sx={{
                  textTransform: "none",
                  borderColor: "var(--green-600)",
                  color: "var(--green-800)",
                  fontFamily: "var(--font-family)",
                  fontSize: "var(--font-size-4)",
                  fontWeight: "var(--font-weight-medium)",
                  borderRadius: "var(--border-radius-98)",
                  height: "var(--spacing-32)",
                  boxShadow: "none",
                  "&:hover": {
                    borderColor: "var(--green-600)",
                    backgroundColor: "var(--green-50)",
                    boxShadow: "none",
                  },
                }}
              >
                Save List As Favorite
              </Button>
            </Box>
          </Box>
        </Box>
      )}
    </FormSection>
  );
}

interface PublicationSettingsSectionProps {
  publishDateTime: string;
  onPublishDateTimeChange: (value: string) => void;
  expirationDateTime?: string;
  onExpirationDateTimeChange?: (value: string) => void;
}

function PublicationSettingsSection({
  publishDateTime,
  onPublishDateTimeChange,
  expirationDateTime,
  onExpirationDateTimeChange,
}: PublicationSettingsSectionProps) {
  const parsed = publishDateTime ? new Date(publishDateTime) : null;
  const validDate = parsed && !isNaN(parsed.getTime()) ? parsed : null;

  const parsedExp = expirationDateTime ? new Date(expirationDateTime) : null;
  const validExpDate = parsedExp && !isNaN(parsedExp.getTime()) ? parsedExp : null;

  const formatToIso = (date: Date | null) => {
    if (!date || isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  return (
    <FormSection title="Publication Settings">
      <Box sx={{ display: 'flex', gap: 'var(--spacing-24)' }}>
        <Box sx={{ maxWidth: '360px', flex: 1 }}>
          <Typography sx={sectionLabelSx}>
            <Box component="span" sx={{ color: "var(--text-extended-red-main)", mr: "var(--spacing-2)" }}>*</Box>
            Publish Date & Time
          </Typography>
          <SingleDateTimePicker
            selectedDate={validDate}
            onDateChange={(date) => onPublishDateTimeChange(formatToIso(date))}
          />
        </Box>
        {onExpirationDateTimeChange && (
          <Box sx={{ maxWidth: '360px', flex: 1 }}>
            <Typography sx={sectionLabelSx}>
              Expiration Date & Time
            </Typography>
            <SingleDateTimePicker
              selectedDate={validExpDate}
              onDateChange={(date) => onExpirationDateTimeChange(formatToIso(date))}
            />
          </Box>
        )}
      </Box>
    </FormSection>
  );
}

interface PublicationLocationSectionProps {
  businessEmailChecked: boolean;
  onBusinessEmailChange: (checked: boolean) => void;
}

function PublicationLocationSection({
  businessEmailChecked,
  onBusinessEmailChange,
}: PublicationLocationSectionProps) {
  return (
    <FormSection title="Publication Location">
      <Box sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
        <FormControlLabel
          control={
            <Checkbox
              checked
              disabled
              icon={<IqorCheckboxIcon />}
              checkedIcon={<IqorCheckboxCheckedIcon />}
              sx={{ p: "var(--spacing-4)" }}
            />
          }
          label={<span className="font-style-11">EngageHR Profile</span>}
          sx={{
            ...radioLabelSx,
            "& .Mui-disabled + .MuiFormControlLabel-label": {
              color: "var(--text-primary-main)",
            },
          }}
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={businessEmailChecked}
              onChange={(e) => onBusinessEmailChange(e.target.checked)}
              icon={<IqorCheckboxIcon />}
              checkedIcon={<IqorCheckboxCheckedIcon />}
              sx={{ p: "var(--spacing-4)" }}
            />
          }
          label={<span className="font-style-11">Business Email</span>}
          sx={radioLabelSx}
        />
        <FormControlLabel
          control={
            <Checkbox
              checked
              disabled
              icon={<IqorCheckboxIcon />}
              checkedIcon={<IqorCheckboxCheckedIcon />}
              sx={{ p: "var(--spacing-4)" }}
            />
          }
          label={<span className="font-style-11">Personal Email</span>}
          sx={{
            ...radioLabelSx,
            "& .Mui-disabled + .MuiFormControlLabel-label": {
              color: "var(--text-primary-main)",
            },
          }}
        />
      </Box>
    </FormSection>
  );
}

export {
  IqorCheckboxIcon,
  IqorCheckboxCheckedIcon,
  IqorCheckboxIndeterminateIcon,
  SelectDropdownIcon,
  CustomDataGridPagination,
  FormSection,
  FormSectionContent,
  FormCard,
  ControlledSelect,
  ControlledCheckbox,
  ControlledDatePicker,
  ControlledNumberInput,
  LabeledTextField,
  AIToolsSection,
  ContentInformationSection,
  PopulationAssignmentSection,
  PublicationSettingsSection,
  PublicationLocationSection,
};

export type {
  Option,
  FormSectionProps,
  FormSectionContentProps,
  FormCardProps,
  ControlledSelectProps,
  ControlledCheckboxProps,
  ControlledDatePickerProps,
  ControlledNumberInputProps,
  LabeledTextFieldProps,
  AIToolsSectionProps,
  ContentInformationSectionProps,
  AssignmentRow,
  PopulationAssignmentSectionProps,
  PublicationSettingsSectionProps,
  PublicationLocationSectionProps,
};
