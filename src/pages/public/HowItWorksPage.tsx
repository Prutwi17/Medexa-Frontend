import { CheckCircle2, ClipboardCheck, CreditCard, PackageCheck } from 'lucide-react';
import { Card, CardDescription, CardTitle } from '@/components/ui';

const STEPS = [
  {
    icon: ClipboardCheck,
    title: '1. Search & Add Medicines',
    description:
      'Browse medicines from verified pharmacies and upload a prescription when required.',
  },
  {
    icon: CreditCard,
    title: '2. Quick Checkout',
    description:
      'Select your delivery address, apply any coupon, and pay securely in one checkout.',
  },
  {
    icon: PackageCheck,
    title: '3. Pharmacy Preparation',
    description:
      'The pharmacy verifies your order, packs your medicines, and assigns a delivery rider.',
  },
  {
    icon: CheckCircle2,
    title: '4. Doorstep Delivery',
    description:
      'Track your order live, share the delivery OTP at arrival, and download your invoice.',
  },
];

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold text-ink-primary sm:text-3xl">How Medexa Works</h1>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <Card key={step.title} elevated>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--medexa-radius-md)] bg-brand-100 text-brand-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle className="mt-3.5">{step.title}</CardTitle>
              <CardDescription className="mt-1.5 leading-relaxed">
                {step.description}
              </CardDescription>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
