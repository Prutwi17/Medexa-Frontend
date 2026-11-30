import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { MessageSquarePlus, RefreshCw, Star } from 'lucide-react';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  PageLoader,
  Select,
  Textarea,
  type BadgeVariant,
} from '@/components/ui';
import { useNotifications } from '@/components/ui/NotificationContext';
import { ordersApi } from '@/features/orders/ordersApi';
import {
  listMyReviews,
  submitReview,
  type CustomerReviewRecord,
  type CustomerReviewStatus,
} from '@/features/storefront/reviewApi';
import { cn } from '@/lib/cn';
import { normalizeApiError } from '@/lib/errorHandler';
import type { Order } from '@/types/orders';

function reviewStatusVariant(status: CustomerReviewStatus): BadgeVariant {
  switch (status) {
    case 'APPROVED':
      return 'success';
    case 'PENDING':
    default:
      return 'warning';
  }
}

function StarDisplay({ rating }: { rating: number }) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            'h-4 w-4',
            n <= rating ? 'fill-[#f59e0b] text-[#f59e0b]' : 'text-border-strong'
          )}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export function CustomerReviewsPage() {
  const { notify } = useNotifications();

  const [reviews, setReviews] = useState<CustomerReviewRecord[]>([]);
  const [deliveredOrders, setDeliveredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [reviewsRes, ordersRes] = await Promise.all([
        listMyReviews({ size: 50 }),
        ordersApi.listCustomerOrders({ status: 'DELIVERED', size: 50 }),
      ]);
      setReviews(reviewsRes.items);
      setDeliveredOrders(ordersRes.items);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const unreviewedOrders = useMemo(() => {
    const reviewedOrderIds = new Set(reviews.map((r) => r.orderId));
    return deliveredOrders.filter((order) => !reviewedOrderIds.has(order.id));
  }, [deliveredOrders, reviews]);

  useEffect(() => {
    if (unreviewedOrders.length === 0) {
      setSelectedOrderId('');
    } else if (!unreviewedOrders.some((o) => String(o.id) === selectedOrderId)) {
      setSelectedOrderId(String(unreviewedOrders[0].id));
    }
  }, [selectedOrderId, unreviewedOrders]);

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    const targetOrder = unreviewedOrders.find((o) => String(o.id) === selectedOrderId);
    if (!targetOrder || !comment.trim()) return;

    setSubmitting(true);
    try {
      const created = await submitReview({
        orderId: targetOrder.id,
        rating,
        title: title.trim() || undefined,
        comment: comment.trim(),
      });
      setReviews((prev) => [created, ...prev]);
      setTitle('');
      setComment('');
      setRating(5);
      notify({
        variant: 'success',
        title: 'Review Submitted',
        message: 'Thank you for rating your pharmacy experience. It is queued for moderation.',
      });
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Review Submission Failed',
        message: normalizeApiError(err).message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <PageLoader message="Loading your pharmacy reviews..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Pharmacy Reviews &amp; Ratings</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Share feedback on fulfilled pharmacy orders and track the publication status of your submitted reviews.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => void loadData()}
        >
          Refresh
        </Button>
      </div>

      {error && (
        <AlertBanner
          variant="error"
          title="Unable to load reviews"
          description={error}
          action={
            <Button size="sm" variant="outline" onClick={() => void loadData()}>
              Retry
            </Button>
          }
        />
      )}

      {/* Review Submission Form for Delivered Orders */}
      <Card>
        <CardHeader>
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <MessageSquarePlus className="h-4 w-4 text-brand-700" aria-hidden="true" />
              <span>Submit a Review for a Delivered Order</span>
            </CardTitle>
            <CardDescription>
              Verified delivered orders without an existing review are eligible for rating.
            </CardDescription>
          </div>
        </CardHeader>

        {unreviewedOrders.length === 0 ? (
          <AlertBanner
            variant="info"
            title="No pending delivered orders to review"
            description="Once a medicine order is delivered, you can return here to rate the dispensing pharmacy."
          />
        ) : (
          <form onSubmit={handleSubmitReview} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Delivered Order"
                required
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                options={unreviewedOrders.map((order) => ({
                  value: String(order.id),
                  label: `${order.orderNumber} — ${order.pharmacyName} (₹${order.grandTotal.toFixed(2)})`,
                }))}
              />

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-ink-primary">
                  Rating <span className="text-[#b42318]">*</span>
                </span>
                <div
                  role="radiogroup"
                  aria-label="Star rating"
                  className="flex min-h-11 items-center gap-2 rounded-[var(--medexa-radius-md)] border border-border-strong bg-surface-canvas px-3.5"
                >
                  {[1, 2, 3, 4, 5].map((value) => {
                    const selected = value <= rating;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={rating === value}
                        aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
                        onClick={() => setRating(value)}
                        className="p-1 transition-transform hover:scale-110 cursor-pointer"
                      >
                        <Star
                          className={cn(
                            'h-5 w-5',
                            selected ? 'fill-[#f59e0b] text-[#f59e0b]' : 'text-border-strong'
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                  <span className="ms-2 text-xs font-semibold tabular-nums text-ink-secondary">
                    {rating} / 5
                  </span>
                </div>
              </div>
            </div>

            <Input
              label="Review Headline (Optional)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Fast packaging and accurate medicines"
            />

            <Textarea
              label="Your Review"
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Describe packaging quality, dispensing accuracy, and overall service..."
            />

            <div className="flex justify-end">
              <Button type="submit" loading={submitting}>
                Submit Review
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* Submitted Reviews List */}
      <section aria-labelledby="submitted-reviews-heading" className="space-y-3">
        <h2 id="submitted-reviews-heading" className="text-base font-semibold text-ink-primary">
          Submitted Reviews ({reviews.length})
        </h2>

        {reviews.length === 0 ? (
          <Card className="py-10 text-center">
            <Star className="mx-auto h-8 w-8 text-ink-muted" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-ink-primary">No reviews submitted yet</p>
            <p className="mt-1 text-xs text-ink-secondary">
              Your pharmacy ratings and moderation updates will appear here.
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {reviews.map((review) => (
              <Card key={review.id} className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink-primary">
                        {review.pharmacyName}
                      </span>
                      <Badge variant={reviewStatusVariant(review.status)}>{review.status}</Badge>
                      {review.orderNumber && (
                        <span className="font-mono text-xs text-ink-muted">
                          {review.orderNumber}
                        </span>
                      )}
                    </div>
                    <StarDisplay rating={review.rating} />
                  </div>
                  <span className="text-xs text-ink-muted">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                </div>

                {review.title && (
                  <p className="text-sm font-semibold text-ink-primary">{review.title}</p>
                )}
                <p className="text-sm text-ink-secondary">{review.comment}</p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
