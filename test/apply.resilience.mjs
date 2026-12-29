import assert from 'node:assert/strict'
import test from 'node:test'

/**
 * `apply` must always end with the overlay registered, and the store must only
 * read the status table through the source the provider hands in.
 *
 * `uiSession:sessionStatus` is the Cordis service key for the status table; it
 * is read as the dotted property `uiSession.sessionStatus`. Cordis admits the
 * service only on a fiber that declares its key in `inject`, so reading it
 * through the plugin's own context throws `cannot get property ... without
 * inject`. DSH 0.3.0 moved the status table into that shape; 0.1.6 threw inside
 * `apply` (no overlay at all) and 0.1.7 registered the overlay but kept reading
 * through the plugin context (an enabled plugin with a permanently empty store).
 * DSH 0.4.0 renamed associated service keys from `.` to `:`, so the provider
 * must declare `uiSession:sessionStatus`.
 */

let cachedBundle

async function loadBundle() {
  if (cachedBundle !== undefined) return cachedBundle
  let captured

  globalThis.window = {
    __ModuleLoader__: {
      load({ id, factory }) {
        captured = { id, factory }
      },
    },
    addEventListener() {},
    removeEventListener() {},
  }
  globalThis.document = {
    visibilityState: 'visible',
    createElement: () => ({ dataset: {}, textContent: '', remove() {} }),
    head: { appendChild() {} },
  }

  await import('../lib/client.js')
  if (captured === undefined) throw new Error('bundle did not register through __ModuleLoader__')
  cachedBundle = captured
  return cachedBundle
}

function fakeReact() {
  return {
    createElement() {},
    Children: { toArray: (value) => value },
    useState: () => [undefined, () => {}],
    useSyncExternalStore: () => undefined,
  }
}

const locale = {
  register: () => () => {},
  bind: () => (key, params) => (params === undefined ? key : `${key}:${JSON.stringify(params)}`),
  resolveText: (value) => (value === undefined ? '' : value.en ?? ''),
}

/**
 * Client harness with the real access rule in place: the plugin context refuses
 * the dotted member, while the context `ctx.inject` hands its callback resolves
 * it.
 */
function createHarness({ throwOn } = {}) {
  const effects = []
  const deferred = []
  const listeners = new Set()
  const logged = []
  let rows = {}
  let status = new Map()
  let registered

  const source = {
    getSnapshot: () => status,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
  const configForm = {
    getSnapshot: () => ({
      status: 'ready',
      value: { modes: { session: true, subagent: false, side: true } },
      writable: true,
      revision: 1,
    }),
    subscribe: () => () => {},
    mutate: async () => true,
  }

  const outerUiSession = {}
  Object.defineProperty(outerUiSession, 'sessionStatus', {
    get() {
      throw new Error('cannot get property "uiSession.sessionStatus" without inject')
    },
  })

  const ctx = {
    effect(fn, label) {
      if (label === throwOn) throw new Error(`boom: ${label}`)
      const dispose = fn()
      effects.push(dispose)
      return () => dispose?.()
    },
    inject(deps, callback) {
      if (deps.includes('configForms')) {
        callback({ ...ctx, configForms: { get: () => configForm } })
        return () => {}
      }
      if (deps.includes('uiSession:sessionStatus')) {
        deferred.push(() => callback({ ...ctx, uiSession: { sessionStatus: source } }))
      }
      return () => {}
    },
    locale,
    sessions: { list: { getSnapshot: () => ({ byId: rows }), subscribe: () => () => {} } },
    uiSession: outerUiSession,
    uiWorkspace: { openSession() {} },
    slots: {
      inject(_name, callback) {
        const dispose = callback()
        return () => dispose?.()
      },
      register(options, component) {
        if (options.name === 'shell.overlay') registered = { options, component }
        return () => {}
      },
    },
  }

  return {
    ctx,
    deferred,
    logged,
    get registered() {
      return registered
    },
    publish(next) {
      status = next
      for (const listener of [...listeners]) listener()
    },
    setRows(next) {
      rows = next
    },
    async apply() {
      const bundle = await loadBundle()
      const module = bundle.factory((name) => {
        if (name === 'react') return fakeReact()
        throw new Error(`unexpected require: ${name}`)
      })
      module.apply(ctx)
      return registered
    },
    teardown() {
      for (const dispose of effects) dispose?.()
    },
  }
}

const pendingStatus = () => new Map([['s1', {
  running: false,
  pendingInteraction: { key: 'approval:1', kind: 'approval', answer: async () => {} },
}]])

test('the overlay registers even though the plugin context cannot read the dotted service', async () => {
  const harness = createHarness()
  const registration = await harness.apply()

  assert.ok(registration, 'the overlay row must be registered')
  assert.equal(registration.options.name, 'shell.overlay')
  assert.equal(registration.options.id, 'dsh-approval-popups.stack')
  assert.equal(harness.deferred.length, 1, 'the status subscription waits for the provider')
  harness.teardown()
})

test('reading the dotted service through the plugin context throws, as Cordis does', () => {
  const harness = createHarness()
  assert.throws(() => harness.ctx.uiSession.sessionStatus, /without inject/)
})

test('the store follows the source the provider attaches', async () => {
  const harness = createHarness()
  const registration = await harness.apply()
  const store = registration.options.inject().store

  assert.equal(store.getSnapshot().pending.length, 0)
  const dispose = harness.deferred[0]()
  assert.equal(harness.listeners, undefined)

  harness.publish(pendingStatus())
  assert.equal(store.getSnapshot().pending.length, 1, 'a pending approval reaches the card stack')

  harness.publish(new Map())
  assert.equal(store.getSnapshot().pending.length, 0, 'clearing the request clears the card')

  dispose?.()
  harness.teardown()
})

test('a throwing contribution does not unmount the plugin', async () => {
  const original = console.error
  const logged = []
  console.error = (...args) => logged.push(args)
  try {
    const harness = createHarness({ throwOn: 'dsh-approval-popups: styles' })
    const registration = await harness.apply()
    assert.ok(registration, 'the overlay still registers after a failed style injection')
    assert.equal(logged.length, 1)
    assert.match(String(logged[0][0]), /styles/)
    harness.teardown()
  } finally {
    console.error = original
  }
})
