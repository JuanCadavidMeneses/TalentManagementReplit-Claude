import { Box, Typography } from '@mui/material';
import ArrowLeftBorderFilledUrl from '@/assets/icons/ArrowLeftBorderFilled.svg?url';

export interface BreadcrumbSegment {
  label: string;
  onClick?: () => void;
}

interface PageBreadcrumbProps {
  segments: BreadcrumbSegment[];
  onBack?: () => void;
}

export function PageBreadcrumb({ segments, onBack }: PageBreadcrumbProps) {
  const backHandler = onBack ?? segments[0]?.onClick;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }} data-testid="page-breadcrumb__root">
      <Box
        onClick={backHandler}
        data-testid="page-breadcrumb__back-button"
        sx={{
          display: 'flex',
          alignItems: 'center',
          cursor: 'pointer',
          color: 'var(--icon-neutral-main)',
          '&:hover': { color: 'var(--text-primary-main)' },
          flexShrink: 0,
        }}
      >
        <Box
          component="span"
          sx={{
            display: 'inline-block',
            width: "var(--spacing-18)",
            height: "var(--spacing-18)",
            minWidth: "var(--spacing-18)",
            minHeight: "var(--spacing-18)",
            flexShrink: 0,
            backgroundColor: 'var(--icon-neutral-main)',
            mask: `url("${ArrowLeftBorderFilledUrl}") no-repeat center`,
            maskSize: 'contain',
            WebkitMask: `url("${ArrowLeftBorderFilledUrl}") no-repeat center`,
            WebkitMaskSize: 'contain',
          }}
        />
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }} data-testid="page-breadcrumb__segments">
        {segments.map((segment, index) => {
          const isLast = index === segments.length - 1;
          return (
            <Box key={index} sx={{ display: 'flex', alignItems: 'center' }} data-testid={`page-breadcrumb__segment-${index}`}>
              {index > 0 && (
                <Typography className="font-style-9" sx={{
                  color: 'var(--text-neutral-soft)',
                  mx: 'var(--spacing-8)',
                }}>
                  /
                </Typography>
              )}
              <Typography className={isLast ? "font-style-14" : "font-style-10"}
                onClick={!isLast && segment.onClick ? segment.onClick : undefined}
                data-testid={`page-breadcrumb__segment-link-${index}`}
                sx={{
                  color: isLast ? 'var(--text-neutral-soft)' : 'var(--text-primary-main)',
                  cursor: !isLast && segment.onClick ? 'pointer' : 'default',
                  '&:hover': !isLast && segment.onClick ? { textDecoration: 'underline' } : undefined,
                  whiteSpace: 'nowrap',
                }}
              >
                {segment.label}
              </Typography>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
