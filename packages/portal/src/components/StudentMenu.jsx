import { MenuLoading } from './Brand';
import MenuItemCard, { menuGrid } from './MenuItemCard';
import { useSearchParams } from 'react-router-dom';
import { useOrders } from '../context/OrderContext';
import { usePreviouslyOrdered } from '../hooks/usePreviouslyOrdered';

export default function StudentMenu({ query = '' }) {
  const { foods, categories, catalogLoading } = useOrders();
  const [params, setParams] = useSearchParams();
  const category = params.get('category'), target = params.get('item');
  const offersOnly = params.get('offers') === '1', orderAgain = !offersOnly && params.get('again') === '1';
  const previous = usePreviouslyOrdered(orderAgain);
  const select = (mode, id) => setParams(current => {
    const next = new URLSearchParams(current);
    for (const key of ['item', 'category', 'offers', 'again']) next.delete(key);
    if (mode === 'offers' && !offersOnly) next.set('offers', '1');
    if (mode === 'again') next.set('again', '1');
    if (mode === 'category' && id) next.set('category', id);
    return next;
  });
  const previouslyOrdered = new Set(previous.ids);
  const items = foods.filter(f => f.cafeId === 'canteen' && !f.archived && (!offersOnly || f.offer) && (!orderAgain || previouslyOrdered.has(f.id)) && (!target || f.id === target) && (!category || f.categoryId === category) && `${f.name} ${f.description || ''}`.toLowerCase().includes(target ? '' : query));
  const canteenCategories = categories.filter(c => foods.some(f => f.cafeId === 'canteen' && f.categoryId === c.id));
  const waiting = (catalogLoading && !foods.length) || previous.loading;
  const chip = selected => `whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold ${selected ? 'bg-[#185c3a] text-white' : 'bg-[#fffdf7]'}`;
  return <section id="cafes" className="scroll-mt-5 pb-20" aria-label="Full menu">
    <h2 className="mb-3 text-2xl font-black">Our menu</h2>
    <div className="mb-3 flex gap-2 overflow-x-auto pb-2">
      <button aria-pressed={offersOnly} onClick={() => select('offers')} className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold ${offersOnly ? 'border-amber-500 bg-amber-100 text-amber-900' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>✦ Offers</button>
      <button aria-pressed={orderAgain} onClick={() => select('again')} className={chip(orderAgain)}>Order again</button>
      {[{ id: null, name: 'All' }, ...canteenCategories].map(c => <button key={c.id || 'all'} aria-pressed={!offersOnly && !orderAgain && category === c.id} onClick={() => select('category', c.id)} className={chip(!offersOnly && !orderAgain && category === c.id)}>{c.name}</button>)}
    </div>
    {waiting && <MenuLoading />}
    {!waiting && orderAgain && previous.error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{previous.error} <button onClick={previous.retry} className="font-bold underline">Retry</button></p>}
    {!waiting && !(orderAgain && previous.error) && <div className={menuGrid}>{items.map(food => <MenuItemCard key={food.id} food={food} />)}</div>}
    {!waiting && !(orderAgain && previous.error) && !items.length && <p className="rounded-2xl bg-[#fffdf7] p-6 text-gray-500">{orderAgain && !previous.ids.length ? 'Items you order will appear here. Explore the menu to get started.' : 'No menu items match your search.'}</p>}
  </section>;
}
