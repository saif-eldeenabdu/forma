import { useEffect, useRef, useState, type FormEvent } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import {
  Activity,
  BookOpen,
  ChevronDown,
  Gavel,
  Globe2,
  Landmark,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Repeat,
  ScrollText,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useNow, useStore } from '../lib/store';
import { FULL_MEMBERS, PARTNERS } from '../data/countries';
import { isMuted, setMuted } from '../lib/audio';
import { POPOVER_TRANSITION, TERMINAL_SPRING } from '../lib/motion';
import { AsyncActionButton, useActionFeedback } from './interactions';
import { CrisisOverlay, MotionFlash, ActiveMotionBanner } from './Overlays';

interface NavItem {
  to: string;
  aliases?: string[];
  label: string;
  icon: typeof Activity;
  end?: boolean;
}

const NAV: NavItem[] = [
  { to: '/', label: 'TERMINAL', icon: Activity, end: true },
  { to: '/floor', label: 'FLOOR', icon: Gavel },
  { to: '/exchange', label: 'EXCHANGE', icon: TrendingUp },
  { to: '/trade', label: 'TRADE & BARTER', icon: Repeat },
  { to: '/comms', label: 'COMMS', icon: MessageSquare },
  { to: '/dossiers', label: 'DOSSIERS', icon: Landmark },
  { to: '/dais', label: 'THE DAIS', icon: ScrollText },
  { to: '/gossip', aliases: ['/gossip-box'], label: 'GOSSIP BOX', icon: Sparkles },
  { to: '/guide', aliases: ['/briefing'], label: 'GUIDE', icon: BookOpen },
];

function resolveActiveLabel(pathname: string): string {
  if (pathname === '/admin' || pathname === '/chair') return 'CHAIR CONTROL';
  for (const item of NAV) {
    if (item.end ? pathname === item.to : pathname.startsWith(item.to)) {
      return item.label;
    }
    if (item.aliases?.some((a) => pathname.startsWith(a))) {
      return item.label;
    }
  }
  return 'TERMINAL';
}

function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.end) return pathname === item.to;
  if (pathname.startsWith(item.to)) return true;
  return !!item.aliases?.some((a) => pathname.startsWith(a));
}

function Ticker({ items, label, tone = 'gold', speed = 14 }: { items: string[]; label: string; tone?: 'gold' | 'crimson'; speed?: number }) {
  const text = items.length ? items : ['NO ITEMS'];
  const duration = Math.max(30, text.join('').length / speed);
  const color = tone === 'gold' ? 'bg-gold text-obsidian' : 'bg-crimson text-ivory';
  const row = (k: string) => (
    <div key={k} className="flex shrink-0 items-center" aria-hidden={k === 'b'}>
      {text.map((t, i) => (
        <span key={i} className="flex items-center whitespace-nowrap px-6 font-mono text-[11px] uppercase tracking-wider text-ivory/90">
          <span className="mr-6 text-gold">◆</span>
          {t}
        </span>
      ))}
    </div>
  );
  return (
    <div className="ticker-wrap flex items-stretch border-b border-hairline bg-charcoal">
      <span className={`z-10 flex shrink-0 items-center px-3 font-mono text-[10px] font-bold uppercase tracking-[0.2em] ${color}`}>{label}</span>
      <div className="relative min-w-0 flex-1 overflow-hidden py-1.5">
        <div className="ticker-track" style={{ ['--ticker-duration' as string]: `${duration}s` }}>
          {row('a')}
          {row('b')}
        </div>
      </div>
    </div>
  );
}

function PinModal({ onClose }: { onClose: () => void }) {
  const { unlock } = useStore();
  const navigate = useNavigate();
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
        onClose();
        navigate('/admin');
      }, 220);
    } else {
      setErr(true);
      setPin('');
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-obsidian/90 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={POPOVER_TRANSITION}
      onClick={onClose}
    >
      <motion.form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={POPOVER_TRANSITION}
        className="panel origin-top-right w-[94vw] max-w-lg max-h-[85vh] overflow-y-auto p-4 sm:p-6 will-change-transform"
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            <p className="label !text-gold">Restricted // Chair Only</p>
            <h2 className="mt-1 text-2xl">Chair Access</h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 text-sage hover:text-ivory" aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <label className="label mb-1 block">Enter PIN</label>
        <input
          autoFocus
          inputMode="numeric"
          type="password"
          placeholder="••••"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value);
            setErr(false);
          }}
          className={`field tabular text-center text-xl tracking-[0.6em] ${err ? '!border-crimson' : ''}`}
          maxLength={8}
          aria-label="Chair PIN"
        />
        {err && <p className="mt-2 font-mono text-[11px] uppercase text-crimson">Access denied // invalid PIN</p>}
        <AsyncActionButton
          type="submit"
          status={feedback.status}
          loadingLabel="VERIFYING…"
          successLabel="✓ UNLOCKED"
          errorLabel="✕ INVALID PIN"
          className="btn btn-gold mt-4 w-full min-h-[44px]"
        >
          <Lock size={13} /> Authenticate
        </AsyncActionButton>
      </motion.form>
    </motion.div>
  );
}

