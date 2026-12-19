import LandingNavbar from './LandingNavbar';
import Hero from './Hero';
import PlatformStats from './PlatformStats';
import HowItWorks from './HowItWorks';
import Features from './Features';
import AIMatching from './AIMatching';
import HiringWorkflow from './HiringWorkflow';
import Testimonials from './Testimonials';
import CallToAction from './CallToAction';
import Footer from '../../components/layout/Footer';
import './Landing.css';

export default function Landing() {
  return (
    <div className="landing">
      <LandingNavbar />
      <main>
        <Hero />
        <PlatformStats />
        <HowItWorks />
        <Features />
        <AIMatching />
        <HiringWorkflow />
        <Testimonials />
        <CallToAction />
      </main>
      <Footer />
    </div>
  );
}
