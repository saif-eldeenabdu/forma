import { useEffect, useState, memo, type FormEvent, type ReactNode } from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import { AlertTriangle, ArrowDown, ArrowUp, Check, DollarSign, Gavel, Landmark, Lock, Megaphone, Pause, Play, Radio, RotateCcw, ShieldCheck, SkipForward, Skull, Sparkles, Trash2, TrendingUp, X } from 'lucide-react';
import { COUNTRIES, FULL_MEMBERS, PARTNERS, DEFAULT_DELEGATION_PINS } from '../data/countries';
import { DEFAULT_TICKERS, TICKER_SYMBOLS, calculatePortfolioValue, STARTING_CASH } from '../data/exchange';
import { BRICS_CLEAR_QUORUM, getReserves, isBankrupt, useStore } from '../lib/store';
import { TERMINAL_SPRING } from '../lib/motion';
import { fmtMT, grainType } from '../data/grain';
import { sortMotions } from '../lib/motions';
import { fmtRate } from '../lib/markets';
import type { Severity, TickerSymbol, TimerType } from '../lib/types';
import { Field, PageHeader, Panel, fmtSecondsLabel } from '../components/ui';
import { AsyncActionButton, HoldToConfirmButton, TerminalToggle, useActionFeedback } from '../components/interactions';
import { TimerPanel } from '../components/Timer';
import { motionLine } from '../components/Overlays';

type Tab = 'timer' | 'motions' | 'markets' | 'marketMaker' | 'news' | 'trades' | 'crisis' | 'wiretap' | 'gossip' | 'dais' | 'security';
const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: 'timer', label: 'Timers & GSL', icon: <Play size={13} /> },
  { id: 'motions', label: 'Motions', icon: <Gavel size={13} /> },
  { id: 'markets', label: 'Markets & Currencies', icon: <TrendingUp size={13} /> },
  { id: 'marketMaker', label: 'Market Maker', icon: <DollarSign size={13} /> },
  { id: 'news', label: 'News & Intel', icon: <Megaphone size={13} /> },
  { id: 'trades', label: 'Trades & Directives', icon: <Landmark size={13} /> },
  { id: 'crisis', label: 'Big Bullshit Area', icon: <Skull size={13} /> },
  { id: 'wiretap', label: 'Wiretap / Cyber', icon: <Radio size={13} /> },
  { id: 'gossip', label: 'Gossip Box', icon: <Sparkles size={13} /> },
  { id: 'dais', label: 'Dais Protocols', icon: <ShieldCheck size={13} /> },
  { id: 'security', label: 'Security / PINs', icon: <ShieldCheck size={13} /> },
];

/* ------------------------------ PIN gate ------------------------------ */
function PinGate({ onSuccess }: { onSuccess?: () => void }) {
  const { unlock } = useStore();
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(false);
  const feedback = useActionFeedback();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (feedback.isBusy) return;
    const ok = await feedback.trigger(() => unlock(pin));
    if (ok) {
      setPin('');
      setTimeout(() => {
        onSuccess?.();
      }, 200);
    } else {
      setErr(true);
      setPin('');
    }
  };
  return (
    <div className="mx-auto mt-10 max-w-sm">
      <Panel title="Chair Control Center // Restricted">
        <form onSubmit={submit} className="space-y-3">
          <p className="text-sm text-sage">Enter the Chair PIN to unlock committee controls.</p>
          <input
            autoFocus
            type="password"
            placeholder="••••"
            inputMode="numeric"
            value={pin}
            maxLength={8}
            onChange={(e) => {
              setPin(e.target.value);
              setErr(false);
            }}
            className={`field tabular text-center text-xl tracking-[0.6em] ${err ? '!border-crimson' : ''}`}
            aria-label="Chair PIN"
          />
          {err && <p className="font-mono text-[11px] uppercase text-crimson">Access denied // invalid PIN</p>}
          <AsyncActionButton
            type="submit"
            status={feedback.status}
            loadingLabel="VERIFYING…"
            successLabel="✓ UNLOCKED"
            errorLabel="✕ INVALID PIN"
            className="btn btn-gold w-full min-h-[44px]"
          >
            <Lock size={13} /> Authenticate
          </AsyncActionButton>
        </form>
      </Panel>
    </div>
  );
}

