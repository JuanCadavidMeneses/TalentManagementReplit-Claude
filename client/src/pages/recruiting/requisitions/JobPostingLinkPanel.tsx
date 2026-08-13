import { useState } from 'react';
import { Box, Typography, IconButton, Tooltip } from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import LinkBorderFilledUrl from '@/assets/icons/LinkBorderFilled.svg?url';

interface JobPostingLinkPanelProps {
  link: string;
  testIdPrefix: string;
}

export function JobPostingLinkPanel({ link, testIdPrefix }: JobPostingLinkPanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Box
      data-testid={`${testIdPrefix}__link-panel`}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--spacing-8)',
        p: 'var(--spacing-12) var(--spacing-16)',
        backgroundColor: 'var(--background-success-subtle)',
        border: 'var(--stroke-1) solid var(--border-success-soft)',
        borderRadius: 'var(--border-radius-8)',
      }}
    >
      <Box
        component="span"
        sx={{
          display: 'inline-block',
          width: 'var(--spacing-20)',
          height: 'var(--spacing-20)',
          minWidth: 'var(--spacing-20)',
          minHeight: 'var(--spacing-20)',
          flexShrink: 0,
          backgroundColor: 'var(--background-success-hard)',
          mask: `url("${LinkBorderFilledUrl}") no-repeat center`,
          maskSize: 'contain',
          WebkitMask: `url("${LinkBorderFilledUrl}") no-repeat center`,
          WebkitMaskSize: 'contain',
        }}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          className="font-style-6"
          sx={{
            color: 'var(--text-success-hard)',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            mb: 'var(--spacing-2)',
          }}
        >
          Job Posting Link
        </Typography>
        <Typography
          className="font-style-7"
          component="a"
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={`${testIdPrefix}__apply-link`}
          sx={{
            color: 'var(--text-secondary-main)',
            textDecoration: 'underline',
            wordBreak: 'break-all',
            '&:hover': { color: 'var(--text-secondary-hard)' },
          }}
        >
          {link}
        </Typography>
      </Box>
      <Tooltip arrow title={copied ? 'Copied!' : 'Copy link'}>
        <IconButton
          size="small"
          onClick={handleCopy}
          data-testid={`${testIdPrefix}__copy-link-icon-button`}
          sx={{
            color: copied ? 'var(--text-success-main)' : 'var(--text-neutral-main)',
            backgroundColor: 'var(--background-paper-main)',
            border: 'var(--stroke-1) solid var(--border-disabled)',
            '&:hover': { backgroundColor: 'var(--background-neutral-soft)' },
          }}
        >
          <ContentCopyIcon className="font-style-11" />
        </IconButton>
      </Tooltip>
    </Box>
  );
}
