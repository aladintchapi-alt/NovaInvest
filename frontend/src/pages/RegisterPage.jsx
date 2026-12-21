import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Input from '../components/ui/Input.jsx';
import { useAuth } from '../hooks/useAuth.js';
import {
  getApiErrorMessage,
  isValidCameroonPhone,
  normalizeCameroonPhone,
} from '../utils/format.js';

export default function RegisterPage() {
  const { register } = useAuth();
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
            <p className="text-xs uppercase tracking-[0.14em] text-[#C9A96A]">
              Ouverture de compte
            </p>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-normal text-[#F5F5F4]">
              Inscription
            </h1>
            <p className="mt-1.5 text-sm text-[#8A8F98]">
              Renseignez votre identifiant et votre numéro Mobile Money camerounais.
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
                    className="text-[#8A8F98] hover:text-[#F5F5F4] cursor-pointer p-1"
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

            <Button type="submit" loading={submitting} className="w-full mt-2">
              {submitting ? 'Création en cours...' : 'Créer mon compte'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-6 border-t border-[#22262C] pt-5 text-center text-xs text-[#8A8F98]">
            Déjà inscrit ?{' '}
            <Link to="/login" className="font-medium text-[#C9A96A] hover:text-[#D8BA7E]">
              Se connecter
            </Link>
          </p>
        </Card>
      </motion.div>

      <div className="mx-auto w-full max-w-md text-center pb-2 text-[11px] text-[#5C616A]">
        En ouvrant un compte, vous acceptez nos{' '}
        <Link to="/legal/terms" className="underline hover:text-[#8A8F98]">
          conditions générales
        </Link>{' '}
        et notre{' '}
        <Link to="/legal/risk" className="underline hover:text-[#8A8F98]">
          avertissement sur les risques
        </Link>
        .
      </div>
    </div>
  );
}
