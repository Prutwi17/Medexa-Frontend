import { Badge, Card } from '@/components/ui';

const FAQ_ITEMS = [
  {
    q: 'Which medicines require a prescription?',
    a: 'Medicines marked with an Rx badge require a valid doctor prescription. OTC medicines and wellness items can be ordered directly without a prescription.',
  },
  {
    q: 'How are prescriptions checked?',
    a: 'Licensed partner pharmacies review your uploaded prescription before preparing and dispatching your order.',
  },
  {
    q: 'Does Medexa substitute prescribed medicines?',
    a: 'No. Your order is fulfilled with the exact medicine and strength you selected.',
  },
  {
    q: 'Why is my cart grouped by pharmacy?',
    a: 'When you order items supplied by different partner pharmacies, each pharmacy prepares and delivers its items separately.',
  },
  {
    q: 'How can I check if delivery is available in my area?',
    a: 'Enter your PIN code on the Home page or save a delivery address in your account to see serviceable pharmacies and delivery fees.',
  },
  {
    q: 'What file formats are accepted for prescriptions?',
    a: 'You can upload PDF, JPEG, PNG, or WEBP files up to 10 MB.',
  },
];

export function HelpFaqPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="max-w-2xl">
        <Badge variant="brand">Help Center</Badge>
        <h1 className="mt-3 text-3xl font-bold text-ink-primary">Help &amp; FAQ</h1>
      </div>

      <section aria-labelledby="faq-section-heading" className="mt-8 space-y-3">
        <h2 id="faq-section-heading" className="text-lg font-bold text-ink-primary">
          Frequently Asked Questions
        </h2>

        {FAQ_ITEMS.map((item) => (
          <Card key={item.q} padding="none" className="overflow-hidden">
            <details className="medexa-faq-details group">
              <summary className="medexa-faq-summary flex items-center gap-3 px-5 py-4 text-sm font-semibold text-ink-primary hover:bg-surface-soft">
                <span>{item.q}</span>
              </summary>
              <div className="medexa-faq-content border-t border-border-subtle px-5 py-4 text-sm leading-relaxed text-ink-secondary">
                <p>{item.a}</p>
              </div>
            </details>
          </Card>
        ))}
      </section>
    </div>
  );
}
