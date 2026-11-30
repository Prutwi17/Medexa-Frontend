import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Edit2, Plus, RefreshCw, Search } from 'lucide-react';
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
  type TableColumn,
} from '@/components/ui';
import { useNotifications } from '@/components/ui/NotificationContext';
import {
  createCoupon,
  listCoupons,
  updateCoupon,
  type CouponPayload,
  type CouponRecord,
  type DiscountType,
} from '@/features/admin/adminCouponApi';
import { normalizeApiError } from '@/lib/errorHandler';

interface CouponFormState {
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: string;
  minOrderAmount: string;
  maxDiscountAmount: string;
  validFrom: string;
  validUntil: string;
  usageLimit: string;
  maxUsesPerCustomer: string;
  active: boolean;
}

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 16);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toIsoDateTime(localValue: string): string {
  if (!localValue) return new Date().toISOString();
  const parsed = new Date(localValue);
  return Number.isNaN(parsed.getTime()) ? localValue : parsed.toISOString();
}

function createEmptyForm(): CouponFormState {
  const now = new Date();
  const nextMonth = new Date(now);
  nextMonth.setDate(now.getDate() + 30);
  return {
    code: '',
    description: '',
    discountType: 'PERCENTAGE',
    discountValue: '10',
    minOrderAmount: '200',
    maxDiscountAmount: '150',
    validFrom: toDatetimeLocalValue(now.toISOString()),
    validUntil: toDatetimeLocalValue(nextMonth.toISOString()),
    usageLimit: '',
    maxUsesPerCustomer: '1',
    active: true,
  };
}

