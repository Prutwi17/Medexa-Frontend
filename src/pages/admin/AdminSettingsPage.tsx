import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Gauge, KeyRound, Pencil, Percent, ShieldCheck, Truck } from 'lucide-react';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  PageLoader,
  Textarea,
} from '@/components/ui';
import { useNotifications } from '@/components/ui/NotificationContext';
import { env } from '@/config/env';
import { catalogApi } from '@/features/catalog/catalogApi';
import { normalizeApiError } from '@/lib/errorHandler';

interface SettingItem {
  label: string;
  value: string;
  envKey?: string;
}

interface ClassificationRule {
  classificationCode: string;
  displayName: string;
  prescriptionRequired: boolean;
  defaultRxValidityDays: number;
  maxUnitsPerOrder: number;
  autoSubstitutionAllowed: boolean;
  requiresPharmacistLicenseCheck: boolean;
  warningText?: string | null;
  active: boolean;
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
        <Badge variant="neutral">Env Config</Badge>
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
  const queryClient = useQueryClient();
  const { notify } = useNotifications();
  const [editingRule, setEditingRule] = useState<ClassificationRule | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [rxRequired, setRxRequired] = useState(false);
  const [validityDays, setValidityDays] = useState('30');
  const [maxUnits, setMaxUnits] = useState('30');
  const [warningText, setWarningText] = useState('');

  const rulesQuery = useQuery({
    queryKey: ['admin', 'classification-rules'],
    queryFn: catalogApi.listClassificationRules,
  });

