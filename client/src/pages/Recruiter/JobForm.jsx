import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage, fieldErrors } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import Field from '../../components/common/Field';
import Button from '../../components/common/Button';
import FormAlert from '../../components/common/FormAlert';
import { OPTIONAL_STAGES, STAGE_LABEL } from '../../utils/format';

const split = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);

export default function JobForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(editing);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const [errors, setErrors] = useState({});
  const [f, setF] = useState({
    title: '', companyName: user.company?.name || '', description: '', responsibilities: '', requiredSkills: '', preferredSkills: '',
    location: '', workMode: 'onsite', employmentType: 'full-time', minExperience: 0, maxExperience: 0,
    salaryMin: '', salaryMax: '', openings: 1, applicationFee: 0, deadline: '', status: 'open', pipeline: [...OPTIONAL_STAGES],
  });
  const togglePipe = (s) => setF((x) => ({ ...x, pipeline: x.pipeline.includes(s) ? x.pipeline.filter((k) => k !== s) : [...x.pipeline, s] }));
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  useEffect(() => {
    if (!editing) return;
    api.get(`/jobs/${id}`).then(({ data }) => {
      const j = data.job;
      setF({
        title: j.title, companyName: j.companyName, description: j.description, responsibilities: (j.responsibilities || []).join('\n'),
        requiredSkills: j.requiredSkills.join(', '), preferredSkills: j.preferredSkills.join(', '), location: j.location, workMode: j.workMode,
        employmentType: j.employmentType, minExperience: j.minExperience, maxExperience: j.maxExperience, salaryMin: j.salaryMin ?? '', salaryMax: j.salaryMax ?? '',
        openings: j.openings, applicationFee: j.applicationFee, deadline: j.deadline ? j.deadline.slice(0, 10) : '', status: j.status, pipeline: Array.isArray(j.pipeline) ? j.pipeline : [...OPTIONAL_STAGES],
      });
    }).catch((e) => setServerError(errorMessage(e))).finally(() => setLoading(false));
  }, [id, editing]);

  const submit = async (ev) => {
    ev.preventDefault();
    setBusy(true); setErrors({}); setServerError('');
    const payload = {
      ...f, responsibilities: lines(f.responsibilities), requiredSkills: split(f.requiredSkills), preferredSkills: split(f.preferredSkills),
      salaryMin: f.salaryMin === '' ? undefined : Number(f.salaryMin), salaryMax: f.salaryMax === '' ? undefined : Number(f.salaryMax),
      deadline: f.deadline || null,
    };
    try {
      if (editing) await api.put(`/recruiter/jobs/${id}`, payload); else await api.post('/recruiter/jobs', payload);
      navigate('/recruiter/jobs');
    } catch (e) { setErrors(fieldErrors(e)); setServerError(errorMessage(e)); setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="stack">
      <PageHeader title={editing ? 'Edit job' : 'Post a job'} subtitle="Skills you list here drive the resume match score."
        actions={<><Button variant="ghost" onClick={() => navigate('/recruiter/jobs')}>Cancel</Button><Button type="submit" loading={busy}>{editing ? 'Save changes' : 'Publish job'}</Button></>} />
      <FormAlert>{serverError}</FormAlert>
      <DataState loading={loading}>
        <Card title="Role">
          <div className="form-grid">
            <Field label="Job title" value={f.title} onChange={set('title')} error={errors.title} />
            <Field label="Company" value={f.companyName} onChange={set('companyName')} error={errors.companyName} />
            <Field label="Location" value={f.location} onChange={set('location')} error={errors.location} />
            <Field label="Work mode" as="select" value={f.workMode} onChange={set('workMode')}><option value="onsite">On-site</option><option value="hybrid">Hybrid</option><option value="remote">Remote</option></Field>
            <Field label="Employment type" as="select" value={f.employmentType} onChange={set('employmentType')}>
              <option value="full-time">Full-time</option><option value="part-time">Part-time</option><option value="contract">Contract</option><option value="internship">Internship</option>
            </Field>
            <Field label="Openings" type="number" min="1" value={f.openings} onChange={set('openings')} error={errors.openings} />
            <Field className="span-2" as="textarea" rows={6} label="Description" value={f.description} onChange={set('description')} error={errors.description} />
            <Field className="span-2" as="textarea" rows={4} label="Responsibilities" hint="One per line" value={f.responsibilities} onChange={set('responsibilities')} />
          </div>
        </Card>
        <Card title="Requirements">
          <div className="form-grid">
            <Field className="span-2" label="Required skills" hint="Comma separated. Worth 50% of the match score." value={f.requiredSkills} onChange={set('requiredSkills')} />
            <Field className="span-2" label="Preferred skills" hint="Comma separated. Worth 15%." value={f.preferredSkills} onChange={set('preferredSkills')} />
            <Field label="Min experience (years)" type="number" min="0" step="0.5" value={f.minExperience} onChange={set('minExperience')} error={errors.minExperience} />
            <Field label="Max experience (years)" type="number" min="0" step="0.5" value={f.maxExperience} onChange={set('maxExperience')} error={errors.maxExperience} />
          </div>
        </Card>
        <Card title="Hiring process">
          <p className="muted small" style={{ marginBottom: 10 }}>Every candidate starts at Applied and ends as Selected or Not selected. Choose the rounds in between (the order is fixed). The aptitude test is set up from the job's Test page.</p>
          <div className="pipe-opts">
            {OPTIONAL_STAGES.map((s) => <label key={s}><input type="checkbox" checked={f.pipeline.includes(s)} onChange={() => togglePipe(s)} />{STAGE_LABEL[s]}{s === 'technical' || s === 'hr' ? ' (video interview)' : ''}</label>)}
          </div>
        </Card>
        <Card title="Compensation and settings">
          <div className="form-grid">
            <Field label="Salary min (₹ per year)" type="number" min="0" value={f.salaryMin} onChange={set('salaryMin')} />
            <Field label="Salary max (₹ per year)" type="number" min="0" value={f.salaryMax} onChange={set('salaryMax')} error={errors.salaryMax} />
            <Field label="Application fee (₹)" type="number" min="0" max="100000" value={f.applicationFee} onChange={set('applicationFee')} hint="0 means free to apply." error={errors.applicationFee} />
            <Field label="Application deadline" type="date" value={f.deadline} onChange={set('deadline')} />
            <Field label="Status" as="select" value={f.status} onChange={set('status')}><option value="open">Open</option><option value="draft">Draft</option><option value="closed">Closed</option></Field>
          </div>
        </Card>
      </DataState>
    </form>
  );
}
