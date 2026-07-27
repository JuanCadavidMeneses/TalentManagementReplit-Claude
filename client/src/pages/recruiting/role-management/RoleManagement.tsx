import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
  Snackbar,
  TablePagination,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { formAutocompleteSlotProps, formAutocompleteSx } from "@/styles/shared";
import { DataTable, type DataTableColumn, type SortOrder } from "@/components/DataTable";
import { IqorDialog, IqorModalHeader, IqorModalBody, iqorModalPaperSx, IqorPrimaryButton, IqorSecondaryButton, IqorDangerButton } from "@/components/iqorDialog";
import CloseIcon from "@mui/icons-material/Close";
import SearchBorderFilledUrl from "@/assets/icons/SearchBorderFilled.svg?url";
import DownloadBorderFilledUrl from "@/assets/icons/DownloadBorderFilled.svg?url";
import CloseBorderFilledUrl from "@/assets/icons/CloseBorderFilled.svg?url";
import NewTeamBorderFilledUrl from "@/assets/icons/NewTeamBorderFilled.svg?url";
import DeleteTeamBorderFilledUrl from "@/assets/icons/DeleteTeamBorderFilled.svg?url";
import UserSecurityBorderFilledUrl from "@/assets/icons/UserSecurityBorderFilled.svg?url";

function MaskIcon({
  url,
  color = "currentColor",
  size = "var(--spacing-20)",
}: {
  url: string;
  color?: string;
  size?: string;
}) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        width: size,
        height: size,
        minWidth: size,
        minHeight: size,
        flexShrink: 0,
        backgroundColor: color,
        mask: `url("${url}") no-repeat center`,
        maskSize: "contain",
        WebkitMask: `url("${url}") no-repeat center`,
        WebkitMaskSize: "contain",
      }}
    />
  );
}

type RoleStatus = "Active" | "Future" | "Expired";

interface Role {
  id: string;
  name: string;
  effectiveDate: string;
  endDate: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface RoleUser {
  id: string;
  roleId: string;
  domainId: string;
  jobTitle: string | null;
  workLocation: string | null;
  createdAt: string;
}


function getRoleStatus(effectiveDate: string, endDate: string | null): RoleStatus {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const eff = new Date(effectiveDate);
  if (eff > today) return "Future";
  if (endDate) {
    const end = new Date(endDate);
    if (end < today) return "Expired";
  }
  return "Active";
}

const STATUS_TOKENS: Record<RoleStatus, { bg: string; text: string }> = {
  Active: { bg: "var(--background-success-soft)", text: "var(--text-success-hard)" },
  Future: { bg: "var(--background-secondary-soft)", text: "var(--text-secondary-hard)" },
  Expired: { bg: "var(--background-error-soft)", text: "var(--text-error-hard)" },
};

function StatusChip({ status, testId }: { status: RoleStatus; testId: string }) {
  const { bg, text } = STATUS_TOKENS[status];
  return (
    <Chip
      className="font-style-8"
      label={status}
      size="small"
      data-testid={testId}
      sx={{
        backgroundColor: bg,
        color: text,
        height: "var(--spacing-24)",
        borderRadius: "var(--border-radius-pill)",
        fontWeight: 500,
      }}
    />
  );
}

function fmtDate(d: string | null | undefined) {
  if (!d) return "—";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "2-digit" });
}

function exportRolesCSV(roles: Role[]) {
  const header = ["Role Name", "Status", "Effective Date", "End Date", "Created By"];
  const csvRows = roles.map((r) => [
    `"${r.name}"`,
    getRoleStatus(r.effectiveDate, r.endDate),
    fmtDate(r.effectiveDate),
    fmtDate(r.endDate),
    `"${r.createdBy}"`,
  ]);
  const csv = [header, ...csvRows].map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "recruitment_roles.csv";
  a.click();
  URL.revokeObjectURL(url);
}

const searchFieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "var(--border-radius-pill)",
    height: "var(--spacing-40)",
    backgroundColor: "transparent",
    border: "var(--stroke-1) solid var(--border-primary-soft)",
    color: "var(--text-primary-soft)",
    paddingLeft: "var(--spacing-12)",
    overflow: "hidden",
    "& fieldset": { border: "none", borderRadius: "var(--border-radius-pill)" },
    "&:hover": {
      backgroundColor: "var(--action-primary-hovered-surface)",
      "& .MuiInputBase-input": { color: "var(--text-primary-main)" },
    },
    "&.Mui-focused": { borderColor: "var(--border-primary-soft)" },
    "& .MuiInputBase-input": {
      padding: 0,
      color: "var(--text-primary-soft)",
      "&::placeholder": { color: "var(--text-primary-soft)", opacity: 1 },
    },
  },
} as const;

