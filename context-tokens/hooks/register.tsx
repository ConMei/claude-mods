import { atom, read, update } from 'claude-code'
import type { Hook, Register } from 'claude-code'

import type { LimitFigures, UsageFigures } from '../types'

type Dollar = Parameters<Hook<'turn.complete'>>[0]
type Text = ReturnType<Dollar['ui']['resolve']>['Text']

const figures = atom({ plugin: 'context-tokens', key: 'figures' } as const, null)

const fmt = (n: number) => n.toLocaleString('pl-PL').replace(/ /g, ' ')

const BLUE = '#4C9AFF'
const GREEN = '#3FB950'
const YELLOW = '#E3B341'
const RED = '#F85149'

/** Kolor paska to kolor jego miejsca; od 90% przechodzi w czerwony. */
const colorFor = (percent: number, base: string) => (percent >= 90 ? RED : base)

/** Szerokość paska zależna od szerokości terminala; 0 = bez paska. */
const barWidth = (columns: number) => (columns >= 150 ? 10 : columns >= 115 ? 6 : 0)

function bar(Text: Text, percent: number, width: number, color: string) {
  const filled = Math.min(width, Math.max(0, Math.round((percent / 100) * width)))
  return (
    <Text>
      <Text color={color}>{'█'.repeat(filled)}</Text>
      <Text dimColor>{'░'.repeat(width - filled)}</Text>
      <Text> </Text>
    </Text>
  )
}

const toLimit = (
  limits: { kind: string; percentUsed: number; resetsAt?: string }[],
  kind: string,
): LimitFigures | null => {
  const l = limits.find(x => x.kind === kind)
  if (!l) return null
  const t = l.resetsAt ? Date.parse(l.resetsAt) : NaN
  return { percent: l.percentUsed, resetsAt: Number.isNaN(t) ? null : t }
}

const sameLimit = (a: LimitFigures | null, b: LimitFigures | null) =>
  a === b || (!!a && !!b && a.percent === b.percent && a.resetsAt === b.resetsAt)

async function refresh($: Dollar) {
  const { context, rateLimits } = await $.session.usage()
  const next: UsageFigures = {
    context: {
      tokens: context.tokens ?? 0,
      window: context.window,
      percent: context.percent ?? 0,
    },
    fiveHour: toLimit(rateLimits, 'five_hour'),
    weekly: toLimit(rateLimits, 'seven_day'),
    nowMinute: Math.floor((await $.clock.now()) / 60000) * 60000,
  }
  await update($, figures, prev =>
    prev &&
    prev.context.tokens === next.context.tokens &&
    prev.context.window === next.context.window &&
    prev.context.percent === next.context.percent &&
    prev.nowMinute === next.nowMinute &&
    sameLimit(prev.fiveHour, next.fiveHour) &&
    sameLimit(prev.weekly, next.weekly)
      ? prev
      : next,
  )
}

/** „za 2 g 14 min”, „za 3 d 4 g”, „za 12 min”. */
function remaining(ms: number): string {
  const mins = Math.max(0, Math.round(ms / 60000))
  const d = Math.floor(mins / 1440)
  const g = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  if (d > 0) return `za ${d} d ${g} g`
  if (g > 0) return `za ${g} g ${m} min`
  return `za ${m} min`
}

/** „15:30” dla dzisiaj, „pt 09:00” dla późniejszego dnia. */
function clockAt(at: number, now: number, withDay: boolean): string {
  const d = new Date(at)
  const time = d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })
  const sameDay = new Date(now).toDateString() === d.toDateString()
  if (!withDay || sameDay) return time
  return `${d.toLocaleDateString('pl-PL', { weekday: 'short' })} ${time}`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await refresh($)
    $.clock.every(2000, () => {
      void refresh($)
    })
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    await refresh($)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) {
      return next(e)
    }

    const f = await read($, figures)
    const { Box, Text } = $.ui.resolve(e)

    const divider = <Text dimColor>{'─'.repeat(Math.max(1, e.props.bodyColumns))}</Text>

    if (f === null) {
      return (
        <Box flexDirection="column">
          {divider}
          <Text dimColor>Kontekst: —</Text>
        </Box>
      )
    }

    const width = barWidth(e.props.bodyColumns)

    const limit = (
      label: string,
      l: LimitFigures | null,
      withDay: boolean,
      base: string,
    ) => {
      if (l === null) return null
      const reset =
        l.resetsAt === null
          ? ''
          : ` · reset ${remaining(l.resetsAt - f.nowMinute)} (${clockAt(l.resetsAt, f.nowMinute, withDay)})`
      return (
        <Box>
          <Text dimColor>  │  {label}: </Text>
          {width > 0 ? bar(Text, l.percent, width, colorFor(l.percent, base)) : null}
          <Text color={colorFor(l.percent, base)}>{l.percent}%</Text>
          <Text dimColor>{reset}</Text>
        </Box>
      )
    }

    return (
      <Box flexDirection="column">
        {divider}
        <Box>
          <Text dimColor>Kontekst: </Text>
          {width > 0 ? bar(Text, f.context.percent, width, colorFor(f.context.percent, BLUE)) : null}
          <Text color={colorFor(f.context.percent, BLUE)}>
            {fmt(f.context.tokens)} / {fmt(f.context.window)} ({f.context.percent}%)
          </Text>
          {limit('5 godz.', f.fiveHour, false, GREEN)}
          {limit('tydzień', f.weekly, true, YELLOW)}
        </Box>
      </Box>
    )
  })
}