function DelegationAuthModal({ onClose }: { onClose: () => void }) {
  const { claimDelegation } = useStore();
  const [country, setCountry] = useState('Brazil');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(false);
  const feedback = useActionFeedback();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!country || feedback.isBusy) return;
    const ok = await feedback.trigger(() => claimDelegation(country, pin));
    if (ok) {
      setPin('');
      setTimeout(() => {
        onClose();
      }, 220);
    } else {
      setErr(true);
      setPin('');
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-obsidian/90 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={POPOVER_TRANSITION}
      onClick={onClose}
    >
      <motion.form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={POPOVER_TRANSITION}
        className="panel origin-top-right w-[94vw] max-w-lg max-h-[85vh] overflow-y-auto p-4 sm:p-6 will-change-transform"
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            <p className="label !text-gold">Sovereign Identity Lock</p>
            <h2 className="mt-1 text-2xl">Claim Delegation</h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 text-sage hover:text-ivory" aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <label className="label mb-1 block">Select Country</label>
        <select
          className="field mb-3 text-base sm:text-sm"
          value={country}
          onChange={(e) => {
            setCountry(e.target.value);
            setErr(false);
          }}
          required
        >
          <optgroup label="FULL BRICS MEMBERS (11)">
            {FULL_MEMBERS.map((c) => (
              <option key={c.name} value={c.name}>{c.name}</option>
            ))}
          </optgroup>
          <optgroup label="BRICS PARTNERS (11)">
            {PARTNERS.map((c) => (
              <option key={c.name} value={c.name}>{c.name}</option>
            ))}
          </optgroup>
        </select>

        <label className="label mb-1 block">4-Digit Delegation PIN</label>
        <input
          autoFocus
          inputMode="numeric"
          type="password"
          placeholder="••••"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value);
            setErr(false);
          }}
          className={`field tabular text-center text-xl tracking-[0.6em] ${err ? '!border-crimson' : ''}`}
          maxLength={8}
          aria-label="Delegation PIN"
        />
        {err && <p className="mt-2 font-mono text-[11px] uppercase text-crimson">Authentication failed // invalid PIN for {country}</p>}
        <AsyncActionButton
          type="submit"
          status={feedback.status}
          disabled={!pin.trim() && feedback.status === 'idle'}
          loadingLabel="VERIFYING…"
          successLabel="✓ AUTHENTICATED"
          errorLabel="✕ INVALID PIN"
          className="btn btn-gold mt-4 w-full min-h-[44px]"
        >
          <Lock size={13} /> Authenticate Delegation
        </AsyncActionButton>
      </motion.form>
    </motion.div>
  );
}

function Clock() {
  const t = useNow(1000);
  const d = new Date(t);
  const p = (n: number) => String(n).padStart(2, '0');
  return (
    <span className="hidden xl:inline tabular text-[11px] text-sage">
      UTC {p(d.getUTCHours())}:{p(d.getUTCMinutes())}:{p(d.getUTCSeconds())}
    </span>
  );
}

