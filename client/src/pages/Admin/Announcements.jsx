import { useState } from 'react';
import { Megaphone } from 'lucide-react';
import api, { errorMessage } from '../../services/api';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import Button from '../../components/common/Button';
import Field from '../../components/common/Field';
import FormAlert from '../../components/common/FormAlert';

export default function Announcements() {
  const [f, setF] = useState({ title: '', message: '', audience: 'all' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const send = async (e) => {
    e.preventDefault();
    if (!window.confirm('Send this announcement now? It cannot be recalled.')) return;
    setBusy(true); setErr(''); setOk('');
    try { const { data } = await api.post('/admin/announcements', f); setOk(`Sent to ${data.recipients} user${data.recipients === 1 ? '' : 's'}.`); setF({ title: '', message: '', audience: 'all' }); }
    catch (e2) { setErr(errorMessage(e2)); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHeader title="Announcements" subtitle="Send an in-app notification to many users at once." />
      <Card>
        <form className="stack" onSubmit={send} style={{ maxWidth: 560 }}>
          <FormAlert>{err}</FormAlert><FormAlert type="success">{ok}</FormAlert>
          <Field label="Send to" as="select" value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })}>
            <option value="all">Everyone (candidates and recruiters)</option><option value="candidates">Candidates only</option><option value="recruiters">Recruiters only</option></Field>
          <Field label="Title" maxLength={120} required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <Field label="Message (optional)" as="textarea" rows={3} maxLength={500} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
          <div><Button type="submit" icon={Megaphone} loading={busy}>Send announcement</Button></div>
        </form>
      </Card>
    </>
  );
}
