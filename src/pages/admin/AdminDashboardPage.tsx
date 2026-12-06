import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Banknote,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  LayoutGrid,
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
import { ROUTES } from '@/config/routes';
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
      to: ROUTES.ADMIN_ORDERS,
    },
    {
      label: 'Active Pharmacies',
      value: stats.activePharmacies.toLocaleString(),
      description: 'Verified dispensing partners',
      icon: Building2,
      to: ROUTES.ADMIN_PHARMACIES,
    },
    {
      label: 'Pending Pharmacy Approvals',
      value: stats.pendingPharmacyApprovals.toLocaleString(),
      description: 'Licenses awaiting review',
      icon: ShieldAlert,
      to: ROUTES.ADMIN_PHARMACIES,
    },
    {
      label: 'Total Medicines',
      value: stats.totalMedicines.toLocaleString(),
      description: 'Catalog SKUs',
      icon: Pill,
      to: ROUTES.ADMIN_MEDICINES,
    },
    {
      label: 'Pending Medicine Approvals',
      value: stats.pendingMedicineApprovals.toLocaleString(),
      description: 'Submissions needing review',
      icon: ClipboardList,
      to: ROUTES.ADMIN_MEDICINES,
    },
    {
      label: 'Pending Prescriptions',
      value: stats.pendingPrescriptions.toLocaleString(),
      description: 'Rx documents awaiting review',
      icon: FileText,
      to: ROUTES.ADMIN_ORDERS,
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders.toLocaleString(),
      description: 'Marketplace orders',
      icon: Package,
      to: ROUTES.ADMIN_ORDERS,
    },
    {
      label: 'Active Deliveries',
      value: stats.activeDeliveries.toLocaleString(),
      description: 'Assigned or out for delivery',
      icon: Truck,
      to: ROUTES.ADMIN_DELIVERIES,
    },
    {
      label: 'Completed Deliveries',
      value: stats.completedDeliveries.toLocaleString(),
      description: 'Delivered orders',
      icon: CheckCircle2,
      to: ROUTES.ADMIN_DELIVERIES,
    },
  ];

  const financialMetrics = [
    {
      label: 'Total Payments',
      value: formatCurrency(stats.totalPayments),
      description: 'Captured payment volume',
      icon: CreditCard,
      to: ROUTES.ADMIN_PAYMENTS,
    },
    {
      label: 'Processed Refunds',
      value: `${stats.processedRefundsCount.toLocaleString()} (${stats.pendingRefundsCount} pending)`,
      description: 'Settled & pending refunds',
      icon: RotateCcw,
      to: ROUTES.ADMIN_PAYMENTS,
    },
    {
      label: 'Pending Payouts',
      value: formatCurrency(stats.pendingPayouts),
      description: 'Pharmacy payouts due',
      icon: Wallet,
      to: ROUTES.ADMIN_PAYOUTS,
    },
    {
      label: 'Paid Pharmacy Payouts',
      value: formatCurrency(stats.paidPayoutsAmount),
      description: `Commission: ${formatCurrency(stats.totalPlatformCommission)}`,
      icon: Banknote,
      to: ROUTES.ADMIN_PAYOUTS,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Operations Dashboard</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Overview of customers, pharmacies, orders, deliveries, and payouts.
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
          <LayoutGrid className="h-4 w-4 text-brand-700" aria-hidden="true" />
          <h2 id="ops-overview-heading" className="text-base font-semibold text-ink-primary">
            Marketplace Operations
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {operationalMetrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <Link key={metric.label} to={metric.to} className="block group">
                <Card className="h-full transition-colors group-hover:border-brand-600">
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
              </Link>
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
              <Link key={metric.label} to={metric.to} className="block group">
                <Card elevated className="h-full transition-colors group-hover:border-brand-600">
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
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
