/**
 * UI-specific constants for visual styling and display.
 * Separated from business logic constants in constants.ts.
 */

/** Configuration for guess direction buttons and badges */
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
