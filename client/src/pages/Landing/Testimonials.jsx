import './Testimonials.css';

// DEMO CONTENT: placeholder quotes from fictional people, labelled as such on the page.
const items = [
  { quote: 'The score breakdown made it obvious why one applicant ranked above another. Shortlisting took minutes.', name: 'Priya Raman', role: 'Talent Lead, fictional company' },
  { quote: 'I always knew which round I was in and what came next. No more chasing for updates.', name: 'Rohan Iyer', role: 'Candidate, fictional example' },
  { quote: 'Aptitude tests, interviews and feedback in one place. Our process finally feels consistent.', name: 'Meera Joshi', role: 'HR Manager, fictional company' },
];

export default function Testimonials() {
  return (
    <section className="testi">
      <div className="container">
        <header className="testi__head">
          <h2>What teams say</h2>
          <span>Demo content: sample quotes from fictional people</span>
        </header>
        <div className="testi__grid">
          {items.map((t) => (
            <figure key={t.name}>
              <blockquote>“{t.quote}”</blockquote>
              <figcaption><b>{t.name}</b><span>{t.role}</span></figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
