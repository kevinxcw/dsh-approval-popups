/** Host half: declares the live configuration the Client reads through Settings. */
import type { Context, Volatile } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'

/** Stable Loader identity; must equal the package name the Client bundle uses. */
export const name = 'dsh-approval-popups'

/** Which Session modes raise a card or chime. */
export interface ModeSelection {
  /** Ordinary Sessions (including rewind children), created and opened by the user. */
  session: Volatile<boolean>
  /** Subagent Sessions spawned by a delegation tool. */
  subagent: Volatile<boolean>
  /** Side conversations branched from another Session. */
  side: Volatile<boolean>
}

/** Runtime preferences projected to the browser. */
export interface Config {
  /** Session modes whose approvals, questions and completions may notify. */
  modes: ModeSelection
}

/** Live mode selection; every field applies without reloading the plugin. */
export const Config = z.object({
  modes: z.object({
    session: z.boolean().default(true).volatile(),
    subagent: z.boolean().default(false).volatile(),
    side: z.boolean().default(true).volatile(),
  }),
})

/** The part of the Settings service this plugin uses. */
interface SettingsHostService {
  configure(presentation: { auto?: boolean }, owner: unknown): () => void
}

/**
 * Mark the configuration as served by the plugin's own Settings page.
 *
 * The service is optional: a composition without Settings still runs the
 * notification plugin and keeps the schema defaults.
 *
 * @param ctx - Host root context.
 */
export function apply(ctx: Context): void {
  ctx.inject(['settings'], (child) => {
    const settings = child.get('settings') as SettingsHostService | undefined
    if (settings === undefined) return
    child.effect(
      () => settings.configure({ auto: false }, ctx.fiber),
      'dsh-approval-popups: settings presentation',
    )
  })
}
