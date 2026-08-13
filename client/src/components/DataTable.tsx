import { ReactNode, useState, Fragment } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Checkbox,
  IconButton,
  Collapse,
  Box,
  Paper,
} from "@mui/material";
import { IqorCheckbox } from "@/components/IqorCheckbox";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowDropDownBorderFilledIcon from "@/assets/icons/ArrowDropDownBorderFilled.svg";
import ArrowDropUpBorderFilledIcon from "@/assets/icons/ArrowDropUpBorderFilled.svg";

export type SortOrder = "asc" | "desc";

export interface DataTableColumn<T = any> {
  id: string;
  label: string;
  sortable?: boolean;
  align?: "left" | "center" | "right";
  width?: string | number;
  render?: (row: T, rowIndex: number) => ReactNode;
  padding?: "normal" | "checkbox" | "none";
  sticky?: "left" | "right";
  wrap?: boolean;
}

export interface DataTableProps<T = any> {
  columns: DataTableColumn<T>[];
  data: T[];
  selectable?: boolean;
  selectedRows?: string[];
  onSelectRow?: (rowId: string) => void;
  onSelectAll?: (selected: boolean) => void;
  getRowId?: (row: T) => string;
  sortable?: boolean;
  sortBy?: string;
  sortOrder?: SortOrder;
  onSort?: (columnId: string, order: SortOrder) => void;
  expandable?: boolean;
  renderExpandedRow?: (row: T, rowIndex: number) => ReactNode;
  expandedRows?: string[];
  onToggleExpand?: (rowId: string) => void;
  draggable?: boolean;
  onDragStart?: (row: T) => void;
  onDragEnd?: () => void;
  containerSx?: any;
  headerCellSx?: any;
  bodyCellSx?: any;
  rowSx?: any;
  checkboxSx?: any;
  headerCheckboxSx?: any;
  checkboxCellSx?: any;
  testId?: string;
  getRowTestId?: (row: T, rowIndex: number) => string;
  stickyHeader?: boolean;
  emptyMessage?: string;
  emptyContent?: ReactNode;
  onRowClick?: (row: T) => void;
  getRowSx?: (row: T) => any;
  wrapCells?: boolean;
  /**
   * Set when a pagination bar is rendered directly below the table: squares
   * the container's bottom corners and drops the last-row cell radii so the
   * table connects seamlessly with the paginator (which carries the bottom
   * border radius instead).
   */
  attachedPagination?: boolean;
}

