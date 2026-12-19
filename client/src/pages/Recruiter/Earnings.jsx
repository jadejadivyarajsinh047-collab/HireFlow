import { useState } from 'react';
import { Download, IndianRupee, Percent, Wallet } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { errorMessage } from '../../services/api';
import { downloadFile } from '../../utils/download';
import PageHeader from '../../components/dashboard/PageHeader';
import StatCard from '../../components/dashboard/StatCard';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import Badge from '../../components/dashboard/Badge';
import Button from '../../components/common/Button';
import FormAlert from '../../components/common/FormAlert';
import { formatDate, formatRupees } from '../../utils/format';
import { PAY_TONE } from '../Candidate/Payments';

export default function Earnings() {
  const { data, loading, error } = useFetch('/recruiter/payments');
  const [msg, setMsg] = useState('');
  const get = async (p) => { try { await downloadFile(`/payments/${p._id}/receipt`, 'receipt.pdf'); } catch (e) { setMsg(errorMessage(e)); } };
  return (
    <>
      <PageHeader title="Earnings" subtitle="Application fees paid for your jobs, after the platform commission." />
      <FormAlert>{msg}</FormAlert>
      <DataState loading={loading} error={error}>
        {data && (
          <div className="stack">
            <div className="grid-stats">
              <StatCard label="Your earnings" value={formatRupees(data.totals.net)} icon={Wallet} hint={`${data.totals.count} paid applications`} />
              <StatCard label="Fees collected" value={formatRupees(data.totals.gross)} icon={IndianRupee} />
              <StatCard label="Platform commission" value={formatRupees(data.totals.commission)} icon={Percent} hint={`${data.totals.commissionPercent}% per payment`} />
            </div>
            <Card padded={false}>
              {data.payments.length === 0 ? <EmptyState icon={Wallet} title="No payments yet" text="Set an application fee on a job to start earning." /> : (
                <div className="table-wrap"><table className="data-table">
                  <thead><tr><th>Candidate</th><th>Job</th><th>Date</th><th>Fee</th><th>You earn</th><th>Status</th><th /></tr></thead>
                  <tbody>{data.payments.map((p) => (
                    <tr key={p._id}><td>{p.candidate?.name}</td><td>{p.job?.title}</td><td>{formatDate(p.paidAt)}</td><td>{formatRupees(p.amount)}</td><td>{p.status === 'paid' ? formatRupees(p.recruiterEarning) : '—'}</td>
                      <td><Badge tone={PAY_TONE[p.status]}>{p.status}</Badge></td>
                      <td><Button variant="ghost" size="sm" icon={Download} onClick={() => get(p)}>Receipt</Button></td></tr>))}</tbody>
                </table></div>
              )}
            </Card>
          </div>
        )}
      </DataState>
    </>
  );
}
