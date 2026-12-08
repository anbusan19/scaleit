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
  p(
    'human',
    'doubledecker',
    SMALL,
    'A London double-decker bus is about 2.4 times as tall as an adult human.'
  ),
  p(
    'human',
    'plane747',
    MID,
    'A Boeing 747 is about 11 times as tall as an adult human.'
  ),
  p(
    'human',
    'bigben',
    MID,
    'The Elizabeth Tower is about 53 times as tall as an adult human.'
  ),
  p(
    'human',
    'eiffel',
    LARGE,
    'The Eiffel Tower is about 183 times as tall as an adult human.'
  ),
  p(
    'human',
    'pyramid',
    MID,
    'The Great Pyramid is about 77 times as tall as an adult human.'
  ),
  p(
    'human',
    'opera',
    MID,
    'The Sydney Opera House is about 36 times as tall as an adult human.'
  ),
  p(
    'human',
    'empire',
    LARGE,
    'The Empire State Building is about 212 times as tall as an adult human.'
  ),
  p(
    'human',
    'burj',
    LARGE,
    'The Burj Khalifa is about 460 times as tall as an adult human.'
  ),
  p(
    'human',
    'bottle',
    SMALL,
    'A wine bottle is about 17% as tall as an adult human.'
  ),
  p(
    'human',
    'goal',
    SMALL,
    'A soccer goal is about 1.4 times as tall as an adult human.'
  ),
  p(
    'human',
    'tennisnet',
    SMALL,
    'A tennis net is about 51% as tall as an adult human.'
  ),
  p(
    'door',
    'giraffe',
    SMALL,
    'A giraffe is about 2.7 times as tall as an interior door.'
  ),
  p(
    'door',
    'elephant',
    SMALL,
    'An African elephant is about 1.6 times as tall as an interior door.'
  ),
  p(
    'door',
    'tennisnet',
    SMALL,
    'A tennis net is about 45% as tall as an interior door.'
  ),
  p(
    'door',
    'goal',
    SMALL,
    'A soccer goal is about 1.2 times as tall as an interior door.'
  ),
  p(
    'giraffe',
    'doubledecker',
    SMALL,
    'A London double-decker bus is about 80% as tall as a giraffe.'
  ),
  p(
    'giraffe',
    'plane747',
    SMALL,
    'A Boeing 747 is about 3.5 times as tall as a giraffe.'
  ),
  p(
    'giraffe',
    'liberty',
    MID,
    'The Statue of Liberty is about 17 times as tall as a giraffe.'
  ),
  p(
    'giraffe',
    'pyramid',
    MID,
    'The Great Pyramid is about 25 times as tall as a giraffe.'
  ),
  p(
    'elephant',
    'doubledecker',
    SMALL,
    'A London double-decker bus is about 1.3 times as tall as an African elephant.'
  ),
  p(
    'elephant',
    'plane747',
    SMALL,
    'A Boeing 747 is about 5.9 times as tall as an African elephant.'
  ),
  p(
    'doubledecker',
    'plane747',
    SMALL,
    'A Boeing 747 is about 4.4 times as tall as a London double-decker bus.'
  ),
  p(
    'doubledecker',
    'liberty',
    MID,
    'The Statue of Liberty is about 21 times as tall as a London double-decker bus.'
  ),
  p(
    'plane747',
    'liberty',
    SMALL,
    'The Statue of Liberty is about 4.8 times as tall as a Boeing 747.'
  ),
  p(
    'plane747',
    'bigben',
    SMALL,
    'The Elizabeth Tower is about 4.9 times as tall as a Boeing 747.'
  ),
  p(
    'plane747',
    'opera',
    SMALL,
    'The Sydney Opera House is about 3.4 times as tall as a Boeing 747.'
  ),
  p(
    'plane747',
    'eiffel',
    MID,
    'The Eiffel Tower is about 17 times as tall as a Boeing 747.'
  ),
  p(
    'liberty',
    'pyramid',
    SMALL,
    'The Great Pyramid is about 1.5 times as tall as the Statue of Liberty.'
  ),
  p(
    'liberty',
    'washington',
    SMALL,
    'The Washington Monument is about 1.8 times as tall as the Statue of Liberty.'
  ),
  p(
    'liberty',
    'empire',
    SMALL,
    'The Empire State Building is about 4.1 times as tall as the Statue of Liberty.'
  ),
  p(
    'liberty',
    'burj',
    MID,
    'The Burj Khalifa is about 8.9 times as tall as the Statue of Liberty.'
  ),
  p(
    'bigben',
    'eiffel',
    SMALL,
    'The Eiffel Tower is about 3.4 times as tall as the Elizabeth Tower.'
  ),
  p(
    'bigben',
    'empire',
    SMALL,
    'The Empire State Building is about 4 times as tall as the Elizabeth Tower.'
  ),
  p(
    'bigben',
    'washington',
    SMALL,
    'The Washington Monument is about 1.8 times as tall as the Elizabeth Tower.'
  ),
  p(
    'bigben',
    'opera',
    SMALL,
    'The Sydney Opera House is about 68% as tall as the Elizabeth Tower.'
  ),
  p(
    'bigben',
    'burj',
    MID,
    'The Burj Khalifa is about 8.6 times as tall as the Elizabeth Tower.'
  ),
  p(
    'pyramid',
    'eiffel',
    SMALL,
    'The Eiffel Tower is about 2.4 times as tall as the Great Pyramid.'
  ),
  p(
    'pyramid',
    'washington',
    SMALL,
    'The Washington Monument is about 1.2 times as tall as the Great Pyramid.'
  ),
  p(
    'pyramid',
    'burj',
    SMALL,
    'The Burj Khalifa is about 6 times as tall as the Great Pyramid.'
  ),
  p(
    'pyramid',
    'opera',
    SMALL,
    'The Sydney Opera House is about 47% as tall as the Great Pyramid.'
  ),
  p(
    'pyramid',
    'empire',
    SMALL,
    'The Empire State Building is about 2.8 times as tall as the Great Pyramid.'
  ),
  p(
    'eiffel',
    'burj',
    SMALL,
    'The Burj Khalifa is about 2.5 times as tall as the Eiffel Tower.'
  ),
  p(
    'eiffel',
    'washington',
    SMALL,
    'The Washington Monument is about 51% as tall as the Eiffel Tower.'
  ),
  p(
    'eiffel',
    'opera',
    SMALL,
    'The Sydney Opera House is about 20% as tall as the Eiffel Tower.'
  ),
  p(
    'washington',
    'empire',
    SMALL,
    'The Empire State Building is about 2.3 times as tall as the Washington Monument.'
  ),
  p(
    'washington',
    'burj',
    SMALL,
    'The Burj Khalifa is about 4.9 times as tall as the Washington Monument.'
  ),
  p(
    'washington',
    'opera',
    SMALL,
    'The Sydney Opera House is about 38% as tall as the Washington Monument.'
  ),
  p(
    'opera',
    'empire',
    SMALL,
    'The Empire State Building is about 5.9 times as tall as the Sydney Opera House.'
  ),
  p(
    'opera',
    'burj',
    MID,
    'The Burj Khalifa is about 13 times as tall as the Sydney Opera House.'
  ),
  p(
    'opera',
    'eiffel',
    SMALL,
    'The Eiffel Tower is about 5.1 times as tall as the Sydney Opera House.'
  ),
  p(
    'tennisnet',
    'bottle',
    SMALL,
    'A wine bottle is about 33% as tall as a tennis net.'
  ),
  p(
    'tennisnet',
    'bowlingpin',
    SMALL,
    'A bowling pin is about 42% as tall as a tennis net.'
  ),
  p(
    'bottle',
    'pencil',
    SMALL,
    'A new pencil is about 63% as long as a wine bottle.'
  ),
  p(
    'bottle',
    'bowlingpin',
    SMALL,
    'A bowling pin is about 1.3 times as tall as a wine bottle.'
  ),
  p(
    'can',
    'pencil',
    SMALL,
    'A new pencil is about 1.6 times as long as a soda can.'
  ),
  p(
    'pencil',
    'soccerball',
    SMALL,
    'A soccer ball is about 1.2 times as wide as a new pencil.'
  ),
  p(
    'pencil',
    'basketball',
    SMALL,
    'A basketball is about 1.3 times as wide as a new pencil.'
  ),
  p(
    'bowlingpin',
    'can',
    SMALL,
    'A soda can is about 32% as tall as a bowling pin.'
  ),
  p(
    'bowlingpin',
    'bottle',
    SMALL,
    'A wine bottle is about 79% as tall as a bowling pin.'
  ),
];

export function actualRatio(round: PuzzleRound): number {
  return (
    getObject(round.targetId).dimensionM /
    getObject(round.referenceId).dimensionM
  );
}
