import { Building2, FileCheck2, Lock, ShieldCheck, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, CardDescription, CardTitle } from '@/components/ui';
import { ROUTES } from '@/config/routes';

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Licensed Pharmacies',
    description:
      'Every pharmacy on Medexa is verified with a valid retail drug license and registered pharmacist.',
  },
  {
    icon: FileCheck2,
    title: 'Prescription Verification',
    description:
      'Prescription medicines require a valid doctor prescription reviewed before dispatch.',
  },
  {
    icon: Truck,
    title: 'Tracked Delivery',
    description:
      'Real-time status updates from pharmacy packing to doorstep delivery.',
  },
  {
    icon: Lock,
    title: 'OTP-Confirmed Handover',
    description:
      'Deliveries are completed with customer OTP verification for safe handover.',
  },
];

export function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <header className="max-w-3xl">
        <Badge variant="brand" icon={<Building2 className="h-3.5 w-3.5" />}>
          About Medexa
        </Badge>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink-primary sm:text-4xl">
          Genuine medicines from trusted local pharmacies.
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-secondary">
          Medexa connects patients with verified community pharmacies for reliable doorstep
          medicine delivery.
        </p>
      </header>

      <section aria-labelledby="pillars-heading" className="grid gap-5 sm:grid-cols-2">
        <h2 id="pillars-heading" className="visually-hidden">
          Why Medexa
        </h2>
        {TRUST_PILLARS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="h-full">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--medexa-radius-md)] bg-brand-100 text-brand-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle className="mt-3">{item.title}</CardTitle>
              <CardDescription className="mt-1.5 text-sm leading-relaxed">
                {item.description}
              </CardDescription>
            </Card>
          );
        })}
      </section>

      <Card className="bg-surface-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-lg font-bold text-ink-primary">Exact Prescribed Medicines</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Medicines are dispensed strictly as prescribed by your doctor.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={ROUTES.MEDICINES}>
              <Button>Explore Catalog</Button>
            </Link>
            <Link to={ROUTES.PHARMACIES}>
              <Button variant="outline">Verified Pharmacies</Button>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