const defaultTableStyles = {
  container: {
    boxShadow: "none",
    border: "var(--stroke-1) solid var(--border-primary-subtle)",
    borderRadius: "var(--border-radius-12)",
    backgroundColor: "var(--background-paper-main)",
    overflowX: "auto",
    width: "100%",
    maxWidth: "100%",
    "&::-webkit-scrollbar": { height: "var(--spacing-4)", width: "var(--spacing-4)", backgroundColor: "transparent" },
    "&::-webkit-scrollbar-track": { backgroundColor: "transparent", border: "none" },
    "&::-webkit-scrollbar-thumb": { backgroundColor: "var(--background-primary-soft)", borderRadius: "var(--border-radius-4)", border: "none" },
    // Hide only the vertical scrollbar (track + thumb) while keeping vertical scrolling functional.
    "&::-webkit-scrollbar:vertical": { width: 0, backgroundColor: "transparent" },
    "&::-webkit-scrollbar-track:vertical": { backgroundColor: "transparent" },
    "&::-webkit-scrollbar-thumb:vertical": { backgroundColor: "transparent" },
    scrollbarWidth: "thin",
    scrollbarColor: "var(--background-primary-soft) transparent",
  },
  headerCell: {
    backgroundColor: "var(--background-primary-soft)",
    /* Overpaint the sub-pixel seam that can appear between adjacent
       sticky header cells (each th paints its own background, so a
       fractional-pixel gap otherwise shows as a faint vertical line,
       e.g. between Status and Substatus). */
    boxShadow: "1px 0 0 var(--background-primary-soft)",
    color: "var(--text-primary-main)",
    lineHeight: "var(--line-height-default)",
    borderBottom: "none",
    padding: "var(--spacing-12)",
    verticalAlign: "middle",
    textAlign: "left",
  },
  bodyCell: {
    color: "var(--text-primary-main)",
    padding: "var(--spacing-12)",
    borderBottom: "none",
    borderTop: "none",
    textAlign: "left",
  },
  row: {
    "&:nth-of-type(odd)": {
      backgroundColor: "var(--background-neutral-subtle)",
    },
    "&:nth-of-type(even)": {
      backgroundColor: "var(--background-paper-main)",
    },
    "&:last-of-type td:first-of-type": {
      borderBottomLeftRadius: "var(--border-radius-12)",
    },
    "&:last-of-type td:last-of-type": {
      borderBottomRightRadius: "var(--border-radius-12)",
    },
    "&:hover": {
      backgroundColor: "var(--background-secondary-subtle)",
      transition: "background-color 0.2s ease",
    },
    "&.Mui-selected": {
      backgroundColor: "var(--background-secondary-soft)",
      "&:hover": {
        backgroundColor: "var(--background-secondary-soft)",
      },
    },
  },
  checkbox: {
    color: "var(--text-primary-soft)",
    transform: "scale(0.85)",
    "&.Mui-checked": {
      color: "var(--icon-primary-main)",
    },
    "&.MuiCheckbox-indeterminate": {
      color: "var(--icon-primary-main)",
    },
  },
  headerCheckbox: {
    color: "var(--text-primary-main)",
    transform: "scale(0.85)",
    "&.Mui-checked": {
      color: "var(--icon-primary-main)",
    },
    "&.MuiCheckbox-indeterminate": {
      color: "var(--icon-primary-main)",
    },
  },
  checkboxCell: {
    padding: "var(--spacing-4) var(--spacing-8)",
    width: "var(--spacing-48)",
  },
  sortLabel: {
    display: "inline",
    verticalAlign: "middle",
    "& .MuiTableSortLabel-icon": {
      display: "none",
    },
  },
  sortLabelLastChunk: {
    whiteSpace: "nowrap" as const,
  },
  sortLabelInlineIcon: {
    color: "var(--icon-primary-main)",
    display: "inline-block",
    verticalAlign: "middle",
    marginLeft: "var(--spacing-2)",
    marginBottom: "var(--spacing-2)",
    fontSize: "var(--spacing-18)",
  },
  headerLabelClamp: {
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical" as const,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "normal" as const,
    wordBreak: "normal" as const,
    overflowWrap: "break-word" as const,
  },
};