  const updateRuleMutation = useMutation({
    mutationFn: () => {
      if (!editingRule) throw new Error('No rule selected');
      return catalogApi.updateClassificationRule(editingRule.classificationCode, {
        displayName: displayName.trim(),
        prescriptionRequired: rxRequired,
        defaultRxValidityDays: Number(validityDays) || 30,
        maxUnitsPerOrder: Number(maxUnits) || 30,
        autoSubstitutionAllowed: editingRule.autoSubstitutionAllowed,
        requiresPharmacistLicenseCheck: editingRule.requiresPharmacistLicenseCheck,
        warningText: warningText.trim() || null,
        active: editingRule.active,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'classification-rules'] });
      setEditingRule(null);
      notify({ variant: 'success', title: 'Medicine rule updated' });
    },
    onError: (err) => notify({ variant: 'error', title: 'Update failed', message: normalizeApiError(err).message }),
  });

  const openEditRule = (rule: ClassificationRule) => {
    setEditingRule(rule);
    setDisplayName(rule.displayName);
    setRxRequired(rule.prescriptionRequired);
    setValidityDays(String(rule.defaultRxValidityDays));
    setMaxUnits(String(rule.maxUnitsPerOrder));
    setWarningText(rule.warningText ?? '');
  };

  const handleRuleSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateRuleMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-primary">System Settings &amp; Medicine Rules</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Manage medicine schedule rules and review active platform configuration.
        </p>
      </div>

      {/* Live Editable Medicine Classification Rules */}
      <Card>
        <CardHeader>
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand-700" aria-hidden="true" />
              <span>Medicine Schedule &amp; Order Limits</span>
            </CardTitle>
            <CardDescription>Configure prescription validity windows and maximum order quantities by schedule.</CardDescription>
          </div>
        </CardHeader>

        {rulesQuery.isLoading ? (
          <PageLoader message="Loading medicine rules..." />
        ) : rulesQuery.isError ? (
          <AlertBanner
            variant="error"
            title="Unable to load medicine rules"
            description={normalizeApiError(rulesQuery.error).message}
          />
        ) : (
          <div className="divide-y divide-border-subtle">
            {(rulesQuery.data ?? []).map((rule) => (
              <div key={rule.classificationCode} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-ink-primary">{rule.classificationCode}</span>
                    <span className="font-semibold text-ink-primary">{rule.displayName}</span>
                    <Badge variant={rule.prescriptionRequired ? 'warning' : 'success'}>
                      {rule.prescriptionRequired ? 'Rx Required' : 'OTC'}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Max {rule.maxUnitsPerOrder} units/order • Rx Validity: {rule.defaultRxValidityDays} days
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => openEditRule(rule)}
                >
                  Edit
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <ConfigSection
          title="Commission Rate & Checkout"
          description="Marketplace revenue split and checkout timing."
          icon={Percent}
          items={[
            { label: 'Platform Commission Rate', value: '10.00%', envKey: 'CHECKOUT_COMMISSION_PERCENT' },
            { label: 'Checkout Tax Rate', value: '5.00%', envKey: 'CHECKOUT_TAX_RATE_PERCENT' },
            { label: 'Stock Reservation TTL', value: '15 minutes', envKey: 'CHECKOUT_RESERVATION_TTL_MINUTES' },
            { label: 'Settlement Currency', value: 'INR (₹)', envKey: 'platform.currency' },
          ]}
        />

        <ConfigSection
          title="Delivery Config"
          description="Rider fees, service distance, and OTP rules."
          icon={Truck}
          items={[
            { label: 'Default Base Delivery Fee', value: '₹40.00', envKey: 'DELIVERY_DEFAULT_BASE_FEE' },
            { label: 'Per-Kilometer Fee', value: '₹8.00 / km', envKey: 'DELIVERY_PER_KM_FEE' },
            { label: 'Maximum Service Distance', value: '15.0 km', envKey: 'DELIVERY_MAX_DISTANCE_KM' },
            { label: 'Assignment Timeout', value: '120 seconds', envKey: 'DELIVERY_ACCEPTANCE_TIMEOUT_SECONDS' },
            { label: 'Delivery OTP Expiry', value: '15 minutes (max 3 attempts)', envKey: 'DELIVERY_OTP_EXPIRY_MINUTES' },
          ]}
        />

        <ConfigSection
          title="Authentication & Tokens"
          description="Session lifetimes and email verification rules."
          icon={KeyRound}
          items={[
            { label: 'JWT Issuer', value: 'medexa-api', envKey: 'app.jwt.issuer' },
            { label: 'Access Token Expiration', value: '15 minutes', envKey: 'JWT_ACCESS_EXPIRATION_MS' },
            { label: 'Refresh Token Expiration', value: '7 days', envKey: 'JWT_REFRESH_EXPIRATION_MS' },
            { label: 'Refresh Cookie Policy', value: 'HttpOnly • SameSite=Lax', envKey: 'AUTH_COOKIE_SAME_SITE' },
            { label: 'Email Verification Required', value: 'Enabled', envKey: 'AUTH_REQUIRE_EMAIL_VERIFICATION' },
          ]}
        />

        <ConfigSection
          title="API & Upload Limits"
          description="Rate limits and upload ceiling."
          icon={Gauge}
          items={[
            { label: 'Login Attempt Limit', value: '5 attempts / 15 minutes', envKey: 'app.auth.rate-limit' },
            { label: 'Password Reset Token TTL', value: '30 minutes', envKey: 'app.auth.password-reset-ttl-minutes' },
            { label: 'Email Verification TTL', value: '24 hours', envKey: 'app.auth.email-verification-ttl-minutes' },
            { label: 'Max Upload Size', value: '10 MB', envKey: 'FILE_UPLOAD_DIR' },
            { label: 'API Base Endpoint', value: env.apiBaseUrl, envKey: 'VITE_API_BASE_URL' },
          ]}
        />
      </div>

      <Modal
        open={Boolean(editingRule)}
        onClose={() => setEditingRule(null)}
        title={editingRule ? `Edit Rule — ${editingRule.classificationCode}` : 'Edit Rule'}
      >
        <form onSubmit={handleRuleSubmit} className="space-y-4">
          <Input label="Display Name" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Rx Validity (Days)"
              type="number"
              min={1}
              max={730}
              required
              value={validityDays}
              onChange={(e) => setValidityDays(e.target.value)}
            />
            <Input
              label="Max Units Per Order"
              type="number"
              min={1}
              max={500}
              required
              value={maxUnits}
              onChange={(e) => setMaxUnits(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-ink-primary cursor-pointer">
            <input
              type="checkbox"
              checked={rxRequired}
              onChange={(e) => setRxRequired(e.target.checked)}
              className="h-4 w-4 accent-brand-700"
            />
            <span>Requires Valid Prescription</span>
          </label>
          <Textarea label="Warning Note (Optional)" value={warningText} onChange={(e) => setWarningText(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditingRule(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={updateRuleMutation.isPending}>
              Save Rule
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
