import { Link } from 'react-router-dom';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="border-t border-[#22262C] bg-[#0A0B0D] text-[#8A8F98]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <span className="font-display text-lg font-medium text-[#F5F5F4]">NovaInvest</span>
            <p className="mt-1 text-xs text-[#8A8F98]">
              Gestion de souscriptions et règlements Mobile Money (Orange Money & MTN MoMo).
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-6 text-xs">
            <Link to="/legal/terms" className="hover:text-[#F5F5F4] transition-colors">
              Conditions générales
            </Link>
            <Link to="/legal/privacy" className="hover:text-[#F5F5F4] transition-colors">
              Confidentialité
            </Link>
            <Link to="/legal/risk" className="hover:text-[#F5F5F4] transition-colors">
              Avertissement sur les risques
            </Link>
            <a
              href="mailto:support@novainvest.cm"
              className="hover:text-[#C9A96A] transition-colors"
            >
              support@novainvest.cm
            </a>
          </nav>
        </div>

        <div className="border-t border-[#22262C] pt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[11px] text-[#5C616A]">
          <p>
            Avertissement : tout placement comporte un risque de perte en capital. Les échéanciers
            et conditions sont régis par les termes contractuels du pack souscrit.
          </p>
          <p className="shrink-0">© {CURRENT_YEAR} NovaInvest</p>
        </div>
      </div>
    </footer>
  );
}
