import { animate } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Bookmark,
  CheckCircle2,
  Clock,
  Download,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../api/axios.js';
import WithdrawalDecisionSimulator from '../../components/admin/WithdrawalDecisionSimulator.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import ConfirmModal from '../../components/ui/ConfirmModal.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import Input from '../../components/ui/Input.jsx';
import OperatorLogo from '../../components/ui/OperatorLogo.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import { useTheme } from '../../hooks/useTheme.js';
import { exportToCsv } from '../../utils/csv.js';
import { DEMO_ADMIN_FINANCE } from '../../utils/demoData.js';
import { formatDateTime, formatFCFA, getApiErrorMessage } from '../../utils/format.js';

const SAVED_SCENARIOS_KEY = 'novainvest_admin_finance_scenarios';
const QUICK_PERCENTS = [0, 25, 50, 75, 100];

const RISK_META = {
  HEALTHY: {
    label: 'Excédentaire / Sain',
    short: 'Sain',
    tone: 'gain',
    badgeClass: 'bg-emerald-400/20 text-emerald-100 border-emerald-300/35',
  },
  VIGILANCE: {
    label: 'Vigilance marge faible',
    short: 'Vigilance',
    tone: 'gold',
    badgeClass: 'bg-amber-400/20 text-amber-100 border-amber-300/35',
  },
  DEFICIT: {
    label: 'Déficit / Risque trésorerie',
    short: 'Déficit',
    tone: 'loss',
    badgeClass: 'bg-red-400/25 text-red-100 border-red-300/40',
  },
};