const outlineButtonSx = {
  whiteSpace: "nowrap",
  backgroundColor: "transparent",
  color: "var(--text-primary-main)",
  border: "var(--stroke-1) solid var(--background-primary-main)",
  "&:hover": { backgroundColor: "var(--action-primary-hovered-surface)" },
} as const;

interface ManageUsersModalProps {
  role: Role | null;
  open: boolean;
  onClose: () => void;
}

function ManageUsersModal({ role, open, onClose }: ManageUsersModalProps) {
  const [users, setUsers] = useState<RoleUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedUserToAdd, setSelectedUserToAdd] = useState<string | null>(null);
  const [hiringManagerOptions, setHiringManagerOptions] = useState<string[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [selectedToRemove, setSelectedToRemove] = useState<string[]>([]);
  const [addingUsers, setAddingUsers] = useState(false);
  const [removingUsers, setRemovingUsers] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: "success" | "error" }>({
    open: false,
    message: "",
    severity: "success",
  });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  useEffect(() => {
    fetch("/api/requisitions/distinct-values?field=hiringManager")
      .then((r) => r.ok ? r.json() : [])
      .then((data) => { if (Array.isArray(data)) setHiringManagerOptions(data as string[]); })
      .catch(() => {});
  }, []);

  const fetchUsers = useCallback(async () => {
    if (!role) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/roles/${role.id}/users`);
      if (!res.ok) throw new Error("Failed to fetch users");
      setUsers(await res.json());
    } catch {
      setSnackbar({ open: true, message: "Failed to load users", severity: "error" });
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    if (open && role) {
      fetchUsers();
      setSelectedUserToAdd(null);
      setUserSearch("");
      setSelectedToRemove([]);
      setPage(0);
    }
  }, [open, role, fetchUsers]);

  const assignedDomainIds = useMemo(() => new Set(users.map((u) => u.domainId)), [users]);

  const availableToAdd = useMemo(
    () => hiringManagerOptions.filter((d) => !assignedDomainIds.has(d)),
    [hiringManagerOptions, assignedDomainIds],
  );

  const filteredUsers = useMemo(
    () =>
      users.filter(
        (u) =>
          !userSearch ||
          u.domainId.toLowerCase().includes(userSearch.toLowerCase()) ||
          (u.jobTitle ?? "").toLowerCase().includes(userSearch.toLowerCase()) ||
          (u.workLocation ?? "").toLowerCase().includes(userSearch.toLowerCase()),
      ),
    [users, userSearch],
  );

  const paginatedUsers = filteredUsers.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);


  const handleToggleToRemove = (id: string) => {
    setSelectedToRemove((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id],
    );
  };

  const handleSelectAllPage = (selected: boolean) => {
    const pageIds = paginatedUsers.map((u) => u.id);
    if (!selected) setSelectedToRemove((prev) => prev.filter((id) => !pageIds.includes(id)));
    else setSelectedToRemove((prev) => [...new Set([...prev, ...pageIds])]);
  };

  const handleAddUsers = async () => {
    if (!role || !selectedUserToAdd) return;
    setAddingUsers(true);
    try {
      const res = await fetch(`/api/roles/${role.id}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ users: [{ domainId: selectedUserToAdd }] }),
      });
      if (!res.ok) throw new Error("Failed to add users");
      setSnackbar({ open: true, message: "User added successfully", severity: "success" });
      setSelectedUserToAdd(null);
      await fetchUsers();
    } catch {
      setSnackbar({ open: true, message: "Failed to add users", severity: "error" });
    } finally {
      setAddingUsers(false);
    }
  };

  const handleRemoveUsers = async () => {
    if (!role || selectedToRemove.length === 0) return;
    setRemovingUsers(true);
    try {
      const res = await fetch(`/api/roles/${role.id}/users`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds: selectedToRemove }),
      });
      if (!res.ok) throw new Error("Failed to remove users");
      setSnackbar({ open: true, message: `${selectedToRemove.length} user(s) removed`, severity: "success" });
      setSelectedToRemove([]);
      await fetchUsers();
    } catch {
      setSnackbar({ open: true, message: "Failed to remove users", severity: "error" });
    } finally {
      setRemovingUsers(false);
    }
  };

  if (!role) return null;
  const status = getRoleStatus(role.effectiveDate, role.endDate);

  return (
    <IqorDialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      data-testid="manage-users-modal__dialog"
      PaperProps={{ sx: iqorModalPaperSx }}
    >
      <IqorModalHeader
        title={<span className="font-style-16">Manage Users</span>}
        onClose={onClose}
        sx={{ mb: "var(--spacing-16)" }}
      />
      <IqorModalBody>
      <Box
        data-testid="manage-users-modal__content"
        sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-20)", p: "var(--spacing-24)" }}
      >
        {/* Add Users section */}
        <Box
          data-testid="manage-users-modal__add-section"
          sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-12)" }}
        >
          <Autocomplete
            data-testid="manage-users-modal__add-autocomplete"
            options={availableToAdd}
            value={selectedUserToAdd}
            onChange={(_, val) => setSelectedUserToAdd(val)}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="Search Users"
                slotProps={{ input: { ...params.InputProps, className: "font-style-9" } }}
              />
            )}
            slotProps={formAutocompleteSlotProps}
            sx={{ flex: 1, ...formAutocompleteSx }}
            noOptionsText="No users available"
          />
          <IqorPrimaryButton
            data-testid="manage-users-modal__add-btn"
            onClick={handleAddUsers}
            disabled={!selectedUserToAdd || addingUsers}
            startIcon={<MaskIcon url={NewTeamBorderFilledUrl} size="var(--spacing-16)" />}
          >
            {addingUsers ? "Adding…" : "Add User"}
          </IqorPrimaryButton>
        </Box>

        <Divider />

        {/* Assigned Users section */}
        <Box
          data-testid="manage-users-modal__assigned-section"
          sx={{ display: "flex", flexDirection: "column", gap: "var(--spacing-12)" }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-12)" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)", flexShrink: 0 }}>
              <Typography className="font-style-12" sx={{ color: "var(--text-primary-main)" }}>
                Assigned Users
              </Typography>
              <Typography className="font-style-9" sx={{ color: "var(--text-primary-soft)" }}>
                {users.length}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-12)", marginLeft: "auto" }}>
              <TextField
                data-testid="manage-users-modal__user-search"
                placeholder="Search assigned users"
                size="small"
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setPage(0);
                }}
                slotProps={{
                  input: {
                    className: "font-style-9",
                    startAdornment: (
                      <InputAdornment position="start">
                        <MaskIcon url={SearchBorderFilledUrl} color="var(--icon-neutral-main)" size="var(--spacing-20)" />
                      </InputAdornment>
                    ),
                    endAdornment: userSearch ? (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          data-testid="manage-users-modal__clear-user-search"
                          onClick={() => setUserSearch("")}
                          sx={{ p: "var(--spacing-2)" }}
                        >
                          <MaskIcon url={CloseBorderFilledUrl} color="var(--icon-neutral-main)" size="var(--spacing-16)" />
                        </IconButton>
                      </InputAdornment>
                    ) : null,
                  },
                }}
                sx={{ ...searchFieldSx, maxWidth: "var(--spacing-288)" }}
              />
              <IqorDangerButton
                data-testid="manage-users-modal__remove-btn"
                onClick={handleRemoveUsers}
                disabled={selectedToRemove.length === 0 || removingUsers}
                startIcon={<MaskIcon url={DeleteTeamBorderFilledUrl} size="var(--spacing-16)" />}
              >
                {removingUsers
                  ? "Removing…"
                  : `Remove Users${selectedToRemove.length > 0 ? ` (${selectedToRemove.length})` : ""}`}
              </IqorDangerButton>
            </Box>
          </Box>

          {loading ? (
            <Box
              sx={{ display: "flex", justifyContent: "center", py: "var(--spacing-24)" }}
              data-testid="manage-users-modal__loading"
            >
              <CircularProgress size={24} sx={{ color: "var(--icon-primary-main)" }} />
            </Box>
          ) : (
            <>
              <DataTable
                testId="manage-users-modal__user-table"
                columns={[
                  {
                    id: "domainId",
                    label: "Domain ID",
                    render: (u) => (
                      <Typography className="font-style-9" sx={{ color: "var(--text-primary-main)" }}>
                        {u.domainId}
                      </Typography>
                    ),
                  },
                  {
                    id: "jobTitle",
                    label: "Job Title",
                    render: (u) => (
                      <Typography className="font-style-9" sx={{ color: "var(--text-neutral-main)" }}>
                        {u.jobTitle || "—"}
                      </Typography>
                    ),
                  },
                  {
                    id: "workLocation",
                    label: "Work Location",
                    render: (u) => (
                      <Typography className="font-style-9" sx={{ color: "var(--text-neutral-main)" }}>
                        {u.workLocation || "—"}
                      </Typography>
                    ),
                  },
                ]}
                data={paginatedUsers}
                selectable
                selectedRows={selectedToRemove}
                onSelectRow={handleToggleToRemove}
                onSelectAll={handleSelectAllPage}
                getRowId={(u) => u.id}
                getRowTestId={(_, idx) => `manage-users-modal__user-row-${idx}`}
                wrapCells
                emptyMessage={users.length === 0 ? "No users assigned to this role" : "No users match your search"}
                containerSx={{
                  overflowX: "hidden",
                  ...(filteredUsers.length > 0 ? {
                    borderBottomLeftRadius: 0,
                    borderBottomRightRadius: 0,
                  } : {}),
                }}
              />
              {filteredUsers.length > 0 && (
                <TablePagination
                  data-testid="manage-users-modal__pagination"
                  component="div"
                  count={filteredUsers.length}
                  page={page}
                  rowsPerPage={rowsPerPage}
                  rowsPerPageOptions={[5, 10, 25]}
                  onPageChange={(_, p) => setPage(p)}
                  onRowsPerPageChange={(e) => {
                    setRowsPerPage(Number(e.target.value));
                    setPage(0);
                  }}
                  slotProps={{
                    toolbar: { className: "font-style-9" },
                    selectLabel: { className: "font-style-9" },
                    displayedRows: { className: "font-style-9" },
                    select: { className: "font-style-9" },
                    menuItem: { className: "font-style-9" },
                  }}
                  sx={{
                    flexShrink: 0,
                    backgroundColor: "var(--background-paper-main)",
                    border: "var(--stroke-1) solid var(--border-primary-subtle)",
                    borderTop: "none",
                    borderBottomLeftRadius: "var(--border-radius-12)",
                    borderBottomRightRadius: "var(--border-radius-12)",
                    "& .MuiTablePagination-toolbar": { minHeight: "var(--spacing-44)" },
                    "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiTablePagination-select, & .MuiTablePagination-actions, & .MuiInputBase-root, & .MuiTablePagination-menuItem": {
                      color: "var(--text-neutral-main)",
                    },
                  }}
                />
              )}
            </>
          )}
        </Box>
      </Box>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3500}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        sx={{ zIndex: 1500 }}
      >
        <Alert
          severity={snackbar.severity}
          data-testid="manage-users-modal__snackbar"
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
      </IqorModalBody>
    </IqorDialog>
  );
}

