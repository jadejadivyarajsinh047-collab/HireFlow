import { useRef, useState } from 'react';
import { FileText, Upload, Download, Trash2, Star } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import api, { errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import Badge from '../../components/dashboard/Badge';
import Button from '../../components/common/Button';
import FormAlert from '../../components/common/FormAlert';
import { formatDate } from '../../utils/format';

export default function Resumes() {
  const { user, setUser, refreshUser } = useAuth();
  const { data, loading, error, reload } = useFetch('/resumes');
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: 'error', text: '' });

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setMsg({ type: 'error', text: 'File is larger than 5 MB.' });
    const form = new FormData();
    form.append('resume', file);
    setBusy(true); setMsg({ type: 'error', text: '' });
    try {
      const { data: res } = await api.post('/resumes', form);
      setUser(res.user);
      setMsg({ type: 'success', text: `Uploaded. We found ${res.resume.parsed.skills.length} skills.` });
      reload();
    } catch (err) { setMsg({ type: 'error', text: errorMessage(err) }); } finally { setBusy(false); }
  };

  const makePrimary = async (id) => { await api.patch(`/resumes/${id}/primary`); await refreshUser(); reload(); };
  const remove = async (id) => {
    if (!window.confirm('Delete this resume?')) return;
    try { await api.delete(`/resumes/${id}`); await refreshUser(); reload(); } catch (err) { setMsg({ type: 'error', text: errorMessage(err) }); }
  };
  const download = async (r) => {
    const { data: blob } = await api.get(`/resumes/${r._id}/download`, { responseType: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = r.originalName || 'resume'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader title="Resumes" subtitle="Upload a PDF or DOCX. We read it to match you with jobs."
        actions={<>
          <input ref={input} type="file" hidden accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={upload} />
          <Button icon={Upload} loading={busy} onClick={() => input.current?.click()}>Upload resume</Button>
        </>} />
      <FormAlert type={msg.type}>{msg.text}</FormAlert>
      <DataState loading={loading} error={error}>
        {data && (data.resumes.length === 0
          ? <Card><EmptyState icon={FileText} title="No resume yet" text="PDF or DOCX, up to 5 MB. Scanned images can't be read." /></Card>
          : (
            <div className="stack" style={{ marginTop: 12 }}>
              {data.resumes.map((r) => {
                const isPrimary = String(user.primaryResume) === String(r._id);
                return (
                  <Card key={r._id}>
                    <div className="row row--between" style={{ alignItems: 'flex-start' }}>
                      <div>
                        <p className="strong row" style={{ gap: 8 }}><FileText size={16} />{r.originalName}{isPrimary && <Badge tone="success">Primary</Badge>}</p>
                        <p className="muted small">Uploaded {formatDate(r.createdAt)} · {(r.size / 1024).toFixed(0)} KB · about {r.parsed?.experienceYears || 0} yrs experience detected</p>
                      </div>
                      <div className="row" style={{ gap: 6 }}>
                        {!isPrimary && <Button variant="outline" size="sm" icon={Star} onClick={() => makePrimary(r._id)}>Make primary</Button>}
                        <Button variant="outline" size="sm" icon={Download} onClick={() => download(r)}>Download</Button>
                        <Button variant="ghost" size="sm" icon={Trash2} onClick={() => remove(r._id)} aria-label="Delete resume" />
                      </div>
                    </div>
                    {r.parsed?.skills?.length > 0 && <div className="chips" style={{ marginTop: 12 }}>{r.parsed.skills.map((s) => <span key={s} className="chip">{s}</span>)}</div>}
                  </Card>
                );
              })}
            </div>
          ))}
      </DataState>
    </>
  );
}
