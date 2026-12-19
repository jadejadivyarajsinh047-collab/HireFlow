import Button from '../../components/common/Button';
import './CallToAction.css';

export default function CallToAction() {
  return (
    <section className="cta">
      <div className="container">
        <div className="cta__box">
          <h2>Ready to make your next hire?</h2>
          <p>Create a free account and post your first job, or apply to open roles today.</p>
          <div className="cta__buttons">
            <Button to="/register?role=recruiter" variant="accent" size="lg">Start Hiring</Button>
            <Button to="/register?role=candidate" variant="outline" size="lg">Find a Job</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
