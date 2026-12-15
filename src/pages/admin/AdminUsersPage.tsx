import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  Input,
  Modal,
  PageLoader,
  Select,
  Table,
  Tabs,
  Textarea,
  type TableColumn,
} from '@/components/ui';
import { useNotifications } from '@/components/ui/NotificationContext';
import {
  listAdminUsers,
  updateAdminUser,
  updateAdminUserStatus,
  type AdminUserRecord,
  type AdminUserUpdatePayload,
} from '@/features/admin/adminUserApi';
import { useAuth } from '@/features/auth/AuthContext';
import { useDebounce } from '@/hooks/useDebounce';
import { normalizeApiError } from '@/lib/errorHandler';
import type { AccountStatus, UserRole } from '@/types/auth';

type UserStatusTab = 'ALL' | AccountStatus;
type UserRoleFilter = 'ALL' | UserRole;

function statusBadgeVariant(status: AccountStatus) {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'SUSPENDED':
    case 'REJECTED':
      return 'danger';
    case 'PENDING_APPROVAL':
      return 'warning';
    default:
      return 'neutral';
  }
}

function roleBadgeVariant(role: UserRole) {
  switch (role) {
    case 'ADMIN':
      return 'brand';
    case 'PHARMACY':
      return 'info';
    case 'RIDER':
      return 'warning';
    default:
      return 'neutral';
  }
}

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const { notify } = useNotifications();
  const { user: currentUser } = useAuth();

  const [tab, setTab] = useState<UserStatusTab>('ALL');
  const [roleFilter, setRoleFilter] = useState<UserRoleFilter>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(0);
  const debouncedSearch = useDebounce(searchInput, 250);

  const [editingUser, setEditingUser] = useState<AdminUserRecord | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmailVerified, setEditEmailVerified] = useState(true);
  const [editReason, setEditReason] = useState('');

  const [statusTarget, setStatusTarget] = useState<{
    user: AdminUserRecord;
    suspended: boolean;
  } | null>(null);
  const [statusReason, setStatusReason] = useState('');

  const usersQuery = useQuery({
    queryKey: ['admin', 'users', tab, roleFilter, debouncedSearch, page],
    queryFn: () =>
      listAdminUsers({
        role: roleFilter === 'ALL' ? undefined : roleFilter,
        status: tab === 'ALL' ? undefined : tab,
        q: debouncedSearch.trim() || undefined,
        page,
        size: 20,
      }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ userId, payload }: { userId: number; payload: AdminUserUpdatePayload }) =>
      updateAdminUser(userId, payload),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      setEditingUser(null);
      notify({
        variant: 'success',
        title: 'User updated',
        message: `Saved details for ${updated.fullName} (${updated.email}).`,
      });
    },
    onError: (err) =>
      notify({
        variant: 'error',
        title: 'Update failed',
        message: normalizeApiError(err).message,
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      userId,
      suspended,
      reason,
    }: {
      userId: number;
      suspended: boolean;
      reason?: string;
    }) => updateAdminUserStatus(userId, { suspended, reason }),
    onSuccess: (updated, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'pharmacies'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'riders'] });
      setStatusTarget(null);
      setStatusReason('');
      notify({
        variant: vars.suspended ? 'warning' : 'success',
        title: vars.suspended ? 'User suspended' : 'User activated',
        message: `${updated.fullName} is now ${updated.accountStatus.toLowerCase()}.`,
      });
    },
    onError: (err) =>
      notify({
        variant: 'error',
        title: 'Status update failed',
        message: normalizeApiError(err).message,
      }),
  });

  const openEditModal = (u: AdminUserRecord) => {
    setEditingUser(u);
    setEditFullName(u.fullName);
    setEditEmail(u.email);
    setEditPhone(u.phoneNumber ?? '');
    setEditEmailVerified(u.emailVerified);
    setEditReason('');
  };

  const handleEditSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    updateMutation.mutate({
      userId: editingUser.id,
      payload: {
        fullName: editFullName.trim(),
        email: editEmail.trim(),
        phoneNumber: editPhone.trim() || undefined,
        emailVerified: editEmailVerified,
        reason: editReason.trim() || undefined,
      },
    });
  };

  const columns: TableColumn<AdminUserRecord>[] = [
    {
      key: 'user',
      header: 'User',
      isRowHeader: true,
      render: (u) => (
        <div className="min-w-0">
          <p className="font-semibold text-ink-primary">{u.fullName}</p>
          <p className="text-xs font-normal text-ink-secondary break-all">{u.email}</p>
          {u.phoneNumber && <p className="text-xs font-normal text-ink-muted">{u.phoneNumber}</p>}
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => <Badge variant={roleBadgeVariant(u.role)}>{u.role}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => (
        <div className="space-y-1">
          <Badge variant={statusBadgeVariant(u.accountStatus)}>{u.accountStatus.replace('_', ' ')}</Badge>
          <p className="text-[11px] text-ink-muted">
            {u.authProvider} • {u.emailVerified ? 'Verified' : 'Unverified'}
          </p>
        </div>
      ),
    },
    {
      key: 'lastLogin',
      header: 'Last Login',
      render: (u) => (
        <span className="text-xs text-ink-secondary">
          {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (u) => {
        const isSelf = currentUser?.id === u.id;
        const isAdmin = u.role === 'ADMIN';
        return (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => openEditModal(u)}
            >
              Edit
            </Button>
            {u.accountStatus === 'ACTIVE' ? (
              <Button
                size="sm"
                variant="outline"
                disabled={isSelf || isAdmin}
                title={isSelf || isAdmin ? 'Administrator accounts cannot be suspended' : undefined}
                leftIcon={<ShieldAlert className="h-3.5 w-3.5 text-[#b42318]" />}
                onClick={() => {
                  setStatusReason('');
                  setStatusTarget({ user: u, suspended: true });
                }}
              >
                Suspend
              </Button>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                disabled={isSelf}
                leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
                onClick={() => {
                  setStatusReason('');
                  setStatusTarget({ user: u, suspended: false });
                }}
              >
                Activate
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  const items = usersQuery.data?.items ?? [];
  const pagination = usersQuery.data?.pagination;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-primary">User Directory &amp; Access</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Search platform accounts, update user profile details, or suspend and reactivate access.
        </p>
      </div>

      <Card>
        <div className="grid gap-4 sm:grid-cols-12 items-end">
          <div className="sm:col-span-8">
            <Input
              label="Search users"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(0);
              }}
              placeholder="Name, email address, or phone number"
              leftAddon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="sm:col-span-4">
            <Select
              label="Role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as UserRoleFilter);
                setPage(0);
              }}
              options={[
                { value: 'ALL', label: 'All Roles' },
                { value: 'CUSTOMER', label: 'Customers' },
                { value: 'PHARMACY', label: 'Pharmacies' },
                { value: 'RIDER', label: 'Riders' },
                { value: 'ADMIN', label: 'Admins' },
              ]}
            />
          </div>
        </div>
      </Card>

      <Tabs<UserStatusTab>
        label="User account status filter"
        value={tab}
        onChange={(next) => {
          setTab(next);
          setPage(0);
        }}
        options={[
          { value: 'ALL', label: 'All Users' },
          { value: 'ACTIVE', label: 'Active' },
          { value: 'SUSPENDED', label: 'Suspended' },
          { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
          { value: 'REJECTED', label: 'Rejected' },
        ]}
      />

      {usersQuery.isLoading ? (
        <PageLoader message="Loading user accounts..." />
      ) : usersQuery.isError ? (
        <AlertBanner
          variant="error"
          title="Unable to load users"
          description={normalizeApiError(usersQuery.error).message}
        />
      ) : (
        <>
          <Table
            caption="Registered platform user accounts"
            columns={columns}
            data={items}
            rowKey={(u) => u.id}
            emptyMessage="No user accounts match the current search or filter."
          />

          {pagination && pagination.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <p className="text-xs text-ink-secondary">
                Page {pagination.page + 1} of {pagination.totalPages} ({pagination.totalElements} users)
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasPrevious}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasNext}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Edit User Details Modal */}
      <Modal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title={`Edit User — ${editingUser?.fullName ?? ''}`}
      >
        {editingUser && (
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <Input
              label="Full Name"
              required
              value={editFullName}
              onChange={(e) => setEditFullName(e.target.value)}
            />
            <Input
              label="Email Address"
              type="email"
              required
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
            />
            <Input
              label="Phone Number"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              placeholder="+91 98450..."
            />
            <label className="flex items-center gap-2.5 text-sm font-medium text-ink-primary cursor-pointer">
              <input
                type="checkbox"
                checked={editEmailVerified}
                onChange={(e) => setEditEmailVerified(e.target.checked)}
                className="h-4 w-4 accent-brand-700"
              />
              <span>Email verified</span>
            </label>
            <Textarea
              label="Audit Note (Optional)"
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              placeholder="Reason for updating user details"
              rows={2}
            />
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditingUser(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={updateMutation.isPending}>
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Suspend / Activate Confirmation Modal */}
      <Modal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title={
          statusTarget?.suspended
            ? `Suspend User — ${statusTarget.user.fullName}`
            : `Activate User — ${statusTarget?.user.fullName ?? ''}`
        }
      >
        {statusTarget && (
          <div className="space-y-4">
            <p className="text-sm text-ink-secondary">
              {statusTarget.suspended
                ? `Suspending ${statusTarget.user.email} immediately revokes active sessions and blocks sign-in.`
                : `Reactivating ${statusTarget.user.email} restores account access.`}
            </p>
            <Textarea
              label="Reason / Note (Optional)"
              value={statusReason}
              onChange={(e) => setStatusReason(e.target.value)}
              placeholder={
                statusTarget.suspended
                  ? 'e.g., Policy violation or duplicate test account'
                  : 'e.g., Verification completed'
              }
              rows={3}
            />
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setStatusTarget(null)}>
                Cancel
              </Button>
              <Button
                variant={statusTarget.suspended ? 'danger' : 'primary'}
                loading={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    userId: statusTarget.user.id,
                    suspended: statusTarget.suspended,
                    reason: statusReason.trim() || undefined,
                  })
                }
              >
                {statusTarget.suspended ? 'Confirm Suspend' : 'Confirm Activate'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
