import { forwardRef } from 'react';
import { Box, Checkbox, CheckboxProps } from '@mui/material';
import CheckBoxBorderFilledUrl from '@/assets/icons/CheckBoxBlankBorderFilled.svg?url';
import CheckBoxFilledUrl from '@/assets/icons/CheckBoxFilled.svg?url';
import CheckBoxPartialFilledUrl from '@/assets/icons/CheckBoxPartialFilled.svg?url';

const maskIconSx = (url: string) => ({
  display: 'inline-block',
  width: 'var(--spacing-20)',
  height: 'var(--spacing-20)',
  backgroundColor: 'currentColor',
  mask: `url("${url}") no-repeat center`,
  maskSize: 'contain',
  WebkitMask: `url("${url}") no-repeat center`,
  WebkitMaskSize: 'contain',
});

const uncheckedIcon = (
  <Box component="span" aria-hidden sx={maskIconSx(CheckBoxBorderFilledUrl)} />
);

const checkedIcon = (
  <Box component="span" aria-hidden sx={maskIconSx(CheckBoxFilledUrl)} />
);

const indeterminateIcon = (
  <Box component="span" aria-hidden sx={maskIconSx(CheckBoxPartialFilledUrl)} />
);

export const IqorCheckbox = forwardRef<HTMLButtonElement, CheckboxProps>(
  function IqorCheckbox({ sx, ...props }, ref) {
    return (
      <Checkbox
        ref={ref}
        sx={[
          {
            '&.Mui-checked, &.MuiCheckbox-indeterminate': {
              color: 'var(--icon-primary-main)',
            },
          },
          ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
        ]}
        icon={uncheckedIcon}
        checkedIcon={checkedIcon}
        indeterminateIcon={indeterminateIcon}
        {...props}
      />
    );
  },
);
