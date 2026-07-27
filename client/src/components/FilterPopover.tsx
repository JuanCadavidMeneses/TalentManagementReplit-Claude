import { useMemo, useState } from 'react';
import { Box, Popover, Checkbox, TextField, InputAdornment } from '@mui/material';
import { IqorCheckbox } from '@/components/IqorCheckbox';
import CheckBoxBlankBorderFilledIcon from '@/assets/icons/CheckBoxBlankBorderFilled.svg';
import CheckBoxFilledIcon from '@/assets/icons/CheckBoxFilled.svg';
import ArrowDropDownBorderFilledIcon from '@/assets/icons/ArrowDropDownBorderFilled.svg';
import ArrowDropUpBorderFilledIcon from '@/assets/icons/ArrowDropUpBorderFilled.svg';
import SearchBorderFilledUrl from '@/assets/icons/SearchBorderFilled.svg?url';

export interface FilterOption {
  id: string;
  label: string;
}

export interface FilterGroup {
  label: string;
  options: FilterOption[];
}

interface FilterPopoverProps {
  label: string;
  options?: FilterOption[];
  groups?: FilterGroup[];
  selected: string[];
  onChange: (selected: string[]) => void;
  hideSearch?: boolean;
  searchPlaceholder?: string;
}

export default function FilterPopover({
  label,
  options,
  groups,
  selected,
  onChange,
  hideSearch = false,
  searchPlaceholder = 'Search',
}: FilterPopoverProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [search, setSearch] = useState('');
  const open = Boolean(anchorEl);
  const hasSelection = selected.length > 0;

  const effectiveGroups: FilterGroup[] = useMemo(
    () => (groups && groups.length > 0 ? groups : [{ label: '', options: options ?? [] }]),
    [groups, options],
  );

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return effectiveGroups;
    return effectiveGroups
      .map((g) => ({ ...g, options: g.options.filter((o) => o.label.toLowerCase().includes(q)) }))
      .filter((g) => g.options.length > 0);
  }, [effectiveGroups, search]);

  const allFilteredOptions = useMemo(
    () => filteredGroups.flatMap((g) => g.options),
    [filteredGroups],
  );

  const toggle = (id: string) => {
    if (selected.includes(id)) onChange(selected.filter((s) => s !== id));
    else onChange([...selected, id]);
  };

  const deselectAll = () => onChange([]);

  return (
    <>
      <Box
        onClick={(e) => setAnchorEl(e.currentTarget)}
        className="font-style-9"
        data-testid={`filter-popover__trigger-${label}`}
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 'var(--spacing-8)',
          height: 'var(--spacing-40)',
          px: 'var(--spacing-12)',
          borderRadius: 'var(--border-radius-pill)',
          border: 'var(--stroke-1) solid var(--border-primary-soft)',
          backgroundColor: hasSelection ? 'var(--background-primary-subtle)' : 'transparent',
          color: 'var(--text-primary-main)',
          cursor: 'pointer',
          userSelect: 'none',
          whiteSpace: 'nowrap',
          '&:hover': { backgroundColor: 'var(--action-primary-hovered-surface)' },
        }}
      >
        <span>{label}{hasSelection ? ` (${selected.length})` : ''}</span>
        <Box
          sx={{
            width: "var(--spacing-18)",
            height: "var(--spacing-18)",
            flexShrink: 0,
            pointerEvents: 'none',
            backgroundColor: 'var(--icon-primary-main)',
            mask: `url("${open ? ArrowDropUpBorderFilledIcon : ArrowDropDownBorderFilledIcon}") no-repeat center`,
            maskSize: 'contain',
            WebkitMask: `url("${open ? ArrowDropUpBorderFilledIcon : ArrowDropDownBorderFilledIcon}") no-repeat center`,
            WebkitMaskSize: 'contain',
          }}
        />
      </Box>
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => { setAnchorEl(null); setSearch(''); }}
        data-testid={`filter-popover__popover-${label}`}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{
          paper: {
            sx: {
              mt: 'var(--spacing-8)',
              p: 'var(--spacing-8)',
              minWidth: "var(--spacing-240)",
              maxWidth: "var(--spacing-320)",
              borderRadius: 'var(--border-radius-10)',
              boxShadow: 'var(--shadow-2)',
            },
          },
        }}
      >
        <Box
          className="font-style-7"
          sx={{
            px: 'var(--spacing-8)',
            pt: 'var(--spacing-4)',
            pb: 'var(--spacing-8)',
            color: 'var(--text-primary-soft)',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
          }}
        >
          Filter By
        </Box>
        {!hideSearch && (
          <TextField
            size="small"
            fullWidth
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="filter-popover__search-input"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Box
                      component="span"
                      sx={{
                        display: 'inline-block',
                        width: "var(--spacing-16)",
                        height: "var(--spacing-16)",
                        backgroundColor: 'var(--icon-neutral-main)',
                        mask: `url("${SearchBorderFilledUrl}") no-repeat center`,
                        maskSize: 'contain',
                        WebkitMask: `url("${SearchBorderFilledUrl}") no-repeat center`,
                        WebkitMaskSize: 'contain',
                      }}
                    />
                  </InputAdornment>
                ),
                className: 'font-style-9',
              },
            }}
            sx={{
              mb: 'var(--spacing-8)',
              '& .MuiOutlinedInput-root': {
                borderRadius: 'var(--border-radius-8)',
                '& fieldset': { borderColor: 'var(--border-primary-soft)' },
              },
            }}
          />
        )}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', px: 'var(--spacing-8)', mb: 'var(--spacing-4)' }}>
          <Box
            onClick={deselectAll}
            className="font-style-9"
            data-testid="filter-popover__deselect-all-button"
            sx={{ cursor: 'pointer', color: 'var(--text-primary-soft)', '&:hover': { textDecoration: 'underline' } }}
          >
            Deselect All
          </Box>
        </Box>
        <Box sx={{ maxHeight: "var(--spacing-512)", overflow: 'auto' }}>
          {allFilteredOptions.length === 0 ? (
            <Box className="font-style-9" sx={{ p: 'var(--spacing-12)', color: 'var(--text-primary-soft)', textAlign: 'center' }}>
              No options
            </Box>
          ) : (
            filteredGroups.map((group, gIdx) => (
              <Box key={`grp-${gIdx}-${group.label}`}>
                {group.label && (
                  <Box
                    className="font-style-7"
                    sx={{
                      px: 'var(--spacing-8)',
                      pt: gIdx === 0 ? 'var(--spacing-4)' : 'var(--spacing-12)',
                      pb: 'var(--spacing-4)',
                      color: 'var(--text-primary-soft)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    {group.label}
                  </Box>
                )}
                {group.options.map((opt) => {
                  const checked = selected.includes(opt.id);
                  return (
                    <Box
                      key={opt.id}
                      onClick={() => toggle(opt.id)}
                      data-testid={`filter-popover__option-${opt.id}`}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--spacing-8)',
                        px: 'var(--spacing-8)',
                        py: 'var(--spacing-8)',
                        borderRadius: 'var(--border-radius-8)',
                        cursor: 'pointer',
                        '&:hover': { backgroundColor: 'var(--action-primary-hovered-surface)' },
                      }}
                    >
                      <IqorCheckbox
                        checked={checked}
                        size="small"
                        disableRipple
                        data-testid={`filter-popover__checkbox-${opt.id}`}
                        icon={<Box component="img" src={CheckBoxBlankBorderFilledIcon} sx={{ width: "var(--spacing-18)", height: "var(--spacing-18)"}} />}
                        checkedIcon={<Box component="img" src={CheckBoxFilledIcon} sx={{ width: "var(--spacing-18)", height: "var(--spacing-18)"}} />}
                        sx={{ p: 0 }}
                      />
                      <Box className="font-style-9" sx={{ color: 'var(--text-primary-main)' }}>
                        {opt.label}
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            ))
          )}
        </Box>
      </Popover>
    </>
  );
}
