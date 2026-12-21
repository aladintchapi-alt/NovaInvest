import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/ui/BrandLogo.jsx';
import Card from '../components/ui/Card.jsx';
import Footer from '../components/ui/Footer.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import { useSiteSettings } from '../hooks/useSiteSettings.js';
import { formatFCFA } from '../utils/format.js';

function getLegalContent(siteName, minWithdrawal, maxPerDay) {
  return {
    terms: {
      title: 'Conditions générales d’utilisation',
      updated: 'Décembre 2026',
      sections: [
        {
          heading: '1. Objet du service',
          body: `${siteName} met à disposition une interface de gestion de souscriptions à durée déterminée (48 jours par cycle contractuel) et de suivi des validations quotidiennes associées.`,
        },
        {
          heading: '2. Conditions d’accès',
          body: 'L’inscription requiert un nom d’utilisateur unique et un numéro de téléphone mobile camerounais valide. Chaque utilisateur est responsable de la confidentialité de ses identifiants.',
        },
        {
          heading: '3. Retraits et vérifications',
          body: `Les demandes de retrait sont soumises à un seuil minimum configurable (${formatFCFA(minWithdrawal)}) et à une limite de ${maxPerDay} demande(s) par jour calendaire. Le nom complet du titulaire du compte bénéficiaire doit correspondre au numéro Mobile Money fourni.`,
        },
      ],
    },
    privacy: {
      title: 'Politique de confidentialité',
      updated: 'Décembre 2026',
      sections: [
        {
          heading: '1. Données collectées',
          body: 'Nous collectons uniquement les données nécessaires à l’exécution du service : nom d’utilisateur, numéro de téléphone, historique des souscriptions, validations de tâches et demandes de retrait.',
        },
        {
          heading: '2. Sécurité et conservation',
          body: 'Les mots de passe sont hachés de manière irréversible. Les communications API utilisent des jetons signés et les écritures financières sont journalisées sur base PostgreSQL.',
        },
      ],
    },
    risk: {
      title: 'Avertissement sur les risques',
      updated: 'Décembre 2026',
      sections: [
        {
          heading: '1. Nature des engagements',
          body: 'Tout engagement financier comporte un risque de perte en capital. Les montants journaliers et totaux affichés sur chaque contrat supposent le respect complet des validations quotidiennes sur la durée prévue.',
        },
        {
          heading: '2. Prudence financière',
          body: 'N’engagez jamais de fonds dont vous avez un besoin immédiat pour vos dépenses essentielles. Consultez les règles de retrait et les éventuels frais applicables avant toute souscription.',
        },
      ],
    },
  };
}

export default function LegalPage({ docKey = 'terms' }) {
  const { settings } = useSiteSettings();
  const content = getLegalContent(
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
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--brand-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Accueil
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 py-12">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
          Conformité • Mise à jour {doc.updated}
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
