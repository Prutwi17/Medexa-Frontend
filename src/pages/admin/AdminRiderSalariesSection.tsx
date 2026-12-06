import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Banknote, CheckCircle2, CreditCard, Plus, RefreshCw, Sliders } from 'lucide-react';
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
  Textarea,
  type BadgeVariant,
  type TableColumn,
} from '@/components/ui';
import { useNotifications } from '@/components/ui/NotificationContext';
import {
  approveRiderStatement,
  generateRiderStatement,
  listRiderSalaryConfigs,
  listRiderStatements,
  markRiderStatementPaid,
  saveRiderSalaryConfig,
  type RiderMonthlyStatementRecord,
  type RiderSalaryConfigRecord,
  type RiderStatementStatus,
} from '@/features/admin/adminRiderSalaryApi';
import { deliveryApi } from '@/features/delivery/deliveryApi';
import { normalizeApiError } from '@/lib/errorHandler';
import type { RiderProfile } from '@/types/delivery';

function statementBadgeVariant(status: RiderStatementStatus): BadgeVariant {
  switch (status) {
    case 'APPROVED':
      return 'info';
    case 'PAID':
      return 'success';
    case 'PENDING_APPROVAL':
      return 'warning';
    case 'DRAFT':
    default:
      return 'neutral';
  }
}

