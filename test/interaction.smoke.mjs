import assert from 'node:assert/strict'
import test from 'node:test'

import React from 'react'
import TestRenderer, { act } from 'react-test-renderer'

/**
 * Drive the question card's real handlers: the selected look must move to the
 * custom field on focus, back to an option on click, and both must stay usable
 * for a multi-select question.
 */

globalThis.IS_REACT_ACT_ENVIRONMENT = true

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

const t = (key, params) => (params === undefined ? key : `${key}|${JSON.stringify(params)}`)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function createHarness({ sessions, initialStatus, react = React }) {
  const listeners = new Set()
  const effects = []
  let status = initialStatus
  let registered
  let configPage
  let composer
  const mutateCalls = []
  const configListeners = new Set()
  let configValue = { modes: { session: true, subagent: false, side: true } }
  let configSnapshot = { status: 'ready', value: configValue, writable: true, revision: 1 }
  const configForm = {
    getSnapshot: () => configSnapshot,
    subscribe(listener) {
      configListeners.add(listener)
      return () => configListeners.delete(listener)
    },
    async mutate(ops, revision) {
      mutateCalls.push({ ops, revision })
      const next = { ...configValue, modes: { ...configValue.modes } }
      for (const op of ops) {
        if (op.op === 'set' && op.path[0] === 'modes') next.modes[op.path[1]] = op.value
      }
      configValue = next
      configSnapshot = { ...configSnapshot, value: configValue }
      for (const listener of [...configListeners]) listener()
      return true
    },
  }

  const ctx = {
    effect(fn) {
      const dispose = fn()
      effects.push(dispose)
      return () => dispose?.()
    },
    inject(_deps, callback) {
      const dispose = callback(ctx)
      effects.push(dispose)
      return () => dispose?.()
    },
    locale: { register: () => () => {}, bind: () => t, resolveText: (value) => value.en ?? '' },
    sessions: { list: { getSnapshot: () => ({ byId: sessions }) } },
    uiSession: {
      sessionStatus: {
        getSnapshot: () => status,
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      },
    },
    uiWorkspace: { openSession() {} },
    configForms: { get: () => configForm },
    slots: {
      inject(_name, callback) {
        const dispose = callback()
        return () => dispose?.()
      },
      register(options, component) {
        if (options.name === 'settings.section') configPage = { options, component }
        else if (options.name === 'conversation.composer') composer = { options, component }
        else if (options.name === 'shell.overlay') registered = { options, component }
        return () => {}
      },
    },
  }

  return {
    apply: async () => {
      const bundle = await loadBundle()
      const module = bundle.factory((name) => {
        if (name === 'react') return react
        throw new Error(`unexpected require: ${name}`)
      })
      module.apply(ctx)
      return {
        component: registered.component,
        props: registered.options.inject(),
        configPage,
        composer,
        configForm,
        mutateCalls,
      }
    },
    publish(next) {
      status = next
      for (const listener of [...listeners]) listener()
    },
    teardown() {
      for (const dispose of effects) dispose?.()
    },
  }
}

const sessions = { s1: { id: 's1', title: 'Session one', retainedBy: { mainView: 0 } } }

async function mountQuestion(question, options = {}) {
  const rows = {
    s1: { id: 's1', title: 'Session one', retainedBy: { mainView: 0 } },
  }
  const harness = createHarness({
    sessions: rows,
    initialStatus: new Map([['s1', { running: false, completionUnread: false }]]),
    react: options.react,
  })
  const { component, props, composer } = await harness.apply()
  const pendingInteraction = {
    key: `question:${question.id}`,
    kind: 'question',
    answer: async () => {},
    questions: [question],
  }
  harness.publish(new Map([['s1', {
    running: false,
    completionUnread: false,
    pendingInteraction,
  }]]))

  const useSessions = (selector) => selector({ byId: rows })
  const usePanelInfo = (selector) => selector({ activePanelId: null })
  const element = () => React.createElement(component, {
    ...props, t, useSessions, usePanelInfo,
  })
  let tree
  act(() => {
    tree = TestRenderer.create(element())
  })
  return {
    tree,
    harness,
    pendingInteraction,
    composer,
    /** Switch the Session list so s1 is the main view's on-screen Session. */
    showMainView() {
      rows.s1.retainedBy = { mainView: 1 }
      act(() => { tree.update(element()) })
    },
  }
}

