/**
 * When to raise the App Store's own rating sheet after a finished game.
 *
 * Apple requires its system sheet for this: custom "rate us" dialogs, and
 * asking first whether the player is happy, are both rejected in review. The
 * sheet's wording belongs to Apple, iOS shows it at most three times a year,
 * and it never reports whether it appeared or what the player answered. So
 * all the app decides is when to request it.
 */
import type { SupportPromptState } from "./support";

/** Finished games required before the sheet may be requested (again). */
export const GAMES_BEFORE_REVIEW = 5;

/** Quiet period between two requests: three a year, matching Apple's cap. */
export const DAYS_BETWEEN_REVIEWS = 122;

/** Breathing room between the support ask and a review request, either way. */
export const DAYS_BETWEEN_ASKS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface ReviewPromptState {
  /** Games finished on this device since the sheet was last requested. */
  finishedSincePrompt: number;
  /** Epoch ms of the last request, 0 when there has never been one. */
  lastPromptAt: number;
}

/** State of a device that has never finished a game. */
export const NEW_REVIEW_PROMPT_STATE: ReviewPromptState = {
  finishedSincePrompt: 0,
  lastPromptAt: 0,
};

const counter = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : 0;

/** Fill defaults so state written by another app version loads safely. */
export function normalizeReviewPrompt(raw: unknown): ReviewPromptState {
  const source =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    finishedSincePrompt: counter(source.finishedSincePrompt),
    lastPromptAt: counter(source.lastPromptAt),
  };
}

/** Count a game that just ended. */
export function registerGameForReview(
  state: ReviewPromptState
): ReviewPromptState {
  return { ...state, finishedSincePrompt: state.finishedSincePrompt + 1 };
}

/** Restart the quiet period once the sheet has been requested. */
export function markReviewRequested(now: number): ReviewPromptState {
  return { finishedSincePrompt: 0, lastPromptAt: now };
}

/** A device clock moved backwards must not silence an ask forever. */
const daysHavePassed = (since: number, days: number, now: number): boolean =>
  since > now || now - since >= days * DAY_MS;

/** Whether the game that just ended is a good moment for the rating sheet. */
export function shouldRequestReview(
  review: ReviewPromptState,
  support: SupportPromptState,
  now: number
): boolean {
  return (
    review.finishedSincePrompt >= GAMES_BEFORE_REVIEW &&
    daysHavePassed(review.lastPromptAt, DAYS_BETWEEN_REVIEWS, now) &&
    daysHavePassed(support.lastPromptAt, DAYS_BETWEEN_ASKS, now)
  );
}

/** Whether a recent rating request asks the support prompt to wait its turn. */
export function reviewRequestedRecently(
  review: ReviewPromptState,
  now: number
): boolean {
  return !daysHavePassed(review.lastPromptAt, DAYS_BETWEEN_ASKS, now);
}
