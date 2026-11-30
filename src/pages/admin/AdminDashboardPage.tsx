import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Banknote,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  Package,
  Pill,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  AlertBanner,
  Button,
  Card,
  CardDescription,
  CardTitle,
  PageLoader,
} from '@/components/ui';
import { fetchDashboardStats, type DashboardStats } from '@/features/admin/adminDashboardApi';
import { normalizeApiError } from '@/lib/errorHandler';

function formatCurrency(value: number): string {
  return `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDashboardStats();
      setStats(data);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return <PageLoader message="Loading platform operations dashboard..." />;
  }

  if (error) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Medexa Operations Dashboard</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Real-time overview of marketplace supply, compliance queues, deliveries, and financials.
          </p>
        </div>
        <AlertBanner
          variant="error"
          title="Unable to load dashboard metrics"
          description={error}
          action={
            <Button size="sm" variant="outline" onClick={() => void loadDashboard()}>
              Retry
            </Button>
          }
        />
      </div>
    );
  }

  if (!stats) {
    return (
      <AlertBanner
        variant="info"
        title="No dashboard statistics available"
        description="Platform summary metrics have not been generated yet."
      />
    );
  }

  const operationalMetrics = [
    {
      label: 'Total Customers',
      value: stats.totalCustomers.toLocaleString(),
      description: 'Registered customer accounts',
      icon: Users,
    },
    {
      label: 'Active Pharmacies',
      value: stats.activePharmacies.toLocaleString(),
      description: 'Verified dispensing partners',
      icon: Building2,
    },
    {
      label: 'Pending Pharmacy Approvals',
      value: stats.pendingPharmacyApprovals.toLocaleString(),
      description: 'Licenses awaiting compliance review',
      icon: ShieldAlert,
    },
    {
      label: 'Total Medicines',
      value: stats.totalMedicines.toLocaleString(),
      description: 'Catalog SKUs across pharmacies',
      icon: Pill,
    },
    {
      label: 'Pending Medicine Approvals',
      value: stats.pendingMedicineApprovals.toLocaleString(),
      description: 'Submissions needing review',
      icon: ClipboardList,
    },
    {
      label: 'Pending Prescriptions',
      value: stats.pendingPrescriptions.toLocaleString(),
      description: 'Rx documents awaiting validation',
      icon: FileText,
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders.toLocaleString(),
      description: 'Cumulative marketplace orders',
      icon: Package,
    },
    {
      label: 'Active Deliveries',
      value: stats.activeDeliveries.toLocaleString(),
      description: 'Assigned or out for delivery',
      icon: Truck,
    },
    {
      label: 'Completed Deliveries',
      value: stats.completedDeliveries.toLocaleString(),
      description: 'OTP-verified drop-offs',
      icon: CheckCircle2,
    },
  ];

  const financialMetrics = [
    {
      label: 'Total Payments',
      value: formatCurrency(stats.totalPayments),
      description: 'Captured Razorpay checkout volume',
      icon: CreditCard,
    },
    {
      label: 'Processed Refunds',
      value: `${stats.processedRefundsCount.toLocaleString()} (${stats.pendingRefundsCount} pending)`,
      description: 'Settled & pending customer refunds',
      icon: RotateCcw,
    },
    {
      label: 'Pending Payouts',
      value: formatCurrency(stats.pendingPayouts),
      description: 'Net pharmacy settlements due',
      icon: Wallet,
    },
    {
      label: 'Paid Pharmacy Payouts',
      value: formatCurrency(stats.paidPayoutsAmount),
      description: `Commission: ${formatCurrency(stats.totalPlatformCommission)}`,
      icon: Banknote,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Medexa Operations Dashboard</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Live marketplace health across customers, pharmacies, prescriptions, orders, and settlements.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => void loadDashboard()}
        >
          Refresh Metrics
        </Button>
      </div>

      <section aria-labelledby="ops-overview-heading" className="space-y-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-brand-700" aria-hidden="true" />
          <h2 id="ops-overview-heading" className="text-base font-semibold text-ink-primary">
            Marketplace Operations
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {operationalMetrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <Card key={metric.label}>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    {metric.label}
                  </span>
                  <Icon className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                </div>
                <CardTitle className="mt-2 text-2xl font-bold tabular-nums">
                  {metric.value}
                </CardTitle>
                <CardDescription className="mt-1 text-xs">{metric.description}</CardDescription>
              </Card>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="financial-summary-heading" className="space-y-3">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-brand-700" aria-hidden="true" />
          <h2 id="financial-summary-heading" className="text-base font-semibold text-ink-primary">
            Financial Summary
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {financialMetrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <Card key={metric.label} elevated>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    {metric.label}
                  </span>
                  <Icon className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                </div>
                <CardTitle className="mt-2 text-xl sm:text-2xl font-bold tabular-nums">
                  {metric.value}
                </CardTitle>
                <CardDescription className="mt-1 text-xs">{metric.description}</CardDescription>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
