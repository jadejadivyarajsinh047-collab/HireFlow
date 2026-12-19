import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import api, { errorMessage } from '../../services/api';
import Modal from '../dashboard/Modal';
import Button from '../common/Button';
import FormAlert from '../common/FormAlert';
import { formatRupees } from '../../utils/format';

let scriptPromise;
const loadCheckout = () => {
  if (window.Razorpay) return Promise.resolve(true);
  scriptPromise = scriptPromise || new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true); s.onerror = () => { scriptPromise = null; resolve(false); };
    document.body.appendChild(s);
  });
  return scriptPromise;
};

// Pays the application fee for a "pending_payment" application.
// The amount is decided by the server; this component only displays it.
export default function PayModal({ application, job, onClose, onPaid }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [order, setOrder] = useState(null);
  const fee = (job?.applicationFee || 0) * 100;

  const verify = async (body) => {
    try { await api.post('/payments/verify', body); onPaid(); } catch (e) { setErr(errorMessage(e)); setBusy(false); }
  };
  const fail = (orderId, reason) => api.post('/payments/failed', { razorpay_order_id: orderId, reason }).catch(() => {});

  const start = async () => {
    setBusy(true); setErr('');
    try {
      const { data: o } = await api.post(`/applications/${application._id}/pay/order`);
      setOrder(o);
      if (o.demo) { setBusy(false); return; } // demo mode: user confirms below
      if (!(await loadCheckout())) throw new Error('Could not load the payment window. Check your internet connection.');
      const rzp = new window.Razorpay({
        key: o.keyId, order_id: o.orderId, amount: o.amount, currency: o.currency, name: 'HireFlow',
        description: `Application fee: ${o.jobTitle}`, prefill: o.prefill, theme: { color: '#16A37B' },
        handler: (r) => verify({ razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature }),
        modal: { ondismiss: () => { fail(o.orderId, 'Checkout closed'); setBusy(false); } },
      });
      rzp.on('payment.failed', (r) => { fail(o.orderId, r.error?.description); setErr(r.error?.description || 'Payment failed. You can try again.'); setBusy(false); });
      rzp.open();
    } catch (e) { setErr(e.message && !e.response ? e.message : errorMessage(e)); setBusy(false); }
  };

  const confirmDemo = () => { setBusy(true); verify({ razorpay_order_id: order.orderId, demo: true }); };

  return (
    <Modal title="Pay application fee" onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Later</Button>
        {order?.demo ? <Button onClick={confirmDemo} loading={busy}>Confirm demo payment</Button> : <Button onClick={start} loading={busy}>Pay {formatRupees(fee)}</Button>}</>}>
      <FormAlert>{err}</FormAlert>
      <p>Application for <strong>{job?.title}</strong>{job?.companyName ? ` at ${job.companyName}` : ''}.</p>
      <p className="paybox">{formatRupees(fee)}<span className="muted small"> one-time application fee</span></p>
      {order?.demo && <FormAlert type="error">Demo mode: Razorpay keys are not set on the server, so no real money moves. Add test keys to server/.env for the real checkout.</FormAlert>}
      <p className="muted small row" style={{ gap: 6 }}><ShieldCheck size={14} /> Payments are processed by Razorpay. Your application reaches the recruiter only after payment succeeds.</p>
    </Modal>
  );
}