export function AdminCouponsPage() {
  const { notify } = useNotifications();

  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponRecord | null>(null);
  const [form, setForm] = useState<CouponFormState>(createEmptyForm);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listCoupons({
        q: searchQuery.trim() || undefined,
        active: activeFilter === '' ? undefined : activeFilter === 'true',
        size: 50,
      });
      setCoupons(res.items);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [activeFilter, searchQuery]);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  const openCreateModal = () => {
    setEditingCoupon(null);
    setForm(createEmptyForm());
    setModalOpen(true);
  };

  const openEditModal = (coupon: CouponRecord) => {
    setEditingCoupon(coupon);
    setForm({
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: String(coupon.discountValue),
      minOrderAmount: String(coupon.minOrderAmount),
      maxDiscountAmount: coupon.maxDiscountAmount != null ? String(coupon.maxDiscountAmount) : '',
      validFrom: toDatetimeLocalValue(coupon.validFrom),
      validUntil: toDatetimeLocalValue(coupon.validUntil),
      usageLimit: coupon.usageLimit != null ? String(coupon.usageLimit) : '',
      maxUsesPerCustomer: coupon.maxUsesPerCustomer != null ? String(coupon.maxUsesPerCustomer) : '',
      active: coupon.active,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload: CouponPayload = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      minOrderAmount: Number(form.minOrderAmount || 0),
      maxDiscountAmount: form.maxDiscountAmount.trim() ? Number(form.maxDiscountAmount) : null,
      validFrom: toIsoDateTime(form.validFrom),
      validUntil: toIsoDateTime(form.validUntil),
      usageLimit: form.usageLimit.trim() ? Number(form.usageLimit) : null,
      maxUsesPerCustomer: form.maxUsesPerCustomer.trim() ? Number(form.maxUsesPerCustomer) : null,
      active: form.active,
    };

    try {
      if (editingCoupon) {
        await updateCoupon(editingCoupon.id, payload);
        notify({ variant: 'success', title: `Coupon ${payload.code} updated` });
      } else {
        await createCoupon(payload);
        notify({ variant: 'success', title: `Coupon ${payload.code} created` });
      }
      setModalOpen(false);
      await loadCoupons();
    } catch (err) {
      notify({
        variant: 'error',
        title: editingCoupon ? 'Failed to update coupon' : 'Failed to create coupon',
        message: normalizeApiError(err).message,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (coupon: CouponRecord) => {
    try {
      await updateCoupon(coupon.id, {
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
        maxDiscountAmount: coupon.maxDiscountAmount,
        validFrom: coupon.validFrom,
        validUntil: coupon.validUntil,
        usageLimit: coupon.usageLimit,
        maxUsesPerCustomer: coupon.maxUsesPerCustomer,
        active: !coupon.active,
      });
      notify({
        variant: 'info',
        title: `Coupon ${coupon.code} ${!coupon.active ? 'activated' : 'deactivated'}`,
      });
      await loadCoupons();
    } catch (err) {
      notify({ variant: 'error', title: 'Status update failed', message: normalizeApiError(err).message });
    }
  };

  const columns: TableColumn<CouponRecord>[] = [
    {
      key: 'code',
      header: 'Code',
      isRowHeader: true,
      render: (c) => (
        <div>
          <span className="font-mono text-sm font-bold text-ink-primary">{c.code}</span>
          <p className="text-xs font-normal text-ink-muted">{c.description}</p>
        </div>
      ),
    },
    {
      key: 'discount',
      header: 'Discount',
      render: (c) => (
        <div className="tabular-nums">
          <span className="font-semibold text-ink-primary">
            {c.discountType === 'PERCENTAGE'
              ? `${c.discountValue}%`
              : `₹${c.discountValue.toFixed(2)}`}
          </span>
          {c.maxDiscountAmount != null && (
            <p className="text-xs text-ink-muted">Max ₹{c.maxDiscountAmount.toFixed(2)}</p>
          )}
        </div>
      ),
    },
    {
      key: 'minOrder',
      header: 'Min Order',
      align: 'right',
      render: (c) => <span className="tabular-nums">₹{c.minOrderAmount.toFixed(2)}</span>,
    },
    {
      key: 'validity',
      header: 'Validity Window',
      render: (c) => (
        <span className="text-xs text-ink-secondary">
          {new Date(c.validFrom).toLocaleDateString()} – {new Date(c.validUntil).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'usage',
      header: 'Usage',
      render: (c) => (
        <div className="text-xs tabular-nums">
          <span>
            {c.usedCount} / {c.usageLimit ?? '∞'}
          </span>
          {c.maxUsesPerCustomer != null && (
            <p className="text-ink-muted">{c.maxUsesPerCustomer}/customer</p>
          )}
        </div>
      ),
    },
    {
      key: 'active',
      header: 'Status',
      render: (c) => (
        <Badge variant={c.active ? 'success' : 'neutral'}>
          {c.active ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (c) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Edit2 className="h-3.5 w-3.5" />}
            onClick={() => openEditModal(c)}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant={c.active ? 'ghost' : 'secondary'}
            onClick={() => void handleToggleActive(c)}
          >
            {c.active ? 'Disable' : 'Enable'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Promotional Coupons</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Create and manage discount codes, redemption caps, minimum order rules, and validity windows.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void loadCoupons()}
          >
            Refresh
          </Button>
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
            Create Coupon
          </Button>
        </div>
      </div>

      <Card className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Search Coupons"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by code or description..."
          leftAddon={<Search className="h-4 w-4" />}
        />
        <Select
          label="Status Filter"
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value)}
          options={[
            { value: '', label: 'All Coupons' },
            { value: 'true', label: 'Active Only' },
            { value: 'false', label: 'Inactive Only' },
          ]}
        />
      </Card>

      {loading ? (
        <PageLoader message="Loading promotional coupons..." />
      ) : error ? (
        <AlertBanner
          variant="error"
          title="Unable to load coupons"
          description={error}
          action={
            <Button size="sm" variant="outline" onClick={() => void loadCoupons()}>
              Retry
            </Button>
          }
        />
      ) : (
        <Table
          caption="Promotional coupons list"
          columns={columns}
          data={coupons}
          rowKey={(c) => c.id}
          emptyMessage="No promotional coupons found."
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        size="lg"
        title={editingCoupon ? `Edit Coupon — ${editingCoupon.code}` : 'Create Coupon'}
        description="Configure discount rules and eligibility thresholds enforced at checkout."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Code"
              required
              value={form.code}
              onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
              placeholder="WELCOME10"
            />
            <Select
              label="Discount Type"
              required
              value={form.discountType}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, discountType: e.target.value as DiscountType }))
              }
              options={[
                { value: 'PERCENTAGE', label: 'Percentage (%)' },
                { value: 'FLAT', label: 'Flat Amount (₹)' },
              ]}
            />
          </div>

          <Input
            label="Description"
            required
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="10% off verified pharmacy orders above ₹200"
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label={form.discountType === 'PERCENTAGE' ? 'Value (%)' : 'Value (₹)'}
              type="number"
              required
              min="0.01"
              step="0.01"
              value={form.discountValue}
              onChange={(e) => setForm((prev) => ({ ...prev, discountValue: e.target.value }))}
            />
            <Input
              label="Min Order (₹)"
              type="number"
              required
              min="0"
              step="0.01"
              value={form.minOrderAmount}
              onChange={(e) => setForm((prev) => ({ ...prev, minOrderAmount: e.target.value }))}
            />
            <Input
              label="Max Discount (₹)"
              type="number"
              min="0"
              step="0.01"
              placeholder="Optional"
              value={form.maxDiscountAmount}
              onChange={(e) => setForm((prev) => ({ ...prev, maxDiscountAmount: e.target.value }))}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Valid From"
              type="datetime-local"
              required
              value={form.validFrom}
              onChange={(e) => setForm((prev) => ({ ...prev, validFrom: e.target.value }))}
            />
            <Input
              label="Valid Until"
              type="datetime-local"
              required
              value={form.validUntil}
              onChange={(e) => setForm((prev) => ({ ...prev, validUntil: e.target.value }))}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Usage Limit"
              type="number"
              min="1"
              step="1"
              placeholder="Leave blank for unlimited"
              value={form.usageLimit}
              onChange={(e) => setForm((prev) => ({ ...prev, usageLimit: e.target.value }))}
            />
            <Input
              label="Per Customer Limit"
              type="number"
              min="1"
              step="1"
              placeholder="Leave blank for unlimited"
              value={form.maxUsesPerCustomer}
              onChange={(e) => setForm((prev) => ({ ...prev, maxUsesPerCustomer: e.target.value }))}
            />
          </div>

          <label className="flex items-center gap-3 rounded-[var(--medexa-radius-md)] border border-border-subtle bg-surface-soft px-3.5 py-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
              className="h-4 w-4 accent-brand-700"
            />
            <span className="text-sm font-medium text-ink-primary">
              Active (available for checkout redemptions immediately)
            </span>
          </label>

          <div className="flex justify-end gap-2 border-t border-border-subtle pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingCoupon ? 'Save Changes' : 'Create Coupon'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