type SortKey = "name" | "effectiveDate" | "endDate" | "createdBy" | "status";

export default function RoleManagement() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: "success" | "error" }>({
    open: false,
    message: "",
    severity: "success",
  });
  const [manageRole, setManageRole] = useState<Role | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const fetchRoles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/roles");
      if (!res.ok) throw new Error("Failed to fetch roles");
      setRoles(await res.json());
    } catch {
      setSnackbar({ open: true, message: "Failed to load roles", severity: "error" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  const handleSort = (key: string, order: SortOrder) => {
    setSortKey(key as SortKey);
    setSortOrder(order);
    setPage(0);
  };

  const filtered = useMemo(() => {
    let list = roles;
    if (search)
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(search.toLowerCase()) ||
          r.createdBy.toLowerCase().includes(search.toLowerCase()),
      );
    return list.slice().sort((a, b) => {
      let va: string, vb: string;
      if (sortKey === "status") {
        va = getRoleStatus(a.effectiveDate, a.endDate);
        vb = getRoleStatus(b.effectiveDate, b.endDate);
      } else if (sortKey === "endDate") {
        va = a.endDate ?? "";
        vb = b.endDate ?? "";
      } else {
        va = (a[sortKey] as string) ?? "";
        vb = (b[sortKey] as string) ?? "";
      }
      return sortOrder === "asc" ? va.localeCompare(vb) : vb.localeCompare(va);
    });
  }, [roles, search, sortKey, sortOrder]);

  const paginated = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  const hasFilters = !!search;

  const clearFilters = () => {
    setSearch("");
    setPage(0);
  };

  const columns: DataTableColumn<Role>[] = [
    {
      id: "name",
      label: "Role Name",
      sortable: true,
      render: (r) => (
        <Typography
          className="font-style-9"
          data-testid={`role-management__role-name-${r.id}`}
          sx={{ color: "var(--text-primary-main)", fontWeight: 600 }}
        >
          {r.name}
        </Typography>
      ),
    },
    {
      id: "effectiveDate",
      label: "Effective Date",
      sortable: true,
      render: (r) => (
        <Typography
          className="font-style-9"
          data-testid={`role-management__effective-date-${r.id}`}
          sx={{ color: "var(--text-neutral-main)" }}
        >
          {fmtDate(r.effectiveDate)}
        </Typography>
      ),
    },
    {
      id: "endDate",
      label: "End Date",
      sortable: true,
      render: (r) => (
        <Typography
          className="font-style-9"
          data-testid={`role-management__end-date-${r.id}`}
          sx={{ color: r.endDate ? "var(--text-neutral-main)" : "var(--text-disabled)" }}
        >
          {fmtDate(r.endDate)}
        </Typography>
      ),
    },
    {
      id: "createdBy",
      label: "Created By",
      sortable: true,
      render: (r) => (
        <Typography
          className="font-style-9"
          data-testid={`role-management__created-by-${r.id}`}
          sx={{ color: "var(--text-neutral-main)" }}
        >
          {r.createdBy}
        </Typography>
      ),
    },
    {
      id: "actions",
      label: "Actions",
      sortable: false,
      render: (r) => (
        <Tooltip title="Manage Users" arrow placement="top">
          <IconButton
            size="small"
            data-testid={`role-management__manage-users-btn-${r.id}`}
            onClick={(e) => {
              e.stopPropagation();
              setManageRole(r);
              setModalOpen(true);
            }}
            sx={{
              width: "var(--spacing-32)",
              height: "var(--spacing-32)",
              borderRadius: "var(--border-radius-8)",
              "&:hover": { backgroundColor: "var(--action-primary-hovered)" },
            }}
          >
            <MaskIcon url={UserSecurityBorderFilledUrl} size="var(--spacing-18)" color="var(--icon-primary-main)" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  return (
    <Box
      data-testid="role-management__root"
      sx={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        minHeight: 0,
        gap: "var(--spacing-16)",
        overflow: "hidden",
      }}
    >
      {/* Row 1: Header */}
      <Box
        data-testid="role-management__header"
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--spacing-12)",
          flexWrap: "wrap",
        }}
      >
        {/* Left: title + count + clear filters */}
        <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)", flexWrap: "wrap" }}>
          <Typography
            className="font-style-16"
            data-testid="role-management__title"
            sx={{ color: "var(--text-primary-main)", lineHeight: 1.167 }}
          >
            Role Management
          </Typography>
          <Typography
            className="font-style-9"
            data-testid="role-management__count"
            sx={{ color: "var(--text-primary-soft)" }}
          >
            {filtered.length} {filtered.length === 1 ? "Record" : "Records"}
          </Typography>
          {hasFilters && (
            <IqorSecondaryButton
              className="font-style-9"
              size="small"
              endIcon={<CloseIcon />}
              onClick={clearFilters}
              data-testid="role-management__clear-filters-btn"
              sx={{
                whiteSpace: "nowrap",
                backgroundColor: "var(--background-secondary-soft)",
                color: "var(--text-secondary-hard)",
                "& .MuiButton-endIcon": { color: "var(--text-secondary-hard)" },
                "&:hover": {
                  backgroundColor: "var(--action-secondary-hovered)",
                  color: "var(--text-secondary-hard)",
                },
              }}
            >
              Clear Filters
            </IqorSecondaryButton>
          )}
        </Box>

        {/* Right: Export */}
        <Box sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-12)" }}>
          <IqorPrimaryButton
            data-testid="role-management__export-btn"
            onClick={() => exportRolesCSV(filtered)}
            startIcon={<MaskIcon url={DownloadBorderFilledUrl} size="var(--spacing-20)" />}
            sx={outlineButtonSx}
          >
            Export
          </IqorPrimaryButton>
        </Box>
      </Box>

      {/* Row 2: Filters */}
      <Box
        data-testid="role-management__filters"
        sx={{ display: "flex", alignItems: "center", gap: "var(--spacing-12)", flexWrap: "wrap" }}
      >
        <TextField
          data-testid="role-management__search-input"
          placeholder="Search by role name"
          size="small"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          slotProps={{
            input: {
              className: "font-style-9",
              startAdornment: (
                <InputAdornment position="start">
                  <MaskIcon url={SearchBorderFilledUrl} color="var(--icon-neutral-main)" size="var(--spacing-20)" />
                </InputAdornment>
              ),
              endAdornment: search ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    data-testid="role-management__clear-search"
                    onClick={() => {
                      setSearch("");
                      setPage(0);
                    }}
                    sx={{ p: "var(--spacing-2)" }}
                  >
                    <MaskIcon url={CloseBorderFilledUrl} color="var(--icon-neutral-main)" size="var(--spacing-16)" />
                  </IconButton>
                </InputAdornment>
              ) : null,
            },
          }}
          sx={{ width: "var(--spacing-320)", ...searchFieldSx }}
        />

      </Box>

      {/* Table + Pagination */}
      <Box sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, overflow: "hidden" }}>
        {loading ? (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              py: "var(--spacing-64)",
              border: "var(--stroke-1) solid var(--border-primary-subtle)",
              borderRadius: "var(--border-radius-12)",
              backgroundColor: "var(--background-paper-main)",
            }}
            data-testid="role-management__loading"
          >
            <CircularProgress sx={{ color: "var(--icon-primary-main)" }} />
          </Box>
        ) : filtered.length === 0 ? (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              py: "var(--spacing-64)",
              gap: "var(--spacing-8)",
              border: "var(--stroke-1) solid var(--border-primary-subtle)",
              borderRadius: "var(--border-radius-12)",
              backgroundColor: "var(--background-paper-main)",
            }}
            data-testid="role-management__empty"
          >
            <Typography className="font-style-12" sx={{ color: "var(--text-neutral-main)" }}>
              No roles found
            </Typography>
            {hasFilters && (
              <Typography className="font-style-9" sx={{ color: "var(--text-disabled)" }}>
                Try adjusting your filters
              </Typography>
            )}
          </Box>
        ) : (
          <>
            <DataTable
              testId="role-management__table"
              columns={columns}
              data={paginated}
              sortable
              sortBy={sortKey}
              sortOrder={sortOrder}
              onSort={handleSort}
              getRowId={(r) => r.id}
              stickyHeader
              containerSx={{
                flex: 1,
                minHeight: 0,
                overflowY: "auto",
                overflowX: "hidden",
                borderBottomLeftRadius: 0,
                borderBottomRightRadius: 0,
              }}
            />

            <TablePagination
              data-testid="role-management__pagination"
              component="div"
              count={filtered.length}
              page={page}
              rowsPerPage={rowsPerPage}
              rowsPerPageOptions={[5, 10, 25, 50]}
              onPageChange={(_, p) => setPage(p)}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setPage(0);
              }}
              slotProps={{
                toolbar: { className: "font-style-9" },
                selectLabel: { className: "font-style-9" },
                displayedRows: { className: "font-style-9" },
                select: { className: "font-style-9" },
                menuItem: { className: "font-style-9" },
              }}
              sx={{
                flexShrink: 0,
                backgroundColor: "var(--background-paper-main)",
                border: "var(--stroke-1) solid var(--border-primary-subtle)",
                borderTop: "none",
                borderBottomLeftRadius: "var(--border-radius-12)",
                borderBottomRightRadius: "var(--border-radius-12)",
                "& .MuiTablePagination-toolbar": { minHeight: "var(--spacing-44)" },
                "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows, & .MuiTablePagination-select, & .MuiTablePagination-actions, & .MuiInputBase-root, & .MuiTablePagination-menuItem": {
                  color: "var(--text-neutral-main)",
                },
              }}
            />
          </>
        )}
      </Box>

      <ManageUsersModal
        role={manageRole}
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          fetchRoles();
        }}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3500}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert
          severity={snackbar.severity}
          data-testid="role-management__snackbar"
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
