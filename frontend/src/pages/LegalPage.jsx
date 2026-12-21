import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '../components/ui/Card.jsx';
import Footer from '../components/ui/Footer.jsx';

const LEGAL_CONTENT = {
  terms: {
    title: 'Conditions générales d’utilisation',
    updated: 'Décembre 2026',
    sections: [
      {
        heading: '1. Objet du service',
        body: 'NovaInvest met à disposition une interface de gestion de souscriptions à durée déterminée (48 jours par cycle contractuel) et de suivi des validations quotidiennes associées.',
      },
      {
        heading: '2. Conditions d’accès',
        body: 'L’inscription requiert un nom d’utilisateur unique et un numéro de téléphone mobile camerounais valide. Chaque utilisateur est responsable de la confidentialité de ses identifiants.',
      },
      {
        heading: '3. Retraits et vérifications',
        body: 'Les demandes de retrait sont soumises à un seuil minimum configurable (1 000 FCFA par défaut) et à une limite de 2 demandes par jour calendaire. Le nom complet du titulaire du compte bénéficiaire doit correspondre au numéro Mobile Money fourni.',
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

export default function LegalPage({ docKey = 'terms' }) {
  const doc = LEGAL_CONTENT[docKey] || LEGAL_CONTENT.terms;

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-[#F5F5F4] flex flex-col">
      <header className="border-b border-[#22262C] bg-[#0A0B0D]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="font-display text-lg text-[#F5F5F4]">
            NovaInvest
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8A8F98] hover:text-[#F5F5F4]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour à l’accueil
          </Link>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 py-12">
        <p className="text-xs uppercase tracking-wider text-[#C9A96A]">
          Conformité • Mise à jour {doc.updated}
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-normal text-[#F5F5F4]">
          {doc.title}
        </h1>

        <Card className="mt-8 p-6 sm:p-8 space-y-6">
          {doc.sections.map((s) => (
            <section key={s.heading} className="space-y-2">
              <h2 className="font-sans text-base font-semibold text-[#F5F5F4]">{s.heading}</h2>
              <p className="text-sm text-[#8A8F98] leading-relaxed">{s.body}</p>
            </section>
          ))}
        </Card>
      </main>

      <Footer />
    </div>
  );
}
