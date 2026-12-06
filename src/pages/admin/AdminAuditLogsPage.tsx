import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Filter, RefreshCw, RotateCcw } from 'lucide-react';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  Input,
  PageLoader,
  Select,
  Table,
  type TableColumn,
} from '@/components/ui';
import { listAuditLogs, type AuditLogEntry } from '@/features/admin/adminAuditApi';
import { normalizeApiError } from '@/lib/errorHandler';
import type { PageMeta } from '@/types/api';

function formatAuditDetails(entry: AuditLogEntry): string {
  if (entry.details) return entry.details;
  if (!entry.metadataJson) return entry.correlationId ? `Ref: ${entry.correlationId}` : '—';
  if (typeof entry.metadataJson === 'string') return entry.metadataJson;
  const pairs = Object.entries(entry.metadataJson).map(([k, v]) => `${k}: ${String(v ?? 'null')}`);
  return pairs.length > 0 ? pairs.join(' • ') : '—';
}

export function AdminAuditLogsPage() {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [pagination, setPagination] = useState<PageMeta | undefined>(undefined);
  const [page, setPage] = useState(0);

  const [actionInput, setActionInput] = useState('');
  const [entityTypeInput, setEntityTypeInput] = useState('');
  const [fromDateInput, setFromDateInput] = useState('');
  const [toDateInput, setToDateInput] = useState('');

  const [appliedFilters, setAppliedFilters] = useState<{
    action?: string;
    entityType?: string;
    from?: string;
    to?: string;
  }>({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAuditLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAuditLogs({
        ...appliedFilters,
        page,
        size: 20,
      });
      setEntries(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, page]);

  useEffect(() => {
    void loadAuditLogs();
  }, [loadAuditLogs]);

  const handleApplyFilters = (e: FormEvent) => {
    e.preventDefault();
    setPage(0);
    setAppliedFilters({
      action: actionInput.trim() || undefined,
      entityType: entityTypeInput || undefined,
      from: fromDateInput || undefined,
      to: toDateInput || undefined,
    });
  };

  const handleResetFilters = () => {
    setActionInput('');
    setEntityTypeInput('');
    setFromDateInput('');
    setToDateInput('');
    setPage(0);
    setAppliedFilters({});
  };

  const columns: TableColumn<AuditLogEntry>[] = [
    {
      key: 'createdAt',
      header: 'Timestamp',
      isRowHeader: true,
      render: (entry) => (
        <span className="whitespace-nowrap text-xs font-medium text-ink-primary">
          {new Date(entry.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (entry) => (
        <div>
          <p className="text-xs font-semibold text-ink-primary">
            {entry.actorName ||
              entry.actorEmail ||
              (entry.actorUserId != null ? `User #${entry.actorUserId}` : 'System')}
          </p>
          {entry.actorEmail && entry.actorName && (
            <p className="text-[11px] text-ink-muted">{entry.actorEmail}</p>
          )}
        </div>
      ),
    },
    {
      key: 'actorRole',
      header: 'Role',
      render: (entry) => (
        <Badge variant="neutral">{entry.actorRole || 'SYSTEM'}</Badge>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (entry) => (
        <span className="font-mono text-xs font-semibold text-brand-900">{entry.action}</span>
      ),
    },
    {
      key: 'entity',
      header: 'Entity',
      render: (entry) => (
        <span className="font-mono text-xs text-ink-secondary">
          {entry.entityType}
          {entry.entityId ? ` #${entry.entityId}` : ''}
        </span>
      ),
    },
    {
      key: 'details',
      header: 'Details',
      render: (entry) => (
        <div className="max-w-md space-y-0.5">
          <p className="text-xs text-ink-secondary break-words">{formatAuditDetails(entry)}</p>
          {entry.correlationId && (
            <p className="font-mono text-[11px] text-ink-muted">
              Correlation: {entry.correlationId}
            </p>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Audit Logs</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Review system, coupon, payout, salary, and moderation activity records.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => void loadAuditLogs()}
        >
          Refresh
        </Button>
      </div>

      <Card>
        <form onSubmit={handleApplyFilters} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 items-end">
          <Input
            label="Action Type"
            value={actionInput}
            onChange={(e) => setActionInput(e.target.value)}
            placeholder="e.g. PAYOUT_APPROVED"
          />
          <Select
            label="Entity Type"
            value={entityTypeInput}
            onChange={(e) => setEntityTypeInput(e.target.value)}
            options={[
              { value: '', label: 'All Entities' },
              { value: 'ORDER', label: 'Order' },
              { value: 'PHARMACY', label: 'Pharmacy' },
              { value: 'MEDICINE', label: 'Medicine' },
              { value: 'PRESCRIPTION', label: 'Prescription' },
              { value: 'PAYMENT', label: 'Payment' },
              { value: 'REFUND', label: 'Refund' },
              { value: 'PAYOUT', label: 'Payout' },
              { value: 'COUPON', label: 'Coupon' },
              { value: 'REVIEW', label: 'Review' },
              { value: 'DELIVERY', label: 'Delivery' },
              { value: 'RIDER_SALARY', label: 'Rider Salary' },
              { value: 'USER', label: 'User' },
            ]}
          />
          <Input
            label="From Date"
            type="date"
            value={fromDateInput}
            onChange={(e) => setFromDateInput(e.target.value)}
          />
          <Input
            label="To Date"
            type="date"
            value={toDateInput}
            onChange={(e) => setToDateInput(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" leftIcon={<Filter className="h-4 w-4" />}>
              Apply
            </Button>
            <Button
              type="button"
              variant="outline"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={handleResetFilters}
            >
              Reset
            </Button>
          </div>
        </form>
      </Card>

      {loading ? (
        <PageLoader message="Loading immutable audit logs..." />
      ) : error ? (
        <AlertBanner
          variant="error"
          title="Unable to fetch audit logs"
          description={error}
          action={
            <Button size="sm" variant="outline" onClick={() => void loadAuditLogs()}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <Table
            caption="Platform audit log entries"
            columns={columns}
            data={entries}
            rowKey={(entry) => entry.id}
            emptyMessage="No audit log entries match the selected filters."
          />

          {pagination && (pagination.totalPages > 1 || pagination.totalElements > 0) && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs text-ink-secondary">
                Page {pagination.page + 1} of {Math.max(1, pagination.totalPages)} •{' '}
                {pagination.totalElements.toLocaleString()} total entries
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasPrevious}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  leftIcon={<ChevronLeft className="h-4 w-4" />}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasNext}
                  onClick={() => setPage((p) => p + 1)}
                  rightIcon={<ChevronRight className="h-4 w-4" />}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
