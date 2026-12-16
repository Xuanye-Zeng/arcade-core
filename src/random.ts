// Any function that returns a number in [0, 1), like Math.random. Every
// function that needs luck takes one, so a test can pass a fixed one.
export type Random = () => number;

// A whole number from 0 to length - 1. The min guards against a random
// function that returns exactly 1.
export function pick(length: number, random: Random): number {
  return Math.min(length - 1, Math.floor(random() * length));
}
