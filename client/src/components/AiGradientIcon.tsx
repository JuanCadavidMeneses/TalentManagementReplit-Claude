import { useId } from 'react';
import type { ComponentType } from 'react';
import Box from '@mui/material/Box';
import type { SvgIconProps } from '@mui/material/SvgIcon';

interface AiGradientIconProps extends SvgIconProps {
  icon: ComponentType<SvgIconProps>;
  testIdPrefix?: string;
}

/**
 * Renders an MUI SvgIcon filled with the canonical iQor AI gradient
 * (extended-blue first, extended-red then). Used for any AI-branded icon
 * so the AI identity is consistent across the app.
 */
export default function AiGradientIcon({ icon: Icon, sx, testIdPrefix = 'ai-gradient-icon', ...rest }: AiGradientIconProps) {
  const rawId = useId();
  const gradientId = `ai-gradient-${rawId.replace(/:/g, '')}`;
  return (
    <>
      <Box
        component="svg"
        aria-hidden="true"
        focusable="false"
        sx={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }}
        data-testid={`${testIdPrefix}__def`}
      >
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--icon-extended-blue-main)" />
          <stop offset="100%" stopColor="var(--icon-extended-red-main)" />
        </linearGradient>
      </Box>
      <Icon {...rest} sx={{ ...sx, fill: `url(#${gradientId})` }} data-testid={`${testIdPrefix}__icon`} />
    </>
  );
}
