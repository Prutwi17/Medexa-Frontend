import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Download, Play } from 'lucide-react';
import {
  AlertBanner,
  Button,
  Card,
  CardTitle,
  Input,
  PageLoader,
  Table,
  Tabs,
  type TableColumn,
} from '@/components/ui';
import { useNotifications } from '@/components/ui/NotificationContext';
import {
  downloadReportCsv,
  fetchReport,
  type ReportCellValue,
  type ReportResponse,
  type ReportRow,
  type ReportType,
} from '@/features/admin/adminReportApi';
import { normalizeApiError } from '@/lib/errorHandler';

const REPORT_TABS: Array<{ value: ReportType; label: string }> = [
  { value: 'ORDERS', label: 'Orders' },
  { value: 'SALES', label: 'Sales' },
  { value: 'INVENTORY', label: 'Inventory' },
  { value: 'EXPIRED_BATCHES', label: 'Expired Batches' },
  { value: 'PAYOUTS', label: 'Payouts' },
  { value: 'EARNINGS', label: 'Earnings' },
  { value: 'PAYMENTS', label: 'Payments' },
  { value: 'DELIVERY_PERFORMANCE', label: 'Delivery Performance' },
];

function formatHeaderLabel(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatCellValue(value: ReportCellValue, type?: string): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    if (type === 'currency') {
      return `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    return value.toLocaleString('en-IN');
  }
  return String(value);
}

export function AdminReportsPage() {
  const { notify } = useNotifications();

  const [reportType, setReportType] = useState<ReportType>('ORDERS');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchReport(reportType, {
        from: fromDate || undefined,
        to: toDate || undefined,
        size: 100,
      });
      setReport(data);
    } catch (err) {
      setError(normalizeApiError(err).message);
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [fromDate, reportType, toDate]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const handleDownloadCsv = async () => {
    setDownloading(true);
    try {
      await downloadReportCsv(reportType, {
        from: fromDate || undefined,
        to: toDate || undefined,
      });
      notify({ variant: 'success', title: `${formatHeaderLabel(reportType)} CSV downloaded` });
    } catch (err) {
      notify({ variant: 'error', title: 'CSV Export Failed', message: normalizeApiError(err).message });
    } finally {
      setDownloading(false);
    }
  };

  const columns: TableColumn<ReportRow>[] = useMemo(() => {
    if (!report) return [];
    if (report.columns && report.columns.length > 0) {
      return report.columns.map((col, index) => ({
        key: col.key,
        header: col.label,
        isRowHeader: index === 0,
        align: col.type === 'currency' || col.type === 'number' ? 'right' : 'left',
        render: (row: ReportRow) => (
          <span className={col.type === 'currency' || col.type === 'number' ? 'tabular-nums' : undefined}>
            {formatCellValue(row[col.key], col.type)}
          </span>
        ),
      }));
    }

    const firstRow = report.rows[0];
    if (!firstRow) return [];
    return Object.keys(firstRow).map((key, index) => ({
      key,
      header: formatHeaderLabel(key),
      isRowHeader: index === 0,
      render: (row: ReportRow) => {
        const val = row[key];
        const isCurrencyKey = /amount|total|sales|commission|payable|fee|earnings|refund|price/i.test(key);
        const typeHint = isCurrencyKey ? 'currency' : undefined;
        return (
          <span className={typeof val === 'number' ? 'tabular-nums' : undefined}>
            {formatCellValue(val, typeHint)}
          </span>
        );
      },
    }));
  }, [report]);

  const summaryEntries = report?.summary ? Object.entries(report.summary) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Reports</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            View and export reports for orders, sales, inventory, payouts, rider earnings, payments, and delivery performance.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          loading={downloading}
          leftIcon={<Download className="h-4 w-4" />}
          onClick={() => void handleDownloadCsv()}
        >
          Download CSV
        </Button>
      </div>

      <Tabs<ReportType>
        label="Select report category"
        value={reportType}
        onChange={setReportType}
        options={REPORT_TABS}
      />

      <Card className="grid gap-4 sm:grid-cols-3 items-end">
        <Input
          label="From Date"
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
        />
        <Input
          label="To Date"
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            leftIcon={<Play className="h-4 w-4" />}
            onClick={() => void loadReport()}
            loading={loading}
          >
            Fetch Report
          </Button>
          {(fromDate || toDate) && (
            <Button
              variant="outline"
              onClick={() => {
                setFromDate('');
                setToDate('');
              }}
            >
              Clear Dates
            </Button>
          )}
        </div>
      </Card>

      {summaryEntries.length > 0 && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {summaryEntries.map(([key, val]) => (
            <Card key={key}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  {formatHeaderLabel(key)}
                </span>
                <BarChart3 className="h-4 w-4 text-brand-700" aria-hidden="true" />
              </div>
              <CardTitle className="mt-2 text-xl tabular-nums">
                {formatCellValue(
                  val,
                  /amount|total|sales|commission|payable|revenue|earnings|refund/i.test(key)
                    ? 'currency'
                    : undefined
                )}
              </CardTitle>
            </Card>
          ))}
        </div>
      )}

      {loading ? (
        <PageLoader message="Generating report dataset..." />
      ) : error ? (
        <AlertBanner
          variant="error"
          title="Unable to load report"
          description={error}
          action={
            <Button size="sm" variant="outline" onClick={() => void loadReport()}>
              Retry
            </Button>
          }
        />
      ) : (
        <Table
          caption={`${formatHeaderLabel(reportType)} report table`}
          columns={columns}
          data={report?.rows ?? []}
          rowKey={(row) =>
            String(
              row.id ??
                row.orderId ??
                row.medicineId ??
                row.batchId ??
                row.payoutId ??
                row.earningId ??
                row.paymentId ??
                row.pharmacyId ??
                row.riderId ??
                row.orderNumber ??
                row.payoutReference ??
                row.paymentReference ??
                row.batchNumber ??
                JSON.stringify(row)
            )
          }
          emptyMessage="No report rows match the selected report type and date range."
        />
      )}
    </div>
  );
}
