import { AuthSession } from '@vouchflow/core-domain';
import { Navbar } from '../components/Navbar';
import { HeroAndSimulator } from '../components/HeroAndSimulator';
import { CapabilitiesAndPipeline } from '../components/CapabilitiesAndPipeline';
import { ChannelsSection } from '../components/ChannelsSection';
import { PricingAndEstimatorSection } from '../components/PricingAndEstimatorSection';
import { OpsStackAndFooter } from '../components/OpsStackAndFooter';

export interface LandingPageProps {
  session?: AuthSession | null;
}

export function LandingPage({ session = null }: LandingPageProps) {
  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar session={session} />
      <main className="flex-1">
        <HeroAndSimulator session={session} />
        <CapabilitiesAndPipeline />
        <ChannelsSection />
        <PricingAndEstimatorSection />
        <OpsStackAndFooter session={session} />
      </main>
    </div>
  );
}
