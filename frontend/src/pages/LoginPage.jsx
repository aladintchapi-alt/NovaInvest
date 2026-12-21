import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import BrandLogo from '../components/ui/BrandLogo.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Input from '../components/ui/Input.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useSiteSettings } from '../hooks/useSiteSettings.js';
import { getApiErrorMessage } from '../utils/format.js';

export default function LoginPage() {
  const { login, enterDemoMode } = useAuth();
  const { settings } = useSiteSettings();
  const siteName = settings?.siteName || 'NovaInvest';
  const navigate = useNavigate();
  const location = useLocation();
  const requestedFrom = location.state?.from?.pathname;

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiOffline, setApiOffline] = useState(false);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const checkHealth = useCallback(async () => {
    setCheckingHealth(true);
    try {
      await api.get('/health', { timeout: 8000 });
      setApiOffline(false);
    } catch (err) {
      if (!err?.response) {
        setApiOffline(true);
      }
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/health', { timeout: 8000 })
      .then(() => {
        if (active) setApiOffline(false);
      })
      .catch((err) => {
        if (active && !err?.response) {
          setApiOffline(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      toast.error('Veuillez renseigner vos identifiants.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedUser = await login({
        identifier: identifier.trim(),
        password,
      });
      setApiOffline(false);
      toast.success(`Connexion confirmée, @${loggedUser.username}`);

      if (loggedUser.role === 'ADMIN') {
        const target = requestedFrom?.startsWith('/admin') ? requestedFrom : '/admin/dashboard';
        navigate(target, { replace: true });
      } else {
        const target =
          requestedFrom && !requestedFrom.startsWith('/admin') ? requestedFrom : '/dashboard';
        navigate(target, { replace: true });
      }
    } catch (err) {
      if (!err?.response) {
        setApiOffline(true);
        toast.error('Serveur backend injoignable sur http://localhost:5000/api.');
      } else {
        toast.error(getApiErrorMessage(err, 'Identifiants invalides.'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleDemoPreview(role) {
    enterDemoMode(role);
    toast.success(`Aperçu UI activé (Mode Démo ${role})`);
    navigate(role === 'ADMIN' ? '/admin/dashboard' : '/dashboard', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Showcase Panel */}
      <div className="hidden lg:flex lg:col-span-5 wallet-hero-card rounded-none p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl"
        />
        <Link to="/" className="relative z-10 w-fit">
          <BrandLogo inverted />
        </Link>

        <div className="relative z-10 space-y-6">
          <h2 className="font-display text-3xl xl:text-4xl font-bold leading-tight text-white">
            Votre portefeuille Mobile Money, clair et réactif.
          </h2>
          <p className="text-sm xl:text-base text-slate-200 leading-relaxed">
            Suivez vos contrats de 48 jours, validez vos 6 tâches quotidiennes et demandez vos
            retraits Orange Money ou MTN MoMo en quelques secondes.
          </p>

          <ul className="space-y-3.5 pt-2 text-sm text-slate-100">
            {[
              { icon: ShieldCheck, text: 'Transactions atomiques & jetons JWT sécurisés' },
              { icon: Smartphone, text: 'Dépôts & retraits Orange Money / MTN MoMo' },
              { icon: CheckCircle2, text: 'Console de supervision dédiée aux administrateurs' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.text} className="flex items-center gap-3">
                  <span className="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center text-emerald-300 shrink-0">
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
          className="mx-auto w-full max-w-md my-8"
        >
          <div className="lg:hidden mb-6 flex justify-center">
            <BrandLogo />
          </div>

          <Card className="p-6 sm:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
                Accès sécurisé
              </p>
              <h1 className="mt-1.5 font-display text-3xl font-bold text-[var(--text-primary)]">
                Connexion
              </h1>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Accédez à votre espace client ou à la console d’administration.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                id="login-identifier"
                label="Identifiant ou téléphone Cameroun"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="677112233 ou username"
                autoComplete="username"
              />

              <Input
                id="login-password"
                label="Mot de passe"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Votre mot de passe"
                autoComplete="current-password"
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1"
                    aria-label="Afficher ou masquer le mot de passe"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />

              <Button type="submit" loading={submitting} size="lg" className="w-full mt-2">
                {submitting ? 'Vérification...' : 'Se connecter'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="mt-6 border-t border-[var(--border-subtle)] pt-5 text-center text-xs text-[var(--text-secondary)]">
              Pas encore de compte ?{' '}
              <Link to="/register" className="font-semibold text-[var(--brand-primary)] hover:underline">
                Ouvrir un compte gratuit
              </Link>
            </p>

            {apiOffline && (
              <div className="mt-5 rounded-xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--brand-gold)]">
                    <WifiOff className="h-4 w-4 shrink-0" />
                    <span>API backend injoignable</span>
                  </div>
                  <button
                    type="button"
                    disabled={checkingHealth}
                    onClick={checkHealth}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <RefreshCw className={`h-3 w-3 ${checkingHealth ? 'animate-spin' : ''}`} />
                    Réessayer
                  </button>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Vérifiez que <code className="font-semibold text-[var(--text-primary)]">npm run dev</code> tourne dans{' '}
                  <code className="font-semibold text-[var(--text-primary)]">/backend</code> (port 5000) ou ouvrez un aperçu UI :
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button size="sm" variant="secondary" onClick={() => handleDemoPreview('USER')}>
                    Démo Client
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => handleDemoPreview('ADMIN')}>
                    Démo Admin
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </motion.div>

        <div className="text-center text-[11px] text-[var(--text-muted)]">
          Connexion protégée par jeton JWT • {siteName}
        </div>
      </div>
    </div>
  );
}
