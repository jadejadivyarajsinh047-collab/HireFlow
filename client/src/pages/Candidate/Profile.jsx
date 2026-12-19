import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api, { errorMessage, fieldErrors } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import Field from '../../components/common/Field';
import Button from '../../components/common/Button';
import FormAlert from '../../components/common/FormAlert';

const dateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

// Used for both candidates (personal profile) and recruiters (company profile).
export default function Profile() {
  const { user, setUser } = useAuth();
  const isRecruiter = user.role === 'recruiter';
  const [form, setForm] = useState({
    name: user.name || '', phone: user.phone || '', headline: user.headline || '', location: user.location || '', bio: user.bio || '',
    skills: (user.skills || []).join(', '), totalExperienceYears: user.totalExperienceYears || 0,
    education: (user.education || []).map((e) => ({ institution: e.institution, degree: e.degree, field: e.field || '', endYear: e.endYear || '' })),
    experience: (user.experience || []).map((e) => ({ company: e.company, title: e.title, startDate: dateInput(e.startDate), endDate: dateInput(e.endDate), description: e.description || '' })),
    company: { name: user.company?.name || '', website: user.company?.website || '', size: user.company?.size || '', about: user.company?.about || '' },
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [errors, setErrors] = useState({});

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setCompany = (k) => (e) => setForm((f) => ({ ...f, company: { ...f.company, [k]: e.target.value } }));
  const setRow = (list, i, k) => (e) => setForm((f) => ({ ...f, [list]: f[list].map((r, j) => (j === i ? { ...r, [k]: e.target.value } : r)) }));
  const addRow = (list, blank) => setForm((f) => ({ ...f, [list]: [...f[list], blank] }));
  const delRow = (list, i) => setForm((f) => ({ ...f, [list]: f[list].filter((_, j) => j !== i) }));

  const submit = async (ev) => {
    ev.preventDefault();
    setBusy(true); setErrors({}); setMsg({ type: 'success', text: '' });
    const payload = isRecruiter
      ? { name: form.name, phone: form.phone, company: form.company }
      : {
        name: form.name, phone: form.phone, headline: form.headline, location: form.location, bio: form.bio,
        skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
        totalExperienceYears: Number(form.totalExperienceYears) || 0,
        education: form.education.filter((e) => e.institution && e.degree).map((e) => ({ ...e, endYear: e.endYear ? Number(e.endYear) : undefined })),
        experience: form.experience.filter((e) => e.company && e.title).map((e) => ({
          company: e.company, title: e.title, description: e.description || undefined,
          startDate: e.startDate || undefined, endDate: e.endDate || null, current: !e.endDate,
        })),
      };
    try {
      const { data } = await api.put('/profile', payload);
      setUser(data.user);
      setMsg({ type: 'success', text: `Profile saved. It is ${data.completeness}% complete.` });
    } catch (err) { setErrors(fieldErrors(err)); setMsg({ type: 'error', text: errorMessage(err) }); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="stack">
      <PageHeader title={isRecruiter ? 'Company profile' : 'Profile'} subtitle={isRecruiter ? 'Shown to candidates on your job posts.' : 'A complete profile improves your match scores.'}
        actions={<Button type="submit" loading={busy}>Save changes</Button>} />
      <FormAlert type={msg.type}>{msg.text}</FormAlert>

      <Card title="Basics">
        <div className="form-grid">
          <Field label="Full name" value={form.name} onChange={set('name')} error={errors.name} />
          <Field label="Email" value={user.email} disabled readOnly />
          <Field label="Phone" value={form.phone} onChange={set('phone')} error={errors.phone} />
          {!isRecruiter && <Field label="Location" value={form.location} onChange={set('location')} />}
          {!isRecruiter && <Field className="span-2" label="Headline" placeholder="e.g. Full stack developer, 3 years" value={form.headline} onChange={set('headline')} error={errors.headline} />}
          {!isRecruiter && <Field className="span-2" as="textarea" rows={4} label="About you" value={form.bio} onChange={set('bio')} error={errors.bio} hint="Used for profile completeness." />}
        </div>
      </Card>

      {isRecruiter ? (
        <Card title="Company">
          <div className="form-grid">
            <Field label="Company name" value={form.company.name} onChange={setCompany('name')} />
            <Field label="Website" value={form.company.website} onChange={setCompany('website')} />
            <Field label="Company size" value={form.company.size} onChange={setCompany('size')} placeholder="e.g. 50-200" />
            <Field className="span-2" as="textarea" rows={4} label="About the company" value={form.company.about} onChange={setCompany('about')} />
          </div>
        </Card>
      ) : (
        <>
          <Card title="Skills and experience">
            <div className="form-grid">
              <Field className="span-2" label="Skills" value={form.skills} onChange={set('skills')} hint="Separate with commas, e.g. JavaScript, React, Node.js" />
              <Field label="Total experience (years)" type="number" min="0" max="50" step="0.5" value={form.totalExperienceYears} onChange={set('totalExperienceYears')} />
            </div>
          </Card>
          <Card title="Education" action={<Button size="sm" variant="outline" icon={Plus} onClick={() => addRow('education', { institution: '', degree: '', field: '', endYear: '' })}>Add</Button>}>
            <div className="stack">
              {form.education.length === 0 && <p className="muted">No education added.</p>}
              {form.education.map((e, i) => (
                <div key={i} className="form-grid row-edit">
                  <Field label="Institution" value={e.institution} onChange={setRow('education', i, 'institution')} />
                  <Field label="Degree" placeholder="e.g. B.Tech" value={e.degree} onChange={setRow('education', i, 'degree')} />
                  <Field label="Field of study" value={e.field} onChange={setRow('education', i, 'field')} />
                  <Field label="Graduation year" type="number" value={e.endYear} onChange={setRow('education', i, 'endYear')} />
                  <Button variant="ghost" size="sm" icon={Trash2} onClick={() => delRow('education', i)}>Remove</Button>
                </div>
              ))}
            </div>
          </Card>
          <Card title="Work experience" action={<Button size="sm" variant="outline" icon={Plus} onClick={() => addRow('experience', { company: '', title: '', startDate: '', endDate: '', description: '' })}>Add</Button>}>
            <div className="stack">
              {form.experience.length === 0 && <p className="muted">No experience added.</p>}
              {form.experience.map((e, i) => (
                <div key={i} className="form-grid row-edit">
                  <Field label="Company" value={e.company} onChange={setRow('experience', i, 'company')} />
                  <Field label="Job title" value={e.title} onChange={setRow('experience', i, 'title')} />
                  <Field label="Start date" type="date" value={e.startDate} onChange={setRow('experience', i, 'startDate')} />
                  <Field label="End date" type="date" value={e.endDate} onChange={setRow('experience', i, 'endDate')} hint="Leave empty if you work here now." />
                  <Field className="span-2" as="textarea" rows={2} label="What you did" value={e.description} onChange={setRow('experience', i, 'description')} />
                  <Button variant="ghost" size="sm" icon={Trash2} onClick={() => delRow('experience', i)}>Remove</Button>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </form>
  );
}
