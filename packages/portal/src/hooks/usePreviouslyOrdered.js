import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../context/OrderContext';
import { api } from '../services/api';

export function usePreviouslyOrdered(enabled) {
  const { user } = useAuth(), { orders } = useOrders();
  const owner = user?.role === 'student' ? user.id : '';
  const historyRevision = orders.map(order => `${order.id}:${order.status}`).join('|');
  const [state, setState] = useState({ owner: '', ids: [], error: '', ready: false });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  useEffect(() => {
    if (!enabled || !owner) return;
    let active = true;
    api('/orders/previous-items').then(result => {
      if (!Array.isArray(result.menuItemIds)) throw new Error('Could not load previously ordered items. Please retry.');
      if (active) setState({ owner, ids: result.menuItemIds, error: '', ready: true });
    }).catch(issue => { if (active) setState({ owner, ids: [], error: issue.message, ready: true }); });
    return () => { active = false; };
  }, [enabled, owner, historyRevision, attempt]);
  return { ids: state.owner === owner ? state.ids : [], error: state.owner === owner ? state.error : '', loading: enabled && owner && (state.owner !== owner || !state.ready), retry };
}
