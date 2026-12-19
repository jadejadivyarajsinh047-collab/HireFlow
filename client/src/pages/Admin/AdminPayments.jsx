import { useState } from 'react';
import { Download, IndianRupee, Percent, Wallet } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import api, { errorMessage, fieldErrors } from '../../services/api';
import { downloadFile } from '../../utils/download';
import PageHeader from '../../components/dashboard/PageHeader';
import StatCard from '../../components/dashboard/StatCard';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import Badge from '../../components/dashboard/Badge';
import Modal from '../../components/dashboard/Modal';
import Button from '../../components/common/Button';
import Field from '../../components/common/Field';
import FormAlert from '../../components/common/FormAlert';
import { formatDate, formatRupees } from '../../utils/format';
import { PAY_TONE } from '../Candidate/Payments';

export default function AdminPayments() {
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useFetch('/admin/payments', status ? { status } : undefined);
  const [refund, setRefund] = useState(null);
  const [msg, setMsg] = useState('');
  const get = async (p) => { try { await downloadFile(`/payments/${p._id}/receipt`, 'receipt.pdf'); } catch (e) { setMsg(errorMessage(e)); } };
  return (
    <>
      <PageHeader title="Payments" subtitle="All application fees, commission and refunds."
        actions={<Field as="select" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option><option value="pending">Pending</option></Field>} />
      <FormAlert>{msg}</FormAlert>
      <DataState loading={loading} error={error}>
        {data && (
          <div className="stack">
            {data.demoMode && <FormAlert type="success">Demo mode: Razorpay keys are not set, so these are simulated payments.</FormAlert>}
            <div className="grid-stats">
              <StatCard label="Fees collected" value={formatRupees(data.totals.gross)} icon={IndianRupee} hint={`${data.totals.count} paid`} />
              <StatCard label="Platform commission" value={formatRupees(data.totals.commission)} icon={Percent} />
              <StatCard label="Paid to recruiters" value={formatRupees(data.totals.gross - data.totals.commission)} icon={Wallet} />
            </div>
            <Card padded={false}>
              {data.payments.length === 0 ? <EmptyState icon={Wallet} title="No payments" /> : (
                <div className="table-wrap"><table className="data-table">
                  <thead><tr><th>Candidate</th><th>Job</th><th>Date</th><th>Amount</th><th>Commission</th><th>Status</th><th /></tr></thead>
                  <tbody>{data.payments.map((p) => (
                    <tr key={p._id}><td>{p.candidate?.name}<p className="muted small">{p.candidate?.email}</p></td><td>{p.job?.title}</td><td>{formatDate(p.paidAt || p.createdAt)}</td>
                      <td>{formatRupees(p.amount)}</td><td>{p.status === 'paid' ? formatRupees(p.commission) : '—'}</td><td><Badge tone={PAY_TONE[p.status]}>{p.status}</Badge></td>
                      <td style={{ textAlign: 'right' }}>{p.receiptNumber && <Button size="sm" variant="ghost" icon={Download} onClick={() => get(p)}>Receipt</Button>}
                        {p.status === 'paid' && <Button size="sm" variant="outline" onClick={() => setRefund(p)}>Refund</Button>}</td></tr>))}</tbody>
                </table></div>
              )}
            </Card>
          </div>
        )}
      </DataState>
      {refund && <RefundModal payment={refund} onClose={() => setRefund(null)} onDone={() => { setRefund(null); reload(); }} />}
    </>
  );
}

function RefundModal({ payment, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = async () => {
    setBusy(true); setErr('');
    try { await api.post(`/admin/payments/${payment._id}/refund`, { reason }); onDone(); } catch (e) { setErr(fieldErrors(e).reason || errorMessage(e)); setBusy(false); }
  };
  return (
    <Modal title="Refund payment" onClose={onClose} footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={go} loading={busy}>Refund {formatRupees(payment.amount)}</Button></>}>
      <FormAlert>{err}</FormAlert>
      <p>Refund <strong>{payment.candidate?.name}</strong> for {payment.job?.title}. Their application will be withdrawn.</p>
      <Field label="Reason" as="textarea" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
    </Modal>
  );
}
