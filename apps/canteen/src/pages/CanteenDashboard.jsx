import { BrandMark } from '@spoonate/portal/components/Brand';
import OrderPayment from '@spoonate/portal/components/OrderPayment';
import CanteenPoster from '@spoonate/portal/components/CanteenPoster';
import { orderCode, orderDay, orderAmountLabel, canteenActiveOrderFirst, newestOrderFirst, orderReceivedTime } from "@spoonate/portal/utils/orderRules";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ClipboardList, LogOut, Store } from "lucide-react";
import { useAuth } from "@spoonate/portal/context/AuthContext";
import { useOrders } from "@spoonate/portal/context/OrderContext";
import OrderSectionTabs from "@spoonate/portal/components/OrderSectionTabs";
import { isUnpaidOrder, canteenOrderSections, canteenOrderInSection, statusLabels } from "@spoonate/portal/utils/orderRules";

export default function CanteenDashboard() {
  const { user, logout } = useAuth();
  const { orders, cafes, toggleOrders, loadMoreOrders } = useOrders();
  const navigate = useNavigate();
  const cafe = cafes.find((item) => item.databaseId === user.canteenId);
  const [section, setSection] = useState("Active");
  const filtered = orders.filter((order) => canteenOrderInSection(order, section))
    .sort(section === "Active" ? canteenActiveOrderFirst : newestOrderFirst);
  const [error, setError] = useState("");
  const perform = async (action) => { try { await action(); setError(""); } catch (issue) { setError(issue.message); } };
  const handleLogout = () => { void perform(async () => { await logout(); navigate("/login", { replace: true }); }); };
  return (
    <div className="min-h-screen bg-[#fff8e9]">
      <aside className="staff-sidebar fixed bottom-0 left-0 top-9 hidden w-64 flex-col bg-[#185c3a] p-6 text-white lg:flex">
        <BrandMark /><p className="mt-2 text-sm text-white/60">Canteen management</p>
        <nav className="mt-10 space-y-3" aria-label="Canteen navigation"><Link to="/canteen" className="block rounded-xl bg-[#fffdf7] px-4 py-3 font-bold text-[#185c3a]">Dashboard</Link><Link to="/canteen/menu" className="block px-4 py-3">Manage menu</Link><Link to="/canteen/combos" className="block px-4 py-3">Manage combos</Link><Link to="/canteen/offers" className="block px-4 py-3">Manage offers</Link><Link to="/canteen/banners" className="block px-4 py-3">Manage banners</Link><Link to="/canteen/rewards" className="block px-4 py-3">Manage rewards</Link><Link to="/canteen/stats" className="block px-4 py-3">Stats</Link><Link to="/canteen/members" className="block px-4 py-3">Members</Link></nav>
        <button onClick={handleLogout} className="mt-auto flex items-center gap-2 px-4 py-3"><LogOut size={18} /> Logout</button>
      </aside>
      <main className="lg:ml-64">
        <header className="border-b border-gray-100 bg-[#fffdf7] p-5 lg:px-10"><div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-4"><CanteenPoster slug={cafe?.id} name={cafe?.name} className="h-14 w-14 rounded-2xl border border-gray-100" /><div><p className="text-sm font-bold text-[#287647]">CANTEEN DASHBOARD</p><h1 className="mt-2 text-2xl lg:text-3xl font-black">{cafe?.name}</h1><p className="mt-2 text-sm text-gray-500">Review incoming orders and mark collections.</p></div></div><button onClick={handleLogout} className="rounded-xl border px-4 py-2 lg:hidden">Logout</button></div><nav className="mt-4 flex gap-4 overflow-x-auto pb-2 text-sm font-bold text-[#185c3a] lg:hidden [&>a]:shrink-0"><Link to="/canteen/menu">Manage menu</Link><Link to="/canteen/combos">Manage combos</Link><Link to="/canteen/offers">Offers</Link><Link to="/canteen/banners">Banners</Link><Link to="/canteen/rewards">Rewards</Link><Link to="/canteen/stats">Stats</Link><Link to="/canteen/members">Members</Link></nav></header>
        <div className="mx-auto max-w-7xl space-y-8 p-5 lg:p-10">
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#fffdf7] p-6 shadow-sm"><div><h2 className="flex items-center gap-2 text-xl font-black"><Store size={20} /> Incoming orders</h2><p className="mt-2 text-gray-500">{cafe?.status === "Paused" ? "New orders are paused. Continue fulfilling existing orders." : "Your canteen is accepting new orders."}</p></div><button onClick={() => perform(toggleOrders)} className="rounded-xl bg-[#185c3a] px-5 py-3 font-bold text-white">{cafe?.status === "Paused" ? "Resume orders" : "Pause incoming orders"}</button></section>
          {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{canteenOrderSections.map(label => <button key={label} aria-pressed={section === label} onClick={() => setSection(label)} className={`rounded-xl border p-4 text-left shadow-sm ${section === label ? "border-[#9fb598] bg-[#eaf1e2]" : "border-transparent bg-[#fffdf7]"}`}><p className="text-sm text-gray-500">{label}</p><p className="mt-1 text-2xl font-black">{orders.filter(order => canteenOrderInSection(order, label)).length}</p></button>)}</div>
          <section><OrderSectionTabs sections={canteenOrderSections} selected={section} onChange={setSection} /><h2 className="mt-5 text-2xl font-black">{section} orders</h2>{loadMoreOrders && <button onClick={loadMoreOrders} className="mt-3 font-bold underline">Load more orders</button>}{section === "Active" && <p className="mt-2 text-gray-500">Paid orders first · Awaiting payment at the bottom.</p>}{section === "Completed" && <p className="mt-2 text-gray-500">Shanu’s</p>}<div className="mt-5 space-y-4">{filtered.length === 0 ? <div className="rounded-2xl bg-[#fffdf7] p-10 text-center"><ClipboardList className="mx-auto text-gray-300" size={36} /><p className="mt-4 font-bold">No {section.toLowerCase()} orders</p></div> : filtered.map((order) => <CanteenOrderCard key={order.id} order={order} />)}</div></section>

        </div>
      </main>
    </div>
  );
}

export function CanteenOrderCard({ order }) {
  const { updateOrderStatus, collectOrder, orderActionErrors, retryOrderAction } = useOrders();
  const actionError = orderActionErrors[order.id];
  const next = { RECEIVED: ["ACCEPTED", "Accept order"], ACCEPTED: order.executionMode === 'RAZORPAY_TEST' && order.paymentStatus !== 'PAID' ? null : ["PREPARING", "Start preparing"], PREPARING: ["READY", "Mark ready"] }[order.status];
  const advance = status => { void updateOrderStatus(order.id, status, order).catch(() => {}); };
  return <article className="rounded-xl border border-gray-100 bg-[#fffdf7] p-4 shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Link to={`/canteen/orders/${order.id}`} className="text-2xl font-black tracking-wider text-[#185c3a]">{orderCode(order)}</Link>
        <span className="rounded-full bg-[#eaf1e2] px-2 py-1 text-xs font-bold text-[#185c3a]">{isUnpaidOrder(order) ? "Unpaid" : statusLabels[order.status]}</span>
        <span className="text-sm font-bold">{orderAmountLabel(order)}</span>
        {order.paymentStatus === "PAID" && <span className="inline-flex items-center gap-1 rounded-full bg-[#185c3a] px-3 py-1 text-xs font-black tracking-wide text-white">✓ PAID</span>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!actionError && order.status === "RECEIVED" && <button onClick={() => advance("REJECTED")} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700">Reject</button>}
        {!actionError && next && <button onClick={() => advance(next[0])} className="rounded-lg bg-[#185c3a] px-3 py-2 text-sm font-bold text-white">{order.executionMode === 'RAZORPAY_TEST' && order.status === 'RECEIVED' ? 'Accept & request payment' : next[1]}</button>}
        {!actionError && order.status === "READY" && <button onClick={() => { void collectOrder(order.id, order).catch(() => {}); }} className="rounded-lg bg-[#185c3a] px-3 py-2 text-sm font-bold text-white">Collected</button>}
        {order.status === "COLLECTED" && order.collectionFeedback && <span role="status" className="text-sm font-bold text-green-700">Order marked collected</span>}
      </div>
    </div>
    <p className="mt-1 text-xs text-gray-500">Day: {orderDay(order)} · Received <time dateTime={order.createdAt}>{orderReceivedTime(order)}</time></p>
    <p className="mt-2 text-sm text-gray-600">{order.items.map(item => `${item.name} × ${item.quantity}`).join(" · ")}</p>
    <OrderPayment order={order} staff compact />
    {order.rating && <p className="mt-2 text-sm font-bold text-[#185c3a]">Customer rating: {"★".repeat(order.rating)}{"☆".repeat(5-order.rating)} · {order.rating}/5</p>}
    {order.feedback && <details className="mt-2 text-sm"><summary className="cursor-pointer text-xs font-bold text-[#185c3a]">Customer feedback</summary><p className="mt-2 whitespace-pre-wrap border-l-2 border-[#d7dfd2] pl-3 text-gray-700 [overflow-wrap:anywhere]">{order.feedback}</p></details>}
    {order.status === "REJECTED" && !isUnpaidOrder(order) && <p className="mt-2 text-sm text-red-700">{order.closedReason === 'STUDENT_CANCELLED' ? 'Student cancelled before payment.' : 'Order rejected.'}</p>}
    {actionError && <div role="alert" className="mt-3 text-sm text-red-600"><p>{actionError.message}</p><button disabled={actionError.recovering} onClick={() => { void retryOrderAction(order.id).catch(() => {}); }} className="mt-2 rounded-lg border px-3 py-2 font-bold disabled:opacity-50">Retry update</button></div>}
  </article>;
}
