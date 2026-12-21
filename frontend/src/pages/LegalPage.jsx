import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/ui/BrandLogo.jsx';
import Card from '../components/ui/Card.jsx';
import Footer from '../components/ui/Footer.jsx';
import LanguageToggle from '../components/ui/LanguageToggle.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { useSiteSettings } from '../hooks/useSiteSettings.js';
import { formatFCFA } from '../utils/format.js';

function getLegalContent(t, siteName, minWithdrawal, maxPerDay) {
  return {
    terms: {
      title: t('legal.termsTitle'),
      updated: t('legal.updated'),
      sections: [
        {
          heading: t('legal.termsS1H'),
          body: t('legal.termsS1B', { siteName }),
        },
        {
          heading: t('legal.termsS2H'),
          body: t('legal.termsS2B'),
        },
        {
          heading: t('legal.termsS3H'),
          body: t('legal.termsS3B', { min: formatFCFA(minWithdrawal), max: maxPerDay }),
        },
      ],
    },
    privacy: {
      title: t('legal.privacyTitle'),
      updated: t('legal.updated'),
      sections: [
        {
          heading: t('legal.privacyS1H'),
          body: t('legal.privacyS1B'),
        },
        {
          heading: t('legal.privacyS2H'),
          body: t('legal.privacyS2B'),
        },
      ],
    },
    risk: {
      title: t('legal.riskTitle'),
      updated: t('legal.updated'),
      sections: [
        {
          heading: t('legal.riskS1H'),
          body: t('legal.riskS1B'),
        },
        {
          heading: t('legal.riskS2H'),
          body: t('legal.riskS2B'),
        },
      ],
    },
  };
}

export default function LegalPage({ docKey = 'terms' }) {
  const { settings } = useSiteSettings();
  const { t } = useLanguage();
  const content = getLegalContent(
    t,
    settings?.siteName || 'NovaInvest',
    settings?.minWithdrawal ?? '1000',
    settings?.maxWithdrawalsPerDay ?? 2,
  );
  const doc = content[docKey] || content.terms;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/">
            <BrandLogo size="sm" />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageToggle responsive />
            <ThemeToggle size="responsive" />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--brand-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t('common.home')}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 py-12">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
          {t('legal.eyebrow', { date: doc.updated })}
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
          {doc.title}
        </h1>

        <Card className="mt-8 p-6 sm:p-8 space-y-6">
          {doc.sections.map((s) => (
            <section key={s.heading} className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {s.heading}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{s.body}</p>
            </section>
          ))}
        </Card>
      </main>

      <Footer />
    </div>
  );
}
