import { motion } from 'framer-motion';
import { ArrowRight, Check, Lock, Shield, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Footer from '../components/ui/Footer.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { formatFCFA } from '../utils/format.js';
import { REFERENCE_PACKS } from '../utils/packs.js';

const MOTION_EASE = [0.22, 1, 0.36, 1];

export default function LandingPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [packs, setPacks] = useState(REFERENCE_PACKS);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/packs')
      .then(({ data }) => {
        if (active && Array.isArray(data?.data?.packs) && data.data.packs.length > 0) {
          setPacks(data.data.packs);
        }
      })
      .catch(() => {
        // Silent fallback to reference packs for public preview
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-[#F5F5F4] flex flex-col">
      {/* Sticky Minimal Navbar */}
      <header
        className={`sticky top-0 z-40 transition-colors duration-200 ${
          scrolled
            ? 'bg-[#0A0B0D]/95 border-b border-[#22262C]'
            : 'bg-[#0A0B0D] border-b border-transparent'
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="font-display text-xl font-medium tracking-tight text-[#F5F5F4]">
            NovaInvest
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm text-[#8A8F98]">
            <a href="#offres" className="hover:text-[#F5F5F4] transition-colors">
              Offres
            </a>
            <a href="#fonctionnement" className="hover:text-[#F5F5F4] transition-colors">
              Fonctionnement
            </a>
            <a href="#securite" className="hover:text-[#F5F5F4] transition-colors">
              Sécurité
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to={isAdmin ? '/admin/dashboard' : '/dashboard'}>
                <Button size="sm">
                  {isAdmin ? 'Console Admin' : 'Mon espace'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-[#8A8F98] hover:text-[#F5F5F4] px-3 py-2 transition-colors"
                >
                  Connexion
                </Link>
                <Link to="/register">
                  <Button size="sm">Ouvrir un compte</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Editorial Hero */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-16 pb-20 sm:pt-24 sm:pb-28">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: MOTION_EASE }}
            className="max-w-3xl"
          >
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C9A96A]">
              Gestion de souscriptions • Cameroun
            </p>
            <h1 className="mt-4 font-display text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.08] text-[#F5F5F4]">
              La gestion de capital privée, accessible par Mobile Money.
            </h1>
            <p className="mt-6 max-w-2xl text-base sm:text-lg text-[#8A8F98] leading-relaxed">
              Souscrivez à des contrats à échéance définie de 48 jours, validez vos opérations
              quotidiennes selon un calendrier précis et retirez vos avoirs sur Orange Money ou
              MTN MoMo.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link to={isAuthenticated ? (isAdmin ? '/admin/dashboard' : '/dashboard') : '/register'}>
                <Button size="lg">
                  {isAuthenticated
                    ? isAdmin
                      ? 'Accéder à la console admin'
                      : 'Accéder à mon tableau de bord'
                    : 'Ouvrir un compte'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#offres">
                <Button variant="secondary" size="lg">
                  Consulter les offres
                </Button>
              </a>
            </div>
          </motion.div>

          {/* Key Credible Figures Strip */}
          <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 border-t border-b border-[#22262C] divide-y sm:divide-y-0 sm:divide-x divide-[#22262C]">
            <div className="py-6 sm:pr-8">
              <p className="text-xs uppercase tracking-wider text-[#8A8F98]">Ticket d’entrée</p>
              <p className="mt-1.5 font-display text-2xl sm:text-3xl text-[#F5F5F4] tabular-nums">
                3 000 FCFA
              </p>
            </div>
            <div className="py-6 sm:px-8">
              <p className="text-xs uppercase tracking-wider text-[#8A8F98]">Durée contractuelle</p>
              <p className="mt-1.5 font-display text-2xl sm:text-3xl text-[#F5F5F4] tabular-nums">
                48 jours
              </p>
            </div>
            <div className="py-6 sm:pl-8">
              <p className="text-xs uppercase tracking-wider text-[#8A8F98]">Règlement local</p>
              <p className="mt-1.5 font-display text-2xl sm:text-3xl text-[#F5F5F4]">
                Orange & MTN MoMo
              </p>
            </div>
          </div>
        </section>

        {/* Offers Section (ZERO Percentages) */}
        <section id="offres" className="border-t border-[#22262C] bg-[#111316]/40 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#C9A96A]">
                Gamme de contrats
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-normal text-[#F5F5F4]">
                Six niveaux d’engagement clairs
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#8A8F98]">
                Chaque offre indique exactement le capital engagé, le versement journalier et le
                montant total à l’échéance des 48 jours.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {packs.map((pack) => (
                <Card
                  key={pack.id || pack.slug}
                  className="p-6 flex flex-col justify-between hover:border-[#30353D] transition-colors duration-200"
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-[#22262C] pb-4">
                      <h3 className="font-display text-xl font-normal text-[#F5F5F4]">
                        {pack.name}
                      </h3>
                      <span className="text-xs text-[#8A8F98] tabular-nums">
                        {pack.durationDays} jours
                      </span>
                    </div>

                    <div className="mt-5">
                      <p className="text-xs text-[#8A8F98]">Souscription</p>
                      <p className="mt-1 font-display text-3xl text-[#F5F5F4] tabular-nums">
                        {formatFCFA(pack.price)}
                      </p>
                    </div>

                    <dl className="mt-6 space-y-3 border-t border-[#22262C] pt-4 text-sm">
                      <div className="flex items-center justify-between">
                        <dt className="text-[#8A8F98]">Gain journalier</dt>
                        <dd className="font-medium text-[#2FBF8F] tabular-nums">
                          {formatFCFA(pack.dailyReward)} / j
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-[#8A8F98]">Total à l’échéance</dt>
                        <dd className="font-medium text-[#F5F5F4] tabular-nums">
                          {formatFCFA(pack.totalExpectedReturn)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-[#8A8F98]">Rythme quotidien</dt>
                        <dd className="text-[#F5F5F4] tabular-nums">
                          {pack.dailyClicksRequired} validations / {pack.clickCooldownHours}h
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-[#8A8F98]">Prime parrainage</dt>
                        <dd className="text-[#C9A96A] tabular-nums">
                          {formatFCFA(pack.referralBonus)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <Link to={isAuthenticated ? '/packs' : '/register'} className="mt-6 block">
                    <Button variant="secondary" className="w-full">
                      Souscrire à {pack.name}
                    </Button>
                  </Link>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="fonctionnement" className="border-t border-[#22262C] py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#C9A96A]">
                Processus opérationnel
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-normal text-[#F5F5F4]">
                Trois étapes vérifiables
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  num: '01',
                  title: 'Activation Mobile Money',
                  text: 'Sélectionnez un ou plusieurs packs et confirmez le règlement via Orange Money ou MTN MoMo. Votre souscription devient active dès réception du webhook opérateur.',
                },
                {
                  num: '02',
                  title: 'Validations quotidiennes',
                  text: 'Effectuez vos 6 validations espacées de 4 heures dans le centre de tâches. Chaque validation crédite exactement un sixième du gain journalier au centime près.',
                },
                {
                  num: '03',
                  title: 'Retraits encadrés',
                  text: 'À partir de 1 000 FCFA, demandez un versement sur votre numéro Orange Money ou MTN MoMo. En cas de rejet, le montant est recrédité immédiatement.',
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className="border-t border-[#22262C] pt-6 space-y-3"
                >
                  <span className="font-display text-sm text-[#C9A96A] tabular-nums">
                    {step.num}
                  </span>
                  <h3 className="font-display text-xl font-normal text-[#F5F5F4]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#8A8F98] leading-relaxed">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Trust & Security */}
        <section id="securite" className="border-t border-[#22262C] bg-[#111316]/40 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#C9A96A]">
                Sécurité & Conformité
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-normal text-[#F5F5F4]">
                Intégrité financière et traçabilité
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#8A8F98] leading-relaxed">
                Chaque mouvement — dépôt, rémunération de tâche, commission de parrainage ou
                demande de retrait — est exécuté dans une transaction base de données atomique et
                horodatée.
              </p>
            </div>

            <div className="space-y-4">
              {[
                {
                  icon: Shield,
                  title: 'Transactions atomiques & verrouillage serveur',
                  desc: 'Protection contre les doubles dépenses, validations concurrentes et rejeux de webhooks.',
                },
                {
                  icon: Smartphone,
                  title: 'Règlements vérifiés par bénéficiaire',
                  desc: 'Vérification du nom complet du titulaire du compte Mobile Money avant exécution manuelle.',
                },
                {
                  icon: Lock,
                  title: 'Transparence des seuils et délais',
                  desc: 'Seuil minimum de 1 000 FCFA, plafond de 2 retraits par jour et historique consultable en continu.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.title} className="p-4 flex items-start gap-4">
                    <div className="h-9 w-9 shrink-0 rounded-[8px] border border-[#22262C] bg-[#16191D] flex items-center justify-center text-[#C9A96A]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-sans text-sm font-semibold text-[#F5F5F4]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#8A8F98] leading-relaxed">{item.desc}</p>
                    </div>
                  </Card>
                );
              })}

              <div className="pt-2 flex items-center gap-2 text-xs text-[#8A8F98]">
                <Check className="h-3.5 w-3.5 text-[#2FBF8F]" />
                <span>Support client joignable directement par email et WhatsApp administrateur.</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
