import SkyRaid from '@/components/SkyRaid';
import { ToolTitle } from '@/components/ToolTitle';
import { Card, CardContent, CardDescription } from '@/components/ui/card';

// Unlisted for now: not in the menu, the home or the pages stored for offline use (shared/tools.js),
// and kept out of search engines. Whoever has the address can play.
export const metadata = { title: 'Sky Raid — devbug', robots: { index: false, follow: false } };

export default function SkyRaidPage() {
  return (
    <div>
      <Card variant="page">
        <ToolTitle href="/sky-raid">Sky Raid</ToolTitle>
        <div className="py-4" />
        <CardDescription>
          A tiny 3D shoot ’em up. Fly with the arrows or WASD, the mouse or your finger; you fire on your own. Shoot down what comes and don’t get hit.
        </CardDescription>
        <CardContent>
          <div className="py-2" />
          <SkyRaid />
        </CardContent>
      </Card>
    </div>
  );
}