const optionNodes = (tree, label) => tree.root.findAll((node) => (
  node.type === 'button'
  && node.props.className === 'att-opt'
  && node.findByProps({ className: 'att-opt-label' }).props.children === label
))

const selected = (tree, label) => optionNodes(tree, label)[0].props['data-selected']

function textareaOf(tree) {
  return tree.root.findByType('textarea')
}

test('focusing the field moves the selected look off the option, text is kept', async () => {
  const { tree, harness } = await mountQuestion({
    id: 'q1',
    question: 'Which branch?',
    options: [{ label: 'main' }, { label: 'next' }],
  })

  assert.equal(selected(tree, 'main'), 'false')
  assert.equal(textareaOf(tree).props['data-active'], 'false')

  act(() => optionNodes(tree, 'main')[0].props.onClick())
  assert.equal(selected(tree, 'main'), 'true')
  assert.equal(textareaOf(tree).props['data-active'], 'false')

  act(() => textareaOf(tree).props.onFocus())
  assert.equal(selected(tree, 'main'), 'false')
  assert.equal(textareaOf(tree).props['data-active'], 'true')

  act(() => textareaOf(tree).props.onChange({ target: { value: 'typed answer' } }))
  assert.equal(selected(tree, 'main'), 'false')
  assert.equal(textareaOf(tree).props.value, 'typed answer')
  assert.equal(textareaOf(tree).props['data-active'], 'true')

  act(() => optionNodes(tree, 'next')[0].props.onClick())
  assert.equal(selected(tree, 'next'), 'true')
  assert.equal(selected(tree, 'main'), 'false')
  assert.equal(textareaOf(tree).props.value, 'typed answer', 'text survives but is inactive')
  assert.equal(textareaOf(tree).props['data-active'], 'false')

  harness.teardown()
})

test('multi-select keeps options and the custom field active together', async () => {
  const { tree, harness } = await mountQuestion({
    id: 'q2',
    question: 'Pick any',
    multiSelect: true,
    options: [{ label: 'a' }, { label: 'b' }],
  })

  act(() => optionNodes(tree, 'a')[0].props.onClick())
  act(() => textareaOf(tree).props.onFocus())
  act(() => textareaOf(tree).props.onChange({ target: { value: 'plus this' } }))

  assert.equal(selected(tree, 'a'), 'true')
  assert.equal(textareaOf(tree).props['data-active'], 'true')

  act(() => optionNodes(tree, 'b')[0].props.onClick())
  assert.equal(selected(tree, 'a'), 'true')
  assert.equal(selected(tree, 'b'), 'true')
  assert.equal(textareaOf(tree).props['data-active'], 'true')

  harness.teardown()
})

test('a free-text question starts with the field active', async () => {
  const { tree, harness } = await mountQuestion({ id: 'q3', question: 'Anything else?' })

  assert.equal(textareaOf(tree).props['data-active'], 'true')
  harness.teardown()
})

/**
 * Regression: the animated card cache briefly lags the store snapshot by one
 * render. Passing its cached draft as the controlled textarea value wrote the
 * previous frame's text back to the DOM on every keystroke, which cancels an
 * in-progress Chinese IME composition and leaves raw Latin letters behind.
 * Suppressing effects keeps that stale-entry render observable; the textarea
 * must still receive the current store draft, including composed CJK text.
 */
test('IME drafts stay on the live store snapshot before card animations catch up', async () => {
  const reactWithoutEffects = new Proxy(React, {
    get(target, property, receiver) {
      if (property === 'useEffect' || property === 'useLayoutEffect') return () => {}
      return Reflect.get(target, property, receiver)
    },
  })
  const { tree, harness } = await mountQuestion(
    { id: 'q-ime', question: '请输入中文' },
    { react: reactWithoutEffects },
  )

  for (const value of ['n', 'ni', '你']) {
    act(() => textareaOf(tree).props.onChange({ target: { value } }))
    assert.equal(
      textareaOf(tree).props.value,
      value,
      'the controlled field must never fall back to the previous frame draft',
    )
  }
  harness.teardown()
})

/**
 * Regression: the card used to keep its answer in component state and the
 * stack hid the current Session's card. Clicking the card title (opening the
 * Session in the main view) unmounted it and erased the typed answer and
 * selected options; the shipped composer then opened with a blank draft.
 */
