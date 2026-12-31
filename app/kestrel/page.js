import Kestrel from '@/components/Kestrel';
import { ToolTitle } from '@/components/ToolTitle';
import { Card, CardContent, CardDescription } from '@/components/ui/card';

// Unlisted: not in the menu, the home or the pages stored for offline use (shared/tools.js), and
// kept out of search engines.
export const metadata = { title: 'Kestrel — devbug', robots: { index: false, follow: false } };

export default function KestrelPage() {
  return (
    <div>
      {/* Wider than a tool's: the game is, too. */}
      <Card variant="page" className="max-w-6xl">
        <ToolTitle href="/kestrel">Kestrel</ToolTitle>
        <div className="py-4" />
        <CardDescription>
          A shoot ’em up seen from above, in the spirit of the nineties. Fly the mission, bring the credits home and spend them in the hangar.
        </CardDescription>
        <CardContent>
          <div className="py-2" />
          <Kestrel />
        </CardContent>
      </Card>
    </div>
  );
}
