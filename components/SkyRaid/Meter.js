import { twMerge } from 'tailwind-merge';

// A bar for a quantity within a range (health, the shield, the boss's life): a meter for screen
// readers, read as `text`. The fill (`fill`: a light background class, for 3:1 against the track)
// slides briefly to each new width, and just steps with reduced motion. `className` sizes the track.
export function Meter({ label, value, max, text, fill, className }) {
  return (
    <span
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={text}
      className={twMerge('block h-2 overflow-hidden rounded-full bg-white/25', className)}
    >
      <span
        className={twMerge('block h-full rounded-full transition-[width] duration-150 motion-reduce:transition-none', fill)}
        style={{ width: `${(Math.max(0, value) / max) * 100}%` }}
      />
    </span>
  );
}
