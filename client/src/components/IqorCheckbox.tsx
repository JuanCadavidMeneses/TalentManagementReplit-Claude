import { forwardRef } from 'react';
import { Box, Checkbox, CheckboxProps } from '@mui/material';
import CheckBoxBorderFilledUrl from '@/assets/icons/CheckBoxBlankBorderFilled.svg?url';
import CheckBoxFilledUrl from '@/assets/icons/CheckBoxFilled.svg?url';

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

export const IqorCheckbox = forwardRef<HTMLButtonElement, CheckboxProps>(
  function IqorCheckbox(props, ref) {
    return <Checkbox ref={ref} icon={uncheckedIcon} checkedIcon={checkedIcon} {...props} />;
  },
);
