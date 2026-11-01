/**
 * VEYRO SaaS Motion Tokens
 * Strict 60fps GPU acceleration using exponential deceleration curves (ease-out-expo).
 * Zero bouncy/elastic overshoots (Rule 13 compliant).
 */
export const EASE_EXPO = [0.16, 1, 0.3, 1] as const;
export const EASE = EASE_EXPO;
export const DUR_DRAWER = 0.28;
export const DUR_ENTRY = 0.32;
export const DUR_FAST = 0.18;
export const STAGGER = 0.05;
export const DIST = 10;
