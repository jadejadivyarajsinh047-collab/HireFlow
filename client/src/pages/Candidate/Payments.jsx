import { useState } from 'react';
import { Download, Receipt } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { errorMessage } from '../../services/api';
import { downloadFile } from '../../utils/download';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import Badge from '../../components/dashboard/Badge';
import Button from '../../components/common/Button';
import FormAlert from '../../components/common/FormAlert';
import { formatDate, formatRupees } from '../../utils/format';

export const PAY_TONE = { paid: 'success', failed: 'danger', refunded: 'warning', pending: 'neutral' };

export default function Payments() {
  const { data, loading, error } = useFetch('/payments/mine');
  const [msg, setMsg] = useState('');
  const get = async (p) => { setMsg(''); try { await downloadFile(`/payments/${p._id}/receipt`, 'receipt.pdf'); } catch (e) { setMsg(errorMessage(e)); } };
  return (
    <>
      <PageHeader title="Payments" subtitle="Application fees you have paid, with receipts." />
      <FormAlert>{msg}</FormAlert>
      <DataState loading={loading} error={error}>
        {data && (
          <Card padded={false}>
            {data.payments.length === 0 ? <EmptyState icon={Receipt} title="No payments yet" text="Paid applications will show up here." /> : (
              <div className="table-wrap"><table className="data-table">
                <thead><tr><th>Job</th><th>Date</th><th>Amount</th><th>Status</th><th>Receipt</th></tr></thead>
                <tbody>{data.payments.map((p) => (
                  <tr key={p._id}>
                    <td><span className="strong">{p.job?.title}</span><p className="muted small">{p.job?.companyName}</p></td>
                    <td>{formatDate(p.paidAt || p.createdAt)}</td>
                    <td>{formatRupees(p.amount)}</td>
                    <td><Badge tone={PAY_TONE[p.status]}>{p.status}</Badge>{p.failureReason && <p className="muted small">{p.failureReason}</p>}</td>
                    <td>{p.receiptNumber ? <Button variant="ghost" size="sm" icon={Download} onClick={() => get(p)}>{p.receiptNumber}</Button> : '—'}</td>
                  </tr>))}</tbody>
              </table></div>
            )}
          </Card>
        )}
      </DataState>
    </>
  );
}
