import { Box, TextField } from "@mui/material";
import { useState, useRef, useCallback } from "react";
import { IqorModal, IqorPrimaryButton, IqorSecondaryButton } from "@/components/iqorDialog";

interface SignaturePadComponentProps {
  open?: boolean;
  onClose?: () => void;
  onSave?: (dataUrl: string) => void;
  onSubmit?: (signatureData: string, signerName: string) => void | Promise<void>;
  onClear?: () => void;
  employeeName?: string;
  width?: number;
  height?: number;
}

export function SignaturePadComponent({ open = true, onClose, onSave, onSubmit, onClear, employeeName = "", width = 400, height = 200 }: SignaturePadComponentProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [signerName, setSignerName] = useState(employeeName);

  const getCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasSignature(true);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = getComputedStyle(document.documentElement)
      .getPropertyValue("--text-harder")
      .trim();
    ctx.lineTo(x, y);
    ctx.stroke();
  }, [isDrawing]);

  const handleMouseUp = useCallback(() => {
    setIsDrawing(false);
  }, []);

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
    onClear?.();
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    onSave?.(dataUrl);
    onSubmit?.(dataUrl, signerName);
    onClose?.();
  };

  if (!open) return null;

  const content = (
    <Box data-testid="signature-pad-component__content" sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-8)" }}>
      <TextField
        data-testid="signature-pad-component__signer-name-input"
        label="Signer Name"
        value={signerName}
        onChange={(e) => setSignerName(e.target.value)}
        size="small"
        fullWidth
        sx={{ mb: "var(--spacing-8)", "& .MuiOutlinedInput-root": { borderRadius: "var(--border-radius-8)" } }}
      />
      <Box data-testid="signature-pad-component__canvas-wrapper" sx={{ border: "var(--stroke-1) solid var(--border-neutral-soft)", borderRadius: "var(--border-radius-8)", overflow: "hidden" }}>
        <canvas
          data-testid="signature-pad-component__canvas"
          ref={canvasRef}
          width={width}
          height={height}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          style={{ cursor: "crosshair", display: "block", width: "100%", height: `${height}px` }}
        />
      </Box>
    </Box>
  );

  if (onClose) {
    return (
      <IqorModal
        testId="signature-pad-component__modal"
        open={open}
        onClose={onClose}
        title="Sign Document"
        actions={
          <>
            <IqorSecondaryButton data-testid="signature-pad-component__clear-button" onClick={handleClear}>Clear</IqorSecondaryButton>
            <IqorSecondaryButton data-testid="signature-pad-component__cancel-button" onClick={onClose}>Cancel</IqorSecondaryButton>
            <IqorPrimaryButton data-testid="signature-pad-component__submit-button" disabled={!hasSignature} onClick={handleSave}>Submit</IqorPrimaryButton>
          </>
        }
      >
        {content}
      </IqorModal>
    );
  }

  return content;
}
