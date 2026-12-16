// Closing narration unique to each ending, followed by the ending marker node.
import { N, seq, ending } from './helpers.js';

export const endingNodes = {
  // Ending 4 (loser): phone, then nap
  ...seq('e4_end', [
    N('You decided to nap, and as quickly as that, you skipped your first day of school.', { sfxStop: 'alarm_clock' }),
    N('After that, you didn’t go to school anymore and never looked for a prom date as you had intended for your future.'),
  ], 'end_4'),

  // Ending 2 (education): stayed out of it, kept going
  ...seq('e2_keep', [
    N('You didnt stop at all as she begin to pick up what she broke.'),
  ], 'pietersz_001'),
  ...seq('e2_end', [
    N('You transferred here to get the chance to get a better scholarship by doing the prom king competition. Seems now you don’t care and believe you could achieve as much on your own.'),
  ], 'end_2'),

  // Ending 5 (Mercedes): stayed out of it, helped Mercedes
  ...seq('e5_end', [
    N('Mercedes left for class, and you did the same, thinking you had found a good friend.'),
    N('Oddly enough, you didn’t add up dating Mercedes just being friends, but that\'s not always bad.'),
  ], 'end_5'),

  // Ending 6 (Quianna): told the bully off, kept going
  ...seq('e6_end', [
    N('Anna, give you a smile as she rushes out!'),
    N('You don’t think you’ll end up dating Quianna, but at least you have a tutor.'),
  ], 'end_6'),

  ...ending('end_1', 1, 'Bad Ending'),
  ...ending('end_2', 2, 'Education Ending'),
  ...ending('end_3', 3, 'Best Friends Ending'),
  ...ending('end_4', 4, 'Loser Ending'),
  ...ending('end_5', 5, 'Mercedes Ending'),
  ...ending('end_6', 6, 'Quianna Ending'),
};

export const ENDING_TITLES = {
  1: 'Bad Ending',
  2: 'Education Ending',
  3: 'Best Friends Ending',
  4: 'Loser Ending',
  5: 'Mercedes Ending',
  6: 'Quianna Ending',
};
