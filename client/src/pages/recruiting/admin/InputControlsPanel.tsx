import { useState } from "react";
import { Box, TextField, List, ListItem, ListItemIcon, ListItemText } from "@mui/material";
import TextAlignLeftBorderFilledIcon from "@/assets/icons/TextAlignLeftBorderFilled.svg";
import TextAlignJustifyBorderFilledIcon from "@/assets/icons/TextAlignJustifyBorderFilled.svg";
import CalendarBorderFilledIcon from "@/assets/icons/CalendarBorderFilled.svg";
import ArrowDropDownBorderFilledIcon from "@/assets/icons/ArrowDropDownBorderFilled.svg";
import RadioButtonCheckedBorderFilledIcon from "@/assets/icons/RadioButtonCheckedBorderFilled.svg";
import CheckBoxBorderFilledIcon from "@/assets/icons/CheckBoxBorderFilled.svg";
import SignOffBorderFilledIcon from "@/assets/icons/SignOffBorderFilled.svg";
import ImageBorderFilledIcon from "@/assets/icons/ImageBorderFilled.svg";
import GridViewBorderFilledIcon from "@/assets/icons/GridViewBorderFilled.svg";
import AttachFileBorderFilledIcon from "@/assets/icons/AttachFileBorderFilled.svg";
import { COMPONENT_TYPES, type ComponentType } from "./letterEditorTokens";

interface InputControlsPanelProps {
  onInsertComponent: (type: ComponentType) => void;
}

const COMPONENT_ICONS: Record<ComponentType, string> = {
  text: TextAlignLeftBorderFilledIcon,
  textarea: TextAlignJustifyBorderFilledIcon,
  date: CalendarBorderFilledIcon,
  dropdown: ArrowDropDownBorderFilledIcon,
  radio: RadioButtonCheckedBorderFilledIcon,
  checkbox: CheckBoxBorderFilledIcon,
  signature: SignOffBorderFilledIcon,
  signatureImage: ImageBorderFilledIcon,
  matrix: GridViewBorderFilledIcon,
  file: AttachFileBorderFilledIcon,
};

export default function InputControlsPanel({ onInsertComponent }: InputControlsPanelProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredComponents = COMPONENT_TYPES.filter((c) =>
    c.label.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <Box
      data-testid="input-controls-panel__root"
      sx={{ height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}
    >
      <Box sx={{ p: "var(--spacing-8)" }}>
        <TextField
          placeholder="Search for Input Controls"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          size="small"
          fullWidth
          data-testid="input-controls-panel__search-input"
          sx={{
            "& .MuiOutlinedInput-root": {
              fontFamily: "var(--font-family)",
              fontSize: "var(--font-size-5)",
              height: "var(--spacing-32)",
              borderRadius: "var(--border-radius-98)",
              backgroundColor: "var(--background-paper-main)",
              "& fieldset": { borderColor: "var(--border-neutral-soft)" },
              "&:hover fieldset": { borderColor: "var(--border-neutral-soft)" },
              "&.Mui-focused fieldset": { borderColor: "var(--border-primary-soft)" },
            },
            "& .MuiOutlinedInput-input::placeholder": {
              fontFamily: "var(--font-family)",
              fontSize: "var(--font-size-5)",
              color: "var(--text-primary-soft)",
              opacity: 1,
            },
          }}
        />
      </Box>

      <Box sx={{ flex: 1, overflow: "auto", px: "var(--spacing-4)" }}>
        <List dense sx={{ py: 0 }} data-testid="input-controls-panel__list">
          {filteredComponents.map((comp) => (
            <ListItem
              key={comp.type}
              component="div"
              onClick={() => onInsertComponent(comp.type)}
              data-testid={`input-controls-panel__item-${comp.type}`}
              sx={{
                cursor: "pointer",
                py: "var(--spacing-4)",
                px: "var(--spacing-4)",
                borderRadius: "var(--border-radius-8)",
                "&:hover": {
                  backgroundColor: "var(--action-primary-hovered)",
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: "var(--spacing-32)" }}>
                <Box
                  component="span"
                  sx={{
                    display: "inline-block",
                    width: "var(--spacing-24)",
                    height: "var(--spacing-24)",
                    backgroundColor: "var(--icon-primary-main)",
                    mask: `url("${COMPONENT_ICONS[comp.type]}") no-repeat center`,
                    maskSize: "contain",
                    WebkitMask: `url("${COMPONENT_ICONS[comp.type]}") no-repeat center`,
                    WebkitMaskSize: "contain",
                    flexShrink: 0,
                  }}
                />
              </ListItemIcon>
              <ListItemText
                primary={comp.label}
                slotProps={{
                  primary: {
                    className: "font-style-9",
                    sx: { color: "var(--text-primary-main)" },
                  },
                }}
              />
            </ListItem>
          ))}
        </List>
      </Box>
    </Box>
  );
}
