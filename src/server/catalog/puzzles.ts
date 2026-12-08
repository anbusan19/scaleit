import { getObject } from './objects.ts';

export interface PuzzleRound {
  id: string;
  referenceId: string;
  targetId: string;
  minRatio: number;
  maxRatio: number;
  fact: string;
}

const SMALL: [number, number] = [0.1, 10];
const LARGE: [number, number] = [1, 1000];
const MID: [number, number] = [0.5, 100];

function p(
  referenceId: string,
  targetId: string,
  range: [number, number],
  fact: string
): PuzzleRound {
  return {
    id: `${referenceId}-${targetId}`,
    referenceId,
    targetId,
    minRatio: range[0],
    maxRatio: range[1],
    fact,
  };
}

export const PUZZLES: readonly PuzzleRound[] = [
  p(
    'human',
    'giraffe',
    SMALL,
    'A giraffe is roughly three times the height of an adult human.'
  ),
  p(
    'human',
    'elephant',
    SMALL,
    'A big male African elephant stands taller at the shoulder than most doorways.'
  ),
  p(
    'door',
    'doubledecker',
    SMALL,
    'A London double-decker bus is more than twice as tall as a standard door.'
  ),
  p(
    'human',
    'liberty',
    LARGE,
    'From the ground to the torch, Lady Liberty is about 50 people tall.'
  ),
  p(
    'liberty',
    'eiffel',
    SMALL,
    'The Eiffel Tower is more than three times as tall as the Statue of Liberty.'
  ),
  p(
    'eiffel',
    'empire',
    SMALL,
    'The Empire State Building roof is slightly taller than the Eiffel Tower.'
  ),
  p(
    'empire',
    'burj',
    SMALL,
    'The Burj Khalifa is more than twice the height of the Empire State Building roof.'
  ),
  p(
    'bigben',
    'pyramid',
    SMALL,
    'The Great Pyramid is only about 40% taller than the Elizabeth Tower.'
  ),
  p('plane747', 'whale', SMALL, 'A blue whale is longer than a 747 is tall.'),
  p('human', 'whale', MID, 'A blue whale is about 14 humans long.'),
  p(
    'goal',
    'tennisnet',
    SMALL,
    'A tennis net is lower than the crossbar of a soccer goal by more than half.'
  ),
  p(
    'bottle',
    'can',
    SMALL,
    'A soda can is about 40% the height of a wine bottle.'
  ),
  p(
    'basketball',
    'soccerball',
    SMALL,
    'A soccer ball is slightly smaller than a basketball.'
  ),
  p(
    'bowlingpin',
    'pencil',
    SMALL,
    'A new pencil is half the height of a bowling pin.'
  ),
  p(
    'human',
    'washington',
    LARGE,
    'The Washington Monument is about 94 people tall.'
  ),
  p(
    'opera',
    'liberty',
    SMALL,
    'The Statue of Liberty stands a bit taller than the Sydney Opera House.'
  ),
  p(
    'elephant',
    'giraffe',
    SMALL,
    'A giraffe is about two thirds taller than an African elephant.'
  ),
  p(
    'human',
    'door',
    SMALL,
    'Standard doors are built a little taller than most people.'
  ),
];

export function actualRatio(round: PuzzleRound): number {
  return (
    getObject(round.targetId).dimensionM /
    getObject(round.referenceId).dimensionM
  );
}
