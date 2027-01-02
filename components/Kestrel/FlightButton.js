import { twMerge } from 'tailwind-merge';

// A button of the HUD, for playing with one finger on the field and another on it. It acts as it's
// pressed, not as it's let go: the moment matters, and a browser doesn't send a click for a second
// finger. The click that follows (detail 1 or more) is ignored; one from a keyboard or a screen
// reader (detail 0) comes alone, and acts. At least 44 px, over the field without hiding it.
export function FlightButton({ onPress, className, children, ...props }) {
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        if (e.button === 0) onPress();
      }}
      onClick={(e) => { if (e.detail === 0) onPress(); }}
      className={twMerge(
        'min-h-11 min-w-11 touch-none rounded-md border border-white/60 bg-black/40 px-3 text-sm font-semibold text-white text-shadow-sm text-shadow-black outline-hidden focus-visible:ring-2 focus-visible:ring-white',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
