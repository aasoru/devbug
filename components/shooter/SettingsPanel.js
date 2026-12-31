import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { LANGUAGES } from './language';

const LANGUAGE_OPTIONS = Object.entries(LANGUAGES).map(([value, label]) => ({ value, label }));
// Outside the component, so React calls it once, on opening (an inline one would run on every
// render and pull focus back from the switches).
const focusFirstControl = (el) => el?.querySelector('select')?.focus();

// A game's settings: language, auto fire, sound and full screen (none of them in the play area,
// which is kept for the game). Focus moves into it when it opens (and the game's Esc closes it,
// like a dialog). The panel over the game is always dark, whatever the
// site's theme, so its controls take the dark theme's colours (`dark` re-scopes the tokens):
// with the light ones, a switch's track would vanish against it.
// fullscreen: whether the game fills the screen now; onFullscreen toggles it (not a stored setting:
// the browser only allows it in answer to a click).
export function SettingsPanel({ t, settings, onChange, fullscreen, onFullscreen, onClose }) {
  return (
    <>
      <h2 className="text-2xl font-bold">{t('settings')}</h2>
      <div ref={focusFirstControl} className="dark flex w-56 flex-col gap-3 text-left text-foreground">
        <Select label={t('language')} value={settings.language} onChange={(language) => onChange({ language })} options={LANGUAGE_OPTIONS} />
        <Switch label={t('autoFire')} checked={settings.autoFire} onChange={(autoFire) => onChange({ autoFire })} />
        <Switch label={t('sound')} checked={settings.sound} onChange={(sound) => onChange({ sound })} />
        <Switch label={t('fullScreen')} checked={fullscreen} onChange={onFullscreen} />
        <p className="text-xs text-muted-foreground">{t('shortcuts')}</p>
      </div>
      <Button variant="secondary" className="w-48" onClick={onClose}>{t('back')}</Button>
    </>
  );
}
