import assert from 'node:assert/strict'
import test from 'node:test'

/**
 * `apply` must always end with the overlay registered, even when a Client
 * service arrives late or one contribution throws. DSH 0.3.0 changed Client
 * entry scheduling: `uiSession` exists before `uiSession.sessionStatus`, and a
 * throw in `apply` disposes the whole plugin fiber — the plugin loaded and
 * stayed enabled while rendering nothing at all.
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
 * Client harness whose `uiSession.sessionStatus` is not there yet and whose
 * `ctx.inject` defers its callback, the way Cordis waits for a sub-service.
 */
function createHarness({ throwOn } = {}) {
  const effects = []
  const deferred = []
  const errors = []
  let registered

  const ctx = {
    effect(fn, label) {
      if (label === throwOn) throw new Error(`boom: ${label}`)
      const dispose = fn()
      effects.push(dispose)
      return () => dispose?.()
    },
    inject(_deps, callback) {
      deferred.push((scope) => callback(scope ?? ctx))
      return () => {}
    },
    locale,
    sessions: { list: { getSnapshot: () => ({ byId: {} }) } },
    uiSession: {},
    uiWorkspace: { openSession() {} },
    slots: {
      inject(_name, callback) {
        callback()
      },
      register(options, component) {
        registered = { options, component }
        return () => {}
      },
    },
  }

  return {
    errors,
    deferred,
    ctx,
    get registered() {
      return registered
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

test('the overlay registers before uiSession.sessionStatus exists', async () => {
  const harness = createHarness()
  const registration = await harness.apply()

  assert.ok(registration, 'the overlay row must be registered')
  assert.equal(registration.options.name, 'shell.overlay')
  assert.equal(registration.options.id, 'dsh-approval-popups.stack')
  assert.equal(harness.deferred.length, 1, 'the status subscription waits instead of throwing')
  harness.teardown()
})

test('the deferred subscription follows the status service once it is provided', async () => {
  const harness = createHarness()
  const registration = await harness.apply()

  const listeners = new Set()
  let status = new Map()
  // The provider arrives after our apply ran.
  assert.equal(harness.deferred.length, 1)

  // Cordis merges a sub-service onto the parent service instance, so the root
  // context sees `uiSession.sessionStatus` as soon as the provider registers.
  harness.ctx.uiSession.sessionStatus = {
    getSnapshot: () => status,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
  const { deferred } = harness
  const store = registration.options.inject().store
  assert.equal(store.getSnapshot().pending.length, 0)

  const dispose = deferred[0]()
  assert.equal(listeners.size, 1)

  status = new Map([['s1', {
    running: false,
    pendingInteraction: { key: 'approval:1', kind: 'approval', answer: async () => {} },
  }]])
  for (const listener of [...listeners]) listener()
  assert.equal(store.getSnapshot().pending.length, 1)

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
