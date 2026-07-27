import ArrowUpwardBorderFilledIcon from '@/assets/icons/ArrowUpwardBorderFilled.svg';
import ArrowDownwardFilledIcon from '@/assets/icons/ArrowDownwardFilled.svg';

export { ArrowUpwardBorderFilledIcon, ArrowDownwardFilledIcon };

export const dataGridStyles = {
  border: "var(--stroke-1) solid var(--border-primary-subtle)",
  borderRadius: "var(--border-radius-12)",
  fontFamily: "var(--font-family)",
  height: "100%",
  width: "100%",
  "& .MuiDataGrid-root": {
    border: "none",
  },
  "& .MuiDataGrid-main": {
    overflow: "hidden",
    width: "100%",
  },
  "& .MuiDataGrid-columnHeaders": {
    backgroundColor: "var(--background-primary-soft) !important",
    borderBottom: "none !important",
    position: "sticky",
    top: 0,
    zIndex: 1,
    minWidth: "100% !important",
    width: "100% !important",
  },
  "& .MuiDataGrid-columnHeadersInner": {
    width: "100% !important",
  },
  "& .MuiDataGrid-columnHeader": {
    backgroundColor: "transparent !important",
    padding: "var(--spacing-12) !important",
    borderRight: "none !important",
    borderLeft: "none !important",
  },
  "& .MuiDataGrid-columnHeader:last-of-type": {
    backgroundColor: "transparent !important",
  },
  "& .MuiDataGrid-columnSeparator": {
    display: "none !important",
  },
  "& .MuiDataGrid-columnHeaderTitle": {
    fontFamily: "var(--font-family) !important",
    fontSize: "var(--font-size-5) !important",
    fontWeight: "var(--font-weight-medium) !important",
    lineHeight: "var(--line-height-default) !important",
    color: "var(--text-primary-main) !important",
  },
  "& .MuiDataGrid-columnHeaderTitleContainer": {
    color: "var(--text-primary-main) !important",
  },
  "& .MuiDataGrid-columnHeader:focus, & .MuiDataGrid-columnHeader:focus-within": {
    outline: "none !important",
  },
  "& .MuiDataGrid-columnHeader:focus-visible": {
    outline: "none !important",
  },
  "& .MuiDataGrid-iconButtonContainer": {
    color: "var(--icon-primary-main) !important",
    backgroundColor: "transparent !important",
    visibility: "visible !important",
    width: "auto !important",
    opacity: "1 !important",
    display: "flex !important",
  },
  "& .MuiDataGrid-columnHeader--sortable .MuiDataGrid-iconButtonContainer": {
    visibility: "visible !important",
    opacity: "1 !important",
    display: "flex !important",
  },
  "& .MuiDataGrid-columnHeader .MuiDataGrid-iconButtonContainer": {
    visibility: "visible !important",
    opacity: "1 !important",
    display: "flex !important",
  },
  "& .MuiDataGrid-columnHeader:not(.MuiDataGrid-columnHeader--sorted) .MuiDataGrid-iconButtonContainer": {
    visibility: "visible !important",
    opacity: "1 !important",
    display: "flex !important",
  },
  "& .MuiDataGrid-iconButtonContainer .MuiIconButton-root": {
    backgroundColor: "transparent !important",
    padding: "0 !important",
  },
  "& .MuiDataGrid-sortIcon": {
    opacity: "1 !important",
    visibility: "visible !important",
    color: "var(--icon-primary-main) !important",
    backgroundColor: "transparent !important",
  },
  "& .MuiDataGrid-columnHeader--sortable:not(.MuiDataGrid-columnHeader--sorted) .MuiDataGrid-sortIcon": {
    opacity: "0.5 !important",
  },
  "& .MuiDataGrid-columnHeader--sortable:not(.MuiDataGrid-columnHeader--sorted) .MuiDataGrid-iconButtonContainer": {
    visibility: "visible !important",
    width: "auto !important",
    opacity: "1 !important",
  },
  "& .MuiDataGrid-columnHeader--sortable .MuiDataGrid-iconButtonContainer svg, & .MuiDataGrid-columnHeader--sortable .MuiDataGrid-iconButtonContainer img": {
    display: "block !important",
    visibility: "visible !important",
    opacity: "1 !important",
  },
  "& .MuiDataGrid-columnHeader .MuiIconButton-root": {
    backgroundColor: "transparent !important",
  },
  "& .MuiDataGrid-cell": {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-5)",
    fontWeight: "var(--font-weight-regular)",
    color: "var(--text-primary-main)",
    padding: "var(--spacing-12) !important",
    borderBottom: "none !important",
    borderTop: "none !important",
    display: "flex !important",
    alignItems: "center !important",
  },
  "& .MuiDataGrid-cell--textLeft": {
    justifyContent: "flex-start !important",
  },
  "& .MuiDataGrid-cell--textCenter": {
    justifyContent: "center !important",
  },
  "& .MuiDataGrid-cell--textRight": {
    justifyContent: "flex-end !important",
  },
  "& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within": {
    outline: "none !important",
  },
  "& .MuiDataGrid-withBorderColor": {
    borderColor: "transparent !important",
  },
  "& .MuiDataGrid-row": {
    borderBottom: "none !important",
    width: "100% !important",
    "&:nth-of-type(odd)": {
      backgroundColor: "var(--background-neutral-subtle)",
    },
    "&:nth-of-type(even)": {
      backgroundColor: "var(--grey-0)",
    },
    "&:hover": {
      backgroundColor: "var(--background-secondary-subtle)",
    },
    "&.Mui-selected": {
      backgroundColor: "var(--background-secondary-soft)",
      "&:hover": {
        backgroundColor: "var(--background-secondary-soft)",
      },
    },
  },
  "& .MuiDataGrid-footerContainer": {
    borderTop: "var(--stroke-1) solid var(--border-primary-soft)",
    minHeight: "var(--spacing-48)",
    position: "sticky",
    bottom: 0,
    backgroundColor: "var(--grey-0)",
    zIndex: 1,
    overflow: "hidden",
    "&::-webkit-scrollbar": {
      display: "none",
    },
    scrollbarWidth: "none",
  },
  "& .MuiTablePagination-root": {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-5)",
    color: "var(--text-primary-main)",
    overflow: "hidden",
    "&::-webkit-scrollbar": {
      display: "none",
    },
    scrollbarWidth: "none",
  },
  "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-5)",
    color: "var(--text-primary-main)",
  },
  "& .MuiTablePagination-select": {
    fontFamily: "var(--font-family)",
    fontSize: "var(--font-size-5)",
  },
  "& .MuiDataGrid-virtualScroller": {
    backgroundColor: "var(--grey-0)",
    overflowY: "auto",
    overflowX: "hidden !important",
    width: "100% !important",
    "&::-webkit-scrollbar": {
      display: "none",
    },
    scrollbarWidth: "none",
    msOverflowStyle: "none",
  },
  "& .MuiDataGrid-virtualScrollerContent": {
    width: "100% !important",
  },
  "& .MuiDataGrid-virtualScrollerRenderZone": {
    width: "100% !important",
  },
  "& .MuiDataGrid-filler": {
    display: "none !important",
  },
  "& .MuiDataGrid-filler--pinnedRight": {
    display: "none !important",
  },
  "& .MuiDataGrid-scrollbarFiller": {
    display: "none !important",
  },
  "& .MuiDataGrid-scrollbarFiller--header": {
    display: "none !important",
  },
  "& .MuiDataGrid-overlayWrapper": {
    display: "none !important",
  },
} as const;
