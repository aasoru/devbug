// What every menu over a game is made of.

import { twMerge } from 'tailwind-merge';

// The layer a menu (or a panel) sits on, over the whole frame.
export const MenuLayer = ({ children }) => (
  <div className="absolute inset-0 flex overflow-y-auto bg-black/60 p-6 text-center text-white">
    {/* Centred by its margins, not by the box: when it's too tall it scrolls from its top
        (a centred box would leave its top out of reach). */}
    <div className="m-auto flex max-w-full flex-col items-center gap-4">{children}</div>
  </div>
);

export const Title = ({ children }) => <h2 className="text-2xl font-bold">{children}</h2>;
// Its buttons, one under another, or as `className` lays them out.
export const Actions = ({ className, children }) => <div className={twMerge('flex w-48 flex-col gap-2', className)}>{children}</div>;