export default function Layout() {
  const { state, me, reserves, bankrupt, releaseDelegation, isChair, lock, toast: stateToast } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [delegationMenuOpen, setDelegationMenuOpen] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const delegationMenuRef = useRef<HTMLDivElement>(null);

  const cs = state.committeeState;
  const incomingTrades = me ? state.trades.filter((t) => t.to === me && t.status === 'PENDING_COUNTERPARTY').length : 0;
  const unreadComms = me
    ? (state.backchannelMessages || []).filter((m) => m.from !== me && (m.to === me || m.to === 'GLOBAL')).length
    : 0;
  const totalUnread = incomingTrades + unreadComms;
  const activeTabLabel = resolveActiveLabel(location.pathname);
  const isAdminActive = location.pathname === '/admin' || location.pathname === '/chair';

  useEffect(() => {
    setDrawerOpen(false);
    setDelegationMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  useEffect(() => {
    if (!delegationMenuOpen) return;
    const onPointer = (e: MouseEvent) => {
      if (delegationMenuRef.current && !delegationMenuRef.current.contains(e.target as Node)) {
        setDelegationMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDelegationMenuOpen(false);
    };
    window.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [delegationMenuOpen]);

  const ledger = state.trades
    .filter((t) => t.kind === 'BARTER' && t.status === 'APPROVED')
    .map((t, i) => `LEDGER #${String(i + 1).padStart(3, '0')} — ${t.from} ⇄ ${t.to}: ${t.offer} FOR ${t.request}`);

  return (
    <div className="flex min-h-screen w-full max-w-[100vw] flex-col overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-hairline bg-obsidian/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-2 px-3 py-2 md:px-5">
          {/* Left: Brand Title & Compact Hamburger Menu Button */}
          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="relative inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 border border-gold/60 bg-[#111614] px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-gold transition-colors hover:bg-gold hover:text-obsidian"
            >
              <Menu size={13} strokeWidth={2} />
              <span>[ ☰ MENU ]</span>
              {totalUnread > 0 && (
                <span className="ml-0.5 rounded-full bg-crimson px-1.5 py-0.2 font-mono text-[9px] font-bold text-ivory animate-pulse">
                  {totalUnread}
                </span>
              )}
            </button>

            <button onClick={() => navigate('/')} className="flex items-center gap-2 text-left" aria-label="Home">
              <span className="hidden sm:grid h-8 w-8 place-items-center border border-gold text-gold">
                <Globe2 size={16} strokeWidth={1.5} />
              </span>
              <span>
                <span className="block font-serif text-base sm:text-xl leading-none tracking-wide text-ivory">BRICS-NET</span>
                <span className="label mt-0.5 hidden sm:block !text-[9px]">Sovereign Terminal // 2026</span>
              </span>
            </button>
          </div>

          {/* Right: Compact Active Tab Badge, Live RESERVES, Origin-Aware DELEGATION PIN Popover/Modal, and CHAIR ACCESS */}
          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            {/* Active Tab Badge */}
            <span className="inline-flex items-center gap-1.5 border border-hairline bg-[#111614] px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-gold">
              <span className="h-1.5 w-1.5 rounded-full bg-gold shrink-0" />
              <span className="truncate max-w-[110px] sm:max-w-none">{activeTabLabel}</span>
            </span>

            {/* Live RESERVES */}
            {me && (
              <span
                className={`inline-flex items-center border px-2 sm:px-2.5 py-1 tabular font-mono text-[10px] font-bold uppercase tracking-wider ${
                  bankrupt
                    ? 'border-crimson bg-crimson/20 text-crimson animate-pulse'
                    : 'border-emerald/40 bg-emerald/10 text-emerald'
                }`}
              >
                {bankrupt ? (
                  'BANKRUPT ($0)'
                ) : (
                  <>
                    <span className="hidden sm:inline">RESERVES:&nbsp;</span>
                    <span>${Math.round(reserves).toLocaleString()}</span>
                  </>
                )}
              </span>
            )}

            {/* Locked DELEGATION PIN Button / Origin-Aware Popover */}
            {me ? (
              <div ref={delegationMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setDelegationMenuOpen((o) => !o)}
                  aria-expanded={delegationMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 border border-gold/50 bg-[#111614] px-2.5 py-1 font-mono text-[10px] sm:text-[11px] transition-colors hover:border-gold"
                >
                  <Lock size={11} className="text-gold shrink-0" />
                  <span className="font-bold uppercase tracking-wider text-ivory truncate max-w-[85px] sm:max-w-[130px]">{me}</span>
                  <ChevronDown size={11} className={`text-gold transition-transform duration-150 ${delegationMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {delegationMenuOpen && (
                    <motion.div
                      role="menu"
                      aria-label="Delegation Session Controls"
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={POPOVER_TRANSITION}
                      className="origin-top-right absolute right-0 top-full mt-1.5 z-50 w-64 border border-gold/50 bg-[#111614] p-3 shadow-[0_12px_32px_rgba(0,0,0,0.85)] font-mono text-xs will-change-transform"
                    >
                      <div className="border-b border-[#26302B] pb-2 mb-2.5">
                        <p className="text-[9px] uppercase tracking-[0.18em] text-gold">Authenticated Delegation</p>
                        <p className="mt-0.5 font-serif text-lg text-ivory leading-tight">{me}</p>
                        <p className={`mt-1 tabular text-[11px] font-bold ${bankrupt ? 'text-crimson' : 'text-emerald'}`}>
                          {bankrupt ? 'SOVEREIGN DEFAULT ($0)' : `RESERVES: $${Math.round(reserves).toLocaleString()}`}
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setDelegationMenuOpen(false);
                            setClaimOpen(true);
                          }}
                          className="btn w-full min-h-[44px] sm:min-h-[34px] !py-1.5 text-[10px] justify-start"
                        >
                          <Lock size={11} className="text-gold" /> Switch Delegation PIN
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setDelegationMenuOpen(false);
                            releaseDelegation();
                          }}
                          className="btn btn-crimson w-full min-h-[44px] sm:min-h-[34px] !py-1.5 text-[10px] justify-start"
                        >
                          <LogOut size={11} /> Log Out / Viewer Mode
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setClaimOpen(true)}
                className="btn btn-gold !py-1 !px-2.5 !text-[10px] sm:!text-[11px]"
              >
                <Lock size={11} /> Delegation
              </button>
            )}

            {/* CHAIR ACCESS */}
            <button
              type="button"
              onClick={() => (isChair ? navigate('/admin') : setPinOpen(true))}
              className={`btn !py-1 !px-2.5 !text-[10px] sm:!text-[11px] ${
                isChair ? '!border-crimson/70 !text-crimson hover:!bg-crimson/10' : ''
              }`}
            >
              <Lock size={11} />
              <span className="hidden sm:inline">Chair Access</span>
              <span className="sm:hidden">Chair</span>
            </button>

            <Clock />
          </div>
        </div>

        {me && bankrupt && (
          <div className="border-y-2 border-crimson bg-crimson/30 px-4 py-2 text-center font-mono text-xs font-black uppercase tracking-[0.2em] text-ivory shadow-[0_0_20px_rgba(239,68,68,0.5)] animate-pulse">
            ▲ SOVEREIGN DEFAULT (BANKRUPT): YOUR TREASURY IS EMPTY ($0). YOU CANNOT BID FOR SPEECHES, SUBMIT MOTIONS, OR TRADE UNTIL BAILED OUT ▲
          </div>
        )}
        {cs.currentMode !== 'NORMAL' && cs.activeCrisisBanner && (
          <div className="flash-border border-y-2 bg-crimson/15 px-4 py-1.5 text-center font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-crimson">
            ▲ {cs.activeCrisisBanner} ▲
          </div>
        )}
        <Ticker items={state.newsTicker} label="Wire" />
        {cs.currentMode === 'BARTER_CRISIS' && <Ticker items={ledger.length ? ledger : ['PHYSICAL BARTER LEDGER OPEN — NO TRADES RECORDED YET']} label="Barter Ledger" tone="crimson" speed={10} />}
      </header>

      {/* Smooth Slide-Out Hamburger Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-[70] flex">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-[#0A0D0C]/80 backdrop-blur-xs"
              aria-hidden="true"
            />

            {/* Drawer Panel */}
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Navigation Menu"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex h-full w-[85vw] max-w-xs flex-col border-r border-[#26302B] bg-[#111614] shadow-[8px_0_32px_rgba(0,0,0,0.75)] will-change-transform"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-[#26302B] bg-[#0A0D0C] px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-7 w-7 place-items-center border border-gold text-gold">
                    <Globe2 size={14} strokeWidth={1.5} />
                  </span>
                  <div>
                    <span className="block font-serif text-base leading-none tracking-wide text-ivory">BRICS-NET</span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-gold">Navigation Directory</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#26302B] bg-[#111614] p-1.5 text-sage transition-colors hover:border-gold hover:text-gold"
                  aria-label="Close navigation menu"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Vertical Navigation Tabs with Shared Layout Pill Glide */}
              <nav className="flex-1 overflow-y-auto py-2" aria-label="Primary Navigation">
                <LayoutGroup id="hamburger-drawer-nav">
                  <ul className="space-y-1 px-2">
                    {NAV.map((item) => {
                      const Icon = item.icon;
                      const active = isNavItemActive(item, location.pathname);
                      return (
                        <li key={item.to}>
                          <NavLink
                            to={item.to}
                            end={item.end}
                            onClick={() => setDrawerOpen(false)}
                            className={`group relative flex min-h-[48px] items-center justify-between border px-3 py-3.5 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
                              active
                                ? 'border-transparent font-bold text-[#D4AF37]'
                                : 'border-transparent text-ivory/80 hover:border-[#26302B] hover:bg-[#161C19] hover:text-ivory'
                            }`}
                          >
                            {active && (
                              <>
                                <motion.span
                                  layoutId="drawer-active-pill"
                                  transition={TERMINAL_SPRING}
                                  className="pointer-events-none absolute inset-0 border border-[#D4AF37]/50 bg-[#D4AF37]/15"
                                />
                                <motion.span
                                  layoutId="drawer-active-rail"
                                  transition={TERMINAL_SPRING}
                                  className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-[#D4AF37]"
                                />
                              </>
                            )}
                            <span className="relative z-10 flex items-center gap-3">
                              <Icon size={15} className={active ? 'text-[#D4AF37]' : 'text-sage group-hover:text-[#D4AF37]'} />
                              <span>{item.label}</span>
                            </span>
                            {item.to === '/trade' && incomingTrades > 0 && (
                              <span className="relative z-10 rounded-full bg-crimson px-2 py-0.5 font-mono text-[10px] font-bold text-ivory animate-pulse">
                                {incomingTrades}
                              </span>
                            )}
                            {item.to === '/comms' && unreadComms > 0 && (
                              <span className="relative z-10 rounded-full bg-crimson px-2 py-0.5 font-mono text-[10px] font-bold text-ivory animate-pulse">
                                {unreadComms}
                              </span>
                            )}
                          </NavLink>
                        </li>
                      );
                    })}

                    {isChair && (
                      <li className="pt-2 mt-2 border-t border-[#26302B]">
                        <NavLink
                          to="/admin"
                          onClick={() => setDrawerOpen(false)}
                          className={`relative flex min-h-[48px] items-center justify-between border px-3 py-3.5 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
                            isAdminActive
                              ? 'border-transparent font-bold text-crimson'
                              : 'border-transparent text-crimson/80 hover:border-crimson/40 hover:bg-crimson/10 hover:text-crimson'
                          }`}
                        >
                          {isAdminActive && (
                            <>
                              <motion.span
                                layoutId="drawer-active-pill"
                                transition={TERMINAL_SPRING}
                                className="pointer-events-none absolute inset-0 border border-crimson/60 bg-crimson/15"
                              />
                              <motion.span
                                layoutId="drawer-active-rail"
                                transition={TERMINAL_SPRING}
                                className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-crimson"
                              />
                            </>
                          )}
                          <span className="relative z-10 flex items-center gap-3">
                            <ShieldAlert size={15} />
                            <span>CHAIR CONTROL</span>
                          </span>
                        </NavLink>
                      </li>
                    )}
                  </ul>
                </LayoutGroup>
              </nav>

              {/* Drawer Footer Status */}
              <div className="border-t border-[#26302B] bg-[#0A0D0C] px-4 py-3 space-y-2">
                {me ? (
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="uppercase tracking-wider text-sage truncate">{me}</span>
                    <span className={`tabular font-bold ${bankrupt ? 'text-crimson' : 'text-emerald'}`}>
                      {bankrupt ? 'BANKRUPT ($0)' : `$${Math.round(reserves).toLocaleString()}`}
                    </span>
                  </div>
                ) : (
                  <div className="font-mono text-[10px] uppercase tracking-wider text-sage">
                    Viewer Mode // Unclaimed
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {stateToast && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.95 }}
            transition={POPOVER_TRANSITION}
            className="fixed top-14 right-4 z-[100] origin-top-right flex items-center gap-3 border border-gold bg-basalt px-4 py-3 shadow-[0_4px_24px_rgba(0,0,0,0.6)] backdrop-blur will-change-transform"
            role="status"
            aria-live="polite"
          >
            <span className="h-2 w-2 rounded-full bg-gold animate-pulse" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-ivory">{stateToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <ActiveMotionBanner />

      <main className="mx-auto w-full max-w-[1920px] flex-1 px-3 py-4 md:px-5">
        <Outlet />
      </main>

      <footer className="border-t border-hairline bg-charcoal">
        <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-3 px-3 py-3 md:px-5">
          <div className="flex flex-wrap items-center gap-3">
            <ScrollText size={13} className="text-sage" />
            <span className="label">BRICS Currency &amp; De-Dollarization Committee // 2026 Framework // Simulation — figures approximate</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="btn !px-2"
              onClick={() => {
                setMuted(!muted);
                setMutedState(!muted);
              }}
              aria-label={muted ? 'Unmute alerts' : 'Mute alerts'}
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
            {isChair && (
              <button className="btn" onClick={lock}>
                Lock Chair
              </button>
            )}
            <button className="btn opacity-60 hover:opacity-100" onClick={() => (isChair ? navigate('/admin') : setPinOpen(true))}>
              <Lock size={12} /> Chair Access
            </button>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {pinOpen && <PinModal onClose={() => setPinOpen(false)} />}
        {claimOpen && <DelegationAuthModal onClose={() => setClaimOpen(false)} />}
      </AnimatePresence>
      <CrisisOverlay />
      <MotionFlash />
    </div>
  );
}
