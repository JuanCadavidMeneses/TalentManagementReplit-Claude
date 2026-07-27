import { ReactNode } from 'react';
import {
  Box,
  Button,
  ButtonProps,
  Dialog,
  DialogActions,
  DialogContent,
  DialogProps,
  DialogTitle,
  IconButton,
  Typography,
} from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import CloseBorderFilledIcon from '@/assets/icons/CloseBorderFilled.svg?url';

export const iqorDialogPaperSx: SxProps<Theme> = {
  borderRadius: 'var(--border-radius-16)',
  backgroundColor: 'var(--background-paper-main)',
};

export const iqorModalPaperSx: SxProps<Theme> = {
  ...iqorDialogPaperSx,
  p: 'var(--spacing-24)',
};

export const iqorDialogBackdropSlotProps = {
  backdrop: { sx: { background: 'rgba(from var(--background-paper-hard) r g b / 0.3)' } },
} as const;

export type IqorDialogProps = DialogProps;

export function IqorDialog({ PaperProps, slotProps, sx, children, ...rest }: IqorDialogProps) {
  return (
    <Dialog
      data-testid="iqor-modal__dialog"
      {...rest}
      PaperProps={{
        ...PaperProps,
        sx: {
          ...iqorDialogPaperSx,
          ...((PaperProps as { sx?: object } | undefined)?.sx ?? {}),
        },
      }}
      slotProps={{
        ...iqorDialogBackdropSlotProps,
        ...(slotProps ?? {}),
      }}
      sx={sx}
    >
      {children}
    </Dialog>
  );
}

const svgMaskSx = (src: string, size: string | number, color: string): SxProps<Theme> => ({
  display: 'inline-block',
  width: size,
  height: size,
  minWidth: size,
  minHeight: size,
  flexShrink: 0,
  backgroundColor: color,
  mask: `url("${src}") no-repeat center`,
  maskSize: 'contain',
  WebkitMask: `url("${src}") no-repeat center`,
  WebkitMaskSize: 'contain',
});

interface IqorModalHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  iconUrl?: string;
  onClose?: () => void;
  rightSlot?: ReactNode;
  sx?: SxProps<Theme>;
}

export function IqorModalHeader({ title, subtitle, iconUrl, onClose, rightSlot, sx }: IqorModalHeaderProps) {
  return (
    <DialogTitle
      data-testid="iqor-modal__header"
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 'var(--spacing-12)',
        p: 'var(--spacing-0)',
        mb: 'var(--spacing-32)',
        ...(sx as object),
      }}
    >
      {iconUrl && (
        <Box
          component="span"
          sx={svgMaskSx(iconUrl, 'var(--spacing-24)', 'var(--icon-primary-main)')}
        />
      )}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          component="div"
          className="font-style-16"
          sx={{ color: 'var(--text-primary-main)' }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography
            component="div"
            className="font-style-9"
            sx={{ color: 'var(--text-neutral-main)', mt: 'var(--spacing-2)' }}
          >
            {subtitle}
          </Typography>
        )}
      </Box>
      {rightSlot}
      {onClose && (
        <IconButton
          onClick={onClose}
          aria-label="close"
          data-testid="iqor-modal__close-button"
          sx={{ p: 'var(--spacing-4)' }}
        >
          <Box
            component="span"
            sx={svgMaskSx(
              CloseBorderFilledIcon,
              'var(--spacing-24)',
              'var(--icon-primary-main)',
            )}
          />
        </IconButton>
      )}
    </DialogTitle>
  );
}

interface IqorModalFooterProps {
  children: ReactNode;
  justify?: 'flex-end' | 'space-between' | 'flex-start' | 'center';
  sx?: SxProps<Theme>;
}

export function IqorModalFooter({ children, justify = 'flex-end', sx }: IqorModalFooterProps) {
  return (
    <DialogActions
      data-testid="iqor-modal__footer"
      sx={{
        p: 'var(--spacing-0)',
        mt: 'var(--spacing-32)',
        justifyContent: justify,
        gap: 'var(--spacing-8)',
        ...(sx as object),
      }}
    >
      {children}
    </DialogActions>
  );
}

interface IqorModalBodyProps {
  children: ReactNode;
  sx?: SxProps<Theme>;
  noPadding?: boolean;
}

export function IqorModalBody({ children, sx, noPadding = true }: IqorModalBodyProps) {
  return (
    <DialogContent
      data-testid="iqor-modal__body"
      className="font-style-11"
      sx={{
        p: noPadding ? 'var(--spacing-0)' : 'var(--spacing-24)',
        '&::-webkit-scrollbar': { width: '6px' },
        '&::-webkit-scrollbar-track': { background: 'transparent', border: 'none' },
        '&::-webkit-scrollbar-thumb': { background: 'var(--border-neutral-soft)', borderRadius: 'var(--border-radius-pill)' },
        scrollbarWidth: 'thin',
        scrollbarColor: 'var(--border-neutral-soft) transparent',
        ...(sx as object),
      }}
    >
      {children}
    </DialogContent>
  );
}

