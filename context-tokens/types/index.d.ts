export type ContextFigures = { tokens: number; window: number; percent: number }

/** Okno limitu (5-godzinne albo tygodniowe) z odczytu ostatniej odpowiedzi API. */
export type LimitFigures = { percent: number; resetsAt: number | null }

export type UsageFigures = {
  context: ContextFigures
  fiveHour: LimitFigures | null
  weekly: LimitFigures | null
  /** Bieżący czas zaokrąglony do minuty (ms), żeby odliczanie odświeżało się co minutę. */
  nowMinute: number
}

declare module 'claude-code' {
  interface PluginState {
    'context-tokens': { figures: UsageFigures | null }
  }
}
