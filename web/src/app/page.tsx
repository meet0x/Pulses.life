import { VitalShell } from '@/components/v3/VitalShell';
import { ManifestoBand } from '@/components/v3/ManifestoBand';
import { WhatsAppStage } from '@/components/v3/WhatsAppStage';
import { CityAndSystem } from '@/components/v3/CityAndSystem';
import { TrustAndTeam } from '@/components/v3/TrustAndTeam';
import { ClosingStage } from '@/components/v3/ClosingStage';

export const dynamic = 'force-static';

export default function HomePage() {
  return (
    <VitalShell
      manifesto={<ManifestoBand />}
      whatsapp={<WhatsAppStage />}
      cityAndSystem={<CityAndSystem />}
      trustAndTeam={<TrustAndTeam />}
      closingStage={<ClosingStage />}
    />
  );
}
