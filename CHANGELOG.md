# Changelog

All notable changes to `dsh-approval-popups` are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/). A Chinese mirror lives at
[docs/CHANGELOG.zh.md](https://github.com/kevinxcw/dsh-approval-popups/blob/main/docs/CHANGELOG.zh.md).

## [0.2.5] - 2026-12-31

### Changed

- **Compatible with DSH 0.4.0-rc.2.** Updated `engines.dsh` to
  `^0.4.0-rc.2` and aligned the Cordis and Schemastery peer/dev dependencies
  with the versions shipped by DSH (`4.3.0` and `3.21.0`).

### Fixed

- **Pending cards follow workspace focus in AgentWorkStudio.** A focused
  Session hosted by the `agent-work-studio` main panel now hides its pending
  card, the card returns when focus moves away or to another Session, and
  native non-conversation panels keep showing the card. Filtering only affects
  rendering, so pending data remains available for restoration.
- **Chinese input methods work in the question popup.** Drafts no longer pass
  through the animated card cache before reaching the controlled textarea, so
  an old-frame value is not written back during IME composition.

## [0.2.4] - 2026-12-29

### Changed

- **Compatible with DSH 0.4.0-rc.1.** Updated `engines.dsh` to
  `^0.4.0-rc.1` and migrated the session-status dependency from the
  `uiSession.sessionStatus` service key to `uiSession:sessionStatus`. The
  property is still read as `uiSession.sessionStatus`; card, chime, draft, and
  settings behavior is unchanged.

## [0.2.3] - 2026-12-17

### Changed

- **The cards are easier to scan and now move with a bit of jelly.** Each card
  has a kind-specific icon, a clearer label and Session title, tactile option
  markers, and refreshed spacing, borders, and buttons. New cards slide in from
  the right with a small overshoot. Cards already on screen spring upward to
  make room for a new card below them, and a leaving card slides off the right
  before it is removed. Reduced-motion users see the same layout without the
  movement. The English and Chinese README previews were refreshed in both
  light and dark themes.

## [0.2.2] - 2026-12-17

### Added

- **Listed on dsh-plugin.org.** The English and Chinese README headers now carry
  the marketplace badge linking to the plugin's dsh-plugin.org listing.

## [0.2.1] - 2026-12-15

### Fixed

- **An unfinished question answer survives opening its Session.** The question
  card kept its text, selections and skips in component state, while the stack
  hides the current Session's card. Clicking the card title to open that Session
  in the main view therefore unmounted the only copy and the shipped composer
  reopened with a blank draft. Drafts now live in the attention store, keyed by
  Session and request, and a high-priority `conversation.composer` entry takes
  over the main view with the same draft exactly when such a draft exists. The
  popup card still disappears when its Session opens, the question keeps its
  text and selections, and the draft is dropped once the request settles.

## [0.2.0] - 2026-12-15

### Added

- **Choose which Session modes raise reminders.** The plugin now has a
  Settings page (Settings → Approval popups, also reachable as **Configure** on
  the Plugins page) with switches for regular sessions, subagents, and side
  conversations. Defaults preserve `0.1.8` behavior: regular and side on,
  subagents off. The switches save together, and the Host schema marks them
  volatile so a saved choice reaches the card stack without reloading the
  plugin or the page.
- **The mode gate applies to cards and chimes.** Pending approvals, questions
  and plan reviews, completion notices, and their chimes only appear for
  enabled modes. Turning a mode off withdraws its cards immediately; turning
  one on backfills interactions that are already pending without replaying the
  chime.

### Changed

- **The Host half is no longer empty.** It declares the `Config` schema and
  marks the plugin as owning its own Settings page when the `settings` service
  is present. Built against DSH `0.3.0-rc.2`; `engines.dsh` stays
  `^0.3.0-rc.1`.

## [0.1.8] - 2026-12-13

### Fixed

- **The cards actually read the status table now.** `0.1.7` waited for
  `uiSession.sessionStatus` with `ctx.inject`, but the store kept reading
  `ctx.uiSession.sessionStatus` through the plugin's own context. Cordis admits
  a dotted service name only on a fiber that declares it in `inject`, so that
  read throws `cannot get property "uiSession.sessionStatus" without inject` —
  the stack was mounted and stayed empty forever. The provider now hands the
  source to the store (`attachStatus`), and the store never resolves a service
  itself.
- **A regression test pins the access rule.** The suite models the plugin
  context refusing the dotted member while the injected scoped context resolves
  it, so a future refactor cannot quietly reintroduce a read that throws.

## [0.1.7] - 2026-12-13

### Fixed

- **The card stack no longer disappears under DSH `0.3.0-rc.1`.** `apply` read
  `uiSession.sessionStatus` while the Client only guaranteed `uiSession`
  existed: the status table is a sub-service that
  `@deepseek-ai/dsh-client-ui-session-status` contributes onto the parent
  service, and `0.3.0` schedules Client entries so it can arrive after this
  plugin. The unguarded `.subscribe` threw, Cordis disposed the whole plugin
  fiber, and the plugin stayed *enabled* while registering no overlay occupant
  at all. The subscription now waits with
  `ctx.inject(['uiSession.sessionStatus'], …)`.
- **A failing contribution can no longer unmount the plugin.** Dictionaries,
  styles, the audio unlock, the store, the status subscription, and the
  Session-list watcher each run in isolation: one throwing logs
  `[dsh-approval-popups] <step>` and the card stack still registers.

## [0.1.6] - 2026-12-13

### Changed

- **Built for DSH `0.3.0-rc.1`.** `engines.dsh` is now a range
  (`^0.3.0-rc.1`) instead of the exact `0.2.2-rc.5` pin, so the DSH `0.3.0`
  release and later `0.3.x` builds keep loading the plugin instead of being
  refused by the compatibility preflight. `@deepseek-ai/cordis` moves to
  `4.2.0` to match the runtime.
- **No runtime code changes were needed.** The Client surfaces this plugin
  uses still have the same shape in `0.3.0-rc.1`: `shell.overlay` slot
  registration, `ctx.locale.register`/`resolveText`,
  `uiSession.sessionStatus` (running flag, `pendingInteraction`),
  `sessions.list` with `retainedBy.mainView`, and
  `uiWorkspace.openSession`. The pending approval and question objects still
  expose `toolName`, `reason`, `displayReason`, `questions`, and `answer()`
  with the same payloads.

## [0.1.5] - 2026-12-03

### Fixed

- **The finish chime rings for the Session you are watching.** `0.1.4` made the
  store skip the Session open in the main view, which suppressed the card as
  intended but also skipped the `notify('done')` call, so a completion in the
  Session on screen was silent. The main view now suppresses only the card: the
  one-note finish chime still plays for an open Session, including while the
  window is in the background. Request chimes already behaved this way, so the
  two kinds of notice are consistent again.

## [0.1.4] - 2026-12-03

### Fixed

- **An opened Session no longer leaves its completion notice behind.** The notice
  used to live until you pressed **Dismiss**, so opening the finished Session from
  the sidebar (or from the card's title) still showed a stale card. The store now
  watches `sessions.list`: as soon as a finished Session becomes the retained
  `mainView`, its entry is removed, and other finished Sessions stacked in the same
  card stay. A Session that is already open is also no longer announced while the
  window is in the background — the main view counts as the acknowledgement, so
  there is no card to come back to.

## [0.1.3] - 2026-12-03

### Changed

- **Compatibility with DSH `0.2.2-rc.5`.** `engines.dsh` now names the running
  release instead of `0.2.2-rc.1`. DSH refuses a bundle whose declared version does
  not match the runtime, so on `0.2.2-rc.5` the plugin was disabled by the
  compatibility preflight until this bump. The Client APIs the plugin uses
  (`uiSession.sessionStatus`, `sessions.list`, `slots`, `locale`, `uiWorkspace`) still
  have the shapes this plugin expects, so no call sites changed.
- **The overlay declares its own window region.** DSH `0.2.2-rc.2` restricted macOS
  Desktop's automatic no-drag exclusion to `data-window-drag` rows. The stack is not
  inside a drag row, but on a short window it can cover the header, so its root now
  carries `data-window-drag-exclude` to keep clicks and scrolling from dragging the
  window.
- **The attention chime is much louder, longer, and now rings three notes for a new
  request.** The old tone was two short notes at `0.05`–`0.06` peak amplitude with an
  immediate exponential fall, which read as a faint, single blip on laptop speakers.
  - A new request now plays three rising notes (740 → 988 → 1319 Hz) spaced 0.3 s
    apart, so it is heard as three distinct rings instead of one smeared tone. The
    completion notice keeps its single lower note (660 Hz) so the two events stay
    distinguishable.
  - Peak amplitude per note raised to `0.62` for a request and `0.55` for a
    completion. Notes run through a shared `GainNode` master stage at `0.9`, which
    leaves headroom so the sequence never clips.
  - Notes now use an attack → held body → release envelope instead of a pure
    exponential decay, so the tone stays audible across its whole length rather than
    dropping below the audible threshold within the first few milliseconds.
  - Request chime length grew from ≈0.26 s to ≈1.05 s; the completion chime from
    0.18 s to 0.55 s.
- `README.md` and `docs/README.zh.md` were updated to describe the new chime, and this
  changelog was added.

## [0.1.2] - 2026-11-16

### Changed

- Re-published as `0.1.2` after the `0.1.0` and `0.1.1` versions were withdrawn from
  the npm registry shortly after release (npm does not allow a withdrawn version
  number to be reused). There are no runtime changes from `0.1.1`; only the `version`
  field and the version references in the READMEs differ.
- The GitHub release for this version carries the same tarball that was published to
  npm, so both channels install an identical build.

## [0.1.1] - 2026-11-14

### Changed

- Install instructions now lead with the npm package name
  (`dsh plugin --profile web add dsh-approval-popups`), with the release tarball
  documented as an equivalent route, and the npm version badge was added.
- Preview images are referenced through `raw.githubusercontent.com` at the release tag
  so they render on the npm package page.
- The Chinese README moved from `README.zh.md` to `docs/README.zh.md`.

## [0.1.0] - 2026-11-14

### Added

- First release of the plugin: a bottom-right card stack in the DSH Web UI that
  surfaces background Sessions' attention requests without switching conversations.
  - Approval cards with **Allow once** / **Decline**.
  - Question cards for single- and multi-select questions, including a free-text
    "other" answer, per-question **Skip**, and one batch submit.
  - Plan-review cards that render the plan and offer approve / decline.
  - Completion cards that aggregate up to four recently finished Sessions into one
    row list with **Open** and **Dismiss**.
  - Pending requests are read from the shipped `uiSession.sessionStatus` projection;
    completions are derived from a Session's live running flag with a settle delay so
    the gap between turns does not announce a finish. Subagent Sessions never surface,
    and the Session already on screen is never announced.
  - Approved/declined answers settle the original pending request, so the waiting
    Session continues instead of staying paused.
  - One always-visible stack per window (`shell.overlay` slot), light/dark/third-party
    themes via DSH theme tokens, and Chinese/English copy from the plugin's own locale
    files.
  - Synthesized WebAudio chime, no audio asset shipped; browsers gate it behind the
    first click or keypress.
  - 18 `node:test` smoke tests covering store behaviour, card layout, and the theme
    palette.
