import { useState, type FormEvent } from 'react';
import { Check, EyeOff, Lock, Send } from 'lucide-react';
import { useStore } from '../lib/store';
import { MOTION_ORDER, sortMotions } from '../lib/motions';
import type { MotionType, SuezCurrency } from '../lib/types';
import { Field, PageHeader, Panel, fmtSecondsLabel } from '../components/ui';
import { AsyncActionButton, HoldToConfirmButton, TerminalToggle, useActionFeedback } from '../components/interactions';
import { motionLine } from '../components/Overlays';
import FreezeBanner from '../components/FreezeBanner';
import { TabHelpButton } from '../components/TabHelpButton';

function useFlash() {
  const [msg, setMsg] = useState('');
  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 3500);
  };
  return { msg, flash };
}

function Confirm({ msg }: { msg: string }) {
  if (!msg) return null;
  return (
    <p role="status" className="mt-3 flex items-center gap-2 border border-emerald/50 bg-emerald/10 px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-emerald">
      <Check size={13} /> {msg}
    </p>
  );
}

function MotionForm() {
  const { me, actions, bankrupt } = useStore();
  const { msg, flash } = useFlash();
  const feedback = useActionFeedback();
  const [type, setType] = useState<MotionType>('Moderated Caucus');
  const [mins, setMins] = useState(10);
  const [speaker, setSpeaker] = useState(45);
  const [topic, setTopic] = useState('');

  const needsTotal = type === 'Moderated Caucus' || type === 'Unmoderated Caucus';
  const needsSpeaker = type === 'Moderated Caucus' || type === 'Set Speaking Time';
  const valid = !bankrupt && !!me && (!needsTotal || mins > 0) && (!needsSpeaker || speaker > 0) && topic.trim().length > 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid || !me || bankrupt || feedback.isBusy) return;
    const cleanTopic = topic.trim();
    void feedback.trigger(() => {
      actions.submitMotion({
        delegation: me,
        type,
        totalSeconds: needsTotal ? mins * 60 : 0,
        speakerSeconds: needsSpeaker ? speaker : 0,
        topic: cleanTopic,
      });
      setTopic('');
      flash('Motion submitted to the Chair');
    });
  };

  return (
    <Panel title="Submit a Motion">
      <form onSubmit={submit} className="space-y-3">
        {me ? (
          <Field label="Proposing Delegation">
            <div className="field flex items-center justify-between bg-charcoal/60 text-ivory">
              <span className="flex items-center gap-2">
                <Lock size={12} className="text-gold" />
                <span className="font-mono text-sm">{me}</span>
              </span>
              <span className="font-mono text-[9px] uppercase tracking-wider text-gold">Authenticated</span>
            </div>
          </Field>
        ) : (
          <div className="border border-gold/40 bg-gold/10 p-3 font-mono text-xs text-gold">
            Authenticate as a delegation to submit proposals.
          </div>
        )}
        <Field label="Motion type">
          <select className="field" value={type} onChange={(e) => setType(e.target.value as MotionType)}>
            {MOTION_ORDER.slice()
              .reverse()
              .map((t) => (
                <option key={t}>{t}</option>
              ))}
          </select>
        </Field>
        {(needsTotal || needsSpeaker) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {needsTotal && (
              <Field label="Total duration (min)">
                <input type="number" min={1} max={60} className="field tabular" value={mins} onChange={(e) => setMins(Number(e.target.value))} />
              </Field>
            )}
            {needsSpeaker && (
              <Field label="Speaker time (sec)">
                <input type="number" min={10} max={300} step={5} className="field tabular" value={speaker} onChange={(e) => setSpeaker(Number(e.target.value))} />
              </Field>
            )}
          </div>
        )}
        <Field label="Topic / purpose">
          <textarea className="field min-h-[84px] resize-y" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Gold-Backed Settlement Mechanisms" required />
        </Field>
        <AsyncActionButton
          type="submit"
          status={feedback.status}
          disabled={(!valid && feedback.status === 'idle') || bankrupt}
          loadingLabel="FILING MOTION…"
          successLabel="✓ MOTION FILED"
          className="btn btn-gold w-full"
        >
          <Send size={13} /> {bankrupt ? 'SOVEREIGN DEFAULT (BANKRUPT) // Proposals locked' : 'Submit Motion'}
        </AsyncActionButton>
        <Confirm msg={msg} />
      </form>
    </Panel>
  );
}

