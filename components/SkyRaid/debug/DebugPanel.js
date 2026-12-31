'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { BOSS_ORDER } from '../bossDesigns';
import { LEVEL_COUNT } from '../levels';
import { collect, POWER_UPS } from '../powerUps';
import { bank, newProgress } from '../progress';
import { bossNow, nextWaveNow, setHealth, skipLevel, SPEEDS } from './cheats';

const SPEED_OPTIONS = SPEEDS.map((speed) => ({ value: String(speed), label: `${speed}×` }));

const Section = ({ title, children }) => (
  <section className="flex flex-col gap-2">
    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
    {children}
  </section>
);
const Row = ({ children }) => <div className="flex flex-wrap gap-1">{children}</div>;
const Small = (props) => <Button variant="secondary" size="sm" {...props} />;
// Outside the component, so React calls it once, on opening (see SettingsPanel).
const focusFirstControl = (el) => el?.querySelector('button, select, input')?.focus();

// Debug panel (development only), opened from the pause menu, over the left of the paused game:
// settings that stay (cheats, which the hook remembers) and one-off actions on the game, seen on
// Resume. English only: it's a tool for whoever builds the game, not part of it. Like the
// settings it's a dialog: focus moves in, Esc (the game's key) or Back closes it and focus goes
// back to the Debug button. Dark like the game's other panels; real controls with labels.
// changeProgress: useProgress's, for the player's saved progress (credits, levels, upgrades).
export function DebugPanel({ cheats, onChange, game, changeProgress, onClose }) {
  const act = (action) => () => action(game.current);

  return (
    <aside
      ref={focusFirstControl}
      aria-label="Debug"
      lang="en"
      className="dark absolute inset-y-0 left-0 flex w-64 flex-col gap-4 overflow-y-auto bg-black/85 p-3 text-left text-sm text-foreground"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-bold">Debug</h2>
        <Small onClick={onClose}>Back</Small>
      </div>

      <Section title="Cheats">
        <Switch label="Invulnerable" checked={cheats.invulnerable} onChange={(invulnerable) => onChange({ invulnerable })} />
        <Select label="Game speed" value={String(cheats.speed)} onChange={(speed) => onChange({ speed: Number(speed) })} options={SPEED_OPTIONS} />
      </Section>

      <Section title="Enemies">
        <Switch label="Waves" checked={cheats.waves} onChange={(waves) => onChange({ waves })} />
        <Row>
          <Small onClick={act(nextWaveNow)}>Next wave now</Small>
        </Row>
      </Section>

      <Section title="Level">
        <Row>
          <Small onClick={act(bossNow)}>Boss now</Small>
          <Small onClick={act(skipLevel)}>Next level</Small>
        </Row>
      </Section>

      <Section title="Bosses (any level, now)">
        <Row>
          {BOSS_ORDER.map((kind) => (
            <Small key={kind} onClick={act((g) => bossNow(g, kind))}>{kind}</Small>
          ))}
        </Row>
      </Section>

      <Section title="Plane">
        <Row>
          {Object.keys(POWER_UPS).map((kind) => (
            <Small key={kind} onClick={act((g) => collect(g, kind))}>{kind}</Small>
          ))}
        </Row>
        <Row>
          {[10, 50, 100].map((health) => (
            <Small key={health} onClick={act((g) => setHealth(g, health))}>Health {health}</Small>
          ))}
        </Row>
      </Section>

      <Section title="Progress (saved)">
        <Row>
          <Small onClick={() => changeProgress((p) => bank(p, 1000))}>+1000 credits</Small>
          <Small onClick={() => changeProgress((p) => bank(p, 0, LEVEL_COUNT))}>All levels</Small>
          <Small onClick={() => changeProgress(newProgress)}>Start over</Small>
        </Row>
      </Section>

      <Section title="Seed (next game)">
        <label className="flex flex-col gap-1">
          <span className="text-muted-foreground">Fixed seed (empty: a new one each game)</span>
          <Input
            type="number"
            min={0}
            step={1}
            value={cheats.seed ?? ''}
            onChange={(e) => {
              const seed = Number.parseInt(e.target.value, 10);
              onChange({ seed: Number.isSafeInteger(seed) && seed >= 0 ? seed : null });
            }}
          />
        </label>
        <Small onClick={() => onChange({ seed: game.current.seed })}>Use this game’s seed</Small>
      </Section>

      <Section title="View">
        <Switch label="Hitboxes" checked={cheats.hitboxes} onChange={(hitboxes) => onChange({ hitboxes })} />
        <Switch label="Stats" checked={cheats.stats} onChange={(stats) => onChange({ stats })} />
      </Section>
    </aside>
  );
}
