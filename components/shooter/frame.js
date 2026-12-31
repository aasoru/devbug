import { twMerge } from 'tailwind-merge';

// On the page the frame is as big as fits below the page's title (about 15rem down) without
// scrolling, so the plane at the bottom is always in sight: bigger on a tall screen, smaller on a
// short one, never less than 20rem (a phone held sideways) nor wider than the page. No standard
// class sizes by the screen's height like that, hence the arbitrary width.
const FRAME = {
  page: 'relative mx-auto touch-none select-none overflow-hidden rounded-md border bg-slate-950 outline-hidden ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
  fullscreen: 'rounded-none border-0', // the browser already stretches it over the screen
  overlay: 'fixed inset-0 z-50 h-dvh w-full aspect-auto rounded-none border-0', // no Fullscreen API (iPhone)
};
// The frame's shape on the page: as its game's field is, taller than wide or wider than tall.
const SHAPES = {
  tall: 'aspect-5/7 w-[min(100%,max(20rem,calc((100dvh_-_15rem)*5/7)))]',
  // Not so wide on a phone held upright: its menus need the height.
  wide: 'aspect-4/3 sm:aspect-video w-[min(100%,max(20rem,calc((100dvh_-_15rem)*16/9)))]',
};

// The classes of a game's frame of `shape` (SHAPES), on the page or in full screen (`screen`: useFullscreen's).
export const frameClasses = (shape, screen) => twMerge(FRAME.page, SHAPES[shape], screen.fullscreen && FRAME.fullscreen, screen.overlay && FRAME.overlay);
