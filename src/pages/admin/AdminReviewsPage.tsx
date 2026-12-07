import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, RefreshCw, Star, XCircle } from 'lucide-react';
import {
  AlertBanner,
  Badge,
  Button,
  Modal,
  PageLoader,
  Table,
  Tabs,
  Textarea,
  type TableColumn,
} from '@/components/ui';
import { useNotifications } from '@/components/ui/NotificationContext';
import {
  listAdminReviews,
  moderateReview,
  type AdminReviewRecord,
} from '@/features/admin/adminReviewApi';
import { cn } from '@/lib/cn';
import { normalizeApiError } from '@/lib/errorHandler';

type ReviewTab = 'ALL' | 'PENDING' | 'APPROVED';

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            'h-3.5 w-3.5',
            star <= rating ? 'fill-[#f59e0b] text-[#f59e0b]' : 'text-border-strong'
          )}
          aria-hidden="true"
        />
      ))}
      <span className="ms-1 text-xs font-semibold tabular-nums text-ink-primary">{rating}/5</span>
    </div>
  );
}

export function AdminReviewsPage() {
  const { notify } = useNotifications();

  const [tab, setTab] = useState<ReviewTab>('ALL');
  const [reviews, setReviews] = useState<AdminReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<number | null>(null);

  const [rejectTarget, setRejectTarget] = useState<AdminReviewRecord | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const approved = tab === 'APPROVED' ? true : tab === 'PENDING' ? false : undefined;
      const res = await listAdminReviews({ approved, size: 50 });
      setReviews(res.items);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const handleApprove = async (review: AdminReviewRecord) => {
    setActionId(review.id);
    try {
      await moderateReview(review.id, { approved: true });
      notify({
        variant: 'success',
        title: 'Review Approved',
        message: `Published customer review for ${review.pharmacyName}.`,
      });
      await loadReviews();
    } catch (err) {
      notify({ variant: 'error', title: 'Approval Failed', message: normalizeApiError(err).message });
    } finally {
      setActionId(null);
    }
  };

  const handleRejectSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setActionId(rejectTarget.id);
    try {
      await moderateReview(rejectTarget.id, {
        approved: false,
        notes: rejectNotes.trim() || undefined,
      });
      notify({
        variant: 'info',
        title: 'Review Hidden',
        message: `Review from ${rejectTarget.customerName} is hidden from storefront listings.`,
      });
      setRejectTarget(null);
      setRejectNotes('');
      await loadReviews();
    } catch (err) {
      notify({ variant: 'error', title: 'Action Failed', message: normalizeApiError(err).message });
    } finally {
      setActionId(null);
    }
  };

  const columns: TableColumn<AdminReviewRecord>[] = [
    {
      key: 'customerName',
      header: 'Customer',
      isRowHeader: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-ink-primary">{r.customerName}</p>
          {r.orderNumber && <p className="font-mono text-xs text-ink-muted">{r.orderNumber}</p>}
        </div>
      ),
    },
    {
      key: 'pharmacyName',
      header: 'Pharmacy',
      render: (r) => r.pharmacyName,
    },
    {
      key: 'rating',
      header: 'Rating',
      render: (r) => <RatingStars rating={r.rating} />,
    },
    {
      key: 'title',
      header: 'Title',
      render: (r) => <span className="font-medium text-ink-primary">{r.title || '—'}</span>,
    },
    {
      key: 'comment',
      header: 'Comment',
      render: (r) => <p className="max-w-md text-xs text-ink-secondary">{r.comment}</p>,
    },
    {
      key: 'createdAt',
      header: 'Date',
      render: (r) => (
        <span className="whitespace-nowrap text-xs">
          {new Date(r.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge variant={r.approved ? 'success' : 'warning'}>
          {r.approved ? 'Approved' : 'Pending / Hidden'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap items-center gap-2">
          {!r.approved && (
            <Button
              size="sm"
              variant="secondary"
              loading={actionId === r.id}
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
              onClick={() => void handleApprove(r)}
            >
              Approve
            </Button>
          )}
          {r.approved && (
            <Button
              size="sm"
              variant="danger"
              disabled={actionId === r.id}
              leftIcon={<XCircle className="h-3.5 w-3.5" />}
              onClick={() => {
                setRejectTarget(r);
                setRejectNotes('');
              }}
            >
              Hide
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Customer Reviews</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Approve or hide customer reviews for partner pharmacies.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => void loadReviews()}
        >
          Refresh
        </Button>
      </div>

      <Tabs<ReviewTab>
        label="Filter reviews by status"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'ALL', label: 'All Reviews' },
          { value: 'PENDING', label: 'Pending / Hidden' },
          { value: 'APPROVED', label: 'Approved' },
        ]}
      />

      {loading ? (
        <PageLoader message="Loading customer reviews..." />
      ) : error ? (
        <AlertBanner
          variant="error"
          title="Unable to load reviews"
          description={error}
          action={
            <Button size="sm" variant="outline" onClick={() => void loadReviews()}>
              Retry
            </Button>
          }
        />
      ) : (
        <Table
          caption="Customer reviews moderation table"
          columns={columns}
          data={reviews}
          rowKey={(r) => r.id}
          emptyMessage="No customer reviews match the selected filter."
        />
      )}

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={rejectTarget ? `Reject Review from ${rejectTarget.customerName}` : 'Reject Review'}
        description={rejectTarget ? `Pharmacy: ${rejectTarget.pharmacyName}` : undefined}
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <Textarea
            label="Moderation Notes (Optional)"
            value={rejectNotes}
            onChange={(e) => setRejectNotes(e.target.value)}
            placeholder="Reason for hiding this review from public storefronts..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={actionId !== null}>
              Confirm Rejection
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
