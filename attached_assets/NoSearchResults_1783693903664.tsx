import { Box, Typography } from '@mui/material';
import DirectorySearchBorderFilledIcon from '@/assets/icons/DirectorySearchBorderFilled.svg';

export function NoSearchResults() {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--spacing-8)',
        py: 'var(--spacing-16)',
      }}
    >
      <Box
        component="span"
        sx={{
          display: 'inline-block',
          width: 'var(--spacing-48)',
          height: 'var(--spacing-48)',
          backgroundColor: 'var(--icon-primary-subtle)',
          mask: `url("${DirectorySearchBorderFilledIcon}") no-repeat center`,
          maskSize: 'contain',
          WebkitMask: `url("${DirectorySearchBorderFilledIcon}") no-repeat center`,
          WebkitMaskSize: 'contain',
        }}
      />
      <Typography
        className="font-style-11"
        sx={{ color: 'var(--text-primary-soft)', textAlign: 'center' }}
      >
        No options displayed. Use the filters above to search.
      </Typography>
    </Box>
  );
}