export function AdminRiderSalariesSection() {
  const { notify } = useNotifications();
  const [riders, setRiders] = useState<RiderProfile[]>([]);
  const [statements, setStatements] = useState<RiderMonthlyStatementRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [riderFilter, setRiderFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [configOpen, setConfigOpen] = useState(false);
  const [cfgRiderId, setCfgRiderId] = useState('');
  const [cfgBaseSalary, setCfgBaseSalary] = useState('12000');
  const [cfgPerDeliveryIncentive, setCfgPerDeliveryIncentive] = useState('35');
  const [cfgEffectiveFrom, setCfgEffectiveFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [cfgHistory, setCfgHistory] = useState<RiderSalaryConfigRecord[]>([]);

  const [generateOpen, setGenerateOpen] = useState(false);
  const [genRiderId, setGenRiderId] = useState('');
  const [genYear, setGenYear] = useState(() => String(new Date().getFullYear()));
  const [genMonth, setGenMonth] = useState(() => String(new Date().getMonth() + 1));
  const [genBonus, setGenBonus] = useState('0');
  const [genDeductions, setGenDeductions] = useState('0');
  const [genNotes, setGenNotes] = useState('');

  const [markPaidTarget, setMarkPaidTarget] = useState<RiderMonthlyStatementRecord | null>(null);
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');

  const loadStatements = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listRiderStatements({
        riderId: riderFilter ? Number(riderFilter) : undefined,
        status: (statusFilter || undefined) as RiderStatementStatus | undefined,
        size: 50,
      });
      setStatements(res.items);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [riderFilter, statusFilter]);

  useEffect(() => {
    void loadStatements();
  }, [loadStatements]);

  useEffect(() => {
    void (async () => {
      try {
        const res = await deliveryApi.listAdminRiders({ status: 'APPROVED', size: 100 });
        setRiders(res.items);
      } catch {
        // Optional selector preload
      }
    })();
  }, []);

  const loadRiderConfigHistory = async (riderIdStr: string) => {
    setCfgRiderId(riderIdStr);
    if (!riderIdStr) {
      setCfgHistory([]);
      return;
    }
    try {
      const list = await listRiderSalaryConfigs(Number(riderIdStr));
      setCfgHistory(list);
      if (list[0]) {
        setCfgBaseSalary(String(list[0].baseMonthlySalary));
        setCfgPerDeliveryIncentive(String(list[0].perDeliveryIncentive));
      }
    } catch {
      setCfgHistory([]);
    }
  };

  const openConfigModal = () => {
    const firstId = riders[0] ? String(riders[0].id) : '';
    setConfigOpen(true);
    if (firstId) {
      void loadRiderConfigHistory(firstId);
    }
  };

  const openGenerateModal = () => {
    if (!genRiderId && riders[0]) {
      setGenRiderId(String(riders[0].id));
    }
    setGenerateOpen(true);
  };

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    if (!cfgRiderId) return;
    setSubmitting(true);
    try {
      await saveRiderSalaryConfig({
        riderId: Number(cfgRiderId),
        baseMonthlySalary: Number(cfgBaseSalary),
        perDeliveryIncentive: Number(cfgPerDeliveryIncentive),
        effectiveFrom: cfgEffectiveFrom || undefined,
      });
      notify({ variant: 'success', title: 'Rider salary configuration saved' });
      await loadRiderConfigHistory(cfgRiderId);
    } catch (err) {
      notify({ variant: 'error', title: 'Save failed', message: normalizeApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!genRiderId) return;
    setSubmitting(true);
    try {
      const created = await generateRiderStatement({
        riderId: Number(genRiderId),
        year: Number(genYear),
        month: Number(genMonth),
        bonusAmount: Number(genBonus || 0),
        deductionsAmount: Number(genDeductions || 0),
        submitForApproval: true,
        notes: genNotes.trim() || undefined,
      });
      notify({
        variant: 'success',
        title: 'Salary statement generated',
        message: `${created.statementReference} for ${created.riderName} (Net ₹${created.netPayable.toFixed(2)})`,
      });
      setGenerateOpen(false);
      await loadStatements();
    } catch (err) {
      notify({ variant: 'error', title: 'Generation failed', message: normalizeApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (stmt: RiderMonthlyStatementRecord) => {
    setSubmitting(true);
    try {
      await approveRiderStatement(stmt.id);
      notify({ variant: 'success', title: `Approved ${stmt.statementReference}` });
      await loadStatements();
    } catch (err) {
      notify({ variant: 'error', title: 'Approval failed', message: normalizeApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPaid = async (e: FormEvent) => {
    e.preventDefault();
    if (!markPaidTarget || !payRef.trim()) return;
    setSubmitting(true);
    try {
      await markRiderStatementPaid(markPaidTarget.id, {
        paymentReference: payRef.trim(),
        notes: payNotes.trim() || undefined,
      });
      notify({
        variant: 'success',
        title: 'Rider salary marked as paid',
        message: `Ref: ${payRef.trim()}`,
      });
      setMarkPaidTarget(null);
      setPayRef('');
      setPayNotes('');
      await loadStatements();
    } catch (err) {
      notify({ variant: 'error', title: 'Update failed', message: normalizeApiError(err).message });
    } finally {
      setSubmitting(false);
    }
  };

  const columns: TableColumn<RiderMonthlyStatementRecord>[] = [
    {
      key: 'statementReference',
      header: 'Reference',
      isRowHeader: true,
      render: (s) => (
        <div>
          <span className="font-mono text-xs font-bold text-ink-primary">{s.statementReference}</span>
          {s.paymentReference && <p className="font-mono text-[11px] text-ink-muted">Ref: {s.paymentReference}</p>}
        </div>
      ),
    },
    { key: 'riderName', header: 'Rider', render: (s) => s.riderName },
    {
      key: 'period',
      header: 'Month',
      render: (s) => (
        <span className="tabular-nums text-xs">
          {s.statementYear}-{String(s.statementMonth).padStart(2, '0')} ({s.totalDeliveries} del.)
        </span>
      ),
    },
    {
      key: 'baseSalary',
      header: 'Base + Earnings',
      align: 'right',
      render: (s) => (
        <span className="tabular-nums text-xs">
          ₹{s.baseSalary.toFixed(2)} + ₹{(s.deliveryEarnings + s.incentiveTotal).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'netPayable',
      header: 'Net Payable',
      align: 'right',
      render: (s) => <span className="font-semibold tabular-nums">₹{s.netPayable.toFixed(2)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => <Badge variant={statementBadgeVariant(s.status)}>{s.status}</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (s) => (
        <div className="flex flex-wrap gap-2">
          {(s.status === 'DRAFT' || s.status === 'PENDING_APPROVAL') && (
            <Button
              size="sm"
              variant="secondary"
              disabled={submitting}
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
              onClick={() => void handleApprove(s)}
            >
              Approve
            </Button>
          )}
          {s.status === 'APPROVED' && (
            <Button
              size="sm"
              variant="primary"
              leftIcon={<CreditCard className="h-3.5 w-3.5" />}
              onClick={() => {
                setMarkPaidTarget(s);
                setPayRef('');
                setPayNotes('');
              }}
            >
              Mark Paid
            </Button>
          )}
          {s.status === 'PAID' && (
            <span className="text-xs text-ink-muted">
              {s.paidAt ? `Paid ${new Date(s.paidAt).toLocaleDateString()}` : 'Paid'}
            </span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" leftIcon={<Sliders className="h-4 w-4" />} onClick={openConfigModal}>
            Salary Rules
          </Button>
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openGenerateModal}>
            Generate Rider Statement
          </Button>
        </div>
        <Button variant="outline" size="sm" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => void loadStatements()}>
          Refresh
        </Button>
      </div>

      <Card className="grid gap-4 sm:grid-cols-2 items-end">
        <Select
          label="Filter by Rider"
          value={riderFilter}
          onChange={(e) => setRiderFilter(e.target.value)}
          options={[
            { value: '', label: 'All Riders' },
            ...riders.map((r) => ({ value: String(r.id), label: r.fullName })),
          ]}
        />
        <Select
          label="Statement Status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: '', label: 'All Statuses' },
            { value: 'DRAFT', label: 'Draft' },
            { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
            { value: 'APPROVED', label: 'Approved (Ready to Pay)' },
            { value: 'PAID', label: 'Paid' },
          ]}
        />
      </Card>

      {loading ? (
        <PageLoader message="Loading rider salary statements..." />
      ) : error ? (
        <AlertBanner variant="error" title="Unable to load rider statements" description={error} />
      ) : (
        <Table
          caption="Rider monthly salary statements"
          columns={columns}
          data={statements}
          rowKey={(s) => s.id}
          emptyMessage="No rider salary statements generated yet. Use 'Generate Rider Statement' to run monthly payroll."
        />
      )}

      <Modal open={configOpen} onClose={() => setConfigOpen(false)} title="Rider Salary Configuration">
        <form onSubmit={handleSaveConfig} className="space-y-4">
          <Select
            label="Rider"
            required
            value={cfgRiderId}
            onChange={(e) => void loadRiderConfigHistory(e.target.value)}
            options={[
              { value: '', label: 'Select rider...' },
              ...riders.map((r) => ({ value: String(r.id), label: r.fullName })),
            ]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Monthly Base Salary (₹)"
              type="number"
              step="0.01"
              min="0"
              required
              value={cfgBaseSalary}
              onChange={(e) => setCfgBaseSalary(e.target.value)}
            />
            <Input
              label="Per-Delivery Incentive (₹)"
              type="number"
              step="0.01"
              min="0"
              required
              value={cfgPerDeliveryIncentive}
              onChange={(e) => setCfgPerDeliveryIncentive(e.target.value)}
            />
          </div>
          <Input
            label="Effective From"
            type="date"
            value={cfgEffectiveFrom}
            onChange={(e) => setCfgEffectiveFrom(e.target.value)}
          />
          {cfgHistory.length > 0 && (
            <div className="rounded border border-border-subtle bg-surface-soft p-3 text-xs space-y-1">
              <p className="font-semibold text-ink-primary">Active &amp; Recent Configs</p>
              {cfgHistory.slice(0, 3).map((c) => (
                <p key={c.id} className="text-ink-secondary tabular-nums">
                  From {c.effectiveFrom}: Base ₹{c.baseMonthlySalary.toFixed(2)} + ₹{c.perDeliveryIncentive.toFixed(2)}/delivery
                </p>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setConfigOpen(false)}>
              Close
            </Button>
            <Button type="submit" loading={submitting} disabled={!cfgRiderId}>
              Save Config
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={generateOpen} onClose={() => setGenerateOpen(false)} title="Generate Rider Monthly Statement">
        <form onSubmit={handleGenerate} className="space-y-4">
          <Select
            label="Rider"
            required
            value={genRiderId}
            onChange={(e) => setGenRiderId(e.target.value)}
            options={[
              { value: '', label: 'Select rider...' },
              ...riders.map((r) => ({ value: String(r.id), label: r.fullName })),
            ]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Year" type="number" min={2020} max={2100} required value={genYear} onChange={(e) => setGenYear(e.target.value)} />
            <Input label="Month (1-12)" type="number" min={1} max={12} required value={genMonth} onChange={(e) => setGenMonth(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Bonus (₹)" type="number" step="0.01" min="0" value={genBonus} onChange={(e) => setGenBonus(e.target.value)} />
            <Input label="Deductions (₹)" type="number" step="0.01" min="0" value={genDeductions} onChange={(e) => setGenDeductions(e.target.value)} />
          </div>
          <Textarea label="Notes (Optional)" value={genNotes} onChange={(e) => setGenNotes(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setGenerateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting} disabled={!genRiderId} leftIcon={<Banknote className="h-4 w-4" />}>
              Generate Statement
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(markPaidTarget)}
        onClose={() => setMarkPaidTarget(null)}
        title={markPaidTarget ? `Pay Rider — ${markPaidTarget.statementReference}` : 'Mark Paid'}
      >
        {markPaidTarget && (
          <form onSubmit={handleMarkPaid} className="space-y-4">
            <p className="text-sm text-ink-secondary">
              Payable to <strong>{markPaidTarget.riderName}</strong>: <strong>₹{markPaidTarget.netPayable.toFixed(2)}</strong>
            </p>
            <Input
              label="Payment Reference / UTR"
              required
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="UTR202612060001"
            />
            <Textarea label="Notes (Optional)" value={payNotes} onChange={(e) => setPayNotes(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setMarkPaidTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Mark as Paid
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
