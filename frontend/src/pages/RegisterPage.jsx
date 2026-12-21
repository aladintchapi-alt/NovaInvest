import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Gift,
  Smartphone,
} from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Badge from '../components/ui/Badge.jsx';
import BrandLogo from '../components/ui/BrandLogo.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Input from '../components/ui/Input.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useSiteSettings } from '../hooks/useSiteSettings.js';
import {
  formatFCFA,
  getApiErrorMessage,
  isValidCameroonPhone,
  normalizeCameroonPhone,
} from '../utils/format.js';

export default function RegisterPage() {
  const { register } = useAuth();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const refFromUrl = (searchParams.get('ref') || '').trim().toUpperCase();

  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState(refFromUrl);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const phoneEntered = phone.trim().length > 0;
  const phoneValid = isValidCameroonPhone(phone);

  async function handleSubmit(e) {
    e.preventDefault();

    if (username.trim().length < 3) {
      toast.error('Le nom d’utilisateur doit contenir au moins 3 caractères.');
      return;
    }
    if (!phoneValid) {
      toast.error('Numéro camerounais invalide (ex: 677112233 ou +237 677 112 233).');
      return;
    }
    if (password.length < 6) {
      toast.error('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas.');
      return;
    }

    setSubmitting(true);
    try {
      const createdUser = await register({
        username: username.trim(),
        phone: normalizeCameroonPhone(phone),
        password,
        ...(referralCode.trim() && { referralCode: referralCode.trim().toUpperCase() }),
      });
      toast.success(`Compte créé pour @${createdUser.username}`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Impossible de finaliser l'inscription."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Showcase Panel */}
      <div className="hidden lg:flex lg:col-span-5 wallet-hero-card rounded-none p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl"
        />
        <Link to="/" className="relative z-10 w-fit">
          <BrandLogo inverted />
        </Link>

        <div className="relative z-10 space-y-6">
          <h2 className="font-display text-3xl xl:text-4xl font-bold leading-tight text-white">
            Démarrez dès 3 000 FCFA sur 48 jours.
          </h2>
          <p className="text-sm xl:text-base text-slate-200 leading-relaxed">
            Ouvrez votre compte gratuitement et accédez à six contrats adaptés à votre budget,
            gérés entièrement par Mobile Money.
          </p>
          <ul className="space-y-3.5 text-sm text-slate-100">
            {[
              { icon: Smartphone, text: 'Inscription rapide avec votre numéro 6XXXXXXXX' },
              {
                icon: CheckCircle2,
                text: `Retraits possibles dès ${formatFCFA(settings?.minWithdrawal ?? 1000)} (${settings?.maxWithdrawalsPerDay ?? 2}/jour)`,
              },
              { icon: Gift, text: 'Lien de parrainage débloqué dès votre premier pack' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.text} className="flex items-center gap-3">
                  <span className="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center text-amber-300 shrink-0">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span>{item.text}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-slate-300">
          Support : support@novainvest.cm
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-between p-4 sm:p-8">
        <div className="flex items-center justify-between max-w-md lg:max-w-lg mx-auto w-full">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--brand-primary)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour à l’accueil
          </Link>
          <ThemeToggle />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-md my-6"
        >
          <div className="lg:hidden mb-6 flex justify-center">
            <BrandLogo />
          </div>

          <Card className="p-6 sm:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
                Ouverture de compte
              </p>
              <h1 className="mt-1.5 font-display text-3xl font-bold text-[var(--text-primary)]">
                Inscription
              </h1>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Créez votre compte en quelques secondes avec votre numéro Cameroun.
              </p>
            </div>

            {refFromUrl && (
              <div className="mt-4">
                <Badge tone="gain">
                  <Check className="h-3 w-3" />
                  Code parrain appliqué : <span className="font-mono">{refFromUrl}</span>
                </Badge>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                id="reg-username"
                label="Nom d’utilisateur"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ex: samuel_cm"
                autoComplete="username"
              />

              <Input
                id="reg-phone"
                label="Téléphone Cameroun (Orange / MTN)"
                hint={
                  phoneEntered
                    ? phoneValid
                      ? 'Format valide (+237)'
                      : '9 chiffres commençant par 6'
                    : '6XXXXXXXX'
                }
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="677 11 22 33"
                autoComplete="tel"
                className="tabular-nums"
                error={
                  phoneEntered && !phoneValid ? 'Format attendu : 6XXXXXXXX ou +2376XXXXXXXX' : ''
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  id="reg-password"
                  label="Mot de passe"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 car."
                  autoComplete="new-password"
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1"
                      aria-label="Afficher le mot de passe"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  }
                />

                <Input
                  id="reg-confirm"
                  label="Confirmation"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirmer"
                  autoComplete="new-password"
                />
              </div>

              <Input
                id="reg-ref"
                label="Code de parrainage (optionnel)"
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                placeholder="ex: NOVA12AB34"
                className="font-mono uppercase placeholder:font-sans placeholder:normal-case"
              />

              <Button type="submit" loading={submitting} size="lg" className="w-full mt-2">
                {submitting ? 'Création en cours...' : 'Créer mon compte'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="mt-6 border-t border-[var(--border-subtle)] pt-5 text-center text-xs text-[var(--text-secondary)]">
              Déjà inscrit ?{' '}
              <Link to="/login" className="font-semibold text-[var(--brand-primary)] hover:underline">
                Se connecter
              </Link>
            </p>
          </Card>
        </motion.div>

        <div className="text-center text-[11px] text-[var(--text-muted)]">
          En ouvrant un compte, vous acceptez nos{' '}
          <Link to="/legal/terms" className="underline hover:text-[var(--text-primary)]">
            conditions générales
          </Link>{' '}
          et notre{' '}
          <Link to="/legal/risk" className="underline hover:text-[var(--text-primary)]">
            avertissement sur les risques
          </Link>
          .
        </div>
      </div>
    </div>
  );
}
