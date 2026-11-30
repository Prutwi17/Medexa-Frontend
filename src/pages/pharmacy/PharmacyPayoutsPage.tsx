import { useCallback, useEffect, useState } from 'react';
import { Banknote, Clock, RefreshCw, Wallet } from 'lucide-react';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  PageLoader,
  Select,
  Table,
  type BadgeVariant,
  type TableColumn,
} from '@/components/ui';
import {
  listMyPayouts,
  type PharmacyPayoutRecord,
  type PharmacyPayoutStatus,
} from '@/features/storefront/pharmacyPayoutApi';
import { normalizeApiError } from '@/lib/errorHandler';

function payoutStatusVariant(status: PharmacyPayoutStatus): BadgeVariant {
  switch (status) {
    case 'PAID':
      return 'success';
    case 'APPROVED':
      return 'info';
    case 'REJECTED':
      return 'danger';
    case 'PENDING':
    default:
      return 'warning';
  }
}

export function PharmacyPayoutsPage() {
  const [payouts, setPayouts] = useState<PharmacyPayoutRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPayouts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listMyPayouts({
        status: (statusFilter || undefined) as PharmacyPayoutStatus | undefined,
        size: 50,
      });
      setPayouts(res.items);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadPayouts();
  }, [loadPayouts]);

  const totalPaid = payouts
    .filter((p) => p.status === 'PAID')
    .reduce((sum, p) => sum + p.netPayable, 0);

  const pendingSettlement = payouts
    .filter((p) => p.status === 'PENDING' || p.status === 'APPROVED')
    .reduce((sum, p) => sum + p.netPayable, 0);

  const totalCommission = payouts.reduce((sum, p) => sum + p.platformCommission, 0);

  const columns: TableColumn<PharmacyPayoutRecord>[] = [
    {
      key: 'payoutReference',
      header: 'Reference',
      isRowHeader: true,
      render: (p) => (
        <div>
          <span className="font-mono text-xs font-bold text-ink-primary">{p.payoutReference}</span>
          {p.paymentReference && (
            <p className="font-mono text-[11px] text-ink-muted">UTR: {p.paymentReference}</p>
          )}
        </div>
      ),
    },
    {
      key: 'period',
      header: 'Period',
      render: (p) => (
        <span className="whitespace-nowrap text-xs">
          {p.periodStart} to {p.periodEnd}
        </span>
      ),
    },
    {
      key: 'totalSales',
      header: 'Total Sales',
      align: 'right',
      render: (p) => <span className="tabular-nums">₹{p.totalSales.toFixed(2)}</span>,
    },
    {
      key: 'platformCommission',
      header: 'Commission',
      align: 'right',
      render: (p) => <span className="tabular-nums">₹{p.platformCommission.toFixed(2)}</span>,
    },
    {
      key: 'netPayable',
      header: 'Net Payable',
      align: 'right',
      render: (p) => (
        <span className="font-semibold tabular-nums text-ink-primary">
          ₹{p.netPayable.toFixed(2)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <Badge variant={payoutStatusVariant(p.status)}>{p.status}</Badge>,
    },
    {
      key: 'paidAt',
      header: 'Paid At',
      render: (p) => (
        <span className="whitespace-nowrap text-xs text-ink-secondary">
          {p.paidAt ? new Date(p.paidAt).toLocaleString() : '—'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Settlement &amp; Payout Ledger</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Review periodic gross order sales, platform commissions deducted, and net pharmacy settlements.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => void loadPayouts()}
        >
          Refresh Ledger
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Total Disbursed
            </span>
            <Wallet className="h-4 w-4 text-brand-700" aria-hidden="true" />
          </div>
          <CardTitle className="mt-2 text-2xl tabular-nums">₹{totalPaid.toFixed(2)}</CardTitle>
          <CardDescription className="mt-1 text-xs">Settled to pharmacy bank account</CardDescription>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Pending Settlement
            </span>
            <Clock className="h-4 w-4 text-[#b54708]" aria-hidden="true" />
          </div>
          <CardTitle className="mt-2 text-2xl tabular-nums">
            ₹{pendingSettlement.toFixed(2)}
          </CardTitle>
          <CardDescription className="mt-1 text-xs">Awaiting approval or disbursement</CardDescription>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Platform Commission
            </span>
            <Banknote className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          </div>
          <CardTitle className="mt-2 text-2xl tabular-nums">
            ₹{totalCommission.toFixed(2)}
          </CardTitle>
          <CardDescription className="mt-1 text-xs">Across listed payout statements</CardDescription>
        </Card>
      </div>

      <Card className="max-w-xs">
        <Select
          label="Filter by Status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: '', label: 'All Payout Statements' },
            { value: 'PENDING', label: 'Pending' },
            { value: 'APPROVED', label: 'Approved' },
            { value: 'PAID', label: 'Paid' },
            { value: 'REJECTED', label: 'Rejected' },
          ]}
        />
      </Card>

      {loading ? (
        <PageLoader message="Loading your payout ledger..." />
      ) : error ? (
        <AlertBanner
          variant="error"
          title="Unable to load payout statements"
          description={error}
          action={
            <Button size="sm" variant="outline" onClick={() => void loadPayouts()}>
              Retry
            </Button>
          }
        />
      ) : (
        <Table
          caption="Pharmacy payouts statement table"
          columns={columns}
          data={payouts}
          rowKey={(p) => p.id}
          emptyMessage="No pharmacy payout settlements have been generated yet."
        />
      )}
    </div>
  );
}
