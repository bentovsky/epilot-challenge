export const RESOLUTION_DELAY_MS = 60_000;

/** localStorage key for storing guess start time */
export const GUESS_START_KEY = 'btc-guess-start';

export const DIRECTION_CONFIG = {
  up: {
    color: 'bg-win hover:bg-win/80 active:bg-win/60',
    badgeColor: 'bg-win/20 text-win',
    icon: '\u2191',
    label: 'UP',
  },
  down: {
    color: 'bg-lose hover:bg-lose/80 active:bg-lose/60',
    badgeColor: 'bg-lose/20 text-lose',
    icon: '\u2193',
    label: 'DOWN',
  },
} as const;
