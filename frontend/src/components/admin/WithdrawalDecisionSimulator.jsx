import {
  CheckCircle2,
  Clock,
  FlaskConical,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatDateTime, formatFCFA } from '../../utils/format.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import OperatorLogo from '../ui/OperatorLogo.jsx';

const SAMPLE_TEST_ROWS = [
  {
    id: 'sim-sample-1',
    recipientAccountName: 'Jean-Paul Kamga (Test)',
    recipientPhone: '237690112233',
    operator: 'ORANGE_MONEY',
    amount: 2500,
    createdAt: new Date(Date.now() - 25 * 60_000).toISOString(),
    isSimulated: true,
    user: { username: 'jp_kamga', totalInvested: 10000, totalWithdrawn: 1500, balance: 850 },
  },
  {
    id: 'sim-sample-2',
    recipientAccountName: 'Clarisse Nguemo (Test)',
    recipientPhone: '237677445566',
    operator: 'MTN_MOMO',
    amount: 4500,
    createdAt: new Date(Date.now() - 55 * 60_000).toISOString(),
    isSimulated: true,
    user: { username: 'clarisse_n', totalInvested: 15000, totalWithdrawn: 3000, balance: 1200 },
  },
  {
    id: 'sim-sample-3',
    recipientAccountName: 'Rodrigue Fotso (Test)',
    recipientPhone: '237698778899',
    operator: 'ORANGE_MONEY',
    amount: 12000,
    createdAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
    isSimulated: true,
    user: { username: 'rodrigue_f', totalInvested: 30000, totalWithdrawn: 8000, balance: 3100 },
  },
  {
    id: 'sim-sample-4',
    recipientAccountName: 'Amina Bello (Test)',
    recipientPhone: '237651223344',
    operator: 'MTN_MOMO',
    amount: 8000,
    createdAt: new Date(Date.now() - 4 * 3_600_000).toISOString(),
    isSimulated: true,
    user: { username: 'amina_b', totalInvested: 25000, totalWithdrawn: 4000, balance: 2000 },
  },
];

