import { useRef, useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import { api } from '@spoonate/portal/services/api';

export default function OrderRating({ order }) {
  const [selected, setSelected] = useState(0), [submitted, setSubmitted] = useState(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const pending = useRef(false);
  const rating = order.rating ?? submitted;
  async function submit(event) {
    event.preventDefault();
    if (!selected || pending.current) return;
    pending.current = true; setSubmitted(selected); setBusy(true); setError('');
    try { const saved = await api(`/orders/${order.id}/rating`, { method: 'POST', body: { rating: selected } }); setSubmitted(saved.rating); }
    catch (issue) { setSubmitted(null); setError(issue.message || 'Could not submit your rating. Please retry.'); }
    finally { pending.current = false; setBusy(false); }
  }
  return <section className="mt-3" aria-label="Order rating">
    {rating ? <div role="status" className="flex flex-wrap items-center gap-x-4 gap-y-2"><div className="flex items-center gap-1" aria-label={`${rating} out of 5 stars`}>{[1,2,3,4,5].map(value => <Star key={value} aria-hidden="true" size={28} className={value<=rating ? 'fill-[#d3a449] text-[#b78d38]' : 'text-[#b78d38]'} />)}<span className="ml-2 text-sm font-bold text-[#203d2b]">{rating}/5</span></div><span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#185c3a]"><CheckCircle2 size={16} aria-hidden="true" />{busy && !order.rating ? 'Saving rating…' : 'Rating saved'}</span></div> : <form onSubmit={submit}>
      <fieldset disabled={busy} className="mt-3"><legend className="text-sm text-gray-600">Choose a rating from 1 to 5 stars</legend><div className="mt-2 flex gap-1">{[1,2,3,4,5].map(value=><label key={value} className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#185c3a]"><input type="radio" name={`rating-${order.id}`} value={value} checked={selected===value} onChange={()=>setSelected(value)} className="sr-only" aria-label={`${value} ${value===1?'star':'stars'}`} /><Star aria-hidden="true" size={30} className={value<=selected?'fill-[#efad48] text-[#a66614]':'text-gray-400'} /></label>)}</div></fieldset>
      <button disabled={!selected || busy} className="mt-3 rounded-xl bg-[#185c3a] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy?'Submitting…':'Submit rating'}</button>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    </form>}
  </section>;
}
