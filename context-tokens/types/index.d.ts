export type ContextFigures = { tokens: number; window: number; percent: number }

declare module 'claude-code' {
  interface PluginState {
    'context-tokens': { figures: ContextFigures | null }
  }
}