function safeNum(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function clampPct(val) {
  return Math.max(0, Math.min(100, safeNum(val)));
}

function AnimatedAmount({ value, className = '' }) {
  const target = safeNum(value);
  const [shown, setShown] = useState(target);

  useEffect(() => {
    const ctrl = animate(shown, target, {
      duration: 0.42,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setShown(latest),
    });
    return () => ctrl.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const prefix = shown > 0 ? '+' : shown < 0 ? '−' : '';
  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatFCFA(Math.abs(shown))}
    </span>
  );
}

function loadSavedScenarios() {
  try {
    const raw = localStorage.getItem(SAVED_SCENARIOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function computeSimulation(base, cfg) {
  const totalInvested = Math.max(0, safeNum(base.totalInvested));
  const approvedWithdrawals = Math.max(0, safeNum(base.approvedWithdrawals));
  const pendingWithdrawals = Math.max(0, safeNum(base.pendingWithdrawals));
  const circulatingBalances = Math.max(0, safeNum(base.circulatingBalances));
  const futureLiability = Math.max(0, safeNum(base.futureLiability));
  const pendingDeposits = Math.max(0, safeNum(base.pendingDeposits));
  const dailyBurnRate = Math.max(0, safeNum(base.dailyBurnRate));

  const pendingPct = clampPct(cfg.pendingPct);
  const balancesPct = clampPct(cfg.balancesPct);
  const futureLiabilityPct = clampPct(cfg.futureLiabilityPct);
  const pendingDepositsPct = clampPct(cfg.pendingDepositsPct);
  const aggregatorFeePct = Math.max(0, Math.min(20, safeNum(cfg.aggregatorFeePct)));
  const withdrawalFeePct = Math.max(0, Math.min(30, safeNum(cfg.withdrawalFeePct)));
  const fixedExpenses = Math.max(0, safeNum(cfg.fixedExpenses));
  const includePaid = Boolean(cfg.includePaid);

  const paidDeducted = includePaid ? approvedWithdrawals : 0;
  const pendingDeducted = (pendingWithdrawals * pendingPct) / 100;
  const balancesDeducted = (circulatingBalances * balancesPct) / 100;
  const futureDeducted = (futureLiability * futureLiabilityPct) / 100;
  const expectedDepositsAdded = (pendingDeposits * pendingDepositsPct) / 100;

  const grossInflows = totalInvested + expectedDepositsAdded;
  const aggregatorFeeCost = (grossInflows * aggregatorFeePct) / 100;

  const simulatedNewWithdrawals = pendingDeducted + balancesDeducted + futureDeducted;
  const withdrawalFeesGain = (simulatedNewWithdrawals * withdrawalFeePct) / 100;

  const totalDeductions =
    paidDeducted +
    pendingDeducted +
    balancesDeducted +
    futureDeducted +
    aggregatorFeeCost +
    fixedExpenses;

  const netRevenue = grossInflows + withdrawalFeesGain - totalDeductions;
  const marginPercent =
    grossInflows > 0 ? Number(((netRevenue / grossInflows) * 100).toFixed(2)) : 0;
  const coverageRatio =
    totalDeductions > 0
      ? Number(((grossInflows + withdrawalFeesGain) / totalDeductions).toFixed(2))
      : null;

  let riskLevel = 'HEALTHY';
  if (netRevenue < 0) riskLevel = 'DEFICIT';
  else if (grossInflows > 0 && netRevenue / grossInflows < 0.15) riskLevel = 'VIGILANCE';

  const runwayDays =
    dailyBurnRate > 0 ? Math.max(0, Math.floor(netRevenue / dailyBurnRate)) : null;

  return {
    totalInvested,
    grossInflows,
    expectedDepositsAdded,
    paidDeducted,
    pendingDeducted,
    balancesDeducted,
    futureDeducted,
    aggregatorFeeCost,
    withdrawalFeesGain,
    fixedExpenses,
    totalDeductions,
    netRevenue,
    marginPercent,
    coverageRatio,
    riskLevel,
    runwayDays,
  };
}

function buildPresets(summary, rules) {
  const minLabel = formatFCFA(rules?.minWithdrawal ?? 1000);
  const eligiblePct = clampPct(summary?.eligibleBalancesPercent ?? 0);

  return [
    {
      id: 'cash_only',
      label: 'Ne rien payer maintenant',
      shortLabel: 'Sans retraits attente',
      description: 'Revenu encaissé net des seuls retraits déjà payés.',
      pendingPct: 0,
      balancesPct: 0,
      futureLiabilityPct: 0,
      pendingDepositsPct: 0,
    },
    {
      id: 'pay_half_pending',
      label: 'Paiement partiel (50 %)',
      shortLabel: '50 % retraits attente',
      description: 'Règlement de la moitié de la file des retraits en attente.',
      pendingPct: 50,
      balancesPct: 0,
      futureLiabilityPct: 0,
      pendingDepositsPct: 0,
    },
    {
      id: 'pay_all_pending',
      label: 'Payer 100 % des retraits',
      shortLabel: '100 % retraits attente',
      description: 'Règlement intégral de toutes les demandes en attente.',
      pendingPct: 100,
      balancesPct: 0,
      futureLiabilityPct: 0,
      pendingDepositsPct: 0,
    },
    {
      id: 'eligible_plus_pending',
      label: 'Retraits + Soldes éligibles',
      shortLabel: 'Attente + Éligibles',
      description: `File en attente + soldes ≥ ${minLabel} (${eligiblePct.toFixed(1)} %).`,
      pendingPct: 100,
      balancesPct: eligiblePct,
      futureLiabilityPct: 0,
      pendingDepositsPct: 0,
    },
    {
      id: 'full_liquidation',
      label: 'Liquidation totale immédiate',
      shortLabel: 'Liquidation totale',
      description: 'File en attente + 100 % des soldes en circulation.',
      pendingPct: 100,
      balancesPct: 100,
      futureLiabilityPct: 0,
      pendingDepositsPct: 0,
    },
    {
      id: 'end_of_cycle',
      label: 'Stress-test fin de cycle 48j',
      shortLabel: 'Fin de cycle 48j',
      description: 'Retraits + soldes + tous les gains futurs des packs actifs.',
      pendingPct: 100,
      balancesPct: 100,
      futureLiabilityPct: 100,
      pendingDepositsPct: 0,
    },
  ];
}

function SliderControl({
  id,
  label,
  value,
  maxAmount,
  onChange,
  accentClass = 'accent-emerald-600',
  extraAction = null,
}) {
  const impacted = (safeNum(maxAmount) * clampPct(value)) / 100;

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-bold text-[var(--text-primary)]">
          {label}
        </label>
        <div className="flex items-center gap-2 tabular-nums">
          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
            {formatFCFA(impacted)}
          </span>
          <span className="rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-bold text-[var(--text-primary)]">
            {Number(value).toFixed(value % 1 === 0 ? 0 : 1)} %
          </span>
        </div>
      </div>

      <input
        id={id}
        type="range"
        min="0"
        max="100"
        step="1"
        value={Math.round(clampPct(value))}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`w-full h-2 rounded-lg cursor-pointer ${accentClass}`}
      />

      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {QUICK_PERCENTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold border transition-colors cursor-pointer ${
                Math.round(value) === p
                  ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--brand-primary)]'
              }`}
            >
              {p}%
            </button>
          ))}
        </div>
        {extraAction}
      </div>
    </div>
  );
}

function FinanceTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div
      className="rounded-xl border px-3.5 py-2.5 text-xs shadow-lg"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-primary)',
      }}
    >
      <p className="font-bold mb-1.5">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey || entry.name} className="flex items-center justify-between gap-4 tabular-nums">
          <span className="font-medium" style={{ color: entry.color || entry.payload?.fill }}>
            {entry.name}
          </span>
          <span className="font-bold">{formatFCFA(entry.value)}</span>
        </p>
      ))}
    </div>
  );
}

export default function AdminFinancePage() {
  const { isDemoMode } = useAuth();
  const { settings } = useSiteSettings();
  const { isDark } = useTheme();
  const isCustomAdmin = Boolean(settings?.customStyleAdmin);

  const [loading, setLoading] = useState(() => !isDemoMode);
  const [refreshing, setRefreshing] = useState(false);
  const [finance, setFinance] = useState(() => (isDemoMode ? DEMO_ADMIN_FINANCE : null));

  // Simulation configuration
  const [activePresetId, setActivePresetId] = useState('pay_all_pending');
  const [pendingPct, setPendingPct] = useState(100);
  const [balancesPct, setBalancesPct] = useState(0);
  const [futureLiabilityPct, setFutureLiabilityPct] = useState(0);
  const [pendingDepositsPct, setPendingDepositsPct] = useState(0);
  const [includePaid, setIncludePaid] = useState(true);
  const [aggregatorFeePct, setAggregatorFeePct] = useState(0);
  const [withdrawalFeePct, setWithdrawalFeePct] = useState(() =>
    isDemoMode ? safeNum(DEMO_ADMIN_FINANCE.rules.withdrawalFeePercent) : 0,
  );
  const [fixedExpenses, setFixedExpenses] = useState(0);

  // "What-If" overrides
  const [whatIfMode, setWhatIfMode] = useState(false);
  const [overrides, setOverrides] = useState({
    totalInvested: '',
    pendingWithdrawals: '',
    circulatingBalances: '',
    approvedWithdrawals: '',
  });

  // Saved custom scenarios
  const [savedScenarios, setSavedScenarios] = useState(loadSavedScenarios);
  const [scenarioName, setScenarioName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Bottom audit tab
  const [auditTab, setAuditTab] = useState('balances');

  const fetchFinance = useCallback(async () => {
    if (isDemoMode) return;
    setRefreshing(true);
    try {
      const { data } = await api.get('/admin/finance');
      const payload = data.data;
      setFinance(payload);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de charger les données financières.'));
    } finally {
      setRefreshing(false);
    }
  }, [isDemoMode]);

  useEffect(() => {
    if (isDemoMode) return undefined;
    let active = true;
    api
      .get('/admin/finance')
      .then(({ data }) => {
        if (!active) return;
        const payload = data.data;
        setFinance(payload);
        setWithdrawalFeePct(safeNum(payload?.rules?.withdrawalFeePercent));
      })
      .catch((err) => {
        if (active) {
          toast.error(getApiErrorMessage(err, 'Impossible de charger les données financières.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const summary = finance?.summary;
  const rules = finance?.rules;

  const realBase = useMemo(
    () => ({
      totalInvested: safeNum(summary?.totalInvested),
      approvedWithdrawals: safeNum(summary?.approvedWithdrawalsAmount),
      pendingWithdrawals: safeNum(summary?.pendingWithdrawalsAmount),
      circulatingBalances: safeNum(summary?.totalUserBalances),
      futureLiability: safeNum(summary?.remainingContractLiability),
      pendingDeposits: safeNum(summary?.pendingDepositsAmount),
      dailyBurnRate: safeNum(summary?.activeDailyBurnRate),
    }),
    [summary],
  );

  const effectiveBase = useMemo(() => {
    if (!whatIfMode) return realBase;
    return {
      ...realBase,
      totalInvested:
        overrides.totalInvested !== '' ? safeNum(overrides.totalInvested) : realBase.totalInvested,
      pendingWithdrawals:
        overrides.pendingWithdrawals !== ''
          ? safeNum(overrides.pendingWithdrawals)
          : realBase.pendingWithdrawals,
      circulatingBalances:
        overrides.circulatingBalances !== ''
          ? safeNum(overrides.circulatingBalances)
          : realBase.circulatingBalances,
      approvedWithdrawals:
        overrides.approvedWithdrawals !== ''
          ? safeNum(overrides.approvedWithdrawals)
          : realBase.approvedWithdrawals,
    };
  }, [whatIfMode, overrides, realBase]);

  const presets = useMemo(() => buildPresets(summary, rules), [summary, rules]);

  const currentConfig = useMemo(
    () => ({
      pendingPct,
      balancesPct,
      futureLiabilityPct,
      pendingDepositsPct,
      includePaid,
      aggregatorFeePct,
      withdrawalFeePct,
      fixedExpenses,
    }),
    [
      pendingPct,
      balancesPct,
      futureLiabilityPct,
      pendingDepositsPct,
      includePaid,
      aggregatorFeePct,
      withdrawalFeePct,
      fixedExpenses,
    ],
  );

  const sim = useMemo(
    () => computeSimulation(effectiveBase, currentConfig),
    [effectiveBase, currentConfig],
  );

  const presetResults = useMemo(
    () =>
      presets.map((p) => {
        const res = computeSimulation(effectiveBase, {
          ...currentConfig,
          pendingPct: p.pendingPct,
          balancesPct: p.balancesPct,
          futureLiabilityPct: p.futureLiabilityPct,
          pendingDepositsPct: p.pendingDepositsPct,
          includePaid: true,
        });
        return { ...p, result: res };
      }),
    [presets, effectiveBase, currentConfig],
  );

  const savedResults = useMemo(
    () =>
      savedScenarios.map((s) => ({
        ...s,
        result: computeSimulation(effectiveBase, s.config),
      })),
    [savedScenarios, effectiveBase],
  );

  const activeLabel = useMemo(() => {
    const preset = presets.find((p) => p.id === activePresetId);
    if (preset) return preset.label;
    const saved = savedScenarios.find((s) => s.id === activePresetId);
    if (saved) return `Scénario : ${saved.name}`;
    return 'Simulation personnalisée';
  }, [activePresetId, presets, savedScenarios]);

  function applyPreset(p) {
    setActivePresetId(p.id);
    setPendingPct(p.pendingPct);
    setBalancesPct(p.balancesPct);
    setFutureLiabilityPct(p.futureLiabilityPct);
    setPendingDepositsPct(p.pendingDepositsPct);
    setIncludePaid(true);
  }

  function applySavedScenario(s) {
    setActivePresetId(s.id);
    setPendingPct(s.config.pendingPct);
    setBalancesPct(s.config.balancesPct);
    setFutureLiabilityPct(s.config.futureLiabilityPct);
    setPendingDepositsPct(s.config.pendingDepositsPct);
    setIncludePaid(s.config.includePaid);
    setAggregatorFeePct(s.config.aggregatorFeePct);
    setWithdrawalFeePct(s.config.withdrawalFeePct);
    setFixedExpenses(s.config.fixedExpenses);
    toast.success(`Scénario « ${s.name} » chargé.`);
  }

  function handleSaveScenario(e) {
    e.preventDefault();
    const name = scenarioName.trim();
    if (name.length < 2) {
      toast.error('Donnez un nom clair au scénario (min. 2 caractères).');
      return;
    }
    const newEntry = {
      id: `custom-${Date.now()}`,
      name,
      createdAt: new Date().toISOString(),
      config: { ...currentConfig },
    };
    const next = [newEntry, ...savedScenarios].slice(0, 12);
    setSavedScenarios(next);
    setActivePresetId(newEntry.id);
    setScenarioName('');
    try {
      localStorage.setItem(SAVED_SCENARIOS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    toast.success(`Scénario « ${name} » sauvegardé.`);
  }

  function confirmDeleteScenario() {
    if (!deleteTarget) return;
    const next = savedScenarios.filter((s) => s.id !== deleteTarget.id);
    setSavedScenarios(next);
    if (activePresetId === deleteTarget.id) setActivePresetId('custom');
    try {
      localStorage.setItem(SAVED_SCENARIOS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    toast.success('Scénario supprimé.');
    setDeleteTarget(null);
  }

  function resetToRealData() {
    setWhatIfMode(false);
    setOverrides({
      totalInvested: '',
      pendingWithdrawals: '',
      circulatingBalances: '',
      approvedWithdrawals: '',
    });
    setAggregatorFeePct(0);
    setWithdrawalFeePct(safeNum(rules?.withdrawalFeePercent));
    setFixedExpenses(0);
    setIncludePaid(true);
    setPendingDepositsPct(0);
    toast.success('Données réelles restaurées.');
  }

  function handleExportCsv() {
    const headers = [
      'Scénario',
      'Retraits attente (%)',
      'Soldes circulation (%)',
      'Engagement futur (%)',
      'Dépôts attente (%)',
      'Sorties totales (FCFA)',
      'Revenu net estimé (FCFA)',
      'Marge (%)',
      'Risque',
    ];
    const rows = [
      ...presetResults.map((p) => [
        p.label,
        p.pendingPct,
        p.balancesPct.toFixed(1),
        p.futureLiabilityPct,
        p.pendingDepositsPct,
        p.result.totalDeductions.toFixed(2),
        p.result.netRevenue.toFixed(2),
        p.result.marginPercent,
        RISK_META[p.result.riskLevel].short,
      ]),
      [
        `${activeLabel} (actif)`,
        pendingPct,
        balancesPct.toFixed(1),
        futureLiabilityPct,
        pendingDepositsPct,
        sim.totalDeductions.toFixed(2),
        sim.netRevenue.toFixed(2),
        sim.marginPercent,
        RISK_META[sim.riskLevel].short,
      ],
      ...savedResults.map((s) => [
        `${s.name} (sauvegardé)`,
        s.config.pendingPct,
        s.config.balancesPct.toFixed(1),
        s.config.futureLiabilityPct,
        s.config.pendingDepositsPct,
        s.result.totalDeductions.toFixed(2),
        s.result.netRevenue.toFixed(2),
        s.result.marginPercent,
        RISK_META[s.result.riskLevel].short,
      ]),
    ];
    exportToCsv(`novainvest-finances-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    toast.success('Rapport financier CSV exporté.');
  }

  const breakdownChartData = useMemo(
    () => [
      {
        name: 'Entrées',
        value: Number((sim.grossInflows + sim.withdrawalFeesGain).toFixed(2)),
        fill: '#059669',
      },
      {
        name: 'Déjà payés',
        value: Number(sim.paidDeducted.toFixed(2)),
        fill: '#2563EB',
      },
      {
        name: 'Simulés',
        value: Number(
          (
            sim.pendingDeducted +
            sim.balancesDeducted +
            sim.futureDeducted +
            sim.aggregatorFeeCost +
            sim.fixedExpenses
          ).toFixed(2),
        ),
        fill: '#D97706',
      },
      {
        name: 'Revenu Net',
        value: Number(sim.netRevenue.toFixed(2)),
        fill: sim.netRevenue >= 0 ? '#10B981' : '#DC2626',
      },
    ],
    [sim],
  );

  const treasurySeries = useMemo(
    () =>
      (finance?.series30d || []).map((row) => ({
        date: row.date.slice(5),
        deposits: safeNum(row.deposits),
        withdrawals: safeNum(row.withdrawals),
        treasury: safeNum(row.cumulativeTreasury),
      })),
    [finance],
  );

  const riskMeta = RISK_META[sim.riskLevel];
  const gridStroke = isDark ? '#1f2937' : '#e2e8f0';
  const axisStroke = isDark ? '#94a3b8' : '#64748b';
  const omPending = finance?.operatorBreakdown?.ORANGE_MONEY || { count: 0, amount: '0' };
  const mtnPending = finance?.operatorBreakdown?.MTN_MOMO || { count: 0, amount: '0' };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div
        className={`flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 ${
          isCustomAdmin
            ? 'admin-header-custom rounded-2xl p-5 sm:p-6'
            : 'border-b border-[var(--border-subtle)] pb-6'
        }`}
      >
        <div>
          <Badge tone="gold" size="md">
            Pilotage Financier & Trésorerie
          </Badge>
          <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
            Finances & Revenus d’Activité
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)] max-w-2xl">
            Supervisez le volume investi, les soldes en circulation et la file des retraits, puis
            simulez votre revenu net réel selon toutes les éventualités de paiement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            size="sm"
            variant="secondary"
            loading={refreshing}
            onClick={fetchFinance}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualiser
          </Button>
          <Button size="sm" variant="blue" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" />
            Exporter CSV
          </Button>
          <Link to="/admin/withdrawals">
            <Button size="sm">
              File retraits ({summary?.pendingWithdrawalsCount ?? 0})
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* 4 Primary Treasury Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card
          interactive
          className={`p-5 flex items-start justify-between gap-3 ${
            isCustomAdmin ? 'admin-kpi-amber' : ''
          }`}
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Volume total investi
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--brand-gold)] tabular-nums">
              {formatFCFA(summary?.totalInvested)}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
              {summary?.activeSubscriptionsCount ?? 0} actif(s) •{' '}
              {summary?.completedSubscriptionsCount ?? 0} terminé(s)
            </p>
          </div>
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--brand-gold-soft)] border border-[var(--brand-gold-border)] text-[var(--brand-gold)] flex items-center justify-center">
            <TrendingUp className="h-5 w-5" />
          </div>
        </Card>

        <Card
          interactive
          className={`p-5 flex items-start justify-between gap-3 ${
            isCustomAdmin ? 'admin-kpi-indigo' : ''
          }`}
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Soldes en circulation
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {formatFCFA(summary?.totalUserBalances)}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
              Passif cumulé retirable • {formatFCFA(summary?.eligibleBalancesAmount)} éligibles
            </p>
          </div>
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-indigo-500/12 border border-indigo-400/25 text-indigo-600 flex items-center justify-center">
            <Wallet className="h-5 w-5" />
          </div>
        </Card>

        <Card
          interactive
          className={`p-5 flex items-start justify-between gap-3 border-[var(--brand-gold-border)] ${
            isCustomAdmin ? 'admin-kpi-sky' : ''
          }`}
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Retraits en attente
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {formatFCFA(summary?.pendingWithdrawalsAmount)}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-[var(--brand-gold)] tabular-nums">
              {summary?.pendingWithdrawalsCount ?? 0} demande(s) en attente
            </p>
          </div>
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--brand-gold-soft)] border border-[var(--brand-gold-border)] text-[var(--brand-gold)] flex items-center justify-center">
            <Clock className="h-5 w-5" />
          </div>
        </Card>

        <Card
          interactive
          className={`p-5 flex items-start justify-between gap-3 ${
            isCustomAdmin ? 'admin-kpi-emerald' : ''
          }`}
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Retraits déjà payés
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--gain)] tabular-nums">
              {formatFCFA(summary?.approvedWithdrawalsAmount)}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)] tabular-nums">
              {summary?.approvedWithdrawalsCount ?? 0} règlement(s) • Charge/j :{' '}
              {formatFCFA(summary?.activeDailyBurnRate)}
            </p>
          </div>
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--gain-bg)] border border-[var(--gain-border)] text-[var(--gain)] flex items-center justify-center">
            <Banknote className="h-5 w-5" />
          </div>
        </Card>
      </section>

      {/* Dynamic Variable Activity Revenue Hero */}
      <section className="wallet-hero-card p-6 sm:p-8 relative overflow-hidden space-y-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/4 -bottom-20 h-56 w-56 rounded-full bg-blue-500/20 blur-3xl"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${riskMeta.badgeClass}`}
              >
                {sim.riskLevel === 'HEALTHY' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                {riskMeta.label}
              </span>
              <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-slate-100">
                {activeLabel}
              </span>
              {whatIfMode && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/20 px-3 py-1 text-[11px] font-bold text-amber-100">
                  <ShieldAlert className="h-3 w-3" />
                  Mode Simulation « Et si… »
                </span>
              )}
            </div>

            <div>
              <p className="text-xs uppercase tracking-wider font-semibold text-slate-300">
                Revenu net variable sur l’activité (selon vos réglages)
              </p>
              <p
                className={`mt-1 font-display text-4xl sm:text-5xl font-bold tracking-tight ${
                  sim.netRevenue >= 0 ? 'text-white' : 'text-red-300'
                }`}
              >
                <AnimatedAmount value={sim.netRevenue} />
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 lg:min-w-[440px]">
            <div className="rounded-2xl border border-white/15 bg-white/8 p-3.5 backdrop-blur-xs">
              <p className="text-[11px] text-slate-300">Marge d’activité</p>
              <p
                className={`mt-1 font-display text-lg font-bold tabular-nums ${
                  sim.marginPercent >= 0 ? 'text-emerald-300' : 'text-red-300'
                }`}
              >
                {sim.marginPercent.toFixed(1)} %
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/8 p-3.5 backdrop-blur-xs">
              <p className="text-[11px] text-slate-300">Ratio couverture</p>
              <p className="mt-1 font-display text-lg font-bold text-white tabular-nums">
                {sim.coverageRatio === null ? '∞' : `${sim.coverageRatio.toFixed(2)}×`}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/8 p-3.5 backdrop-blur-xs">
              <p className="text-[11px] text-slate-300">Total déductions</p>
              <p className="mt-1 font-display text-base font-bold text-amber-300 tabular-nums">
                {formatFCFA(sim.totalDeductions)}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/8 p-3.5 backdrop-blur-xs">
              <p className="text-[11px] text-slate-300">Autonomie estimée</p>
              <p className="mt-1 font-display text-lg font-bold text-sky-200 tabular-nums">
                {sim.runwayDays === null ? 'Illimitée' : `${sim.runwayDays} j`}
              </p>
            </div>
          </div>
        </div>

        {/* Live Equation Breakdown Strip */}
        <div className="relative rounded-2xl border border-white/12 bg-black/25 p-3.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs tabular-nums">
          <span className="text-emerald-300 font-semibold">
            + {formatFCFA(sim.totalInvested)} investi
          </span>
          {sim.expectedDepositsAdded > 0 && (
            <span className="text-emerald-200">
              + {formatFCFA(sim.expectedDepositsAdded)} dépôts attente
            </span>
          )}
          {sim.withdrawalFeesGain > 0 && (
            <span className="text-emerald-200">
              + {formatFCFA(sim.withdrawalFeesGain)} frais retrait
            </span>
          )}
          {sim.paidDeducted > 0 && (
            <span className="text-slate-200">− {formatFCFA(sim.paidDeducted)} payés</span>
          )}
          {sim.pendingDeducted > 0 && (
            <span className="text-amber-300">
              − {formatFCFA(sim.pendingDeducted)} attente ({Math.round(pendingPct)}%)
            </span>
          )}
          {sim.balancesDeducted > 0 && (
            <span className="text-indigo-200">
              − {formatFCFA(sim.balancesDeducted)} soldes ({balancesPct.toFixed(0)}%)
            </span>
          )}
          {sim.futureDeducted > 0 && (
            <span className="text-rose-200">
              − {formatFCFA(sim.futureDeducted)} futurs ({Math.round(futureLiabilityPct)}%)
            </span>
          )}
          {sim.aggregatorFeeCost > 0 && (
            <span className="text-slate-300">
              − {formatFCFA(sim.aggregatorFeeCost)} frais agrégateur
            </span>
          )}
          {sim.fixedExpenses > 0 && (
            <span className="text-slate-300">
              − {formatFCFA(sim.fixedExpenses)} charges fixes
            </span>
          )}
          <span className="ml-auto font-bold text-white">
            = {sim.netRevenue >= 0 ? '+' : '−'}
            {formatFCFA(Math.abs(sim.netRevenue))}
          </span>
        </div>
      </section>

      {/* 1-Click Contingency Presets */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Scénarios rapides d’éventualité
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Cliquez sur un cas pour vérifier instantanément le revenu net correspondant.
            </p>
          </div>
          <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
            Seuil retrait actif : {formatFCFA(rules?.minWithdrawal ?? 1000)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {presetResults.map((p) => {
            const isSelected = activePresetId === p.id;
            const meta = RISK_META[p.result.riskLevel];
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className={`text-left rounded-2xl border p-4 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] shadow-md ring-2 ring-emerald-500/20'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:-translate-y-0.5 shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                      {p.label}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                      {p.description}
                    </p>
                  </div>
                  <Badge tone={meta.tone} size="xs" className="shrink-0">
                    {meta.short}
                  </Badge>
                </div>

                <div className="flex items-end justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                  <span
                    className={`font-display text-lg font-bold tabular-nums ${
                      p.result.netRevenue >= 0 ? 'text-[var(--gain)]' : 'text-[var(--loss)]'
                    }`}
                  >
                    {p.result.netRevenue >= 0 ? '+' : '−'}
                    {formatFCFA(Math.abs(p.result.netRevenue))}
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                    Marge {p.result.marginPercent.toFixed(1)} %
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Customization Studio & Live Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Controls & Parameters */}
        <Card className="xl:col-span-6 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="h-9 w-9 rounded-xl bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)] flex items-center justify-center">
                <SlidersHorizontal className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Studio de personnalisation du revenu
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Ajustez chaque hypothèse pour tester la solidité financière.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={resetToRealData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--brand-primary)] hover:border-[var(--brand-primary)] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Réinitialiser
            </button>
          </div>

          {/* Data Mode Toggle: Real vs What-If */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Source des montants de base
              </span>
              <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
                <button
                  type="button"
                  onClick={() => setWhatIfMode(false)}
                  className={`rounded-lg px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                    !whatIfMode
                      ? 'bg-[var(--brand-primary)] text-white shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Données réelles (BD)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!whatIfMode) {
                      setOverrides({
                        totalInvested: String(realBase.totalInvested),
                        pendingWithdrawals: String(realBase.pendingWithdrawals),
                        circulatingBalances: String(realBase.circulatingBalances),
                        approvedWithdrawals: String(realBase.approvedWithdrawals),
                      });
                    }
                    setWhatIfMode(true);
                  }}
                  className={`rounded-lg px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                    whatIfMode
                      ? 'bg-amber-500 text-white shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Hypothèses « Et si… »
                </button>
              </div>
            </div>

            {whatIfMode && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <Input
                  id="fin-wi-invested"
                  label="Volume investi simulé"
                  type="number"
                  min="0"
                  value={overrides.totalInvested}
                  onChange={(e) =>
                    setOverrides((prev) => ({ ...prev, totalInvested: e.target.value }))
                  }
                  className="tabular-nums"
                />
                <Input
                  id="fin-wi-paid"
                  label="Retraits déjà payés simulés"
                  type="number"
                  min="0"
                  value={overrides.approvedWithdrawals}
                  onChange={(e) =>
                    setOverrides((prev) => ({ ...prev, approvedWithdrawals: e.target.value }))
                  }
                  className="tabular-nums"
                />
                <Input
                  id="fin-wi-pending"
                  label="Retraits en attente simulés"
                  type="number"
                  min="0"
                  value={overrides.pendingWithdrawals}
                  onChange={(e) =>
                    setOverrides((prev) => ({ ...prev, pendingWithdrawals: e.target.value }))
                  }
                  className="tabular-nums"
                />
                <Input
                  id="fin-wi-balances"
                  label="Soldes en circulation simulés"
                  type="number"
                  min="0"
                  value={overrides.circulatingBalances}
                  onChange={(e) =>
                    setOverrides((prev) => ({ ...prev, circulatingBalances: e.target.value }))
                  }
                  className="tabular-nums"
                />
              </div>
            )}
          </div>

          {/* Sliders */}
          <div className="space-y-3">
            <SliderControl
              id="slider-pending"
              label="Retraits en attente à payer"
              value={pendingPct}
              maxAmount={effectiveBase.pendingWithdrawals}
              accentClass="accent-amber-500"
              onChange={(val) => {
                setPendingPct(val);
                setActivePresetId('custom');
              }}
            />

            <SliderControl
              id="slider-balances"
              label="Part des soldes en circulation retirée"
              value={balancesPct}
              maxAmount={effectiveBase.circulatingBalances}
              accentClass="accent-indigo-600"
              onChange={(val) => {
                setBalancesPct(val);
                setActivePresetId('custom');
              }}
              extraAction={
                <button
                  type="button"
                  onClick={() => {
                    setBalancesPct(clampPct(summary?.eligibleBalancesPercent ?? 0));
                    setActivePresetId('custom');
                  }}
                  className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  Appliquer part éligible ({safeNum(summary?.eligibleBalancesPercent).toFixed(1)} %)
                </button>
              }
            />

            <SliderControl
              id="slider-future"
              label="Engagement futur des packs actifs"
              value={futureLiabilityPct}
              maxAmount={effectiveBase.futureLiability}
              accentClass="accent-rose-600"
              onChange={(val) => {
                setFutureLiabilityPct(val);
                setActivePresetId('custom');
              }}
            />

            <SliderControl
              id="slider-deposits"
              label="Dépôts en attente supposés encaissés"
              value={pendingDepositsPct}
              maxAmount={effectiveBase.pendingDeposits}
              accentClass="accent-emerald-600"
              onChange={(val) => {
                setPendingDepositsPct(val);
                setActivePresetId('custom');
              }}
            />
          </div>

          {/* Toggle & Fine Financial Inputs */}
          <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 cursor-pointer">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Inclure les retraits déjà payés dans le calcul
            </span>
            <input
              type="checkbox"
              checked={includePaid}
              onChange={(e) => {
                setIncludePaid(e.target.checked);
                setActivePresetId('custom');
              }}
              className="h-4.5 w-4.5 accent-emerald-600 cursor-pointer"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              id="fin-agg-fee"
              label="Frais agrégateur (%)"
              type="number"
              min="0"
              max="20"
              step="0.1"
              value={aggregatorFeePct}
              onChange={(e) => {
                setAggregatorFeePct(safeNum(e.target.value));
                setActivePresetId('custom');
              }}
              className="tabular-nums"
            />
            <Input
              id="fin-wd-fee"
              label="Frais retrait (%)"
              type="number"
              min="0"
              max="30"
              step="0.1"
              value={withdrawalFeePct}
              onChange={(e) => {
                setWithdrawalFeePct(safeNum(e.target.value));
                setActivePresetId('custom');
              }}
              className="tabular-nums"
            />
            <Input
              id="fin-fixed-exp"
              label="Charges fixes (FCFA)"
              type="number"
              min="0"
              step="500"
              value={fixedExpenses}
              onChange={(e) => {
                setFixedExpenses(safeNum(e.target.value));
                setActivePresetId('custom');
              }}
              className="tabular-nums"
            />
          </div>

          {/* Saved Custom Scenarios */}
          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
            <form onSubmit={handleSaveScenario} className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex-1">
                <Input
                  id="fin-save-name"
                  placeholder="Nom du scénario (ex: Hypothèse fin de mois)"
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                />
              </div>
              <Button type="submit" size="md" variant="secondary" className="shrink-0">
                <Bookmark className="h-4 w-4" />
                Enregistrer
              </Button>
            </form>

            {savedScenarios.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {savedResults.map((s) => (
                  <div
                    key={s.id}
                    className={`inline-flex items-center gap-1.5 rounded-full border pl-3 pr-1.5 py-1 text-[11px] font-semibold transition-colors ${
                      activePresetId === s.id
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-primary)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => applySavedScenario(s)}
                      className="cursor-pointer hover:underline"
                    >
                      {s.name} ({s.result.netRevenue >= 0 ? '+' : '−'}
                      {formatFCFA(Math.abs(s.result.netRevenue))})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(s)}
                      aria-label={`Supprimer ${s.name}`}
                      className="rounded-full p-1 text-[var(--text-muted)] hover:text-[var(--loss)] hover:bg-[var(--loss-bg)] cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Right: Charts & Verification */}
        <div className="xl:col-span-6 space-y-6">
          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Décomposition du revenu simulé
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Comparaison visuelle entre entrées, sorties payées, déductions simulées et net.
                </p>
              </div>
              <Badge tone={riskMeta.tone}>{riskMeta.short}</Badge>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={breakdownChartData} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="name" stroke={axisStroke} tick={{ fontSize: 11 }} />
                  <YAxis
                    stroke={axisStroke}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip content={<FinanceTooltip />} />
                  <Bar dataKey="value" name="Montant" radius={[10, 10, 0, 0]} maxBarSize={64}>
                    {breakdownChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 text-center border-t border-[var(--border-subtle)] pt-4 text-xs">
              <div>
                <p className="text-[11px] text-[var(--text-muted)]">Aujourd’hui</p>
                <p className="font-display font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {formatFCFA(finance?.periods?.today?.net)}
                </p>
              </div>
              <div className="border-x border-[var(--border-subtle)]">
                <p className="text-[11px] text-[var(--text-muted)]">7 derniers jours</p>
                <p className="font-display font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {formatFCFA(finance?.periods?.last7d?.net)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--text-muted)]">30 derniers jours</p>
                <p className="font-display font-bold text-[var(--gain)] tabular-nums mt-0.5">
                  {formatFCFA(finance?.periods?.last30d?.net)}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Trésorerie cumulée & flux (30 jours)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Évolution quotidienne des dépôts, retraits validés et solde net cumulé.
              </p>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={treasurySeries} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
                  <defs>
                    <linearGradient id="finTreasuryFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="date" stroke={axisStroke} tick={{ fontSize: 10 }} minTickGap={18} />
                  <YAxis
                    stroke={axisStroke}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip content={<FinanceTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="treasury"
                    name="Trésorerie cumulée"
                    stroke="#059669"
                    strokeWidth={2.5}
                    fill="url(#finTreasuryFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="deposits"
                    name="Dépôts"
                    stroke="#2563EB"
                    strokeWidth={1.8}
                    fillOpacity={0}
                  />
                  <Area
                    type="monotone"
                    dataKey="withdrawals"
                    name="Retraits payés"
                    stroke="#D97706"
                    strokeWidth={1.8}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </section>

      {/* Comparative Contingency Matrix Table */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Matrice comparative des éventualités
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Comparez tous les cas de paiement côte à côte (montants calculés en direct).
            </p>
          </div>
          <Badge tone="neutral">{presetResults.length + savedResults.length + 1} lignes</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-3 px-5">Scénario</th>
                <th className="py-3 px-4">Sorties retenues</th>
                <th className="py-3 px-4">Revenu Net estimé</th>
                <th className="py-3 px-4">Marge</th>
                <th className="py-3 px-4">Niveau</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {presetResults.map((p) => {
                const meta = RISK_META[p.result.riskLevel];
                const isSelected = activePresetId === p.id;
                return (
                  <tr
                    key={p.id}
                    className={
                      isSelected
                        ? 'bg-[var(--brand-primary-soft)]/70'
                        : 'hover:bg-[var(--bg-elevated)]/40 transition-colors'
                    }
                  >
                    <td className="py-3 px-5">
                      <p className="font-semibold text-[var(--text-primary)]">{p.label}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{p.description}</p>
                    </td>
                    <td className="py-3 px-4 tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                      {formatFCFA(p.result.totalDeductions)}
                    </td>
                    <td
                      className={`py-3 px-4 font-bold tabular-nums whitespace-nowrap ${
                        p.result.netRevenue >= 0 ? 'text-[var(--gain)]' : 'text-[var(--loss)]'
                      }`}
                    >
                      {p.result.netRevenue >= 0 ? '+' : '−'}
                      {formatFCFA(Math.abs(p.result.netRevenue))}
                    </td>
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                      {p.result.marginPercent.toFixed(1)} %
                    </td>
                    <td className="py-3 px-4">
                      <Badge tone={meta.tone}>{meta.short}</Badge>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <Button
                        size="sm"
                        variant={isSelected ? 'primary' : 'secondary'}
                        onClick={() => applyPreset(p)}
                      >
                        {isSelected ? 'Actif' : 'Appliquer'}
                      </Button>
                    </td>
                  </tr>
                );
              })}

              {/* Active Custom Simulation Highlight Row */}
              <tr className="bg-[var(--brand-gold-soft)]/50 font-semibold">
                <td className="py-3 px-5">
                  <p className="text-[var(--text-primary)]">{activeLabel} (actif)</p>
                  <p className="text-[11px] font-normal text-[var(--text-secondary)] tabular-nums">
                    Attente {Math.round(pendingPct)}% • Soldes {balancesPct.toFixed(0)}% • Futurs{' '}
                    {Math.round(futureLiabilityPct)}% • Dépôts {Math.round(pendingDepositsPct)}%
                  </p>
                </td>
                <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                  {formatFCFA(sim.totalDeductions)}
                </td>
                <td
                  className={`py-3 px-4 font-bold tabular-nums whitespace-nowrap ${
                    sim.netRevenue >= 0 ? 'text-[var(--gain)]' : 'text-[var(--loss)]'
                  }`}
                >
                  {sim.netRevenue >= 0 ? '+' : '−'}
                  {formatFCFA(Math.abs(sim.netRevenue))}
                </td>
                <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                  {sim.marginPercent.toFixed(1)} %
                </td>
                <td className="py-3 px-4">
                  <Badge tone={riskMeta.tone}>{riskMeta.short}</Badge>
                </td>
                <td className="py-3 px-5 text-right text-xs text-[var(--brand-gold)]">En cours</td>
              </tr>

              {savedResults.map((s) => {
                const meta = RISK_META[s.result.riskLevel];
                return (
                  <tr key={s.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                    <td className="py-3 px-5">
                      <p className="font-semibold text-[var(--text-primary)]">{s.name}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">Scénario sauvegardé</p>
                    </td>
                    <td className="py-3 px-4 tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                      {formatFCFA(s.result.totalDeductions)}
                    </td>
                    <td
                      className={`py-3 px-4 font-bold tabular-nums whitespace-nowrap ${
                        s.result.netRevenue >= 0 ? 'text-[var(--gain)]' : 'text-[var(--loss)]'
                      }`}
                    >
                      {s.result.netRevenue >= 0 ? '+' : '−'}
                      {formatFCFA(Math.abs(s.result.netRevenue))}
                    </td>
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                      {s.result.marginPercent.toFixed(1)} %
                    </td>
                    <td className="py-3 px-4">
                      <Badge tone={meta.tone}>{meta.short}</Badge>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <Button size="sm" variant="secondary" onClick={() => applySavedScenario(s)}>
                        Charger
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <WithdrawalDecisionSimulator
        pendingQueue={finance?.pendingQueue || []}
        baseNetRevenue={
          effectiveBase.totalInvested +
          sim.expectedDepositsAdded -
          sim.paidDeducted -
          sim.balancesDeducted -
          sim.futureDeducted -
          sim.aggregatorFeeCost -
          sim.fixedExpenses
        }
        grossInflows={sim.grossInflows}
        withdrawalFeePct={withdrawalFeePct}
        circulatingBalances={effectiveBase.circulatingBalances}
      />

      {/* Bottom 2-Column Operational Audit */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Pending withdrawals breakdown & queue */}
        <Card className="p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Retraits en attente par opérateur
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Répartition immédiate à préparer sur Orange Money et MTN MoMo.
              </p>
            </div>
            <Link
              to="/admin/withdrawals"
              className="text-xs font-semibold text-[var(--brand-primary)] hover:underline inline-flex items-center gap-1"
            >
              Traiter
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-orange-500/25 bg-orange-500/6 p-4 flex items-center gap-3">
              <OperatorLogo operator="ORANGE_MONEY" size="md" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">Orange Money</p>
                <p className="font-display text-lg font-bold text-[var(--text-primary)] tabular-nums">
                  {formatFCFA(omPending.amount)}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {omPending.count} demande(s)
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-yellow-500/35 bg-yellow-400/10 p-4 flex items-center gap-3">
              <OperatorLogo operator="MTN_MOMO" size="md" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">MTN MoMo</p>
                <p className="font-display text-lg font-bold text-[var(--text-primary)] tabular-nums">
                  {formatFCFA(mtnPending.amount)}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {mtnPending.count} demande(s)
                </p>
              </div>
            </div>
          </div>

          {!finance?.pendingQueue || finance.pendingQueue.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="Aucun retrait en attente"
              description="Toutes les demandes ont été traitées."
            />
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {finance.pendingQueue.slice(0, 6).map((w) => (
                <div
                  key={w.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <OperatorLogo operator={w.operator} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {w.recipientAccountName}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate tabular-nums">
                        {w.user?.username} • {w.recipientPhone} • {formatDateTime(w.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-display text-sm font-bold text-[var(--brand-gold)] tabular-nums">
                    {formatFCFA(w.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Concentration risk: Top balances & Pack exposure */}
        <Card className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Analyse du passif & risques
            </h2>
            <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
              <button
                type="button"
                onClick={() => setAuditTab('balances')}
                className={`rounded-lg px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  auditTab === 'balances'
                    ? 'bg-[var(--bg-surface)] text-[var(--brand-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Top soldes
              </button>
              <button
                type="button"
                onClick={() => setAuditTab('packs')}
                className={`rounded-lg px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  auditTab === 'packs'
                    ? 'bg-[var(--bg-surface)] text-[var(--brand-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Exposition packs
              </button>
            </div>
          </div>

          {auditTab === 'balances' ? (
            !finance?.topBalances || finance.topBalances.length === 0 ? (
              <EmptyState
                icon={<Wallet className="h-5 w-5" />}
                title="Aucun solde positif"
                description="Aucun client ne détient de solde retirable actuellement."
              />
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {finance.topBalances.map((u) => (
                  <div
                    key={u.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                        <span>{u.username}</span>
                        {u.isBlocked && (
                          <Badge tone="loss" size="xs">
                            Bloqué
                          </Badge>
                        )}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {u.phone} • Déjà retiré : {formatFCFA(u.totalWithdrawn)}
                      </p>
                    </div>
                    <span className="shrink-0 font-display text-sm font-bold text-[var(--text-primary)] tabular-nums">
                      {formatFCFA(u.balance)}
                    </span>
                  </div>
                ))}
              </div>
            )
          ) : !finance?.packExposure || finance.packExposure.length === 0 ? (
            <EmptyState
              icon={<TrendingUp className="h-5 w-5" />}
              title="Aucune donnée de pack"
              description="Créez des packs pour suivre leur exposition financière."
            />
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {finance.packExposure.map((p) => (
                <div
                  key={p.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: p.badgeColor || '#10B981' }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {p.activeCount} actif(s) • Charge/j : {formatFCFA(p.dailyObligation)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      {formatFCFA(p.investedVolume)}
                    </p>
                    <p className="text-[11px] text-[var(--brand-gold)]">
                      Reste dû : {formatFCFA(p.remainingLiability)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
            <div>
              <p className="text-[10px] text-[var(--text-muted)] uppercase">Tâches versées</p>
              <p className="font-bold text-[var(--text-primary)] mt-0.5">
                {formatFCFA(summary?.totalTaskRewards)}
              </p>
            </div>
            <div className="border-x border-[var(--border-subtle)]">
              <p className="text-[10px] text-[var(--text-muted)] uppercase">Parrainage</p>
              <p className="font-bold text-[var(--text-primary)] mt-0.5">
                {formatFCFA(summary?.totalReferralBonuses)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[var(--text-muted)] uppercase">Frais encaissés</p>
              <p className="font-bold text-[var(--gain)] mt-0.5">
                {formatFCFA(summary?.retainedWithdrawalFees)}
              </p>
            </div>
          </div>
        </Card>
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Supprimer ce scénario sauvegardé ?"
        description={
          deleteTarget
            ? `Le scénario « ${deleteTarget.name} » sera retiré de vos favoris locaux.`
            : ''
        }
        tone="danger"
        confirmLabel="Supprimer"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteScenario}
      />
    </div>
  );
}
