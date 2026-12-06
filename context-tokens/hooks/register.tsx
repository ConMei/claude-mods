import { atom, read, update } from 'claude-code'
import type { Hook, Register } from 'claude-code'

import type { ContextFigures } from '../types'

type Dollar = Parameters<Hook<'turn.complete'>>[0]

const figures = atom({ plugin: 'context-tokens', key: 'figures' } as const, null)

const fmt = (n: number) => n.toLocaleString('pl-PL').replace(/ /g, ' ')

async function refresh($: Dollar) {
  const { context } = await $.session.usage()
  const next: ContextFigures = {
    tokens: context.tokens ?? 0,
    window: context.window,
    percent: context.percent ?? 0,
  }
  await update($, figures, prev =>
    prev &&
    prev.tokens === next.tokens &&
    prev.window === next.window &&
    prev.percent === next.percent
      ? prev
      : next,
  )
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

    if (f === null) {
      return (
        <Box>
          <Text dimColor>Kontekst: —</Text>
        </Box>
      )
    }

    const color = f.percent >= 90 ? 'red' : f.percent >= 70 ? 'yellow' : undefined

    return (
      <Box>
        <Text dimColor>Kontekst: </Text>
        <Text color={color}>
          {fmt(f.tokens)} / {fmt(f.window)} tokenów ({f.percent}%)
        </Text>
      </Box>
    )
  })
}
