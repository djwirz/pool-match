import type { MatchEvent, MatchStatus } from '../src/index.ts';

type Lib = typeof import('../src/index.ts');

export type PoolMatchLib = Pick<Lib, 'CONTRACT_VERSION' | 'reduceMatch' | 'applyEvent'>;

export interface DemoView {
  readonly names: readonly [string, string];
  readonly raceTo: number;
  readonly score: readonly [number, number];
  readonly status: MatchStatus;
  readonly winner: string | null;
  readonly reporter: string | null;
  readonly summary: string;
  readonly events: readonly MatchEvent[];
  readonly refusal: { readonly reason: string; readonly text: string } | null;
}

export interface Demo {
  /** `by` is whose phone sends it (0 or 1); `winner` is who won the rack. */
  rackWon(by: 0 | 1, winner: 0 | 1): void;
  undo(by: 0 | 1): void;
  confirm(by: 0 | 1): void;
  view(): DemoView;
}

export function createDemo(
  lib: PoolMatchLib,
  options: { raceTo: number; names: readonly [string, string] },
): Demo;
