import { Box } from "@mui/material";
import { forwardRef, useImperativeHandle } from "react";

export interface PortalAssistantHandle {
  open: () => void;
  close: () => void;
  toggle: () => void;
  openWithMessage: (message: string) => void;
}

interface PortalAssistantProps {
  candidateName?: string;
  candidateFirstName?: string;
  portalSection?: string;
  documents?: any[];
  onNavigate?: (section: string, highlightItemId?: string) => void;
}

// Intentional non-visual no-op wrapper: this component renders an empty <Box />
// and exposes imperative open/close/toggle/openWithMessage handles for the
// candidate portal's "Ask Ava" entry points. There is no visible UI here, so
// no iqor design tokens / `.font-style-*` classes are applied.
export const PortalAssistant = forwardRef<PortalAssistantHandle, PortalAssistantProps>(
  function PortalAssistant(_props, ref) {
    useImperativeHandle(ref, () => ({
      open: () => {},
      close: () => {},
      toggle: () => {},
      openWithMessage: () => {},
    }));

    return <Box />;
  }
);
