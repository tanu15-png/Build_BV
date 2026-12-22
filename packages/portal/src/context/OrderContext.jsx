/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { useRemoteOrders } from '../hooks/useRemoteOrders';
import { useNotifications } from '../hooks/useNotifications';
import { useCatalogCart } from '../hooks/useCatalogCart';
const OrderContext = createContext();
export function OrderProvider({ children }) {
  const { user, authError, logoutPending, refreshSession } = useAuth();
  const remote = useCatalogCart(user);
  const notifications = useNotifications(user, refreshSession);
  const serverOrders = useRemoteOrders(user, remote.cafes, remote.refreshCatalog, notifications.refreshNotifications, refreshSession);
  const [notice, setNotice] = useState(null);
  const [retrying, setRetrying] = useState(false);
  const refreshErrors = [authError, remote.catalogError, serverOrders.ordersError].filter(Boolean);
  const connectionError = refreshErrors.some(message => message.startsWith('Unable to reach SpoonAte.'));
  async function retryRefresh() {
    setRetrying(true);
    try {
      await Promise.allSettled([
        ...(authError ? [refreshSession()] : []),
        ...(remote.catalogError ? [remote.refreshCatalog()] : []),
        ...(serverOrders.ordersError ? [serverOrders.refreshOrders()] : []),
      ]);
    } finally { setRetrying(false); }
  }
  const noticeOwner = user ? `${user.id}:${user.role}:${user.canteenId || ''}` : '';
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2000);
    return () => clearTimeout(timer);
  }, [notice]);
  const { orders } = serverOrders;
  const isFoodAvailable = food => !remote.catalogError && !food.archived && food.available && remote.cafes.some(c => c.id === food.cafeId && c.status === 'Open');
  const performCart = async (action, message, immediate = false) => {
    try {
      const completion = action();
      if (message && immediate) setNotice({ message, owner: noticeOwner });
      await completion;
      if (message && !immediate) setNotice({ message, owner: noticeOwner });
      return true;
    }
    catch (error) { setNotice({ message: error.message, owner: noticeOwner }); return false; }
  };
  const toggleOrders = async () => {
    const cafe = remote.cafes.find(c => c.databaseId === user?.canteenId);
    if (!cafe || user?.role !== 'canteen') throw new Error('Refresh your canteen and retry.');
    await remote.manage(`/canteens/${cafe.databaseId}/availability`, 'PATCH', { expectedVersion: cafe.version, acceptingOrders: !cafe.acceptingOrders });
  };
  const toggleFood = async id => {
    const food = remote.foods.find(f => f.id === id);
    if (!food || user?.role !== 'canteen' || food.canteenId !== user.canteenId) throw new Error('You can only manage your own menu.');
    await remote.manage(`/menu-items/${id}`, 'PATCH', { expectedVersion: food.version, available: !food.available });
  };
  return <OrderContext.Provider value={{ ...remote, ...serverOrders, ...notifications, orders, isFoodAvailable,
    availability: { disabledFoods: remote.foods.filter(f => !f.available).map(f => f.id) },
    addToCart: food => performCart(() => remote.addItem(food.id)),
    updateQuantity: (id, quantity) => performCart(() => remote.changeQuantity(id, quantity)),
    removeFromCart: id => performCart(() => remote.changeQuantity(id, 0)),
    clearCart: () => performCart(remote.clearServerCart), toggleOrders, toggleFood,
  }}>
    {user && <p role="status" className="relative z-50 bg-amber-100 px-4 py-2 text-center text-sm text-amber-950">Test environment: no real money is collected. Orders are shared across devices.</p>}
    {user && !logoutPending && refreshErrors.length > 0 && <div className="flex items-center justify-center gap-3 border-b border-amber-200 bg-amber-50 px-4 text-sm text-amber-950">
      <span role="status">{connectionError ? 'Couldn’t refresh SpoonAte.' : refreshErrors[0]}</span>
      <button type="button" disabled={retrying} onClick={retryRefresh} className="min-h-11 shrink-0 px-2 font-semibold underline disabled:opacity-60">{retrying ? 'Retrying…' : 'Retry'}</button>
    </div>}
    {children}
    {notice && notice.owner === noticeOwner && <div role="status" className={`fixed ${user?.role === 'student' ? 'bottom-36 lg:bottom-20' : 'bottom-20'} left-5 right-5 z-50 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-xl bg-[#185c3a] p-4 text-white shadow-xl`}><p>{notice.message}</p><button aria-label="Dismiss message" onClick={() => setNotice(null)} className="rounded border border-white/30 px-3 py-1">Close</button></div>}
  </OrderContext.Provider>;
}
export function useOrders() { return useContext(OrderContext); }