export function DataTable<T = any>({
  columns,
  data,
  selectable = false,
  selectedRows = [],
  onSelectRow,
  onSelectAll,
  getRowId = (row: any) => row.id,
  sortable = false,
  sortBy = "",
  sortOrder = "asc",
  onSort,
  expandable = false,
  renderExpandedRow,
  expandedRows = [],
  onToggleExpand,
  draggable = false,
  onDragStart,
  onDragEnd,
  containerSx,
  attachedPagination = false,
  headerCellSx,
  bodyCellSx,
  rowSx,
  checkboxSx,
  headerCheckboxSx,
  checkboxCellSx,
  testId = "data-table",
  getRowTestId,
  stickyHeader = false,
  emptyMessage,
  emptyContent,
  onRowClick,
  getRowSx,
  wrapCells = false,
}: DataTableProps<T>) {
  const [internalSortBy, setInternalSortBy] = useState(sortBy);
  const [internalSortOrder, setInternalSortOrder] =
    useState<SortOrder>(sortOrder);
  const [internalExpandedRows, setInternalExpandedRows] =
    useState<string[]>(expandedRows);

  const currentSortBy = onSort ? sortBy : internalSortBy;
  const currentSortOrder = onSort ? sortOrder : internalSortOrder;
  const currentExpandedRows = onToggleExpand
    ? expandedRows
    : internalExpandedRows;

  const handleSort = (columnId: string) => {
    const newOrder =
      currentSortBy === columnId && currentSortOrder === "asc" ? "desc" : "asc";

    if (onSort) {
      onSort(columnId, newOrder);
    } else {
      setInternalSortBy(columnId);
      setInternalSortOrder(newOrder);
    }
  };

  const handleToggleExpand = (rowId: string) => {
    if (onToggleExpand) {
      onToggleExpand(rowId);
    } else {
      setInternalExpandedRows((prev) =>
        prev.includes(rowId)
          ? prev.filter((id) => id !== rowId)
          : [...prev, rowId],
      );
    }
  };

  const isRowExpanded = (rowId: string) => currentExpandedRows.includes(rowId);

  const isAllSelected = data.length > 0 && selectedRows.length === data.length;
  const isSomeSelected =
    selectedRows.length > 0 && selectedRows.length < data.length;

  const attachedPaginationContainerSx = attachedPagination
    ? { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }
    : {};
  const attachedPaginationRowSx = attachedPagination
    ? {
        "&:last-of-type td:first-of-type": { borderBottomLeftRadius: 0 },
        "&:last-of-type td:last-of-type": { borderBottomRightRadius: 0 },
      }
    : {};
  const mergedContainerSx = { ...defaultTableStyles.container, ...attachedPaginationContainerSx, ...containerSx };
  const mergedHeaderCellSx = {
    ...defaultTableStyles.headerCell,
    ...headerCellSx,
  };
  const mergedBodyCellSx = { ...defaultTableStyles.bodyCell, ...bodyCellSx };
  const mergedRowSx = { ...defaultTableStyles.row, ...attachedPaginationRowSx, ...rowSx };
  const mergedCheckboxSx = { ...defaultTableStyles.checkbox, ...checkboxSx };
  const mergedHeaderCheckboxSx = {
    ...defaultTableStyles.headerCheckbox,
    ...headerCheckboxSx,
  };
  const mergedCheckboxCellSx = {
    ...defaultTableStyles.checkboxCell,
    ...checkboxCellSx,
  };

  const SELECTABLE_LEADING_WIDTH = 48;
  const EXPANDABLE_LEADING_WIDTH = 48;

  const hasStickyLeftColumn = columns.some((c) => c.sticky === "left");

  const stickyLeadingOffset =
    (selectable ? SELECTABLE_LEADING_WIDTH : 0) +
    (expandable ? EXPANDABLE_LEADING_WIDTH : 0);

  const colWidthPx = (w: string | number | undefined): number =>
    typeof w === "number"
      ? w
      : typeof w === "string" && w.endsWith("px")
        ? parseFloat(w)
        : 0;

  const stickyLeftOffsets: number[] = [];
  {
    let acc = stickyLeadingOffset;
    for (let i = 0; i < columns.length; i++) {
      const col = columns[i];
      if (col.sticky === "left") {
        stickyLeftOffsets[i] = acc;
        acc += colWidthPx(col.width);
      } else {
        stickyLeftOffsets[i] = -1;
      }
    }
  }

  const stickyRightOffsets: number[] = [];
  {
    let acc = 0;
    for (let i = columns.length - 1; i >= 0; i--) {
      const col = columns[i];
      if (col.sticky === "right") {
        stickyRightOffsets[i] = acc;
        acc += colWidthPx(col.width);
      } else {
        stickyRightOffsets[i] = -1;
      }
    }
  }

  const selectableHeaderStickySx = hasStickyLeftColumn
    ? {
        position: "sticky",
        left: 0,
        zIndex: 3,
        backgroundColor: "var(--background-primary-soft)",
      }
    : {};
  const expandableHeaderStickySx = hasStickyLeftColumn
    ? {
        position: "sticky",
        left: selectable ? SELECTABLE_LEADING_WIDTH : 0,
        zIndex: 3,
        backgroundColor: "var(--background-primary-soft)",
      }
    : {};
  const selectableBodyStickySx = hasStickyLeftColumn
    ? {
        position: "sticky",
        left: 0,
        zIndex: 1,
        backgroundColor: "inherit",
      }
    : {};
  const expandableBodyStickySx = hasStickyLeftColumn
    ? {
        position: "sticky",
        left: selectable ? SELECTABLE_LEADING_WIDTH : 0,
        zIndex: 1,
        backgroundColor: "inherit",
      }
    : {};

  return (
    <TableContainer
      component={Paper}
      sx={mergedContainerSx}
      data-testid={testId}
    >
      <Table sx={wrapCells ? { width: "100%", tableLayout: "fixed" } : { minWidth: "max-content" }} stickyHeader={stickyHeader}>
        <TableHead>
          <TableRow>
            {selectable && (
              <TableCell
                padding="checkbox"
                sx={{ ...mergedHeaderCellSx, ...mergedCheckboxCellSx, ...selectableHeaderStickySx }}
                data-testid={`${testId}-header-checkbox`}
              >
                <IqorCheckbox
                  checked={isAllSelected}
                  indeterminate={isSomeSelected}
                  onChange={(e) => onSelectAll?.(e.target.checked)}
                  sx={mergedHeaderCheckboxSx}
                  data-testid={`${testId}-checkbox-select-all`}
                />
              </TableCell>
            )}

            {expandable && (
              <TableCell
                padding="checkbox"
                sx={{ ...mergedHeaderCellSx, ...expandableHeaderStickySx }}
                data-testid={`${testId}-header-expand`}
              />
            )}

            {columns.map((column, colIndex) => (
              <TableCell
                key={String(column.id)}
                align={column.align || "left"}
                padding={column.padding || "normal"}
                sx={{
                  ...mergedHeaderCellSx,
                  width: column.width,
                  ...(column.sticky === "left"
                    ? {
                        position: "sticky",
                        left: stickyLeftOffsets[colIndex],
                        zIndex: 3,
                        backgroundColor: "var(--background-primary-soft)",
                      }
                    : column.sticky === "right"
                      ? {
                          position: "sticky",
                          right: stickyRightOffsets[colIndex],
                          zIndex: 3,
                          backgroundColor: "var(--background-primary-soft)",
                          borderLeft: "var(--stroke-1) solid var(--border-primary-soft)",
                        }
                      : {}),
                }}
                data-testid={`${testId}-header-${column.id}`}
              >
                <Box className="font-style-10" sx={defaultTableStyles.headerLabelClamp} title={column.label}>
                  {sortable && column.sortable !== false ? (() => {
                    const isActive = currentSortBy === column.id;
                    const direction = isActive ? currentSortOrder : "asc";
                    const labelText = column.label;
                    const lastSpace = labelText.lastIndexOf(" ");
                    const leading =
                      lastSpace >= 0 ? labelText.slice(0, lastSpace + 1) : "";
                    const lastWord =
                      lastSpace >= 0 ? labelText.slice(lastSpace + 1) : labelText;
                    return (
                      <TableSortLabel
                        active={isActive}
                        direction={direction}
                        onClick={() => handleSort(column.id)}
                        sx={defaultTableStyles.sortLabel}
                        data-testid={`${testId}-sort-${column.id}`}
                      >
                        {leading}
                        <Box
                          component="span"
                          sx={defaultTableStyles.sortLabelLastChunk}
                        >
                          {lastWord}
                          <ArrowDownwardIcon
                            sx={{
                              ...defaultTableStyles.sortLabelInlineIcon,
                              transform:
                                direction === "asc"
                                  ? "rotate(180deg)"
                                  : "none",
                            }}
                          />
                        </Box>
                      </TableSortLabel>
                    );
                  })() : (
                    column.label
                  )}
                </Box>
              </TableCell>
            ))}
          </TableRow>
        </TableHead>

        <TableBody>
          {data.map((row, rowIndex) => {
            const rowId = getRowId(row);
            const isSelected = selectedRows.includes(rowId);
            const isExpanded = isRowExpanded(rowId);
            const rowTestId = getRowTestId
              ? getRowTestId(row, rowIndex)
              : `${testId}-row-${rowIndex}`;

            return (
              <Fragment key={rowId}>
                <TableRow
                  sx={{ ...mergedRowSx, ...(getRowSx ? getRowSx(row) : {}), ...(onRowClick ? { cursor: "pointer" } : {}) }}
                  data-testid={rowTestId}
                  selected={isSelected}
                  draggable={draggable}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onDragStart={
                    draggable && onDragStart
                      ? () => onDragStart(row)
                      : undefined
                  }
                  onDragEnd={draggable && onDragEnd ? onDragEnd : undefined}
                >
                  {selectable && (
                    <TableCell
                      padding="checkbox"
                      sx={{ ...mergedBodyCellSx, ...mergedCheckboxCellSx, ...selectableBodyStickySx }}
                      data-testid={`${rowTestId}-checkbox-cell`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <IqorCheckbox
                        checked={isSelected}
                        onChange={() => onSelectRow?.(rowId)}
                        sx={mergedCheckboxSx}
                        data-testid={`${rowTestId}-checkbox`}
                      />
                    </TableCell>
                  )}

                  {expandable && (
                    <TableCell
                      padding="checkbox"
                      sx={{ ...mergedBodyCellSx, ...expandableBodyStickySx }}
                      data-testid={`${rowTestId}-expand-cell`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <IconButton
                        size="small"
                        onClick={() => handleToggleExpand(rowId)}
                        sx={{
                          padding: "var(--spacing-4)",
                          color: "var(--icon-primary-main)",
                          "&:hover": {
                            backgroundColor: "var(--action-primary-hovered)",
                          },
                        }}
                        data-testid={`${rowTestId}-expand-button`}
                      >
                        {isExpanded ? (
                          <Box
                            component="span"
                            sx={{
                              display: "inline-block",
                              width: "var(--spacing-20)",
                              height: "var(--spacing-20)",
                              backgroundColor: "var(--icon-primary-main)",
                              mask: `url("${ArrowDropUpBorderFilledIcon}") no-repeat center`,
                              maskSize: "contain",
                              WebkitMask: `url("${ArrowDropUpBorderFilledIcon}") no-repeat center`,
                              WebkitMaskSize: "contain",
                            }}
                          />
                        ) : (
                          <Box
                            component="span"
                            sx={{
                              display: "inline-block",
                              width: "var(--spacing-20)",
                              height: "var(--spacing-20)",
                              backgroundColor: "var(--icon-primary-main)",
                              mask: `url("${ArrowDropDownBorderFilledIcon}") no-repeat center`,
                              maskSize: "contain",
                              WebkitMask: `url("${ArrowDropDownBorderFilledIcon}") no-repeat center`,
                              WebkitMaskSize: "contain",
                            }}
                          />
                        )}
                      </IconButton>
                    </TableCell>
                  )}

                  {columns.map((column, colIndex) => (
                    <TableCell
                      key={`${rowId}-${String(column.id)}`}
                      align={column.align || "left"}
                      padding={column.padding || "normal"}
                      sx={{
                        ...mergedBodyCellSx,
                        ...(column.sticky === "left"
                          ? {
                              position: "sticky",
                              left: stickyLeftOffsets[colIndex],
                              zIndex: 1,
                              backgroundColor: "inherit",
                            }
                          : column.sticky === "right"
                            ? {
                                position: "sticky",
                                right: stickyRightOffsets[colIndex],
                                zIndex: 1,
                                backgroundColor: "inherit",
                                borderLeft: "var(--stroke-1) solid var(--border-primary-soft)",
                              }
                            : {}),
                        ...(column.wrap
                          ? {
                              whiteSpace: "normal",
                              overflowWrap: "anywhere",
                              wordBreak: "break-word",
                            }
                          : {}),
                      }}
                      data-testid={`${rowTestId}-cell-${column.id}`}
                    >
                      <Box className="font-style-9"
                        sx={{
                          color: "var(--text-primary-main)",
                          ...(column.wrap
                            ? {
                                whiteSpace: "normal",
                                overflowWrap: "anywhere",
                                wordBreak: "break-word",
                              }
                            : {}),
                        }}
                      >
                        {column.render
                          ? column.render(row, rowIndex)
                          : (row as any)[column.id]}
                      </Box>
                    </TableCell>
                  ))}
                </TableRow>

                {expandable && renderExpandedRow && (
                  <TableRow data-testid={`${rowTestId}-expanded`}>
                    <TableCell
                      colSpan={
                        columns.length +
                        (selectable ? 1 : 0) +
                        (expandable ? 1 : 0)
                      }
                      sx={{
                        padding: 0,
                        borderBottom: isExpanded
                          ? "var(--stroke-1) solid var(--border-primary-soft)"
                          : "none",
                      }}
                    >
                      <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                        <Box sx={{ p: 'var(--spacing-12)' }}>
                          {renderExpandedRow(row, rowIndex)}
                        </Box>
                      </Collapse>
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })}

          {data.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={
                  columns.length + (selectable ? 1 : 0) + (expandable ? 1 : 0)
                }
                align="center"
                sx={{ ...mergedBodyCellSx, py: 'var(--spacing-32)' }}
                data-testid={`${testId}-empty-state`}
              >
                {emptyContent ?? emptyMessage ?? ""}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