function num(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function resolveRisk(netRevenue, grossInflows) {
  if (netRevenue < 0) return { label: 'Déficit', tone: 'loss' };
  if (grossInflows > 0 && netRevenue / grossInflows < 0.15) {
    return { label: 'Vigilance', tone: 'gold' };
  }
  return { label: 'Sain', tone: 'gain' };
}

function fmtSigned(value) {
  const prefix = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${prefix}${formatFCFA(Math.abs(value))}`;
}

export default function WithdrawalDecisionSimulator({
  pendingQueue = [],
  baseNetRevenue = 0,
  grossInflows = 0,
  withdrawalFeePct = 0,
  circulatingBalances = 0,
}) {
  const [decisions, setDecisions] = useState({});
  const [simulatedRows, setSimulatedRows] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [testName, setTestName] = useState('');
  const [testOperator, setTestOperator] = useState('ORANGE_MONEY');
  const [testAmount, setTestAmount] = useState('5000');
  const [searchQuery, setSearchQuery] = useState('');
  const [operatorFilter, setOperatorFilter] = useState('ALL');

  const feeRate = Math.max(0, Math.min(30, num(withdrawalFeePct)));

  const items = useMemo(() => {
    const mapRow = (w, isSim) => {
      const gross = num(w.amount);
      const fee =
        !isSim && w.feeAmount !== undefined
          ? num(w.feeAmount)
          : Number(((gross * feeRate) / 100).toFixed(2));
      const net =
        !isSim && w.netPayout !== undefined
          ? num(w.netPayout)
          : Math.max(0, Number((gross - fee).toFixed(2)));
      return { ...w, amountNum: gross, feeNum: fee, netPayoutNum: net, isSimulated: isSim };
    };
    return [
      ...(pendingQueue || []).map((w) => mapRow(w, false)),
      ...simulatedRows.map((w) => mapRow(w, true)),
    ];
  }, [pendingQueue, simulatedRows, feeRate]);

  const metrics = useMemo(() => {
    let payCount = 0;
    let payNet = 0;
    let holdCount = 0;
    let holdGross = 0;
    let rejectCount = 0;
    let rejectGross = 0;
    let allPayNet = 0;

    for (const item of items) {
      allPayNet += item.netPayoutNum;
      const d = decisions[item.id] || 'PAY';
      if (d === 'PAY') {
        payCount += 1;
        payNet += item.netPayoutNum;
      } else if (d === 'HOLD') {
        holdCount += 1;
        holdGross += item.amountNum;
      } else {
        rejectCount += 1;
        rejectGross += item.amountNum;
      }
    }

    const resultingRevenue = baseNetRevenue - payNet;
    const revenueIfAllPaid = baseNetRevenue - allPayNet;
    const marginPercent =
      grossInflows > 0 ? Number(((resultingRevenue / grossInflows) * 100).toFixed(1)) : 0;

    return {
      payCount,
      payNet,
      holdCount,
      holdGross,
      rejectCount,
      rejectGross,
      resultingRevenue,
      revenueIfAllPaid,
      revenueIfNonePaid: baseNetRevenue,
      marginPercent,
      risk: resolveRisk(resultingRevenue, grossInflows),
      projectedCirculating: circulatingBalances + rejectGross,
    };
  }, [items, decisions, baseNetRevenue, grossInflows, circulatingBalances]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (operatorFilter !== 'ALL' && item.operator !== operatorFilter) return false;
      if (!q) return true;
      return (
        String(item.recipientAccountName || '').toLowerCase().includes(q) ||
        String(item.user?.username || '').toLowerCase().includes(q) ||
        String(item.recipientPhone || '').toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, operatorFilter]);

  function setOneDecision(id, nextDecision) {
    setDecisions((prev) => ({ ...prev, [id]: nextDecision }));
  }

  function applyGlobalPreset(mode) {
    const next = {};
    if (mode === 'AUTO_NO_DEFICIT') {
      let running = baseNetRevenue;
      const ordered = [...items].sort((a, b) => a.amountNum - b.amountNum);
      for (const item of ordered) {
        if (running - item.netPayoutNum >= 0) {
          next[item.id] = 'PAY';
          running -= item.netPayoutNum;
        } else {
          next[item.id] = 'HOLD';
        }
      }
      setDecisions(next);
      return;
    }

    for (const item of items) {
      if (mode === 'ALL_PAY') next[item.id] = 'PAY';
      else if (mode === 'ALL_HOLD') next[item.id] = 'HOLD';
      else if (mode === 'ALL_REJECT') next[item.id] = 'REJECT';
      else if (mode === 'OM_ONLY') next[item.id] = item.operator === 'ORANGE_MONEY' ? 'PAY' : 'HOLD';
      else if (mode === 'MTN_ONLY') next[item.id] = item.operator === 'MTN_MOMO' ? 'PAY' : 'HOLD';
      else if (mode === 'LE_5000') next[item.id] = item.amountNum <= 5000 ? 'PAY' : 'HOLD';
      else if (mode === 'GT_5000') next[item.id] = item.amountNum > 5000 ? 'PAY' : 'HOLD';
    }
    setDecisions(next);
  }

  function handleAddTestRow() {
    const amt = Number(testAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    const id = `sim-custom-${Date.now()}`;
    const label = testName.trim() || `Client test ${simulatedRows.length + 1}`;
    setSimulatedRows((prev) => [
      ...prev,
      {
        id,
        recipientAccountName: `${label} (Test)`,
        recipientPhone: testOperator === 'ORANGE_MONEY' ? '237690000000' : '237677000000',
        operator: testOperator,
        amount: amt,
        createdAt: new Date().toISOString(),
        isSimulated: true,
        user: { username: 'simulation_locale', totalInvested: 0, totalWithdrawn: 0, balance: 0 },
      },
    ]);
    setTestName('');
    setTestAmount('5000');
    setShowAddForm(false);
  }

  function handleLoadSamples() {
    setSimulatedRows(SAMPLE_TEST_ROWS);
  }

  function handleClearTests() {
    setSimulatedRows([]);
    setDecisions((prev) => {
      const next = { ...prev };
      for (const k of Object.keys(next)) {
        if (k.startsWith('sim-')) delete next[k];
      }
      return next;
    });
  }

  function handleRemoveTestRow(id) {
    setSimulatedRows((prev) => prev.filter((r) => r.id !== id));
    setDecisions((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  const presets = [
    { id: 'ALL_PAY', label: 'Tout payer' },
    { id: 'ALL_HOLD', label: 'Ne rien payer' },
    { id: 'ALL_REJECT', label: 'Tout rejeter' },
    { id: 'OM_ONLY', label: 'Orange Money seul' },
    { id: 'MTN_ONLY', label: 'MTN MoMo seul' },
    { id: 'LE_5000', label: '≤ 5 000 F' },
    { id: 'GT_5000', label: '> 5 000 F' },
    { id: 'AUTO_NO_DEFICIT', label: 'Auto sans déficit' },
  ];

  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-start gap-3">
          <span className="h-10 w-10 shrink-0 rounded-2xl bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)] flex items-center justify-center">
            <SlidersHorizontal className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Simulateur décisionnel par demande de retrait
              </h2>
              <Badge tone={metrics.risk.tone}>{metrics.risk.label}</Badge>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Choisissez <strong>Payer</strong>, <strong>Ne pas payer</strong> ou{' '}
              <strong>Rejeter</strong> sur chaque demande pour visualiser immédiatement le revenu
              final. Aucune action réelle n’est exécutée ici.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => setShowAddForm((v) => !v)}>
            <Plus className="h-3.5 w-3.5" />
            Ajouter un retrait test
          </Button>
          {simulatedRows.length === 0 ? (
            <Button size="sm" variant="secondary" onClick={handleLoadSamples}>
              <FlaskConical className="h-3.5 w-3.5" />
              Charger 4 exemples
            </Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={handleClearTests}>
              <Trash2 className="h-3.5 w-3.5" />
              Effacer tests
            </Button>
          )}
        </div>
      </div>

      {showAddForm && (
        <div className="rounded-2xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)]/50 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div className="sm:col-span-1">
            <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
              Nom bénéficiaire
            </label>
            <input
              type="text"
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
              placeholder="ex: Samuel"
              className="w-full min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
              Opérateur
            </label>
            <select
              value={testOperator}
              onChange={(e) => setTestOperator(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
            >
              <option value="ORANGE_MONEY">Orange Money</option>
              <option value="MTN_MOMO">MTN MoMo</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
              Montant (FCFA)
            </label>
            <input
              type="number"
              min="100"
              step="any"
              value={testAmount}
              onChange={(e) => setTestAmount(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-bold tabular-nums text-[var(--text-primary)] focus:outline-none"
            />
          </div>
          <Button size="sm" onClick={handleAddTestRow} className="min-h-[40px]">
            Ajouter à la simulation
          </Button>
        </div>
      )}

      {/* Summary KPI Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-[var(--loss-border)] bg-[var(--loss-bg)] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--loss)]">
            À payer ({metrics.payCount})
          </p>
          <p className="mt-1 font-display text-xl font-bold text-[var(--text-primary)] tabular-nums">
            {formatFCFA(metrics.payNet)}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            Sortie nette de caisse
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand-gold)]">
            Reporté / Non payé ({metrics.holdCount})
          </p>
          <p className="mt-1 font-display text-xl font-bold text-[var(--text-primary)] tabular-nums">
            {formatFCFA(metrics.holdGross)}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            Reste conservé en trésorerie
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Rejeté ({metrics.rejectCount})
          </p>
          <p className="mt-1 font-display text-xl font-bold text-[var(--text-primary)] tabular-nums">
            {formatFCFA(metrics.rejectGross)}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
            Passif projeté : {formatFCFA(metrics.projectedCirculating)}
          </p>
        </div>

        <div
          className={`rounded-2xl border p-4 ${
            metrics.resultingRevenue >= 0
              ? 'border-[var(--gain-border)] bg-[var(--gain-bg)]'
              : 'border-[var(--loss-border)] bg-[var(--loss-bg)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Revenu net résultant
            </p>
            <span className="text-[11px] font-bold tabular-nums text-[var(--text-primary)]">
              {metrics.marginPercent.toFixed(1)} %
            </span>
          </div>
          <p
            className={`mt-1 font-display text-xl font-bold tabular-nums ${
              metrics.resultingRevenue >= 0 ? 'text-[var(--gain)]' : 'text-[var(--loss)]'
            }`}
          >
            {fmtSigned(metrics.resultingRevenue)}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
            Tout payé : {fmtSigned(metrics.revenueIfAllPaid)} • Rien :{' '}
            {fmtSigned(metrics.revenueIfNonePaid)}
          </p>
        </div>
      </div>

      {/* Presets & Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyGlobalPreset(p.id)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        {items.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher par nom, utilisateur ou téléphone..."
                className="w-full min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-9 pr-3 text-xs text-[var(--text-primary)] focus:outline-none"
              />
            </div>
            <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 shrink-0">
              {[
                { id: 'ALL', label: 'Tous' },
                { id: 'ORANGE_MONEY', label: 'OM' },
                { id: 'MTN_MOMO', label: 'MoMo' },
              ].map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setOperatorFilter(op.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    operatorFilter === op.id
                      ? 'bg-[var(--bg-surface)] text-[var(--brand-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center space-y-3">
          <div className="mx-auto h-11 w-11 rounded-2xl bg-[var(--gain-bg)] text-[var(--gain)] flex items-center justify-center">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <p className="font-display text-base font-bold text-[var(--text-primary)]">
            Aucune demande de retrait réelle en attente
          </p>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
            Vous pouvez simuler des demandes locales dès maintenant pour vérifier l’impact exact sur
            votre revenu avant de traiter les prochains retraits.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button size="sm" onClick={handleLoadSamples}>
              <FlaskConical className="h-3.5 w-3.5" />
              Charger 4 exemples de simulation
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setShowAddForm(true)}>
              <Plus className="h-3.5 w-3.5" />
              Créer un retrait test
            </Button>
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-secondary)] space-y-2">
          <p>Aucune demande ne correspond à votre recherche.</p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setSearchQuery('');
              setOperatorFilter('ALL');
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Réinitialiser les filtres
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const currentChoice = decisions[item.id] || 'PAY';
            const othersPayNet =
              metrics.payNet - (currentChoice === 'PAY' ? item.netPayoutNum : 0);
            const revIfPay = baseNetRevenue - (othersPayNet + item.netPayoutNum);
            const revIfHold = baseNetRevenue - othersPayNet;
            const revIfReject = baseNetRevenue - othersPayNet;

            const choiceOptions = [
              {
                id: 'PAY',
                label: 'Payer',
                chipLabel: 'Si on paye',
                icon: CheckCircle2,
                rev: revIfPay,
                sub: item.feeNum > 0 ? `−${formatFCFA(item.netPayoutNum)} net` : `−${formatFCFA(item.amountNum)}`,
                activeBtn: 'bg-[var(--loss)] text-white border-[var(--loss)]',
                activeChip: 'border-[var(--loss-border)] bg-[var(--loss-bg)]',
              },
              {
                id: 'HOLD',
                label: 'Ne pas payer',
                chipLabel: 'Si on ne paye pas',
                icon: Clock,
                rev: revIfHold,
                sub: '0 F sorti maintenant',
                activeBtn: 'bg-[var(--brand-gold)] text-white border-[var(--brand-gold)]',
                activeChip: 'border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)]',
              },
              {
                id: 'REJECT',
                label: 'Rejeter',
                chipLabel: 'Si on rejette',
                icon: XCircle,
                rev: revIfReject,
                sub: `+${formatFCFA(item.amountNum)} au passif`,
                activeBtn: 'bg-slate-700 text-white border-slate-700',
                activeChip: 'border-[var(--border-strong)] bg-[var(--bg-elevated)]',
              },
            ];

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3"
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <OperatorLogo operator={item.operator} size="md" />
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-sm text-[var(--text-primary)] truncate">
                          {item.recipientAccountName}
                        </p>
                        {item.isSimulated && (
                          <Badge tone="gold" size="xs">
                            Test local
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] tabular-nums truncate">
                        {item.user?.username} • {item.recipientPhone} •{' '}
                        {formatDateTime(item.createdAt)}
                      </p>
                      {!item.isSimulated && (
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          Investi : {formatFCFA(item.user?.totalInvested)} • Déjà retiré :{' '}
                          {formatFCFA(item.user?.totalWithdrawn)} • Solde :{' '}
                          {formatFCFA(item.user?.balance)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 justify-between lg:justify-end">
                    <div className="text-left lg:text-right tabular-nums">
                      <p className="font-display text-lg font-bold text-[var(--text-primary)]">
                        {formatFCFA(item.amountNum)}
                      </p>
                      {item.feeNum > 0 && (
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Frais {formatFCFA(item.feeNum)} • Net {formatFCFA(item.netPayoutNum)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {choiceOptions.map((opt) => {
                        const Icon = opt.icon;
                        const active = currentChoice === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setOneDecision(item.id, opt.id)}
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                              active
                                ? opt.activeBtn
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            {opt.label}
                          </button>
                        );
                      })}
                      {item.isSimulated && (
                        <button
                          type="button"
                          onClick={() => handleRemoveTestRow(item.id)}
                          aria-label="Retirer cette simulation"
                          className="rounded-xl border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-[var(--loss)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3 dynamic revenue impact chips */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  {choiceOptions.map((opt) => {
                    const active = currentChoice === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOneDecision(item.id, opt.id)}
                        className={`rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                          active
                            ? opt.activeChip
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 hover:bg-[var(--bg-elevated)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[var(--text-secondary)]">
                            {opt.chipLabel}
                          </span>
                          <span className="text-[var(--text-muted)] tabular-nums">{opt.sub}</span>
                        </div>
                        <p
                          className={`mt-0.5 text-xs font-bold tabular-nums ${
                            opt.rev >= 0 ? 'text-[var(--gain)]' : 'text-[var(--loss)]'
                          }`}
                        >
                          Revenu : {fmtSigned(opt.rev)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