test('a question draft moves from the popup into the main-view composer', async () => {
  const { tree, harness, pendingInteraction, composer, showMainView } = await mountQuestion({
    id: 'q4',
    question: 'Pick and describe',
    multiSelect: true,
    options: [{ label: 'a' }, { label: 'b' }],
  })

  assert.equal(
    composer.options.select({ sessionId: 's1', pendingInteraction }),
    null,
    'an empty draft leaves the shipped composer in charge',
  )

  act(() => optionNodes(tree, 'a')[0].props.onClick())
  act(() => textareaOf(tree).props.onFocus())
  act(() => textareaOf(tree).props.onChange({ target: { value: 'typed answer' } }))

  showMainView()

  const leaving = tree.root.findAll((node) => node.props['data-phase'] === 'leaving')
  assert.equal(leaving.length, 1, 'the popup card starts sliding out instead of vanishing')
  assert.equal(leaving[0].props['aria-hidden'], 'true', 'the leaving card is hidden from assistive tech')
  assert.equal(leaving[0].props.inert, '', 'the leaving card also leaves the keyboard tab order')
  assert.equal(
    tree.root.findAllByType('textarea').filter((node) => {
      for (let current = node; current !== null; current = current.parent) {
        if (current.props !== null && current.props['aria-hidden'] === 'true') return false
      }
      return true
    }).length,
    0,
    'the popup card no longer offers its old form while leaving',
  )
  assert.equal(
    composer.options.select({ sessionId: 's1', pendingInteraction }),
    pendingInteraction,
    'the composer entry takes over once a draft exists',
  )

  let composerTree
  act(() => {
    composerTree = TestRenderer.create(React.createElement(composer.component, {
      matched: pendingInteraction,
      ...composer.options.inject('s1'),
      t,
    }))
  })
  assert.equal(textareaOf(composerTree).props.value, 'typed answer')
  assert.equal(selected(composerTree, 'a'), 'true')

  await act(async () => { await sleep(560) })
  assert.equal(tree.root.findAll((node) => node.props['data-phase'] === 'leaving').length, 0)

  harness.teardown()
})

test('new cards append below, leaving cards slide out, and old cards spring upward', async () => {
  const rows = {
    s1: { id: 's1', title: 'Session one', retainedBy: { mainView: 0 } },
    s2: { id: 's2', title: 'Session two', retainedBy: { mainView: 0 } },
  }
  const harness = createHarness({ sessions: rows, initialStatus: new Map() })
  const { component, props } = await harness.apply()
  const s1Key = 's1::approval:1'
  const s2Key = 's2::approval:2'
  const tops = new Map([[s1Key, 200]])
  const animated = []

  const pending = (key) => ({
    key,
    kind: 'approval',
    toolName: 'bash',
    reason: 'needs escalation',
    answer: async () => {},
  })
  const status = (ids) => new Map(ids.map((id) => [id, {
    running: false,
    completionUnread: false,
    pendingInteraction: pending(id === 's1' ? 'approval:1' : 'approval:2'),
  }]))

  const createNodeMock = (element) => {
    if (element.type !== 'div' || element.props.className !== 'att-item') return null
    const key = element.props['data-card-key']
    return {
      getBoundingClientRect: () => ({ top: tops.get(key) ?? 0 }),
      getAnimations: () => [],
      animate(frames, options) {
        const animation = { id: '', frames, options }
        animated.push({ key, animation })
        return animation
      },
    }
  }
  const useSessions = (selector) => selector({ byId: rows })
  const usePanelInfo = (selector) => selector({ activePanelId: null })
  const element = () => React.createElement(component, {
    ...props, t, useSessions, usePanelInfo,
  })
  const items = () => (tree === undefined ? [] : tree.root.findAll((node) => (
    node.type === 'div' && node.props.className === 'att-item'
  )))
  let tree

  act(() => harness.publish(status(['s1'])))
  act(() => {
    tree = TestRenderer.create(element(), { createNodeMock })
  })
  assert.deepEqual(items().map((node) => node.props['data-card-key']), [s1Key])
  assert.equal(animated.length, 0, 'the initial card has no old position to spring from')

  // The stack is bottom-anchored, so adding a card below moves the first one up.
  tops.set(s1Key, 40)
  tops.set(s2Key, 190)
  act(() => harness.publish(status(['s1', 's2'])))

  assert.deepEqual(
    items().map((node) => node.props['data-card-key']),
    [s1Key, s2Key],
    'the newest card sits below the cards already on screen',
  )
  assert.deepEqual(items().map((node) => node.props['data-phase']), ['enter', 'enter'])
  assert.equal(animated.length, 1, 'only the existing card gets a FLIP spring')
  assert.equal(animated[0].key, s1Key)
  assert.equal(animated[0].animation.id, 'att-shift')
  assert.equal(animated[0].animation.frames[0].transform, 'translate3d(0,160px,0)')
  assert.equal(animated[0].animation.frames.at(-1).transform, 'translate3d(0,0,0)')
  assert.equal(animated[0].animation.options.duration, 640)

  act(() => harness.publish(status(['s1'])))
  assert.deepEqual(
    items().map((node) => node.props['data-card-key']),
    [s1Key, s2Key],
    'the leaving card keeps its slot while it slides out',
  )
  assert.equal(items()[1].props['data-phase'], 'leaving')
  assert.equal(items()[1].props['aria-hidden'], 'true')
  assert.equal(items()[1].props.inert, '')

  await act(async () => { await sleep(560) })
  assert.deepEqual(items().map((node) => node.props['data-card-key']), [s1Key])

  act(() => { tree.unmount() })
  harness.teardown()
})

