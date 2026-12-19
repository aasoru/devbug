'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { BOSS_ORDER } from '../bossDesigns';
import { ENEMY_TYPES } from '../enemies';
import { collect, POWER_UPS } from '../powerUps';
import { bossNow, setHealth, skipLevel, SPAWN_RATES, SPEEDS } from './cheats';

const TYPES = Object.keys(ENEMY_TYPES);
const SPEED_OPTIONS = SPEEDS.map((speed) => ({ value: String(speed), label: `${speed}×` }));
const SPAWN_OPTIONS = SPAWN_RATES.map((rate) => ({ value: String(rate), label: rate === 0 ? 'None' : `${rate}×` }));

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
export function DebugPanel({ cheats, onChange, game, onClose }) {
  const act = (action) => () => action(game.current);
  const toggleType = (type) =>
    onChange({ types: cheats.types.includes(type) ? cheats.types.filter((t) => t !== type) : [...cheats.types, type] });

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
        <Select label="How often" value={String(cheats.spawnRate)} onChange={(rate) => onChange({ spawnRate: Number(rate) })} options={SPAWN_OPTIONS} />
        <p className="text-xs text-muted-foreground">Only these kinds (none ticked: the level’s own)</p>
        <div className="grid grid-cols-2 gap-2">
          {TYPES.map((type) => (
            <label key={type} className="flex items-center gap-2">
              <Checkbox checked={cheats.types.includes(type)} onClick={() => toggleType(type)} aria-label={type} />
              {type}
            </label>
          ))}
        </div>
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
