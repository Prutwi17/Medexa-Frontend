import { Gauge, KeyRound, Percent, Truck } from 'lucide-react';
import {
  AlertBanner,
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { env } from '@/config/env';

interface SettingItem {
  label: string;
  value: string;
  envKey?: string;
}

function ConfigSection({
  title,
  description,
  icon: Icon,
  items,
}: {
  title: string;
  description: string;
  icon: typeof Percent;
  items: SettingItem[];
}) {
  return (
    <Card>
      <CardHeader>
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-brand-700" aria-hidden="true" />
            <span>{title}</span>
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Badge variant="neutral">Read-Only</Badge>
      </CardHeader>

      <dl className="divide-y divide-border-subtle text-sm">
        {items.map((item) => (
          <div key={item.label} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <div>
              <dt className="font-medium text-ink-primary">{item.label}</dt>
              {item.envKey && (
                <dd className="font-mono text-[11px] text-ink-muted">{item.envKey}</dd>
              )}
            </div>
            <dd className="font-mono text-xs font-semibold text-brand-900">{item.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

export function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-primary">System Settings &amp; Policies</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Review active commission, delivery dispatch, authentication token, and API rate-limiting policies.
        </p>
      </div>

      <AlertBanner
        variant="info"
        title="Read-only configuration managed via environment variables"
        description="Operational secrets and runtime thresholds are configured through server environment variables (.env / Spring application.yml) and require a controlled deployment to modify."
      />

      <div className="grid gap-5 md:grid-cols-2">
        <ConfigSection
          title="Commission Rate & Checkout"
          description="Marketplace revenue split, tax, and inventory reservation policy."
          icon={Percent}
          items={[
            {
              label: 'Platform Commission Rate',
              value: '10.00%',
              envKey: 'CHECKOUT_COMMISSION_PERCENT',
            },
            {
              label: 'Checkout Tax Rate',
              value: '5.00%',
              envKey: 'CHECKOUT_TAX_RATE_PERCENT',
            },
            {
              label: 'Stock Reservation TTL',
              value: '15 minutes',
              envKey: 'CHECKOUT_RESERVATION_TTL_MINUTES',
            },
            {
              label: 'Settlement Currency',
              value: 'INR (₹)',
              envKey: 'platform.currency',
            },
          ]}
        />

        <ConfigSection
          title="Delivery Config"
          description="Rider dispatch scoring, fees, distance radius, and OTP verification rules."
          icon={Truck}
          items={[
            {
              label: 'Default Base Delivery Fee',
              value: '₹40.00',
              envKey: 'DELIVERY_DEFAULT_BASE_FEE',
            },
            {
              label: 'Per-Kilometer Fee',
              value: '₹8.00 / km',
              envKey: 'DELIVERY_PER_KM_FEE',
            },
            {
              label: 'Maximum Service Distance',
              value: '15.0 km',
              envKey: 'DELIVERY_MAX_DISTANCE_KM',
            },
            {
              label: 'Assignment Acceptance Timeout',
              value: '120 seconds',
              envKey: 'DELIVERY_ACCEPTANCE_TIMEOUT_SECONDS',
            },
            {
              label: 'Delivery Confirmation OTP Expiry',
              value: '15 minutes (max 3 attempts)',
              envKey: 'DELIVERY_OTP_EXPIRY_MINUTES',
            },
          ]}
        />

        <ConfigSection
          title="JWT Config"
          description="Access & refresh token signing issuer, cookie scope, and lifetimes."
          icon={KeyRound}
          items={[
            {
              label: 'JWT Issuer',
              value: 'medexa-api',
              envKey: 'app.jwt.issuer',
            },
            {
              label: 'Access Token Expiration',
              value: '15 minutes (900,000 ms)',
              envKey: 'JWT_ACCESS_EXPIRATION_MS',
            },
            {
              label: 'Refresh Token Expiration',
              value: '7 days (604,800,000 ms)',
              envKey: 'JWT_REFRESH_EXPIRATION_MS',
            },
            {
              label: 'Refresh Cookie Policy',
              value: 'HttpOnly • SameSite=Lax • /api/v1/auth',
              envKey: 'AUTH_COOKIE_SAME_SITE',
            },
            {
              label: 'Email Verification Required',
              value: 'Enabled',
              envKey: 'AUTH_REQUIRE_EMAIL_VERIFICATION',
            },
          ]}
        />

        <ConfigSection
          title="Rate Limiting Config"
          description="Abuse protection, API pagination ceilings, and upload limits."
          icon={Gauge}
          items={[
            {
              label: 'Login Attempt Limit',
              value: '5 attempts / 15 minutes',
              envKey: 'app.auth.rate-limit',
            },
            {
              label: 'Password Reset Token TTL',
              value: '30 minutes',
              envKey: 'app.auth.password-reset-ttl-minutes',
            },
            {
              label: 'Email Verification TTL',
              value: '24 hours (1,440 min)',
              envKey: 'app.auth.email-verification-ttl-minutes',
            },
            {
              label: 'Max Multipart Upload Size',
              value: '10 MB (12 MB request)',
              envKey: 'FILE_UPLOAD_DIR',
            },
            {
              label: 'API Base Endpoint & Page Cap',
              value: `${env.apiBaseUrl} (max 100/page)`,
              envKey: 'VITE_API_BASE_URL',
            },
          ]}
        />
      </div>
    </div>
  );
}
