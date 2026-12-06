import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, CreditCard, Plus, RefreshCw } from 'lucide-react';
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
  type BadgeVariant,
  type TableColumn,
} from '@/components/ui';
import { useNotifications } from '@/components/ui/NotificationContext';
import {
  approvePayout,
  generatePayout,
  listPayouts,
  markPayoutPaid,
  type PayoutRecord,
  type PayoutStatus,
} from '@/features/admin/adminPayoutApi';
import { catalogApi } from '@/features/catalog/catalogApi';
import { AdminRiderSalariesSection } from '@/pages/admin/AdminRiderSalariesSection';
import { normalizeApiError } from '@/lib/errorHandler';
import type { PharmacyProfile } from '@/types/catalog';

type PayoutTab = 'PHARMACIES' | 'RIDERS';

function payoutBadgeVariant(status: PayoutStatus): BadgeVariant {
  switch (status) {
    case 'APPROVED':
      return 'info';
    case 'PAID':
      return 'success';
    case 'REJECTED':
      return 'danger';
    case 'PENDING':
    default:
      return 'warning';
  }
}

export function AdminPayoutsPage() {
  const { notify } = useNotifications();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab: PayoutTab = searchParams.get('tab') === 'RIDERS' ? 'RIDERS' : 'PHARMACIES';
  const [tab, setTab] = useState<PayoutTab>(initialTab);

  const [payouts, setPayouts] = useState<PayoutRecord[]>([]);
  const [pharmacies, setPharmacies] = useState<PharmacyProfile[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [approveTarget, setApproveTarget] = useState<PayoutRecord | null>(null);
  const [approveNotes, setApproveNotes] = useState('');

  const [markPaidTarget, setMarkPaidTarget] = useState<PayoutRecord | null>(null);
  const [paymentReference, setPaymentReference] = useState('');
  const [markPaidNotes, setMarkPaidNotes] = useState('');

  const [generateOpen, setGenerateOpen] = useState(false);
  const [selectedPharmacyId, setSelectedPharmacyId] = useState('');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [generateNotes, setGenerateNotes] = useState('');

  const loadPayouts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listPayouts({
        status: (statusFilter || undefined) as PayoutStatus | undefined,
        size: 50,
      });
      setPayouts(res.items);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  const loadPharmacies = useCallback(async () => {
    try {
      const res = await catalogApi.listAdminPharmacies({ status: 'APPROVED', size: 100 });
      setPharmacies(res.items);
      if (res.items[0]) {
        setSelectedPharmacyId((prev) => prev || String(res.items[0].id));
      }
    } catch {
      // Optional selector preload; manual retry still works on open
    }
  }, []);

  useEffect(() => {
    void loadPayouts();
  }, [loadPayouts]);

  useEffect(() => {
    void loadPharmacies();
  }, [loadPharmacies]);

  const handleOpenGenerate = () => {
    if (pharmacies.length === 0) {
      void loadPharmacies();
    }
    setSelectedPharmacyId(pharmacies[0] ? String(pharmacies[0].id) : '');
    const today = new Date();
    const weekAgo = new Date(today);
    weekAgo.setDate(today.getDate() - 7);
    setPeriodStart(weekAgo.toISOString().slice(0, 10));
    setPeriodEnd(today.toISOString().slice(0, 10));
    setGenerateNotes('');
    setGenerateOpen(true);
  };

  const handleConfirmApprove = async (e: FormEvent) => {
    e.preventDefault();
    if (!approveTarget) return;
    setSubmitting(true);
    try {
      await approvePayout(approveTarget.id, approveNotes.trim() || undefined);
      notify({
        variant: 'success',
        title: 'Payout Approved',
        message: `${approveTarget.payoutReference} is now ready for disbursement.`,
      });
      setApproveTarget(null);
      setApproveNotes('');
      await loadPayouts();
    } catch (err) {
      notify({ variant: 'error', title: 'Approval Failed', message: normalizeApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmMarkPaid = async (e: FormEvent) => {
    e.preventDefault();
    if (!markPaidTarget || !paymentReference.trim()) return;
    setSubmitting(true);
    try {
      await markPayoutPaid(markPaidTarget.id, {
        paymentReference: paymentReference.trim(),
        notes: markPaidNotes.trim() || undefined,
      });
      notify({
        variant: 'success',
        title: 'Payout Marked as Paid',
        message: `Settlement reference ${paymentReference.trim()} recorded.`,
      });
      setMarkPaidTarget(null);
      setPaymentReference('');
      setMarkPaidNotes('');
      await loadPayouts();
    } catch (err) {
      notify({ variant: 'error', title: 'Update Failed', message: normalizeApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPharmacyId || !periodStart || !periodEnd) return;
    setSubmitting(true);
    try {
      const created = await generatePayout({
        pharmacyId: Number(selectedPharmacyId),
        periodStart,
        periodEnd,
        notes: generateNotes.trim() || undefined,
      });
      notify({
        variant: 'success',
        title: 'Payout Batch Generated',
        message: `${created.payoutReference} created for ${created.pharmacyName}.`,
      });
      setGenerateOpen(false);
      await loadPayouts();
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Payout Generation Failed',
        message: normalizeApiError(err).message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const columns: TableColumn<PayoutRecord>[] = [
    {
      key: 'payoutReference',
      header: 'Reference',
      isRowHeader: true,
      render: (p) => (
        <div>
          <span className="font-mono text-xs font-bold text-ink-primary">{p.payoutReference}</span>
          {p.paymentReference && (
            <p className="font-mono text-[11px] text-ink-muted">Ref: {p.paymentReference}</p>
          )}
        </div>
      ),
    },
    {
      key: 'pharmacyName',
      header: 'Pharmacy',
      render: (p) => p.pharmacyName,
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
      header: 'Sales',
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
      render: (p) => <Badge variant={payoutBadgeVariant(p.status)}>{p.status}</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div className="flex flex-wrap items-center gap-2">
          {p.status === 'PENDING' && (
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
              onClick={() => {
                setApproveTarget(p);
                setApproveNotes('');
              }}
            >
              Approve
            </Button>
          )}
          {p.status === 'APPROVED' && (
            <Button
              size="sm"
              variant="primary"
              leftIcon={<CreditCard className="h-3.5 w-3.5" />}
              onClick={() => {
                setMarkPaidTarget(p);
                setPaymentReference('');
                setMarkPaidNotes('');
              }}
            >
              Mark Paid
            </Button>
          )}
          {(p.status === 'PAID' || p.status === 'REJECTED') && (
            <span className="text-xs text-ink-muted">
              {p.paidAt ? `Paid ${new Date(p.paidAt).toLocaleDateString()}` : 'Closed'}
            </span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Payouts &amp; Rider Salaries</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Manage pharmacy order settlements and monthly rider salary payouts.
          </p>
        </div>
        {tab === 'PHARMACIES' && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void loadPayouts()}
            >
              Refresh
            </Button>
            <Button
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={handleOpenGenerate}
            >
              Generate Payout
            </Button>
          </div>
        )}
      </div>

      <Tabs<PayoutTab>
        label="Switch payout management view"
        value={tab}
        onChange={(next) => {
          setTab(next);
          setSearchParams(next === 'RIDERS' ? { tab: 'RIDERS' } : {});
        }}
        options={[
          { value: 'PHARMACIES', label: 'Pharmacy Payouts' },
          { value: 'RIDERS', label: 'Rider Salaries' },
        ]}
      />

      {tab === 'RIDERS' ? (
        <AdminRiderSalariesSection />
      ) : (
        <>
          <Card className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 items-end">
            <Select
              label="Filter by Payout Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'PENDING', label: 'Pending Approval' },
                { value: 'APPROVED', label: 'Approved (Ready to Pay)' },
                { value: 'PAID', label: 'Paid / Settled' },
                { value: 'REJECTED', label: 'Rejected' },
              ]}
            />
          </Card>

          {loading ? (
            <PageLoader message="Loading pharmacy payouts..." />
          ) : error ? (
            <AlertBanner
              variant="error"
              title="Unable to load payouts"
              description={error}
              action={
                <Button size="sm" variant="outline" onClick={() => void loadPayouts()}>
                  Retry
                </Button>
              }
            />
          ) : (
            <Table
              caption="Pharmacy payouts settlement ledger"
              columns={columns}
              data={payouts}
              rowKey={(p) => p.id}
              emptyMessage="No pharmacy payout batches found for the selected filter."
            />
          )}
        </>
      )}

      {/* Approve Confirm Modal */}
      <Modal
        open={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        title={
          approveTarget ? `Approve Payout ${approveTarget.payoutReference}` : 'Approve Payout'
        }
        description={
          approveTarget
            ? `Confirm net settlement of ₹${approveTarget.netPayable.toFixed(2)} to ${approveTarget.pharmacyName}.`
            : undefined
        }
      >
        {approveTarget && (
          <form onSubmit={handleConfirmApprove} className="space-y-4">
            <div className="rounded-[var(--medexa-radius-md)] border border-border-subtle bg-surface-soft p-3 text-sm space-y-1">
              <p>
                <strong>Period:</strong> {approveTarget.periodStart} to {approveTarget.periodEnd}
              </p>
              <p>
                <strong>Gross Sales:</strong> ₹{approveTarget.totalSales.toFixed(2)} •{' '}
                <strong>Commission:</strong> ₹{approveTarget.platformCommission.toFixed(2)}
              </p>
              <p className="font-semibold text-brand-900">
                Net Payable: ₹{approveTarget.netPayable.toFixed(2)}
              </p>
            </div>
            <Textarea
              label="Approval Notes (Optional)"
              value={approveNotes}
              onChange={(e) => setApproveNotes(e.target.value)}
              placeholder="Optional settlement verification note..."
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setApproveTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Confirm Approval
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Mark Paid Modal */}
      <Modal
        open={Boolean(markPaidTarget)}
        onClose={() => setMarkPaidTarget(null)}
        title={
          markPaidTarget ? `Mark Paid — ${markPaidTarget.payoutReference}` : 'Mark Payout Paid'
        }
        description={
          markPaidTarget
            ? `Record bank/UTR transfer reference for ₹${markPaidTarget.netPayable.toFixed(2)} to ${markPaidTarget.pharmacyName}.`
            : undefined
        }
      >
        {markPaidTarget && (
          <form onSubmit={handleConfirmMarkPaid} className="space-y-4">
            <Input
              label="Payment Reference / UTR"
              required
              value={paymentReference}
              onChange={(e) => setPaymentReference(e.target.value)}
              placeholder="UTR20261129000123"
            />
            <Textarea
              label="Settlement Notes (Optional)"
              value={markPaidNotes}
              onChange={(e) => setMarkPaidNotes(e.target.value)}
              placeholder="NEFT / IMPS transfer batch note"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setMarkPaidTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Mark as Paid
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Generate Payout Modal */}
      <Modal
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        title="Generate Pharmacy Payout"
        description="Aggregate delivered orders for a verified pharmacy within the chosen settlement window."
      >
        <form onSubmit={handleGenerateSubmit} className="space-y-4">
          <Select
            label="Pharmacy"
            required
            placeholder="Select verified pharmacy"
            value={selectedPharmacyId}
            onChange={(e) => setSelectedPharmacyId(e.target.value)}
            options={pharmacies.map((ph) => ({
              value: String(ph.id),
              label: `${ph.pharmacyName} (${ph.city})`,
            }))}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Period Start"
              type="date"
              required
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
            />
            <Input
              label="Period End"
              type="date"
              required
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
            />
          </div>
          <Textarea
            label="Batch Notes (Optional)"
            value={generateNotes}
            onChange={(e) => setGenerateNotes(e.target.value)}
            placeholder="Weekly settlement run"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setGenerateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting} disabled={!selectedPharmacyId}>
              Generate Payout
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
