import OrderFeedback from '../components/OrderFeedback';
import OrderRating from '../components/OrderRating';
import { orderReturnLocation } from '@spoonate/portal/utils/orderNavigation';
import OrderPayment from '@spoonate/portal/components/OrderPayment';
import { orderCode, orderDay } from "@spoonate/portal/utils/orderRules";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, Check, Circle } from "lucide-react";
import { useOrderDetails } from "@spoonate/portal/hooks/useOrderDetails";
import { orderStatuses, statusLabels } from "@spoonate/portal/utils/orderRules";
export default function OrderTracking() {
  const { orderId } = useParams();
  const location = useLocation();
  const back = orderReturnLocation(location.state?.from);
  const { order, error, loading } = useOrderDetails(orderId);
  if (!order) return <div className="p-10">{error || (loading ? "Loading order…" : "Order not found.")} <Link to={back.to}>{back.label}</Link></div>;
  const currentIndex = order.status === "REJECTED" ? 1 : orderStatuses.indexOf(order.status);
  return (
    <div className="min-h-screen bg-[#fff8e9]">
      <header className="border-b bg-[#fffdf7] p-5"><Link to={back.to} className="flex items-center gap-2 text-gray-500"><ArrowLeft size={18} /> {back.label}</Link></header>
      <main className="mx-auto max-w-3xl p-5 lg:p-10">
        <h1 className="text-3xl font-black">Track order</h1>
        <div className="mt-8 rounded-[28px] bg-[#185c3a] p-8 text-center text-white"><p className="text-sm text-white/60">ORDER REFERENCE</p><p className="mt-3 text-5xl font-black tracking-widest text-[#ffc565]">{orderCode(order)}</p><p className="mt-2 text-sm">Day: {orderDay(order)}</p><p className="mt-5 font-bold">{order.cafeName}</p></div>
        <div className="mt-6 rounded-2xl bg-[#fffdf7] p-8 shadow-card">
          <p className="mt-5 text-gray-500">{order.items.map((item) => `${item.name} × ${item.quantity}`).join(" · ")}</p>
          <OrderPayment order={order} /><div className="mt-8 space-y-4">{(order.status === "REJECTED" ? ["RECEIVED", "REJECTED"] : orderStatuses).map((status, index) => <div key={status} className="flex items-center gap-4"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${index <= currentIndex ? "bg-[#287647] text-white" : "bg-gray-100 text-gray-400"}`}>{index <= currentIndex ? <Check size={18} /> : <Circle size={16} />}</span><div><p className="font-bold">{statusLabels[status]}</p>{status === order.status && <p className="text-sm text-[#287647]">Current status</p>}</div></div>)}</div>
          {order.status === "REJECTED" && <p role="status" className="mt-8 rounded-xl bg-red-50 p-5 font-bold text-red-700">{order.closedReason === 'PAYMENT_EXPIRED' ? 'The unpaid payment window expired.' : order.closedReason === 'STUDENT_CANCELLED' ? 'You cancelled this unpaid order.' : 'The canteen rejected this order. No payment is required.'}</p>}

          {order.status === "COLLECTED" && <p className="mt-8 rounded-xl bg-green-50 p-5 font-bold text-green-700">Collected. Enjoy your food!</p>}
          {order.status === "COLLECTED" && <section aria-label="Rate your order" className="mt-6 rounded-2xl border border-[#e9e4d5] bg-[#fff8e9] p-5"><h2 className="text-lg font-black text-[#203d2b]">How was your order?</h2><p className="mt-1 text-sm text-gray-500">Your feedback helps us improve.</p><OrderRating key={order.id} order={order} /><OrderFeedback key={`feedback-${order.id}`} order={order} /></section>}
        </div>
      </main>
    </div>
  );
}