test('the upward spring is skipped when reduced motion is requested', async () => {
  const rows = {
    s1: { id: 's1', title: 'Session one', retainedBy: { mainView: 0 } },
    s2: { id: 's2', title: 'Session two', retainedBy: { mainView: 0 } },
  }
  const harness = createHarness({ sessions: rows, initialStatus: new Map() })
  const { component, props } = await harness.apply()
  const s1Key = 's1::approval:1'
  const s2Key = 's2::approval:2'
  const tops = new Map([[s1Key, 200]])
  let animated = 0
  const previousMatchMedia = window.matchMedia
  window.matchMedia = () => ({ matches: true })

  const pending = (key) => ({
    key,
    kind: 'approval',
    toolName: 'bash',
    reason: 'needs escalation',
    answer: async () => {},
  })
  const status = (ids) => new Map(ids.map((id) => [id, {
    running: false,
    completionUnread: false,
    pendingInteraction: pending(id === 's1' ? 'approval:1' : 'approval:2'),
  }]))
  const createNodeMock = (element) => {
    if (element.type !== 'div' || element.props.className !== 'att-item') return null
    const key = element.props['data-card-key']
    return {
      getBoundingClientRect: () => ({ top: tops.get(key) ?? 0 }),
      getAnimations: () => [],
      animate() {
        animated += 1
        return { id: '' }
      },
    }
  }
  const useSessions = (selector) => selector({ byId: rows })
  const usePanelInfo = (selector) => selector({ activePanelId: null })
  const element = () => React.createElement(component, { ...props, t, useSessions, usePanelInfo })
  let tree

  act(() => harness.publish(status(['s1'])))
  act(() => { tree = TestRenderer.create(element(), { createNodeMock }) })
  tops.set(s1Key, 40)
  tops.set(s2Key, 190)
  act(() => harness.publish(status(['s1', 's2'])))
  assert.equal(animated, 0)

  if (previousMatchMedia === undefined) delete window.matchMedia
  else window.matchMedia = previousMatchMedia
  act(() => { tree.unmount() })
  harness.teardown()
})

test('the settings page stages mode switches and saves them in one write', async () => {
  const harness = createHarness({ sessions, initialStatus: new Map() })
  const { configPage, mutateCalls } = await harness.apply()
  let tree
  act(() => {
    tree = TestRenderer.create(React.createElement(configPage.component, {
      ...configPage.options.inject(),
      t,
    }))
  })
  const inputs = () => tree.root.findAllByType('input')
  const saveButton = () => tree.root.findAllByType('button')
    .find((node) => node.props.className === 'att-btn')

  assert.deepEqual(inputs().map((node) => node.props.checked), [true, false, true])
  assert.equal(saveButton().props.disabled, true, 'nothing is staged yet')

  act(() => inputs()[1].props.onChange())
  assert.equal(inputs()[1].props.checked, true)
  assert.equal(saveButton().props.disabled, false)

  await act(async () => { saveButton().props.onClick() })
  assert.equal(mutateCalls.length, 1)
  assert.deepEqual(mutateCalls[0].ops, [
    { op: 'set', path: ['modes', 'subagent'], value: true },
  ])
  assert.equal(mutateCalls[0].revision, 1)
  assert.deepEqual(inputs().map((node) => node.props.checked), [true, true, true])
  assert.equal(saveButton().props.disabled, true, 'a saved draft is clean again')

  tree.unmount()
  harness.teardown()
})