function MotionLedger() {
  const { state } = useStore();
  const pending = sortMotions(state.motions.filter((m) => m.status === 'PENDING' || m.status === 'PROJECTED'));
  const done = state.motions.filter((m) => m.status === 'PASSED' || m.status === 'FAILED').slice(-6).reverse();
  const badge = (s: string) =>
    s === 'PASSED' ? 'border-emerald text-emerald' : s === 'FAILED' ? 'border-crimson text-crimson' : s === 'PROJECTED' ? 'border-gold text-gold' : 'border-sage text-sage';
  return (
    <Panel title="Motions Queue // Most → Least Disruptive" bodyClass="p-0">
      <ul className="divide-y divide-hairline">
        {pending.length === 0 && <li className="px-3 py-4 text-sm text-sage">No motions on the table.</li>}
        {pending.map((m, i) => (
          <li key={m.id} className="px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span className="tabular w-5 text-[11px] text-sage">{i + 1}</span>
              <span className="font-serif text-lg leading-tight">{motionLine(m)}</span>
              <span className={`ml-auto border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider ${badge(m.status)}`}>{m.status}</span>
            </div>
            <p className="ml-7 text-sm text-ivory/80">{m.topic}</p>
            <p className="ml-7 tabular text-[11px] text-sage">Moved by {m.delegation}</p>
          </li>
        ))}
      </ul>
      {done.length > 0 && (
        <div className="border-t border-hairline">
          <p className="label px-3 pt-2">Recently decided</p>
          <ul className="divide-y divide-hairline/60">
            {done.map((m) => (
              <li key={m.id} className="flex items-center gap-2 px-3 py-1.5 text-xs text-sage">
                <span className={`border px-1 font-mono text-[9px] uppercase ${badge(m.status)}`}>{m.status}</span>
                <span className="truncate">{m.type}{m.totalSeconds ? ` · ${fmtSecondsLabel(m.totalSeconds)}` : ''} — {m.delegation}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}

function GslAuctionDesk() {
  const { state, me, actions, reserves, bankrupt } = useStore();
  const { msg, flash } = useFlash();
  const feedback = useActionFeedback();
  const cs = state.committeeState;
  const queue = cs.gslQueue;
  const myItem = me ? queue.find((item) => (typeof item === 'string' ? item : item.country) === me) : null;
  const myBid = typeof myItem === 'string' ? 0 : myItem?.bid ?? 0;
  const myPos = myItem ? queue.indexOf(myItem) + 1 : 0;

  const [bidAmount, setBidAmount] = useState(myBid > 0 ? myBid : 100000);

  const minBid = 100000;
  const isValid = !bankrupt && !!me && bidAmount >= minBid && bidAmount <= reserves;

  const submitBid = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid || !me || bankrupt || feedback.isBusy) return;
    void feedback.trigger(() => {
      actions.placeGslBid(bidAmount, me);
      flash(`Bid of $${bidAmount.toLocaleString()} submitted to Speaking Auction!`);
    });
  };

  return (
    <Panel title="GSL Speaking Time Auction Desk" tone={bankrupt ? 'crimson' : 'gold'}>
      <form onSubmit={submitBid} className="space-y-3 font-mono">
        <p className="text-xs text-sage font-sans">
          Speaking slots are awarded in descending order of sovereign reserve bids. Taking the floor permanently deducts your bid from liquid reserves.
        </p>

        {me ? (
          <Field label="Authenticated Delegation">
            <div className="field flex items-center justify-between bg-charcoal/60 text-ivory">
              <span className="flex items-center gap-2">
                <Lock size={12} className="text-gold" />
                <span className="text-sm">{me}</span>
              </span>
              <span className="text-[10px] text-gold uppercase tracking-wider">
                Reserves: ${Math.round(reserves).toLocaleString()}
              </span>
            </div>
          </Field>
        ) : (
          <div className="border border-gold/40 bg-gold/10 p-3 text-xs text-gold">
            Authenticate delegation PIN to enter speaking auction.
          </div>
        )}

        {myItem && (
          <div className="border border-emerald/50 bg-emerald/10 p-2.5 text-xs text-emerald flex items-center justify-between">
            <span>Currently Queued: Position #{myPos} of {queue.length}</span>
            <span className="font-bold">${myBid.toLocaleString()} BID</span>
          </div>
        )}

        {bankrupt ? (
          <div className="border border-crimson bg-crimson/20 p-3 text-xs text-crimson font-bold text-center">
            SOVEREIGN DEFAULT (BANKRUPT) // Bidding locked until bailed out.
          </div>
        ) : (
          <>
            <Field label="Auction Bid Amount ($USD Reserves)">
              <div className="space-y-2">
                <input
                  type="number"
                  min={minBid}
                  max={Math.max(minBid, reserves)}
                  step={50000}
                  className="field tabular font-bold text-gold"
                  value={bidAmount}
                  onChange={(e) => setBidAmount(Number(e.target.value))}
                  disabled={!me || bankrupt}
                />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setBidAmount((b) => Math.min(reserves, Math.max(minBid, b + 100000)))}
                    className="min-h-[44px] sm:min-h-0 border border-hairline bg-charcoal p-1.5 text-sage hover:text-ivory"
                    disabled={!me || bankrupt}
                  >
                    +$100k
                  </button>
                  <button
                    type="button"
                    onClick={() => setBidAmount((b) => Math.min(reserves, Math.max(minBid, b + 250000)))}
                    className="min-h-[44px] sm:min-h-0 border border-hairline bg-charcoal p-1.5 text-sage hover:text-ivory"
                    disabled={!me || bankrupt}
                  >
                    +$250k
                  </button>
                  <button
                    type="button"
                    onClick={() => setBidAmount((b) => Math.min(reserves, Math.max(minBid, b + 500000)))}
                    className="min-h-[44px] sm:min-h-0 border border-hairline bg-charcoal p-1.5 text-sage hover:text-ivory"
                    disabled={!me || bankrupt}
                  >
                    +$500k
                  </button>
                  <button
                    type="button"
                    onClick={() => setBidAmount(Math.max(minBid, reserves))}
                    className="min-h-[44px] sm:min-h-0 border border-gold/60 bg-gold/10 p-1.5 text-gold hover:bg-gold/20 font-bold"
                    disabled={!me || bankrupt}
                  >
                    MAX
                  </button>
                </div>
              </div>
            </Field>

            <AsyncActionButton
              type="submit"
              status={feedback.status}
              disabled={(!isValid && feedback.status === 'idle') || bankrupt}
              loadingLabel="LOGGING BID…"
              successLabel="✓ BID PLACED"
              className="btn btn-gold w-full"
            >
              <Send size={13} /> {myItem ? `Update GSL Bid ($${bidAmount.toLocaleString()})` : `Place Speaking Bid ($${bidAmount.toLocaleString()})`}
            </AsyncActionButton>
          </>
        )}
        <Confirm msg={msg} />
      </form>
    </Panel>
  );
}

function DirectiveForm() {
  const { me, actions, bankrupt } = useStore();
  const { msg, flash } = useFlash();
  const feedback = useActionFeedback();
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const valid = !bankrupt && !!me && subject.trim().length > 0 && body.trim().length > 0;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid || !me || bankrupt || feedback.isBusy) return;
    const cleanSubj = subject.trim();
    const cleanBody = body.trim();
    void feedback.trigger(() => {
      actions.submitDirective({ from: me, subject: cleanSubj, body: cleanBody });
      setSubject('');
      setBody('');
      flash('Directive delivered to the Chair');
    });
  };
  return (
    <Panel title={<span className="flex items-center gap-2"><EyeOff size={12} /> Covert Financial Directive</span>}>
      <form onSubmit={submit} className="space-y-3">
        <p className="text-xs text-sage">Private channel to the Chair. Describe the covert financial move your delegation is attempting.</p>
        {me ? (
          <Field label="From">
            <div className="field flex items-center justify-between bg-charcoal/60 text-ivory">
              <span className="flex items-center gap-2">
                <Lock size={12} className="text-gold" />
                <span className="font-mono text-sm">{me}</span>
              </span>
              <span className="font-mono text-[9px] uppercase tracking-wider text-gold">Authenticated</span>
            </div>
          </Field>
        ) : (
          <div className="border border-gold/40 bg-gold/10 p-3 font-mono text-xs text-gold">
            Authenticate as a delegation to lodge directives.
          </div>
        )}
        <Field label="Subject">
          <input className="field" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Quiet gold purchase via Dubai vaults" required />
        </Field>
        <Field label="Directive">
          <textarea className="field min-h-[84px] resize-y" value={body} onChange={(e) => setBody(e.target.value)} required />
        </Field>
        <AsyncActionButton
          type="submit"
          status={feedback.status}
          disabled={(!valid && feedback.status === 'idle') || bankrupt}
          loadingLabel="ENCRYPTING…"
          successLabel="✓ DIRECTIVE SENT"
          className="btn btn-gold w-full"
        >
          <Send size={13} /> {bankrupt ? 'SOVEREIGN DEFAULT (BANKRUPT) // Directives locked' : 'Send to Chair'}
        </AsyncActionButton>
        <Confirm msg={msg} />
      </form>
    </Panel>
  );
}

function SuezDecree() {
  const { state, me, actions, bankrupt } = useStore();
  const { msg, flash } = useFlash();
  const current = state.committeeState.suezTollCurrency;
  const [choice, setChoice] = useState<SuezCurrency>(current === 'USD' ? 'BRICS_PAY' : 'USD');
  const pending = state.directives.some((d) => d.action?.type === 'SUEZ_TOLL' && d.status === 'PENDING');
  if (me !== 'Egypt') return null;
  const noChange = choice === current;
  return (
    <Panel title="Presidential Decree: Suez Canal Toll Overhaul" tone="gold">
      <div className="space-y-3">
        <p className="text-xs text-sage">
          Exclusive to the Arab Republic of Egypt. Current billing currency:{' '}
          <span className="tabular text-ivory">{current === 'USD' ? 'USD' : 'BRICS PAY / LOCAL'}</span>
        </p>
        <TerminalToggle
          checked={choice === 'BRICS_PAY'}
          onChange={(next) => setChoice(next ? 'BRICS_PAY' : 'USD')}
          tone="gold"
          offLabel="Bill in USD"
          onLabel="BRICS Pay / EGP"
          ariaLabel="Suez toll currency"
          disabled={bankrupt}
          className="w-full justify-between"
        />
        <HoldToConfirmButton
          holdMs={650}
          tone="gold"
          hint="HOLD TO DECREE"
          className="btn btn-gold w-full min-h-[44px]"
          disabled={noChange || pending || bankrupt}
          onConfirm={() => {
            actions.submitSuezDirective(choice);
            flash('Sovereign toll directive sent to the Chair');
          }}
        >
          <Send size={13} /> {bankrupt ? 'SOVEREIGN DEFAULT (BANKRUPT) // Decrees locked' : pending ? 'Directive awaiting Chair' : 'Submit sovereign toll directive to Chair'}
        </HoldToConfirmButton>
        <Confirm msg={msg} />
      </div>
    </Panel>
  );
}

export default function Floor() {
  return (
    <div className="space-y-3">
      <FreezeBanner />
      <div>
        <PageHeader kicker="Floor Portal // Procedure" title="Motions & Floor">
          <TabHelpButton tabKey="floor" />
        </PageHeader>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          <MotionForm />
          <MotionLedger />
          <div className="space-y-3 md:col-span-2 lg:col-span-1">
            <SuezDecree />
            <GslAuctionDesk />
            <DirectiveForm />
          </div>
        </div>
      </div>
    </div>
  );
}