/* ------------------------------ Timers & GSL ------------------------------ */
const TimerTab = memo(function TimerTab() {
  const { state, actions } = useStore();
  const cs = state.committeeState;
  const t = cs.timer;
  const isExpired = t.remainingSeconds <= 0 && !t.isRunning;
  const [speakerSec, setSpeakerSec] = useState(t.totalSeconds);
  const [caucusMin, setCaucusMin] = useState(Math.round(t.modTotalSeconds / 60));
  const [addCountry, setAddCountry] = useState('');

  useEffect(() => {
    setSpeakerSec(t.totalSeconds);
    setCaucusMin(Math.round(t.modTotalSeconds / 60));
  }, [t.totalSeconds, t.modTotalSeconds]);

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <div className="space-y-3">
        <TimerPanel />
        <Panel title="Timer Controls">
          <LayoutGroup id="chair-timer-mode">
            <div className="grid grid-cols-3 gap-px border border-hairline bg-hairline">
              {(['GSL', 'MOD', 'UNMOD'] as TimerType[]).map((k) => {
                const active = t.type === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => actions.setTimerType(k)}
                    className={`relative min-h-[44px] bg-charcoal py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                      active ? 'text-[#D4AF37] font-bold' : 'text-sage hover:text-ivory'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="chair-timer-mode-pill"
                        transition={TERMINAL_SPRING}
                        className="pointer-events-none absolute inset-0 border border-[#D4AF37]/50 bg-[#D4AF37]/15"
                      />
                    )}
                    <span className="relative z-10">{k === 'GSL' ? 'GSL' : k === 'MOD' ? 'Mod Caucus' : 'Unmod Caucus'}</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button className="btn btn-emerald" onClick={actions.startTimer} disabled={isExpired}><Play size={13} /> Start</button>
            <button className="btn" onClick={actions.pauseTimer}><Pause size={13} /> Pause</button>
            <button className="btn" onClick={actions.resetTimer}><RotateCcw size={13} /> Reset</button>
            <button className="btn" onClick={actions.nextSpeaker} title="Remove the head of the GSL and give the floor to the next speaker"><SkipForward size={13} /> Next</button>
          </div>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Speaker time (sec)">
              <div className="flex gap-2">
                <input type="number" min={5} className="field tabular" value={speakerSec} onChange={(e) => setSpeakerSec(Number(e.target.value))} />
                <button className="btn" onClick={() => speakerSec > 0 && actions.setTimerConfig({ speaker: speakerSec })}>Set</button>
              </div>
            </Field>
            <Field label="Caucus total (min)">
              <div className="flex gap-2">
                <input type="number" min={1} className="field tabular" value={caucusMin} onChange={(e) => setCaucusMin(Number(e.target.value))} />
                <button className="btn" onClick={() => caucusMin > 0 && actions.setTimerConfig({ caucus: caucusMin * 60 })}>Set</button>
              </div>
            </Field>
          </div>
          <div className="mt-3">
            <Field label="Current speaker (override)">
              <select className="field" value={t.currentSpeaker} onChange={(e) => actions.setSpeaker(e.target.value)}>
                <option value="None">None</option>
                <optgroup label="FULL BRICS MEMBERS (11)">
                  {FULL_MEMBERS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                </optgroup>
                <optgroup label="BRICS PARTNERS (11)">
                  {PARTNERS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                </optgroup>
              </select>
            </Field>
          </div>
        </Panel>
      </div>

      <div className="space-y-3">
        <Panel title="GSL Requests" right={<span className="tabular text-[11px] text-sage">{cs.gslRequests.length} pending</span>} bodyClass="p-0">
          <ul className="divide-y divide-hairline">
            {cs.gslRequests.length === 0 && <li className="px-3 py-4 text-sm text-sage">No requests.</li>}
            {cs.gslRequests.map((r) => (
              <li key={r.id} className="flex items-center gap-2 px-3 py-2">
                <span className="font-serif text-lg">{r.country}</span>
                <button className="btn btn-emerald ml-auto !py-1" onClick={() => actions.approveGslRequest(r.id)}><Check size={12} /> Approve</button>
                <button className="btn btn-crimson !py-1" onClick={() => actions.dismissGslRequest(r.id)}><X size={12} /></button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="GSL Queue" bodyClass="p-0">
          <ol className="divide-y divide-hairline">
            {cs.gslQueue.map((item, i) => {
              const countryName = typeof item === 'string' ? item : item.country;
              const bid = typeof item === 'string' ? 0 : item.bid;
              return (
                <li key={`${countryName}-${i}`} className={`flex items-center gap-2 px-3 py-1.5 ${i === 0 ? 'bg-gold/10' : ''}`}>
                  <span className="tabular w-6 text-[11px] text-sage">{String(i + 1).padStart(2, '0')}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-lg">{countryName}</span>
                    <span className="font-mono text-xs text-gold">(${bid.toLocaleString()} bid)</span>
                  </div>
                  <span className="ml-auto flex gap-1">
                    <button className="btn !p-1.5" onClick={() => actions.moveInQueue(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp size={12} /></button>
                    <button className="btn !p-1.5" onClick={() => actions.moveInQueue(i, 1)} disabled={i === cs.gslQueue.length - 1} aria-label="Move down"><ArrowDown size={12} /></button>
                    <button className="btn btn-crimson !p-1.5" onClick={() => actions.removeFromQueue(i)} aria-label="Remove"><Trash2 size={12} /></button>
                  </span>
                </li>
              );
            })}
            {cs.gslQueue.length === 0 && <li className="px-3 py-4 text-sm text-sage">Queue is empty.</li>}
          </ol>
          <div className="flex gap-2 border-t border-hairline p-3">
            <select className="field" value={addCountry} onChange={(e) => setAddCountry(e.target.value)} aria-label="Add country to queue">
              <option value="">Add delegation to queue…</option>
              <optgroup label="FULL BRICS MEMBERS (11)">
                {FULL_MEMBERS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </optgroup>
              <optgroup label="BRICS PARTNERS (11)">
                {PARTNERS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </optgroup>
            </select>
            <button className="btn shrink-0" disabled={!addCountry} onClick={() => { actions.addToQueue(addCountry); setAddCountry(''); }}>Add</button>
          </div>
        </Panel>
      </div>
    </div>
  );
});

/* ------------------------------ Motions ------------------------------ */
const MotionsTab = memo(function MotionsTab() {
  const { state, actions } = useStore();
  const open = sortMotions(state.motions.filter((m) => m.status === 'PENDING' || m.status === 'PROJECTED'));
  const done = state.motions.filter((m) => m.status === 'PASSED' || m.status === 'FAILED').slice().reverse();
  return (
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
      <div className="xl:col-span-2">
        <Panel title="Motion Queue // Auto-sorted Most → Least Disruptive" bodyClass="p-0">
          <ul className="divide-y divide-hairline">
            {open.length === 0 && <li className="px-3 py-6 text-sm text-sage">No motions pending. Delegates submit from the Floor portal.</li>}
            {open.map((m, i) => (
              <li key={m.id} className={`p-3 ${m.status === 'PROJECTED' ? 'bg-gold/10' : ''}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="tabular w-5 text-[11px] text-sage">{i + 1}</span>
                  <span className="font-serif text-xl leading-tight">{motionLine(m)}</span>
                  {m.status === 'PROJECTED' && <span className="border border-gold px-1.5 font-mono text-[9px] uppercase text-gold">On the floor</span>}
                </div>
                <p className="ml-7 text-sm text-ivory/85">{m.topic}</p>
                <p className="ml-7 tabular text-[11px] text-sage">Moved by {m.delegation}</p>
                <div className="ml-7 mt-2 flex flex-wrap gap-2">
                  <button className="btn" onClick={() => actions.projectMotion(m.id)} disabled={m.status === 'PROJECTED'}><Megaphone size={12} /> Project to Floor</button>
                  <button className="btn btn-emerald" onClick={() => actions.passMotion(m.id)}><Check size={12} /> Pass Motion</button>
                  <button className="btn btn-crimson" onClick={() => actions.failMotion(m.id)}><X size={12} /> Fail / Dismiss</button>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <Panel title="Decided" bodyClass="p-0">
        <ul className="divide-y divide-hairline">
          {done.length === 0 && <li className="px-3 py-4 text-sm text-sage">Nothing decided yet.</li>}
          {done.map((m) => (
            <li key={m.id} className="px-3 py-2 text-xs">
              <span className={`mr-2 border px-1 font-mono text-[9px] uppercase ${m.status === 'PASSED' ? 'border-emerald text-emerald' : 'border-crimson text-crimson'}`}>{m.status}</span>
              {m.type}{m.totalSeconds ? ` · ${fmtSecondsLabel(m.totalSeconds)}` : ''} — <span className="text-sage">{m.delegation}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
});

/* ------------------------------ Markets ------------------------------ */
function MacroSlider({ label, value, min = 0, max = 100, step = 0.1, suffix = '%', onCommit }: { label: string; value: number; min?: number; max?: number; step?: number; suffix?: string; onCommit: (v: number) => void }) {
  const [v, setV] = useState(value);
  const [drag, setDrag] = useState(false);
  useEffect(() => {
    if (!drag) setV(value);
  }, [value, drag]);
  const commit = () => {
    setDrag(false);
    onCommit(v);
  };
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="label">{label}</span>
        <span className="tabular text-sm text-gold">{v.toFixed(step < 1 ? 1 : 0)}{suffix}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={v} className="mt-1 w-full accent-[#D4AF37]" aria-label={label}
        onPointerDown={() => setDrag(true)} onChange={(e) => { setDrag(true); setV(Number(e.target.value)); }} onPointerUp={commit} onKeyUp={commit} onBlur={() => drag && commit()} />
    </div>
  );
}

function CurrencyRow({ code }: { code: string }) {
  const { state, actions } = useStore();
  const cur = state.currencies[code];
  const [pct, setPct] = useState(0);
  return (
    <li className="grid grid-cols-[64px_1fr] items-center gap-3 px-3 py-2 sm:grid-cols-[64px_110px_1fr_auto]">
      <span className="tabular font-bold">{code}</span>
      <span className="tabular text-sm text-ivory">{fmtRate(cur.rateToUSD)}</span>
      <div className="col-span-2 flex items-center gap-3 sm:col-span-1">
        <input type="range" min={-15} max={15} step={0.5} value={pct} onChange={(e) => setPct(Number(e.target.value))} className="w-full accent-[#D4AF37]" aria-label={`${code} shift`} />
        <span className={`tabular w-14 text-right text-sm ${pct > 0 ? 'text-emerald' : pct < 0 ? 'text-crimson' : 'text-sage'}`}>{pct > 0 ? '+' : ''}{pct.toFixed(1)}%</span>
      </div>
      <AsyncActionButton
        className="btn col-span-2 sm:col-span-1"
        disabled={pct === 0}
        loadingLabel="SHIFTING…"
        successLabel="✓ APPLIED"
        onAction={() => {
          actions.shiftCurrency(code, pct);
          setPct(0);
        }}
      >
        Apply
      </AsyncActionButton>
    </li>
  );
}

const MarketsTab = memo(function MarketsTab() {
  const { state, actions } = useStore();
  const cs = state.committeeState;
  return (
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-5">
      <div className="xl:col-span-3">
        <Panel
          title="Currency Sliders // + strengthens / − weakens vs USD"
          right={
            <AsyncActionButton
              className="btn btn-emerald !py-1"
              loadingLabel="RALLYING…"
              successLabel="✓ RALLY EXECUTED"
              onAction={() => actions.rally()}
            >
              <TrendingUp size={12} /> De-dollarization Rally
            </AsyncActionButton>
          }
          bodyClass="p-0"
        >
          <ul className="divide-y divide-hairline">
            {Object.keys(state.currencies).map((c) => <CurrencyRow key={c} code={c} />)}
          </ul>
        </Panel>
      </div>
      <div className="xl:col-span-2">
        <Panel title="Macro Indicators">
          <div className="space-y-5">
            <MacroSlider label="Global USD Reserve Share" value={cs.usdDominanceIndex} onCommit={(v) => actions.setMacro({ usdDominanceIndex: v })} />
            <MacroSlider label='"BRICS Unit" Viability' value={cs.bricsUnitConfidence} onCommit={(v) => actions.setMacro({ bricsUnitConfidence: v })} />
            <MacroSlider label="Gold Backing Ratio" value={cs.goldBackingRatio} step={1} onCommit={(v) => actions.setMacro({ goldBackingRatio: v })} />
            <MacroSlider label="BRICS Pay Adoption" value={cs.bricsPayAdoption} onCommit={(v) => actions.setMacro({ bricsPayAdoption: v })} />
          </div>
        </Panel>
        <div className="mt-3">
          <Panel title="Suez Canal Toll Currency" tone={cs.suezTollCurrency === 'BRICS_PAY' ? 'gold' : undefined}>
            <TerminalToggle
              checked={cs.suezTollCurrency === 'BRICS_PAY'}
              onChange={(next) => actions.setSuezToll(next ? 'BRICS_PAY' : 'USD')}
              tone="gold"
              offLabel="USD [Default]"
              onLabel="BRICS Pay / Local"
              ariaLabel="Suez Canal Toll Currency"
              className="w-full justify-between"
            />
            <p className="mt-2 text-xs text-sage">Switching to BRICS Pay: USD share −3.5, adoption +8.0, EGP +2.8%. Switching back reverses the effects.</p>
          </Panel>
        </div>
      </div>
    </div>
  );
});

/* ------------------------------ News ------------------------------ */
const NewsTab = memo(function NewsTab() {
  const { state, actions } = useStore();
  const feedback = useActionFeedback();
  const [text, setText] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || feedback.isBusy) return;
    const clean = text;
    void feedback.trigger(() => {
      actions.addNews(clean);
      setText('');
    });
  };
  return (
    <Panel title="Live News Ticker" bodyClass="p-0">
      <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2 border-b border-hairline p-3">
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="HEADLINE: type a wire item for every screen…" aria-label="News headline" />
        <AsyncActionButton
          type="submit"
          status={feedback.status}
          disabled={!text.trim() && feedback.status === 'idle'}
          loadingLabel="BROADCASTING…"
          successLabel="✓ PUBLISHED"
          className="btn btn-gold shrink-0"
        >
          Publish
        </AsyncActionButton>
      </form>
      <ul className="divide-y divide-hairline">
        {state.newsTicker.map((n, i) => (
          <li key={i} className="flex items-start gap-3 px-3 py-2">
            <span className="tabular w-6 pt-0.5 text-[11px] text-sage">{String(i + 1).padStart(2, '0')}</span>
            <span className="flex-1 text-sm">{n}</span>
            <button className="btn btn-crimson !p-1.5" onClick={() => actions.removeNews(i)} aria-label="Remove item"><Trash2 size={12} /></button>
          </li>
        ))}
        {state.newsTicker.length === 0 && <li className="px-3 py-4 text-sm text-sage">Ticker empty.</li>}
      </ul>
    </Panel>
  );
});

/* ------------------------------ Trades & Directives ------------------------------ */
const TradesTab = memo(function TradesTab() {
  const { state, actions } = useStore();
  const [showPendingCounterparty, setShowPendingCounterparty] = useState(false);
  const active = state.trades.filter((t) => t.status === 'AWAITING_CHAIR' || t.status === 'PENDING');
  const pendingCounterparty = state.trades.filter((t) => t.status === 'PENDING_COUNTERPARTY');
  const directives = state.directives.slice().reverse();
  const grain = state.grainContracts.filter((g) => g.status === 'PENDING');

  return (
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
      <Panel title="Trade Proposals Awaiting Chair Approval" right={<span className="tabular text-[11px] text-sage">{active.length} active</span>} bodyClass="p-0">
        <ul className="divide-y divide-hairline">
          {active.length === 0 && <li className="px-3 py-6 text-sm text-sage">No trades awaiting Chair execution.</li>}
          {active.map((t) => (
            <li key={t.id} className="p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`border px-1 font-mono text-[9px] uppercase ${t.kind === 'BARTER' ? 'border-crimson text-crimson' : 'border-gold text-gold'}`}>{t.kind}</span>
                <span className="border border-emerald bg-emerald/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-emerald">
                  ✓ MUTUALLY ACCEPTED: {t.from} ⇄ {t.to}
                </span>
              </div>
              <p className="font-serif text-lg leading-tight text-ivory">{t.from} <span className="text-gold">⇄</span> {t.to}</p>
              <p className="tabular text-xs"><span className="text-sage">GIVES</span> {t.offer} <span className="text-sage">FOR</span> {t.request}</p>
              {t.note && <p className="text-xs text-sage italic">{t.note}</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                <AsyncActionButton
                  className="btn btn-emerald"
                  loadingLabel="APPROVING…"
                  successLabel="✓ PRINTED TO LEDGER"
                  onAction={() => actions.resolveTrade(t.id, true)}
                >
                  <Check size={12} /> Approve &amp; Print to Ledger
                </AsyncActionButton>
                <AsyncActionButton
                  className="btn btn-crimson"
                  loadingLabel="REJECTING…"
                  successLabel="✓ REJECTED"
                  onAction={() => actions.resolveTrade(t.id, false)}
                >
                  <X size={12} /> Reject
                </AsyncActionButton>
              </div>
            </li>
          ))}
        </ul>

        {pendingCounterparty.length > 0 && (
          <div className="border-t border-hairline bg-charcoal/40 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs text-sage">
                Pending Counterparty Confirmation ({pendingCounterparty.length})
              </span>
              <TerminalToggle
                checked={showPendingCounterparty}
                onChange={setShowPendingCounterparty}
                tone="gold"
                offLabel="HIDE"
                onLabel="SHOW"
                ariaLabel="Toggle pending counterparty trades"
              />
            </div>
            {showPendingCounterparty && (
              <ul className="mt-2 divide-y divide-hairline border-t border-hairline/60">
                {pendingCounterparty.map((t) => (
                  <li key={t.id} className="py-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-sm text-ivory">{t.from} ⇄ {t.to}</span>
                      <span className="border border-gold px-1.5 py-0.5 font-mono text-[9px] uppercase text-gold">Waiting on {t.to}</span>
                    </div>
                    <p className="tabular mt-1 text-xs text-sage">{t.offer} for {t.request}</p>
                    <div className="mt-2 flex gap-2">
                      <AsyncActionButton
                        className="btn btn-emerald !py-1 text-xs"
                        loadingLabel="APPROVING…"
                        successLabel="✓ APPROVED"
                        onAction={() => actions.resolveTrade(t.id, true)}
                      >
                        Force Approve
                      </AsyncActionButton>
                      <AsyncActionButton
                        className="btn btn-crimson !py-1 text-xs"
                        loadingLabel="DISMISSING…"
                        successLabel="✓ DISMISSED"
                        onAction={() => actions.resolveTrade(t.id, false)}
                      >
                        Dismiss
                      </AsyncActionButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Panel>
      <Panel title="Covert Financial Directives // Chair Eyes Only" right={<span className="tabular text-[11px] text-sage">{directives.length}</span>} bodyClass="p-0">
        <ul className="divide-y divide-hairline">
          {directives.length === 0 && <li className="px-3 py-6 text-sm text-sage">No directives received.</li>}
          {directives.map((d) => (
            <li key={d.id} className="p-3">
              <p className="flex items-baseline gap-2">
                <span className="font-serif text-lg">{d.subject}</span>
                <span className="tabular text-[11px] text-gold">{d.from}</span>
                {d.status && d.status !== 'PENDING' && (
                  <span className={`ml-auto border px-1 font-mono text-[9px] uppercase ${d.status === 'APPROVED' ? 'border-emerald text-emerald' : 'border-sage text-sage'}`}>{d.status}</span>
                )}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-ivory/85">{d.body}</p>
              {d.status === 'PENDING' && (
                <div className="mt-2 flex gap-2">
                  <AsyncActionButton
                    className="btn btn-emerald"
                    loadingLabel="APPROVING…"
                    successLabel="✓ APPROVED"
                    onAction={() => actions.resolveDirective(d.id, true)}
                  >
                    <Check size={12} /> Approve
                  </AsyncActionButton>
                  <AsyncActionButton
                    className="btn btn-crimson"
                    loadingLabel="DISMISSING…"
                    successLabel="✓ DISMISSED"
                    onAction={() => actions.resolveDirective(d.id, false)}
                  >
                    <X size={12} /> Dismiss
                  </AsyncActionButton>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Grain Exchange Requests Awaiting Approval" right={<span className="tabular text-[11px] text-sage">{grain.length}</span>} bodyClass="p-0">
        <ul className="divide-y divide-hairline">
          {grain.length === 0 && <li className="px-3 py-6 text-sm text-sage">No pending grain requests.</li>}
          {grain.map((g) => {
            const t = grainType(g.commodity);
            const stock = state.grainStockpiles[g.exporter]?.[t.key] ?? 0;
            const short = stock < g.quantityMT;
            return (
              <li key={g.id} className="p-3">
                <p className="font-serif text-lg">{g.importer} <span className="text-gold">⇄</span> {g.exporter}</p>
                <p className="tabular mt-1 text-xs">
                  {fmtMT(g.quantityMT)} {t.short} · <span className={g.settlement === 'USD' ? 'text-crimson' : 'text-emerald'}>{g.settlement === 'USD' ? `USD (+${g.feePct}% surcharge)` : 'BRICS Pay / Local (0% fee)'}</span>
                </p>
                <p className={`tabular text-[11px] ${short ? 'text-crimson' : 'text-sage'}`}>Exporter stock: {fmtMT(stock)}{short ? ' — insufficient' : ''}</p>
                <div className="mt-2 flex gap-2">
                  <AsyncActionButton
                    className="btn btn-emerald"
                    disabled={short}
                    loadingLabel="CLEARING…"
                    successLabel="✓ CLEARED"
                    onAction={() => actions.resolveGrain(g.id, true)}
                  >
                    <Check size={12} /> Approve &amp; Clear
                  </AsyncActionButton>
                  <AsyncActionButton
                    className="btn btn-crimson"
                    loadingLabel="REJECTING…"
                    successLabel="✓ REJECTED"
                    onAction={() => actions.resolveGrain(g.id, false)}
                  >
                    <X size={12} /> Reject
                  </AsyncActionButton>
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
});

/* ------------------------------ Security & PINs ------------------------------ */
const SecurityTab = memo(function SecurityTab() {
  const { state, actions } = useStore();
  const pins = state.delegationPins || {};
  const [editCountry, setEditCountry] = useState<string | null>(null);
  const [pinVal, setPinVal] = useState('');

  const savePin = (country: string) => {
    if (!pinVal.trim()) return;
    actions.setDelegationPin(country, pinVal.trim());
    setEditCountry(null);
    setPinVal('');
  };

  const countries = [...FULL_MEMBERS, ...PARTNERS];

  return (
    <Panel title="Sovereign Identity Security // Delegation PIN Management">
      <p className="mb-4 text-xs text-sage">
        Delegation authentication codes are stored in Firebase RTDB (<code className="text-gold">delegationPins/&#123;country&#125;</code>).
        The Chair can inspect or override any country's 4-digit PIN in real time.
      </p>
      <div className="w-full overflow-x-auto -mx-1 px-1 border border-hairline bg-charcoal/50">
        <table className="w-full min-w-[540px] text-left text-xs font-mono">
          <thead>
            <tr className="border-b border-hairline text-sage uppercase tracking-wider text-[10px]">
              <th className="whitespace-nowrap p-2.5">Delegation</th>
              <th className="whitespace-nowrap p-2.5">Tier</th>
              <th className="whitespace-nowrap p-2.5">Currency</th>
              <th className="whitespace-nowrap p-2.5 text-center">Current PIN</th>
              <th className="whitespace-nowrap p-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {countries.map((c) => {
              const currentPin = pins[c.name] || DEFAULT_DELEGATION_PINS[c.name] || '0000';
              const isEditing = editCountry === c.name;
              return (
                <tr key={c.name} className="hover:bg-charcoal/80">
                  <td className="whitespace-nowrap p-2.5 font-bold text-ivory">
                    <span className="font-serif text-sm">{c.name}</span>
                    <span className="ml-2 text-[10px] text-sage">({c.code})</span>
                  </td>
                  <td className="whitespace-nowrap p-2.5">
                    <span
                      className={`border px-1.5 py-0.5 text-[9px] uppercase tracking-wider ${
                        c.tier === 'FULL BRICS MEMBER'
                          ? 'border-gold text-gold bg-gold/10'
                          : 'border-emerald text-emerald bg-emerald/10'
                      }`}
                    >
                      {c.tier}
                    </span>
                  </td>
                  <td className="whitespace-nowrap p-2.5 text-sage">{c.currencyCode}</td>
                  <td className="whitespace-nowrap p-2.5 text-center font-mono text-sm tracking-widest text-gold font-bold">
                    {isEditing ? (
                      <input
                        type="text"
                        maxLength={8}
                        value={pinVal}
                        onChange={(e) => setPinVal(e.target.value)}
                        className="field !py-0.5 !px-2 w-20 text-center font-mono text-base sm:text-sm"
                        autoFocus
                      />
                    ) : (
                      currentPin
                    )}
                  </td>
                  <td className="whitespace-nowrap p-2.5 text-right">
                    {isEditing ? (
                      <div className="flex justify-end gap-1.5">
                        <button
                          className="btn btn-emerald !py-0.5 !px-2 text-xs"
                          onClick={() => savePin(c.name)}
                          disabled={!pinVal.trim()}
                        >
                          Save
                        </button>
                        <button
                          className="btn !py-0.5 !px-2 text-xs"
                          onClick={() => {
                            setEditCountry(null);
                            setPinVal('');
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        className="btn !py-0.5 !px-2.5 text-[11px]"
                        onClick={() => {
                          setEditCountry(c.name);
                          setPinVal(currentPin);
                        }}
                      >
                        Change PIN
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
});

/* ------------------------------ Black Swan ------------------------------ */
function SwanCard({ title, desc, children, tone = 'crimson' }: { title: string; desc: string; children: ReactNode; tone?: 'crimson' | 'gold' }) {
  return (
    <Panel title={title} tone={tone}>
      <p className="mb-3 text-sm text-ivory/75">{desc}</p>
      {children}
    </Panel>
  );
}

const SwanTab = memo(function SwanTab() {
  const { state, actions } = useStore();
  const cs = state.committeeState;
  const [country, setCountry] = useState('Algeria');
  const [freezeCountry, setFreezeCountry] = useState('Brazil');
  const [freezeAmt, setFreezeAmt] = useState(150);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sev, setSev] = useState<Severity>('CRITICAL');
  const [confirmReset, setConfirmReset] = useState(false);
  const sanctioned = Array.from(
    new Set([...Object.keys(cs.sanctions || {}), ...(cs.sanctionedCountries || [])]),
  );

  return (
    <div className="space-y-3">
      <div className={`flex flex-wrap items-center justify-between gap-3 border px-4 py-3 ${cs.currentMode === 'NORMAL' && !cs.crisisAlert && sanctioned.length === 0 ? 'border-emerald/50 bg-emerald/5' : 'flash-border border-2 bg-crimson/10'}`}>
        <div className="flex items-center gap-3">
          <AlertTriangle size={18} className={cs.currentMode === 'NORMAL' && !cs.crisisAlert && sanctioned.length === 0 ? 'text-emerald' : 'text-crimson'} />
          <span className="label">Committee mode</span>
          <span className={`font-serif text-2xl ${cs.currentMode === 'NORMAL' && !cs.crisisAlert && sanctioned.length === 0 ? 'text-emerald' : 'text-crimson'}`}>{cs.currentMode.replace('_', ' ')}</span>
        </div>
        <button className="btn btn-emerald" onClick={actions.resetMode} disabled={cs.currentMode === 'NORMAL' && !cs.crisisAlert && sanctioned.length === 0}><RotateCcw size={13} /> Restore Normal Operations</button>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2 2xl:grid-cols-4">
        <SwanCard title="Mode 1 // The Barter Protocol" desc='Cows for Grapevines. Full-screen alert; fiat rates glitch to ERR_FIAT_NULL; the Trade Floor locks money and opens the Physical Barter Ledger.'>
          <HoldToConfirmButton
            holdMs={850}
            tone="crimson"
            hint="HOLD TO TRIGGER"
            className="btn btn-crimson w-full min-h-[44px] !py-3"
            onConfirm={actions.triggerBarter}
          >
            <Skull size={14} /> Trigger Barter Protocol
          </HoldToConfirmButton>
          <button className="btn mt-2 w-full" onClick={actions.triggerSwiftBlackout}>SWIFT Blackout only (transfers locked)</button>
        </SwanCard>

        <SwanCard title="Mode 2 // Rogue State Treasury Dump" desc="An unnamed member dumps $150B in US Treasuries. USD slides sharply, volatility spikes, SAR/AED face peg pressure.">
          <HoldToConfirmButton
            holdMs={850}
            tone="crimson"
            hint="HOLD TO DUMP"
            className="btn btn-crimson w-full min-h-[44px] !py-3"
            onConfirm={actions.triggerBondDump}
          >
            <AlertTriangle size={14} /> Dump $150B in Treasuries
          </HoldToConfirmButton>
        </SwanCard>

        <SwanCard title="Mode 3 // Secondary Sanctions Roulette" desc="Stamps SANCTIONED // SWIFT CUTOFF on the country, drops its currency 12%, and opens a 10-minute BRICS Pay bail-out window.">
          <div className="flex flex-col gap-2">
            <select className="field" value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Country to sanction">
              <optgroup label="FULL BRICS MEMBERS (11)">
                {FULL_MEMBERS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </optgroup>
              <optgroup label="BRICS PARTNERS (11)">
                {PARTNERS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </optgroup>
            </select>
            <HoldToConfirmButton
              holdMs={850}
              tone="crimson"
              hint="HOLD TO SANCTION"
              className="btn btn-crimson w-full min-h-[44px]"
              onConfirm={() => actions.imposeSanctions(country)}
            >
              Impose Secondary Sanctions
            </HoldToConfirmButton>
          </div>
          {sanctioned.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {sanctioned.map((c) => (
                <button key={c} className="btn !py-1" onClick={() => actions.liftSanctions(c)}>Lift {c} <X size={11} /></button>
              ))}
              <button className="btn btn-emerald !py-1" onClick={() => actions.liftSanctions()}>Lift all sanctions</button>
            </div>
          ) : (
            <p className="mt-2 text-xs text-sage">No active sanctions.</p>
          )}
        </SwanCard>

        <SwanCard title="MODE 4 // WESTERN ASSET FREEZE (EUROCLEAR CUTOFF)" desc="Euroclear/DTCC unilaterally block a member's foreign reserves. Currency drops 8.5%, a crimson alert hits every screen, and delegates must ratify BRICS Clear.">
          <div className="space-y-3">
            <select className="field" value={freezeCountry} onChange={(e) => setFreezeCountry(e.target.value)} aria-label="Country to freeze">
              <optgroup label="FULL BRICS MEMBERS (11)">
                {FULL_MEMBERS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </optgroup>
              <optgroup label="BRICS PARTNERS (11)">
                {PARTNERS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </optgroup>
            </select>
            <div className="grid grid-cols-3 gap-px border border-hairline bg-hairline">
              {[50, 150, 300].map((n) => (
                <button key={n} onClick={() => setFreezeAmt(n)} aria-pressed={freezeAmt === n} className={`tabular py-2 text-xs ${freezeAmt === n ? 'bg-crimson text-ivory' : 'bg-charcoal text-sage hover:text-ivory'}`}>${n}B</button>
              ))}
            </div>
            <HoldToConfirmButton
              holdMs={850}
              tone="crimson"
              hint="HOLD TO FREEZE"
              className="btn btn-crimson w-full min-h-[44px] !py-3"
              disabled={cs.currentMode === 'ASSET_FREEZE'}
              onConfirm={() => actions.executeAssetFreeze(freezeCountry, freezeAmt)}
            >
              <Skull size={14} /> Execute Asset Freeze
            </HoldToConfirmButton>
            {cs.assetFreeze && (
              <div className="border border-hairline bg-charcoal/50 p-2">
                <p className="tabular text-[11px] text-sage">
                  Frozen: <span className="text-crimson">{cs.assetFreeze.country}</span> · BRICS Clear signatories{' '}
                  <span className="text-ivory">{cs.assetFreeze.signers.length}/{BRICS_CLEAR_QUORUM}</span>
                </p>
                <button className="btn btn-emerald mt-2 w-full" onClick={actions.ratifyBricsClear}>Ratify BRICS Clear instantly</button>
              </div>
            )}
          </div>
        </SwanCard>

        <SwanCard
          title="Mode 5 // NSA & BRICS Cyber Breach (Wiretap Leak)"
          desc="Hijacks the entire Main Terminal with a flashing Cyber Attack overlay displaying private diplomatic cables in real-time."
        >
          {cs.cyberAttackActive ? (
            <button
              type="button"
              className="btn btn-emerald w-full min-h-[44px] !py-3 font-bold uppercase tracking-wider"
              onClick={() => actions.setCyberAttack(false)}
            >
              <RotateCcw size={14} /> DEACTIVATE CYBER ATTACK
            </button>
          ) : (
            <HoldToConfirmButton
              holdMs={850}
              tone="crimson"
              hint="HOLD TO BREACH"
              className="btn btn-crimson w-full min-h-[44px] !py-3 font-bold uppercase tracking-wider"
              onConfirm={() => actions.setCyberAttack(true)}
            >
              <Skull size={14} /> TRIGGER CYBER ATTACK (EXPOSE CHATS)
            </HoldToConfirmButton>
          )}
        </SwanCard>
      </div>

      <SwanCard title="Custom Breaking Crisis Injection" desc="Type any crisis, pick a severity, and blast it as a modal with a sonar chime to every connected screen." tone="gold">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_1fr_160px_auto]">
          <Field label="Headline"><input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Suez Canal blocked by container ship" /></Field>
          <Field label="Body"><input className="field" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Details for the committee…" /></Field>
          <Field label="Severity">
            <select className="field" value={sev} onChange={(e) => setSev(e.target.value as Severity)}>
              <option value="WARNING">Warning</option>
              <option value="CRITICAL">Critical</option>
              <option value="ABSURD">Absurd</option>
            </select>
          </Field>
          <div className="flex items-end">
            <AsyncActionButton
              className="btn btn-gold w-full !py-2.5"
              disabled={!title.trim()}
              loadingLabel="BLASTING…"
              successLabel="✓ BLASTED"
              onAction={() => {
                actions.customCrisis({ title: title.trim(), body: body.trim(), severity: sev });
                setTitle('');
                setBody('');
              }}
            >
              <Megaphone size={13} /> Blast
            </AsyncActionButton>
          </div>
        </div>
      </SwanCard>

      <Panel title="Danger Zone">
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex-1 text-sm text-sage">Reset all committee data (markets, GSL, motions, trades, directives, news) to the initial seed.</p>
          {confirmReset ? (
            <>
              <button className="btn btn-crimson" onClick={() => { actions.resetAll(); setConfirmReset(false); }}>Confirm reset</button>
              <button className="btn" onClick={() => setConfirmReset(false)}>Cancel</button>
            </>
          ) : (
            <button className="btn btn-crimson" onClick={() => setConfirmReset(true)}><Trash2 size={13} /> Reset all data</button>
          )}
        </div>
      </Panel>
    </div>
  );
});

/* ------------------------------ Market Maker ------------------------------ */
const MarketMakerTab = memo(function MarketMakerTab() {
  const { state, actions } = useStore();
  const { exchangeState } = state;
  const { marketStatus, tickers, portfolios } = exchangeState;
  const [customShifts, setCustomShifts] = useState<Record<TickerSymbol, string>>({
    GOLD: '10',
    UST: '-10',
    URALS: '10',
    AGRI: '-10',
    TECH: '10',
  });

  // Calculate Leaderboard rankings
  const leaderboard = COUNTRIES.map((c) => {
    const pf = portfolios[c.name] ?? { cash: STARTING_CASH, holdings: { GOLD: 0, UST: 0, URALS: 0, AGRI: 0, TECH: 0 } };
    const netWorth = calculatePortfolioValue(pf, tickers);
    const pnl = netWorth - STARTING_CASH;
    const pnlPct = ((pnl / STARTING_CASH) * 100).toFixed(2);
    return {
      country: c,
      portfolio: pf,
      netWorth,
      pnl,
      pnlPct,
    };
  }).sort((a, b) => b.netWorth - a.netWorth);

  const handleCustomShift = (sym: TickerSymbol, dir: 1 | -1) => {
    const val = parseFloat(customShifts[sym]);
    if (isNaN(val) || val <= 0) return;
    actions.shiftTickerPrice(sym, val * dir);
  };

  return (
    <div className="space-y-4">
      {/* Master Market Floor Controller */}
      <Panel title="Sovereign Exchange // Floor Control">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="label !text-gold">EXCHANGE STATUS:</span>
              <span
                className={`font-mono text-sm font-bold uppercase tracking-wider ${
                  marketStatus === 'OPEN' ? 'text-emerald' : 'text-crimson'
                }`}
              >
                ● {marketStatus === 'OPEN' ? 'FLOOR OPEN // ACTIVE TRADING' : 'FLOOR HALTED // TRADING CLOSED'}
              </span>
            </div>
            <p className="text-xs text-sage">
              When closed, all delegate BUY, SELL, and SHORT requests are immediately blocked across the network.
            </p>
          </div>
          <TerminalToggle
            checked={marketStatus === 'OPEN'}
            onChange={(open) => actions.setMarketStatus(open ? 'OPEN' : 'CLOSED')}
            tone="emerald"
            offLabel="CLOSED"
            onLabel="OPEN"
            ariaLabel="Toggle NDB Sovereign Exchange Trading Floor"
          />
        </div>
      </Panel>

      {/* Asset Manipulation Grid */}
      <Panel title="Market Maker // Asset Price Manipulation">
        <p className="text-xs text-sage mb-4">
          Manipulate sovereign commodity and bond valuations. Price shocks immediately update charts, trigger margin/equity swings, and re-rank the Insider Trading Leaderboard.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {TICKER_SYMBOLS.map((sym) => {
            const t = tickers[sym] ?? DEFAULT_TICKERS[sym];
            const isPos = t.change24h >= 0;
            return (
              <div key={sym} className="rounded border border-hairline bg-charcoal p-3 space-y-3">
                <div className="flex items-start justify-between border-b border-hairline pb-2">
                  <div>
                    <span className="font-mono text-sm font-bold text-ivory">{t.symbol}</span>
                    <p className="text-[10px] text-sage">{t.name}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-base font-bold tabular text-ivory">
                      ${t.currentPrice.toLocaleString()}
                    </span>
                    <p className={`font-mono text-[10px] ${isPos ? 'text-emerald' : 'text-crimson'}`}>
                      {isPos ? '+' : ''}{t.change24h}%
                    </p>
                  </div>
                </div>

                {/* Quick Shock Buttons */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono text-sage">
                    <span>CRASH / DUMP</span>
                    <span>PUMP / INFLATE</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 font-mono text-xs">
                    <button
                      onClick={() => actions.shiftTickerPrice(sym, -25)}
                      className="btn !px-1 !py-1 text-crimson hover:bg-crimson/20"
                    >
                      -25%
                    </button>
                    <button
                      onClick={() => actions.shiftTickerPrice(sym, -10)}
                      className="btn !px-1 !py-1 text-crimson hover:bg-crimson/20"
                    >
                      -10%
                    </button>
                    <button
                      onClick={() => actions.shiftTickerPrice(sym, -5)}
                      className="btn !px-1 !py-1 text-crimson hover:bg-crimson/20"
                    >
                      -5%
                    </button>
                    <button
                      onClick={() => actions.shiftTickerPrice(sym, 5)}
                      className="btn !px-1 !py-1 text-emerald hover:bg-emerald/20"
                    >
                      +5%
                    </button>
                    <button
                      onClick={() => actions.shiftTickerPrice(sym, 10)}
                      className="btn !px-1 !py-1 text-emerald hover:bg-emerald/20"
                    >
                      +10%
                    </button>
                    <button
                      onClick={() => actions.shiftTickerPrice(sym, 25)}
                      className="btn !px-1 !py-1 text-emerald hover:bg-emerald/20"
                    >
                      +25%
                    </button>
                  </div>
                </div>

                {/* Custom % Shift */}
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="font-mono text-[10px] text-sage">CUSTOM %:</span>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={customShifts[sym] || ''}
                    onChange={(e) =>
                      setCustomShifts((prev) => ({ ...prev, [sym]: e.target.value }))
                    }
                    className="field !py-0.5 !px-2 font-mono text-xs tabular w-16"
                  />
                  <AsyncActionButton
                    onAction={() => handleCustomShift(sym, -1)}
                    loadingLabel="…"
                    successLabel="✓"
                    className="btn !px-2 !py-0.5 text-xs text-crimson hover:bg-crimson/15"
                  >
                    Crash
                  </AsyncActionButton>
                  <AsyncActionButton
                    onAction={() => handleCustomShift(sym, 1)}
                    loadingLabel="…"
                    successLabel="✓"
                    className="btn !px-2 !py-0.5 text-xs text-emerald hover:bg-emerald/15"
                  >
                    Pump
                  </AsyncActionButton>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      {/* Insider Trading Leaderboard */}
      <Panel title="NDB Insider Trading // Delegation Wealth Leaderboard">
        <p className="text-xs text-sage mb-3">
          Live real-time ranking of all 22 committee delegations ranked by Total Sovereign Net Worth (Starting capital: $10,000,000).
        </p>
        <div className="w-full overflow-x-auto -mx-1 px-1">
          <table className="w-full min-w-[680px] text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-hairline text-[10px] uppercase text-sage">
                <th className="whitespace-nowrap py-2 px-2">Rank</th>
                <th className="whitespace-nowrap py-2 px-2">Delegation</th>
                <th className="whitespace-nowrap py-2 px-2">Tier</th>
                <th className="whitespace-nowrap py-2 px-2 text-right">Cash Balance</th>
                <th className="whitespace-nowrap py-2 px-2">Active Positions</th>
                <th className="whitespace-nowrap py-2 px-2 text-right">Net Worth</th>
                <th className="whitespace-nowrap py-2 px-2 text-right">Total P&L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {leaderboard.map((item, idx) => {
                const isProfit = item.pnl >= 0;
                const hasPositions = TICKER_SYMBOLS.some((sym) => (item.portfolio.holdings?.[sym] ?? 0) !== 0);

                return (
                  <tr key={item.country.name} className="hover:bg-charcoal/50 transition-colors">
                    <td className="whitespace-nowrap py-2.5 px-2 font-bold text-ivory">
                      #{idx + 1}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-gold font-bold px-1 py-0.5 border border-gold/30 bg-gold/10">
                          {item.country.code}
                        </span>
                        <span className="font-bold text-ivory">{item.country.name}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          item.country.tier === 'FULL BRICS MEMBER'
                            ? 'bg-gold/15 text-gold border border-gold/30'
                            : 'bg-emerald/15 text-emerald border border-emerald/30'
                        }`}
                      >
                        {item.country.tier === 'FULL BRICS MEMBER' ? 'FULL BRICS' : 'PARTNER'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-2 text-right tabular text-sage">
                      ${Math.round(item.portfolio.cash).toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-2">
                      {!hasPositions ? (
                        <span className="text-sage/60">No open positions</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {TICKER_SYMBOLS.map((sym) => {
                            const qty = item.portfolio.holdings?.[sym] ?? 0;
                            if (qty === 0) return null;
                            const isShort = qty < 0;
                            return (
                              <span
                                key={sym}
                                className={`rounded px-1 text-[10px] font-bold ${
                                  isShort
                                    ? 'bg-crimson/15 text-crimson border border-crimson/30'
                                    : 'bg-emerald/15 text-emerald border border-emerald/30'
                                }`}
                              >
                                {isShort ? `${qty} ${sym}` : `+${qty} ${sym}`}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap py-2.5 px-2 text-right font-bold tabular text-ivory">
                      ${Math.round(item.netWorth).toLocaleString()}
                    </td>
                    <td className={`whitespace-nowrap py-2.5 px-2 text-right font-bold tabular ${isProfit ? 'text-emerald' : 'text-crimson'}`}>
                      {isProfit ? '+' : ''}${Math.round(item.pnl).toLocaleString()} ({isProfit ? '+' : ''}{item.pnlPct}%)
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Sovereign Solvency & Emergency Bailout Desk */}
      <Panel title="Sovereign Solvency & Bailout Desk // Monopoly Bankruptcy Engine">
        <p className="text-xs text-sage mb-3">
          Manage liquid sovereign reserves for all 22 delegations. Inject central-bank liquidity ($2,000,000) to stabilize an economy, or force a Sovereign Default (BANKRUPT) wiping their cash reserves to $0.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {COUNTRIES.map((c) => {
            const res = getReserves(state, c.name);
            const bankrupt = isBankrupt(state, c.name);
            return (
              <div
                key={c.name}
                className={`rounded border p-3 font-mono text-xs space-y-2 ${
                  bankrupt
                    ? 'border-crimson bg-crimson/15'
                    : 'border-hairline bg-charcoal'
                }`}
              >
                <div className="flex items-center justify-between border-b border-hairline pb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-gold font-bold">{c.name}</span>
                    <span className="text-sage text-[10px]">[{c.code}]</span>
                  </div>
                  <span
                    className={`text-[9px] uppercase font-bold px-1 py-0.2 border ${
                      bankrupt
                        ? 'border-crimson bg-crimson/30 text-crimson'
                        : 'border-emerald/40 text-emerald'
                    }`}
                  >
                    {bankrupt ? 'BANKRUPT' : 'SOLVENT'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-sage">LIQUID RESERVES:</span>
                  <span className={`tabular font-bold ${bankrupt ? 'text-crimson' : 'text-gold'}`}>
                    ${Math.round(res).toLocaleString()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    onClick={() => actions.injectBailout(c.name, 2000000)}
                    className="btn btn-emerald !py-1 !px-1 text-[10px] uppercase font-bold"
                  >
                    +$2M Bailout
                  </button>
                  <HoldToConfirmButton
                    holdMs={850}
                    tone="crimson"
                    hint="HOLD"
                    onConfirm={() => actions.forceBankrupt(c.name)}
                    className="btn btn-crimson !py-1 !px-1 text-[10px] uppercase font-bold"
                  >
                    Force $0
                  </HoldToConfirmButton>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
});

/* ------------------------------ Wiretap & Cyber Command ------------------------------ */
const WiretapTab = memo(function WiretapTab() {
  const { state, actions } = useStore();
  const cs = state.committeeState;
  const msgs = (state.backchannelMessages || []).slice().reverse();
  const [filterCountry, setFilterCountry] = useState('ALL');

  const filtered = filterCountry === 'ALL'
    ? msgs
    : msgs.filter((m) => m.from === filterCountry || m.to === filterCountry);

  return (
    <div className="space-y-4 font-mono">
      {/* Cyber Attack Control Panel */}
      <Panel
        title="NSA / Cyber Command // Master Wiretap & Breach Console"
        tone={cs.cyberAttackActive ? 'crimson' : 'gold'}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="label !text-gold">CYBER BREACH STATUS:</span>
              <span
                className={`text-sm font-bold uppercase tracking-wider ${
                  cs.cyberAttackActive ? 'text-crimson animate-pulse' : 'text-emerald'
                }`}
              >
                ● {cs.cyberAttackActive ? 'ACTIVE // EXPOSING CABLES ON MAIN TERMINAL' : 'SECURE // PASSIVE SURVEILLANCE ONLY'}
              </span>
            </div>
            <p className="text-xs text-sage">
              Activating the Cyber Attack forces a fullscreen breach overlay onto the Main Terminal, live-streaming the latest 10 diplomatic back-channel dispatches to all connected delegates.
            </p>
          </div>
          <TerminalToggle
            checked={Boolean(cs.cyberAttackActive)}
            onChange={(active) => actions.setCyberAttack(active)}
            tone="crimson"
            offLabel="SECURE"
            onLabel="BREACH LIVE"
            ariaLabel="Toggle Cyber Breach Surveillance Overlay"
          />
        </div>
      </Panel>

      {/* Wiretapped Cables Feed */}
      <Panel
        title={`Intercepted Diplomatic Cables // ${filtered.length} Dispatches Recorded`}
        right={
          <div className="flex items-center gap-2">
            <span className="text-xs text-sage">Filter Country:</span>
            <select
              value={filterCountry}
              onChange={(e) => setFilterCountry(e.target.value)}
              className="field !py-0.5 !px-2 text-xs"
            >
              <option value="ALL">All Delegations (22)</option>
              <optgroup label="FULL MEMBERS (11)">
                {FULL_MEMBERS.map((c) => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </optgroup>
              <optgroup label="PARTNERS (11)">
                {PARTNERS.map((c) => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </optgroup>
            </select>
          </div>
        }
        bodyClass="p-0"
      >
        <div className="divide-y divide-hairline max-h-[500px] overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-xs text-sage">No cables recorded for this filter.</p>
          ) : (
            filtered.map((m) => (
              <div key={m.id} className="p-3 flex items-start justify-between gap-3 hover:bg-charcoal/50">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-gold font-bold">[{m.from}]</span>
                    <span className="text-sage">→</span>
                    <span className="text-emerald font-bold">[{m.to}]</span>
                    <span className="text-sage text-[10px]">· {new Date(m.createdAt).toLocaleTimeString()}</span>
                    {m.leaked && (
                      <span className="border border-crimson bg-crimson/20 px-1.5 py-0.2 text-[9px] text-crimson font-bold uppercase">
                        Leaked to Press
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ivory font-sans">{m.text}</p>
                </div>
                {!m.leaked && (
                  <button
                    onClick={() => actions.leakBackchannelMessage(m.id)}
                    className="btn btn-crimson !py-1 !px-2 text-[10px] uppercase shrink-0"
                  >
                    Force Leak to Wire
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </Panel>
    </div>
  );
});

/* ------------------------------ Gossip Box (Chair View) ------------------------------ */
const GossipTab = memo(function GossipTab() {
  const { state, actions } = useStore();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');

  const allGossips = [...(state.gossipBox || [])].sort((a, b) => b.timestamp - a.timestamp);
  const unreadCount = allGossips.filter((g) => !g.readByChair).length;
  const displayed = filter === 'UNREAD' ? allGossips.filter((g) => !g.readByChair) : allGossips;

  const fmtTime = (ts: number) => {
    if (!ts) return 'UNKNOWN';
    const d = new Date(ts);
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
  };

  return (
    <div className="space-y-4">
      <Panel
        title={
          <div className="flex items-center gap-2">
            <span>Anonymous Gossip Box Feed</span>
            <span className="font-mono text-[10px] text-sage">({allGossips.length} total • {unreadCount} unread)</span>
          </div>
        }
        right={
          <LayoutGroup id="chair-gossip-filter">
            <div className="flex items-center gap-1 border border-hairline bg-charcoal p-0.5">
              <button
                type="button"
                onClick={() => setFilter('ALL')}
                className={`relative px-3 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                  filter === 'ALL' ? 'text-[#D4AF37] font-bold' : 'text-sage hover:text-ivory'
                }`}
              >
                {filter === 'ALL' && (
                  <motion.span
                    layoutId="chair-gossip-filter-pill"
                    transition={TERMINAL_SPRING}
                    className="pointer-events-none absolute inset-0 border border-[#D4AF37]/50 bg-[#D4AF37]/15"
                  />
                )}
                <span className="relative z-10">ALL ({allGossips.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setFilter('UNREAD')}
                className={`relative flex items-center gap-1.5 px-3 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                  filter === 'UNREAD' ? 'text-[#D4AF37] font-bold' : 'text-sage hover:text-ivory'
                }`}
              >
                {filter === 'UNREAD' && (
                  <motion.span
                    layoutId="chair-gossip-filter-pill"
                    transition={TERMINAL_SPRING}
                    className="pointer-events-none absolute inset-0 border border-[#D4AF37]/50 bg-[#D4AF37]/15"
                  />
                )}
                <span className="relative z-10">UNREAD ONLY</span>
                {unreadCount > 0 && (
                  <span className="relative z-10 tabular rounded-full bg-crimson px-1.5 py-0.2 text-[9px] font-bold text-ivory">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </LayoutGroup>
        }
      >
        <div className="space-y-3">
          {displayed.length === 0 ? (
            <div className="border border-dashed border-hairline p-8 text-center">
              <p className="font-mono text-xs uppercase tracking-widest text-sage">
                {filter === 'UNREAD' ? 'No unread gossips in the box.' : 'No gossips submitted yet.'}
              </p>
            </div>
          ) : (
            displayed.map((g) => (
              <div
                key={g.id}
                className={`flex flex-col sm:flex-row sm:items-start justify-between gap-3 border p-4 transition-all ${
                  g.readByChair
                    ? 'border-hairline/60 bg-charcoal/30 opacity-60 text-sage'
                    : 'border-gold/50 bg-charcoal text-ivory shadow-[0_0_12px_rgba(212,175,55,0.06)]'
                }`}
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 border ${
                        g.readByChair
                          ? 'border-hairline text-sage/70 bg-obsidian/40'
                          : 'border-gold text-gold bg-gold/10'
                      }`}
                    >
                      {g.readByChair ? 'READ' : '★ NEW / UNREAD'}
                    </span>
                    <span className="font-mono text-[11px] tabular text-sage">
                      {fmtTime(g.timestamp)}
                    </span>
                  </div>
                  <p className="font-mono text-sm leading-relaxed text-ivory whitespace-pre-wrap break-words">
                    {g.message}
                  </p>
                </div>

                <div className="flex flex-wrap shrink-0 items-center gap-2 pt-2 sm:pt-0">
                  <TerminalToggle
                    checked={Boolean(g.readByChair)}
                    onChange={(next) => actions.toggleGossipRead(g.id, next)}
                    tone="gold"
                    offLabel="UNREAD"
                    onLabel="READ"
                    ariaLabel={g.readByChair ? 'Mark gossip as unread' : 'Mark gossip as read'}
                  />

                  <HoldToConfirmButton
                    holdMs={850}
                    tone="crimson"
                    hint="HOLD"
                    onConfirm={() => actions.deleteGossip(g.id)}
                    className="btn btn-crimson min-h-[44px] sm:min-h-[34px] !py-1 !px-2.5 text-[11px] flex items-center gap-1.5"
                    title="Hold to delete permanently"
                  >
                    <Trash2 size={12} />
                    <span>Delete</span>
                  </HoldToConfirmButton>
                </div>
              </div>
            ))
          )}
        </div>
      </Panel>
    </div>
  );
});

/* ------------------------------ Dais Protocols ------------------------------ */
const DaisTab = memo(function DaisTab() {
  const { state, actions } = useStore();
  const [target, setTarget] = useState('Brazil');
  const last = state.committeeState.activeChairPowerUp;
  return (
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
      <Panel title="Judy // NDB Governor Oversight">
        <div className="space-y-3">
          <Field label="Target delegation">
            <select className="field" value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Target delegation">
              <optgroup label="FULL BRICS MEMBERS (11)">
                {FULL_MEMBERS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </optgroup>
              <optgroup label="BRICS PARTNERS (11)">
                {PARTNERS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </optgroup>
            </select>
          </Field>
          <AsyncActionButton
            className="btn btn-gold w-full !py-3 font-mono text-xs uppercase tracking-wider"
            loadingLabel="DISBURSING…"
            successLabel="✓ FACILITY GRANTED"
            onAction={() => actions.daisLiquidityFacility(target)}
          >
            [EXECUTE: LIQUIDITY FACILITY (+$2.5M)]
          </AsyncActionButton>
          <AsyncActionButton
            className="btn btn-crimson w-full !py-3 font-mono text-xs uppercase tracking-wider"
            loadingLabel="DEDUCTING…"
            successLabel="✓ PENALTY APPLIED"
            onAction={() => actions.daisFiatPenalty(target)}
          >
            [EXECUTE: FIAT PENALTY (-$1.0M)]
          </AsyncActionButton>
        </div>
      </Panel>
      <Panel title="Saif // Market Operations">
        <div className="space-y-3">
          <p className="text-xs text-sage">Both protocols apply globally and require no target selection.</p>
          <HoldToConfirmButton
            holdMs={850}
            tone="emerald"
            hint="HOLD TO SEIZE"
            className="btn btn-emerald w-full min-h-[44px] !py-3 font-mono text-xs uppercase tracking-wider"
            onConfirm={actions.daisMarginCall}
          >
            [EXECUTE: SYSTEMIC MARGIN CALL]
          </HoldToConfirmButton>
          <AsyncActionButton
            className="btn btn-crimson w-full !py-3 font-mono text-xs uppercase tracking-wider"
            loadingLabel="OVERRIDING…"
            successLabel="✓ SHOCK DEPLOYED"
            onAction={actions.daisSettlementShock}
          >
            [EXECUTE: SETTLEMENT SHOCK]
          </AsyncActionButton>
        </div>
      </Panel>
      {last && (
        <p className="font-mono text-[11px] uppercase tracking-wider text-sage xl:col-span-2">
          Last protocol: {last.chair.toUpperCase()} / {last.id.toUpperCase()} / {last.target} / {new Date(last.at).toLocaleTimeString()}
        </p>
      )}
    </div>
  );
});

/* ------------------------------ Page ------------------------------ */
export default function Admin() {
  const { isChair, state, toast } = useStore();
  const [tab, setTab] = useState<Tab>('timer');
  const [localUnlocked, setLocalUnlocked] = useState(false);
  if (!isChair && !localUnlocked) return <PinGate onSuccess={() => setLocalUnlocked(true)} />;
  const pendingMotions = state.motions.filter((m) => m.status === 'PENDING').length;
  const pendingTrades =
    state.trades.filter((t) => t.status === 'AWAITING_CHAIR' || t.status === 'PENDING').length +
    state.grainContracts.filter((g) => g.status === 'PENDING').length +
    state.directives.filter((d) => d.status === 'PENDING').length;
  const unreadGossips = (state.gossipBox || []).filter((g) => !g.readByChair).length;
  const badge = (id: Tab) =>
    id === 'motions'
      ? pendingMotions
      : id === 'trades'
      ? pendingTrades
      : id === 'timer'
      ? state.committeeState.gslRequests.length
      : id === 'gossip'
      ? unreadGossips
      : 0;

  return (
    <div>
      <PageHeader kicker="Chair // God Mode" title="Chair Control Center">
        <span className="label">Mode: {state.committeeState.currentMode.replace('_', ' ')}</span>
      </PageHeader>
      {toast && (
        <div className="mb-3 flex items-center gap-2 border border-gold/40 bg-gold/10 px-3 py-2 font-mono text-xs text-gold">
          <span className="h-2 w-2 rounded-full bg-gold animate-pulse" />
          <span>LATEST ACTION // {toast}</span>
        </div>
      )}
      <LayoutGroup id="chair-control-subtabs">
        <div role="tablist" className="mb-3 flex gap-px overflow-x-auto border border-hairline bg-hairline">
          {TABS.map((x) => {
            const n = badge(x.id);
            const active = tab === x.id;
            const isCrisis = x.id === 'crisis';
            return (
              <button
                key={x.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(x.id)}
                className={`relative flex min-h-[44px] shrink-0 items-center gap-2 bg-charcoal px-4 py-3 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors ${
                  active
                    ? isCrisis
                      ? 'font-bold text-crimson'
                      : 'font-bold text-[#D4AF37]'
                    : isCrisis
                    ? 'text-crimson/80 hover:text-crimson'
                    : 'text-sage hover:text-ivory'
                }`}
              >
                {active && (
                  <>
                    <motion.span
                      layoutId="chair-control-subtab-pill"
                      transition={TERMINAL_SPRING}
                      className={`pointer-events-none absolute inset-0 border ${
                        isCrisis
                          ? 'border-crimson/60 bg-crimson/15'
                          : 'border-[#D4AF37]/50 bg-[#D4AF37]/15'
                      }`}
                    />
                    <motion.span
                      layoutId="chair-control-subtab-bar"
                      transition={TERMINAL_SPRING}
                      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] ${
                        isCrisis ? 'bg-crimson' : 'bg-[#D4AF37]'
                      }`}
                    />
                  </>
                )}
                <span className="relative z-10 flex items-center gap-2">
                  {x.icon}
                  <span>{x.label}</span>
                  {n > 0 && (
                    <span className="tabular grid h-4 min-w-4 place-items-center bg-crimson px-1 text-[9px] text-ivory">
                      {n}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>
      {tab === 'timer' && <TimerTab />}
      {tab === 'motions' && <MotionsTab />}
      {tab === 'markets' && <MarketsTab />}
      {tab === 'marketMaker' && <MarketMakerTab />}
      {tab === 'news' && <NewsTab />}
      {tab === 'trades' && <TradesTab />}
      {tab === 'crisis' && <SwanTab />}
      {tab === 'wiretap' && <WiretapTab />}
      {tab === 'gossip' && <GossipTab />}
      {tab === 'dais' && <DaisTab />}
      {tab === 'security' && <SecurityTab />}
    </div>
  );
}

export {
  TimerTab as TimersGsl,
  MotionsTab as Motions,
  MarketsTab as Markets,
  MarketMakerTab as MarketMaker,
  NewsTab as NewsTicker,
  TradesTab as TradesDirectives,
  SwanTab as BigBullshitArea,
  SwanTab as BlackSwan,
  WiretapTab as Wiretap,
  GossipTab as GossipBox,
  SecurityTab as SecurityPins,
};
