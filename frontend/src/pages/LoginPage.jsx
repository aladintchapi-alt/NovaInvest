import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Eye, EyeOff, RefreshCw, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Input from '../components/ui/Input.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { getApiErrorMessage } from '../utils/format.js';

export default function LoginPage() {
  const { login, enterDemoMode } = useAuth();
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
    <div className="min-h-screen bg-[#0A0B0D] text-[#F5F5F4] flex flex-col justify-between p-4 sm:p-6">
      <div className="mx-auto w-full max-w-md pt-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8A8F98] hover:text-[#F5F5F4] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          NovaInvest
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto w-full max-w-md my-8"
      >
        <Card className="p-6 sm:p-8">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[#C9A96A]">Accès sécurisé</p>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-normal text-[#F5F5F4]">
              Connexion
            </h1>
            <p className="mt-1.5 text-sm text-[#8A8F98]">
              Connectez-vous à votre espace client ou à la console d’administration.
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
                  className="text-[#8A8F98] hover:text-[#F5F5F4] cursor-pointer p-1"
                  aria-label="Afficher ou masquer le mot de passe"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />

            <Button type="submit" loading={submitting} className="w-full mt-2">
              {submitting ? 'Vérification...' : 'Se connecter'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-6 border-t border-[#22262C] pt-5 text-center text-xs text-[#8A8F98]">
            Pas encore de compte ?{' '}
            <Link to="/register" className="font-medium text-[#C9A96A] hover:text-[#D8BA7E]">
              Ouvrir un compte
            </Link>
          </p>

          {apiOffline && (
            <div className="mt-5 rounded-[8px] border border-[#C9A96A]/40 bg-[#16191D] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#C9A96A]">
                  <WifiOff className="h-4 w-4 shrink-0" />
                  <span>API backend injoignable</span>
                </div>
                <button
                  type="button"
                  disabled={checkingHealth}
                  onClick={checkHealth}
                  className="inline-flex items-center gap-1 text-[11px] text-[#8A8F98] hover:text-[#F5F5F4] cursor-pointer"
                >
                  <RefreshCw className={`h-3 w-3 ${checkingHealth ? 'animate-spin' : ''}`} />
                  Réessayer
                </button>
              </div>
              <p className="text-[11px] text-[#8A8F98]">
                Vérifiez que <code className="text-[#F5F5F4]">npm run dev</code> tourne dans{' '}
                <code className="text-[#F5F5F4]">/backend</code> (port 5000) ou testez l’aperçu UI :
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

      <div className="mx-auto w-full max-w-md text-center pb-2 text-[11px] text-[#5C616A]">
        Connexion sécurisée par jeton JWT • Support : support@novainvest.cm
      </div>
    </div>
  );
}
