import { useId, useRef, useState } from 'react';
import { api } from '@spoonate/portal/services/api';

export default function OrderFeedback({ order }) {
  const inputId = useId();
  const [text, setText] = useState(''), [submitted, setSubmitted] = useState(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const pending = useRef(false);
  const feedback = order.feedback ?? submitted;
  async function submit(event) {
    event.preventDefault();
    const value = text.trim();
    if (!value || pending.current) return;
    pending.current = true; setSubmitted(value); setBusy(true); setError('');
    try {
      const saved = await api(`/orders/${order.id}/feedback`, { method: 'POST', body: { feedback: value } });
      setSubmitted(saved.feedback);
    } catch (issue) {
      setSubmitted(null);
      // Another tab may have submitted this order while this form was open.
      if (issue.code === 'ORDER_FEEDBACK_SUBMITTED') {
        try { const saved = await api(`/orders/${order.id}`); setSubmitted(saved.feedback); } catch { setError('Could not load your saved feedback. Refresh this order.'); }
      } else setError(issue.message || 'Could not submit your feedback. Please retry.');
    } finally { pending.current = false; setBusy(false); }
  }
  return <section className="mt-5 border-t border-[#e9e4d5] pt-4" aria-label="Order feedback">
    {feedback ? <div><h3 className="text-sm font-bold text-[#203d2b]">Feedback</h3><p className="mt-2 whitespace-pre-wrap text-sm text-gray-700 [overflow-wrap:anywhere]">{feedback}</p><p role="status" className="mt-2 text-xs font-medium text-[#185c3a]">{busy && !order.feedback ? 'Saving feedback…' : 'Feedback submitted. Thank you!'}</p></div> : <form onSubmit={submit}>
      <label htmlFor={inputId} className="block text-sm font-bold text-[#203d2b]">Feedback</label>
      <textarea id={inputId} value={text} onChange={event => setText(event.target.value)} maxLength={1000} rows={2} disabled={busy} placeholder="Tell us what went well or what we can improve…" className="mt-2 block w-full min-w-0 resize-y rounded-xl border border-[#d7dfd2] bg-[#fffdf7] p-3 text-sm focus:border-[#185c3a] focus:outline-none focus:ring-1 focus:ring-[#185c3a] disabled:opacity-60" />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-gray-500">{text.length}/1000</span><button disabled={!text.trim() || busy} className="w-full rounded-xl bg-[#185c3a] px-5 py-3 text-sm font-bold text-white disabled:opacity-50 sm:w-auto">Submit feedback</button></div>
    </form>}
    {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
  </section>;
}