interface IqorModalProps extends Omit<DialogProps, 'title'> {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  iconUrl?: string;
  headerRightSlot?: ReactNode;
  actions?: ReactNode;
  actionsJustify?: 'flex-end' | 'space-between' | 'flex-start' | 'center';
  bodySx?: SxProps<Theme>;
  noBodyPadding?: boolean;
  testId?: string;
  hideCloseButton?: boolean;
  children: ReactNode;
}

export function IqorModal({
  open,
  onClose,
  title,
  subtitle,
  iconUrl,
  headerRightSlot,
  actions,
  actionsJustify,
  bodySx,
  noBodyPadding,
  testId,
  hideCloseButton,
  children,
  PaperProps,
  ...rest
}: IqorModalProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      data-testid={testId}
      PaperProps={{
        ...PaperProps,
        sx: {
          ...iqorModalPaperSx,
          ...((PaperProps as { sx?: object } | undefined)?.sx ?? {}),
        },
      }}
      {...rest}
    >
      <IqorModalHeader
        title={title}
        subtitle={subtitle}
        iconUrl={iconUrl}
        onClose={hideCloseButton ? undefined : onClose}
        rightSlot={headerRightSlot}
      />
      <IqorModalBody sx={bodySx} noPadding={noBodyPadding}>
        {children}
      </IqorModalBody>
      {actions && <IqorModalFooter justify={actionsJustify}>{actions}</IqorModalFooter>}
    </Dialog>
  );
}

/* =========================================================================
 * Standardized iqor button presets
 * =======================================================================*/

const baseButtonSx = {
  textTransform: 'none' as const,
  borderRadius: 'var(--border-radius-pill)',
  px: 'var(--spacing-16)',
  py: 'var(--spacing-8)',
  boxShadow: 'none',
};

export function IqorPrimaryButton({ sx, className, ...props }: ButtonProps) {
  return (
    <Button
      variant="contained"
      disableElevation
      className={`font-style-9${className ? ` ${className}` : ''}`}
      {...props}
      sx={{
        ...baseButtonSx,
        backgroundColor: 'var(--background-primary-main)',
        color: 'var(--text-softer)',
        '&:hover': {
          backgroundColor: 'var(--action-primary-hovered)',
          color: 'var(--text-primary-hard)',
          boxShadow: 'none',
        },
        '&.Mui-disabled': {
          backgroundColor: 'var(--action-disabled)',
          color: 'var(--text-disabled)',
        },
        ...(sx as object),
      }}
    />
  );
}

export function IqorSecondaryButton({ sx, className, ...props }: ButtonProps) {
  return (
    <Button
      className={`font-style-9${className ? ` ${className}` : ''}`}
      {...props}
      sx={{
        ...baseButtonSx,
        backgroundColor: 'transparent',
        color: 'var(--text-primary-main)',
        '&:hover': {
          backgroundColor: 'var(--action-primary-hovered)',
          boxShadow: 'none',
        },
        '&.Mui-disabled': {
          color: 'var(--text-disabled)',
        },
        ...(sx as object),
      }}
    />
  );
}

export function IqorDangerButton({ sx, className, ...props }: ButtonProps) {
  return (
    <Button
      variant="contained"
      disableElevation
      className={`font-style-9${className ? ` ${className}` : ''}`}
      {...props}
      sx={{
        ...baseButtonSx,
        backgroundColor: 'var(--background-error-main)',
        color: 'var(--text-softer)',
        '&:hover': {
          backgroundColor: 'var(--action-error-hovered)',
          color: 'var(--text-error-hard)',
          boxShadow: 'none',
        },
        '&.Mui-disabled': {
          backgroundColor: 'var(--action-disabled)',
          color: 'var(--text-disabled)',
        },
        ...(sx as object),
      }}
    />
  );
}

export function IqorOutlinedDangerButton({ sx, className, ...props }: ButtonProps) {
  return (
    <Button
      variant="outlined"
      className={`font-style-9${className ? ` ${className}` : ''}`}
      {...props}
      sx={{
        ...baseButtonSx,
        borderColor: 'var(--border-error-main)',
        color: 'var(--text-error-main)',
        '&:hover': {
          borderColor: 'var(--border-error-hard)',
          backgroundColor: 'var(--action-error-hovered)',
          color: 'var(--text-error-hard)',
        },
        '&.Mui-disabled': {
          borderColor: 'var(--action-disabled)',
          color: 'var(--text-disabled)',
        },
        ...(sx as object),
      }}
    />
  );
}

export function IqorSuccessButton({ sx, className, ...props }: ButtonProps) {
  return (
    <Button
      variant="contained"
      disableElevation
      className={`font-style-9${className ? ` ${className}` : ''}`}
      {...props}
      sx={{
        ...baseButtonSx,
        backgroundColor: 'var(--background-success-main)',
        color: 'var(--text-softer)',
        '&:hover': {
          backgroundColor: 'var(--action-success-hovered)',
          color: 'var(--text-success-hard)',
          boxShadow: 'none',
        },
        '&.Mui-disabled': {
          backgroundColor: 'var(--action-disabled)',
          color: 'var(--text-disabled)',
        },
        ...(sx as object),
      }}
    />
  );
}
