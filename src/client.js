window.__ModuleLoader__.load({
  id: 'dsh-approval-popups',
  factory: (require) => {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace owned by this plugin. */
    const NS = 'attention'

    /** Profile entry id; also the Settings namespace that serves its configuration. */
    const ENTRY_ID = 'dsh-approval-popups'

    /** Session modes the configuration can enable or disable. */
    const MODE_KEYS = ['session', 'subagent', 'side']

    /** Defaults match the behavior before the switches existed: side conversations notified, subagents did not. */
    const DEFAULT_MODES = { session: true, subagent: false, side: true }

    /** Coerce one stored configuration section into complete, boolean mode switches. */
    function normalizeModes(value) {
      const source = value !== null && typeof value === 'object' ? value : {}
      const next = {}
      for (const key of MODE_KEYS) {
        next[key] = typeof source[key] === 'boolean' ? source[key] : DEFAULT_MODES[key]
      }
      return next
    }

    /** Fixed slot id: a fresh id beside the shipped overlay entries. */
    const STACK_ID = 'dsh-approval-popups.stack'

    /** How long a session must stay idle before it counts as finished. */
    const SETTLE_MS = 1600

    /** How many completions one card lists before collapsing the rest. */
    const COMPLETION_ROWS = 4

    /** How many completions the store keeps. */
    const COMPLETION_LIMIT = 12

    const zh = {
      'region': '待处理提醒',
      'kind.approval': '等待审批',
      'kind.question': '等待回答',
      'kind.plan': '计划待审',
      'kind.done': '已结束',
      'approval.headline': '工具 {toolName} 请求越权执行',
      'approval.allowOnce': '允许一次',
      'approval.reject': '拒绝',
      'plan.approve': '批准计划',
      'plan.decline': '打回',
      'question.submit': '提交回答',
      'question.skip': '跳过',
      'question.unskip': '取消跳过',
      'question.custom': '或输入你的回答…',
      'done.n': '{n} 个会话已结束',
      'done.more': '还有 {n} 个会话未列出',
      'open': '打开',
      'dismiss': '知道了',
      'unnamed': '未命名会话',
      'error': '提交失败：{message}',
      'error.unsupported': '当前版本不支持在此处提交，请打开会话处理',
      'config.nav': '审批弹窗',
      'config.title': '提醒范围',
      'config.intro': '选择哪些会话的审批、提问和结束需要在右下角提醒。',
      'config.modes': '会话模式',
      'config.mode.session': '普通会话',
      'config.mode.session.hint': '你自己发起并打开的会话',
      'config.mode.subagent': '子代理',
      'config.mode.subagent.hint': '代理委派出来的子会话',
      'config.mode.side': '旁支会话',
      'config.mode.side.hint': '从现有会话派生的旁支对话',
      'config.save': '保存',
      'config.saving': '正在保存…',
      'config.saveFailed': '保存失败，请重试',
      'config.loading': '正在读取配置…',
      'config.unavailable': '当前部署没有提供此插件的配置',
      'config.readOnly': '此配置当前为只读',
    }

    const en = {
      'region': 'Pending attention',
      'kind.approval': 'Waiting for approval',
      'kind.question': 'Waiting for answer',
      'kind.plan': 'Plan awaiting review',
      'kind.done': 'Finished',
      'approval.headline': 'Tool {toolName} requests privileged execution',
      'approval.allowOnce': 'Allow once',
      'approval.reject': 'Reject',
      'plan.approve': 'Approve plan',
      'plan.decline': 'Send back',
      'question.submit': 'Submit answer',
      'question.skip': 'Skip',
      'question.unskip': 'Unskip',
      'question.custom': 'Or type your answer…',
      'done.n': '{n} sessions finished',
      'done.more': '{n} more not listed',
      'open': 'Open',
      'dismiss': 'Dismiss',
      'unnamed': 'Untitled session',
      'error': 'Could not submit: {message}',
      'error.unsupported': 'This version cannot submit from here; open the session',
      'config.nav': 'Approval popups',
      'config.title': 'Notification scope',
      'config.intro': 'Choose which sessions can show approval, question and completion reminders in the bottom-right corner.',
      'config.modes': 'Session modes',
      'config.mode.session': 'Regular sessions',
      'config.mode.session.hint': 'Sessions you start and open yourself',
      'config.mode.subagent': 'Subagents',
      'config.mode.subagent.hint': 'Child sessions spawned by a delegated agent',
      'config.mode.side': 'Side conversations',
      'config.mode.side.hint': 'Conversations branched from an existing session',
      'config.save': 'Save',
      'config.saving': 'Saving…',
      'config.saveFailed': 'Could not save. Try again.',
      'config.loading': 'Loading configuration…',
      'config.unavailable': 'This deployment does not serve this plugin’s configuration.',
      'config.readOnly': 'This configuration is read-only.',
    }

    const CSS = [
      // Colors come only from theme alias tokens, so the stack follows whatever
      // theme is active (built-in light/dark or a third-party theme). Two token
      // choices carry the dark-mode fix: --dsw-alias-bg-overlay is light-only in
      // practice (its dark value is a mid grey), so the surface falls back to
      // bg-layer-1 in dark; and the brand fill is monochrome, so its label needs
      // --dsw-alias-label-primary-foreground (white on black in light,
      // near-black on white in dark) instead of a hard-coded white.
      '.att-root{position:fixed;right:18px;bottom:18px;z-index:80;display:flex;flex-direction:column;gap:10px;',
      'width:min(420px,calc(100vw - 32px));max-height:min(72vh,760px);overflow-y:auto;pointer-events:auto;',
      'font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary);',
      'scrollbar-width:thin;scrollbar-color:var(--dsw-alias-scrollbar-bg-l2) transparent;',
      'overscroll-behavior:contain}',
      '.att-root *{box-sizing:border-box}',
      '.att-card{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);',
      // flex:none is load-bearing: overflow:hidden makes the automatic minimum
      // height of a flex item zero, so without it a tall card (many questions)
      // shrinks to the stack's max-height and clips its own submit row.
      'border-radius:12px;flex:none;box-shadow:var(--dsw-elevation-prominent,0 12px 30px rgba(0,0,0,.16));',
      'overflow:hidden;animation:att-in .16s ease-out}',
      '.att-composer{width:100%;max-width:100%}',
      '@supports (color:light-dark(#000,#fff)){',
      '.att-card{background:light-dark(var(--dsw-alias-bg-overlay),var(--dsw-alias-bg-layer-1))}}',
      '.att-card[data-tone="warn"]{border-color:var(--dsw-alias-state-warn-primary)}',
      '.att-head{display:flex;align-items:center;gap:8px;padding:9px 12px;min-height:38px;',
      'background:var(--dsw-alias-bg-layer-2);border-bottom:1px solid var(--dsw-alias-border-l1)}',
      '.att-dot{flex:none;width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-state-idle-primary)}',
      '.att-dot[data-tone="warn"]{background:var(--dsw-alias-state-warn-primary);',
      'box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 18%,transparent)}',
      '.att-dot[data-tone="done"]{background:var(--dsw-alias-state-success-primary)}',
      '.att-kind{flex:none;font-size:12px;color:var(--dsw-alias-label-secondary)}',
      '.att-title{flex:1;min-width:0;padding:0;border:0;background:transparent;font:inherit;font-size:12px;',
      'color:var(--dsw-alias-label-tertiary);text-align:right;cursor:pointer;overflow:hidden;',
      'text-overflow:ellipsis;white-space:nowrap}',
      '.att-title:hover{color:var(--dsw-alias-label-primary);text-decoration:underline}',
      '.att-body{display:flex;flex-direction:column;gap:8px;padding:12px}',
      '.att-qtext{margin:0;font-size:13px;color:var(--dsw-alias-label-primary);',
      'white-space:pre-wrap;word-break:break-word}',
      '.att-qhead{font-size:11px;letter-spacing:.02em;text-transform:uppercase;',
      'color:var(--dsw-alias-label-tertiary)}',
      '.att-mono{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);',
      'font-size:12px;color:var(--dsw-alias-label-secondary);word-break:break-all}',
      '.att-plan{max-height:140px;overflow:auto;margin:0;padding:8px 10px;border-radius:8px;',
      'border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);',
      'color:var(--dsw-alias-label-secondary);',
      'font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:12px;line-height:18px;',
      'white-space:pre-wrap}',
      '.att-opt{display:flex;flex-direction:column;gap:2px;width:100%;padding:7px 9px;border-radius:8px;',
      'border:1px solid var(--dsw-alias-border-l1);background:transparent;color:inherit;',
      'font:inherit;font-size:12px;text-align:left;cursor:pointer}',
      '.att-opt:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}',
      '.att-opt[data-selected="true"]{border-color:var(--dsw-alias-brand-primary);',
      'background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}',
      '.att-opt[data-selected="true"]:hover:not(:disabled){',
      'background:color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,transparent)}',
      '.att-opt:disabled{opacity:.6;cursor:default}',
      '.att-opt-desc{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}',
      '.att-input{width:100%;min-height:52px;max-height:132px;resize:vertical;padding:7px 9px;border-radius:8px;',
      'border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);',
      'color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px}',
      '.att-input::placeholder{color:var(--dsw-alias-label-tertiary)}',
      '.att-input{transition:border-color .12s ease,background-color .12s ease}',
      '.att-input:focus{outline:none;border-color:var(--dsw-alias-brand-primary)}',
      '.att-input[data-active="true"]{border-color:var(--dsw-alias-brand-primary);',
      'background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,transparent)}',
      '.att-actions{display:flex;justify-content:flex-end;gap:8px}',
      '.att-btn{height:28px;padding:0 12px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);',
      'background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;',
      'cursor:pointer;white-space:nowrap;transition:background-color .12s ease,box-shadow .12s ease}',
      '.att-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}',
      '.att-btn:disabled{opacity:.5;cursor:default}',
      '.att-btn[data-variant="primary"]{background:var(--dsw-alias-brand-primary);',
      'border-color:transparent;color:var(--dsw-alias-label-primary-foreground)}',
      '.att-btn[data-variant="primary"]:hover:not(:disabled){',
      'background-color:var(--dsw-alias-button-primary-hover);box-shadow:var(--dsw-shadow-lv1)}',
      '.att-btn[data-variant="primary"]:active:not(:disabled){',
      'background-color:var(--dsw-alias-button-primary-hover);',
      'box-shadow:inset 0 0 0 999px var(--dsw-alias-interactive-bg-hover)}',
      '.att-btn[data-variant="danger"]{color:var(--dsw-alias-state-error-primary)}',
      '.att-btn[data-variant="danger"]:hover:not(:disabled){',
      'background:var(--dsw-alias-interactive-bg-hover-danger)}',
      '.att-grow{flex:1}',
      '.att-rows{display:flex;flex-direction:column;gap:2px}',
      '.att-row{display:flex;align-items:center;gap:8px;width:100%;padding:7px 8px;border:0;border-radius:8px;',
      'background:transparent;color:inherit;font:inherit;font-size:13px;text-align:left;cursor:pointer}',
      '.att-row:hover{background:var(--dsw-alias-interactive-bg-hover)}',
      '.att-row-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.att-row-action{flex:none;font-size:12px;color:var(--dsw-alias-brand-primary)}',
      '.att-more{font-size:12px;color:var(--dsw-alias-label-tertiary)}',
      '.att-error{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary);',
      'word-break:break-word}',
      '.att-skip{align-self:flex-start;padding:0;border:0;background:transparent;font:inherit;font-size:11px;',
      'color:var(--dsw-alias-label-tertiary);cursor:pointer;text-decoration:underline}',
      '.att-skip:hover{color:var(--dsw-alias-label-primary)}',
      '.att-cfg{display:flex;flex-direction:column;gap:14px;max-width:640px}',
      '.att-cfg-title{margin:0;font-size:16px;line-height:24px;font-weight:600}',
      '.att-cfg-intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}',
      '.att-cfg-modes{display:flex;flex-direction:column;border:1px solid var(--dsw-alias-border-l2);',
      'border-radius:12px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}',
      '.att-cfg-row{display:flex;align-items:flex-start;gap:12px;padding:12px 14px;',
      'border-top:1px solid var(--dsw-alias-border-l1);cursor:pointer}',
      '.att-cfg-row:first-child{border-top:0}',
      '.att-cfg-row[data-disabled="true"]{cursor:default;opacity:.6}',
      '.att-cfg-check{flex:none;width:16px;height:16px;margin:2px 0 0;accent-color:var(--dsw-alias-brand-primary);',
      'cursor:inherit}',
      '.att-cfg-text{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}',
      '.att-cfg-label{font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary)}',
      '.att-cfg-hint{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}',
      '.att-cfg-actions{display:flex;align-items:center;gap:10px}',
      '.att-cfg-check:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '@keyframes att-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}',
      '@media (prefers-reduced-motion:reduce){.att-card{animation:none}}',
      '.att-btn:focus-visible,.att-opt:focus-visible,.att-row:focus-visible,.att-title:focus-visible{',
      'outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
    ].join('')

    /** Install the plugin stylesheet; the Cordis effect removes it on unload. */
    function installStyles() {
      const tag = document.createElement('style')
      tag.dataset.plugin = 'dsh-approval-popups'
      tag.textContent = CSS
      document.head.appendChild(tag)
      return () => tag.remove()
    }

    function messageOf(cause) {
      return cause instanceof Error ? cause.message : String(cause)
    }

    /**
     * Narrow a question batch to the plan-review presentation, mirroring the
     * shipped planner card: one question carrying the plan as detail and the
     * named approve option.
     *
     * @param questions - the request's whole question batch.
     * @returns The narrowed review, or undefined for the generic flow.
     */
    function planReviewOf(questions) {
      if (questions.length !== 1) return undefined
      const question = questions[0]
      const intent = question.intent
      if (intent === undefined || intent.kind !== 'plan-review') return undefined
      if (typeof question.detail !== 'string' || question.detail === '') return undefined
      if (question.multiSelect === true) return undefined
      const options = Array.isArray(question.options) ? question.options : []
      const approve = options.find((option) => option.label === intent.approve)
      if (approve === undefined) return undefined
      const decline = options.find((option) => option.label !== intent.approve)
      return {
        id: question.id,
        question: question.question,
        plan: question.detail,
        approveLabel: approve.label,
        declineLabel: decline === undefined ? intent.reject : decline.label,
      }
    }

    /** Key of one pending request's in-progress answer. */
    function draftKeyOf(sessionId, key) {
      return `${sessionId}::${key}`
    }

    /** Starting draft for every question, matching the shipped composer's options/custom split. */
    function initialQuestionDrafts(questions) {
      return questions.map((question) => ({
        selected: [],
        custom: '',
        skipped: false,
        mode: Array.isArray(question.options) && question.options.length > 0 ? 'option' : 'custom',
      }))
    }

    /**
     * Whether an in-progress answer contains something worth keeping: a chosen
     * option, typed text, or an explicit skip. An all-empty draft is the same as
     * no draft, so the shipped composer keeps handling that request.
     */
    function hasQuestionDraft(drafts) {
      return Array.isArray(drafts) && drafts.some((draft) => (
        draft.selected.length > 0 || draft.custom.trim() !== '' || draft.skipped
      ))
    }

    /**
     * Attention tone. No audio asset ships with the plugin. Browsers gate audio
     * behind a user gesture, so the context is created on the first interaction
     * and every later notification reuses it.
     *
     * @returns `listen` for the one-time unlock effect and `play` for notices.
     */
    function createChime() {
      /** Peak amplitude per note. Under a master stage of 0.9 this stays just
       * below full scale, so the chime is loud without hard clipping. */
      const REQUEST_PEAK = 0.62
      const DONE_PEAK = 0.55

      let context
      let master

      const ensure = () => {
        if (context !== undefined) return context
        const Ctor = typeof window === 'undefined'
          ? undefined
          : (window.AudioContext ?? window.webkitAudioContext)
        if (Ctor === undefined) return undefined
        try {
          context = new Ctor()
          // One shared output stage: keeps the notes summing without clipping
          // while still leaving headroom for the loudest pair.
          master = context.createGain()
          master.gain.setValueAtTime(0.9, 0)
          master.connect(context.destination)
        } catch {
          context = undefined
          master = undefined
        }
        return context
      }

      const resume = () => {
        const audio = ensure()
        if (audio === undefined || audio.state !== 'suspended') return
        audio.resume().catch(() => {})
      }

      const note = (audio, frequency, start, duration, peak) => {
        const oscillator = audio.createOscillator()
        const gain = audio.createGain()
        oscillator.type = 'sine'
        oscillator.frequency.setValueAtTime(frequency, start)
        // Attack, then a slow body decay and a short release. A pure exponential
        // fall from the peak would spend most of its length inaudible, so the
        // tone is held near half level for the first part of its life.
        gain.gain.setValueAtTime(0.0001, start)
        gain.gain.exponentialRampToValueAtTime(peak, start + 0.015)
        gain.gain.exponentialRampToValueAtTime(peak * 0.6, start + duration * 0.5)
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
        oscillator.connect(gain)
        gain.connect(master ?? audio.destination)
        oscillator.start(start)
        oscillator.stop(start + duration + 0.03)
      }

      return {
        listen() {
          if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {}
          const unlock = () => resume()
          window.addEventListener('pointerdown', unlock, { capture: true, passive: true })
          window.addEventListener('keydown', unlock, { capture: true })
          return () => {
            window.removeEventListener('pointerdown', unlock, { capture: true })
            window.removeEventListener('keydown', unlock, { capture: true })
            const audio = context
            if (audio !== undefined) {
              try {
                audio.close().catch(() => {})
              } catch {
                // A closed or unavailable context must never break teardown.
              }
            }
          }
        },
        play(kind) {
          const audio = ensure()
          if (audio === undefined) return
          if (audio.state !== 'running') {
            resume()
            return
          }
          try {
            const now = audio.currentTime + 0.02
            if (kind === 'done') {
              note(audio, 660, now, 0.55, DONE_PEAK)
              return
            }
            // Three rising notes, spaced far enough apart to read as three
            // distinct rings rather than one smeared tone.
            note(audio, 740, now, 0.26, REQUEST_PEAK)
            note(audio, 988, now + 0.3, 0.26, REQUEST_PEAK)
            note(audio, 1319, now + 0.6, 0.45, REQUEST_PEAK)
          } catch {
            // Best effort: a blocked AudioContext must never break the card.
          }
        },
      }
    }

    /**
     * Client-side attention store. Pending interactions are read from the
     * shipped `uiSession.sessionStatus` projection; completion is the edge of a
     * session's live running flag, debounced so a between-turn gap does not
     * announce a finish. A completion notice is withdrawn as soon as its
     * Session is opened in the main view, but the finish chime rings either
     * way: the card is what "already read" suppresses, not the sound.
     *
     * @param ctx - Client root context with `sessions` and `uiSession`.
     * @param notify - Called for each newly arrived request or finish.
     * @returns Subscription surface plus the two dismiss actions.
     */
    function createAttentionStore(ctx, notify) {
      let pendingItems = []
      let completions = []
      // In-progress answers live here rather than in a card component, so
      // opening the Session in the main view does not unmount the only copy of
      // text and selections the user already entered.
      let drafts = new Map()
      let snapshot = { pending: [], completions, drafts }
      const listeners = new Set()
      const lastRunning = new Map()
      const timers = new Map()
      let primed = false
      let armed = false
      let disposed = false
      // `uiSession.sessionStatus` is a dotted Cordis service: reading it needs
      // the name in the reading fiber's own `inject`, so the store cannot look
      // it up on this context. The provider hands the source in instead.
      let statusSource
      // Session modes whose cards and chimes are allowed, read from the live
      // settings form. Subagents start off because delegation is noisy.
      let modes = { ...DEFAULT_MODES }
      let suppressNotify = false

      const statusOf = () => {
        if (statusSource === undefined) return undefined
        try {
          return statusSource.getSnapshot()
        } catch (error) {
          console.error('[dsh-approval-popups] could not read session status', error)
          return undefined
        }
      }

      const emit = () => {
        snapshot = { pending: pendingItems, completions, drafts }
        for (const listener of [...listeners]) listener()
      }

      const rowOf = (id) => {
        const list = ctx.sessions === undefined ? undefined : ctx.sessions.list
        const snapshotValue = list === undefined ? undefined : list.getSnapshot()
        return snapshotValue === undefined ? undefined : snapshotValue.byId[id]
      }

      const modeOf = (id) => {
        const row = rowOf(id)
        if (row === undefined) return 'session'
        if (row.origin === 'subagent' || row.subagent != null) return 'subagent'
        if (row.origin === 'side') return 'side'
        return 'session'
      }

      const allowed = (id) => modes[modeOf(id)] !== false

      const currentSessionId = () => {
        const list = ctx.sessions === undefined ? undefined : ctx.sessions.list
        const snapshotValue = list === undefined ? undefined : list.getSnapshot()
        if (snapshotValue === undefined) return undefined
        for (const id of Object.keys(snapshotValue.byId)) {
          if ((snapshotValue.byId[id].retainedBy?.mainView ?? 0) > 0) return id
        }
        return undefined
      }

      const cancel = (id) => {
        const timer = timers.get(id)
        if (timer === undefined) return
        clearTimeout(timer)
        timers.delete(id)
      }

      const removeCompletion = (id) => {
        if (!completions.some((entry) => entry.sessionId === id)) return false
        completions = completions.filter((entry) => entry.sessionId !== id)
        return true
      }

      // Opening a Session's main view is the acknowledgement: the result is on
      // screen, so its notice must never outlive that navigation. The shipped
      // controller keeps at most one `mainView` retention and republishes the
      // list row on retain/release, so this also covers the sidebar.
      const pruneOpen = () => {
        const list = ctx.sessions === undefined ? undefined : ctx.sessions.list
        const state = list === undefined ? undefined : list.getSnapshot()
        if (state === undefined || state.byId === undefined) return false
        let changed = false
        for (const id of Object.keys(state.byId)) {
          if ((state.byId[id].retainedBy?.mainView ?? 0) <= 0) continue
          if (removeCompletion(id)) changed = true
        }
        return changed
      }

      const schedule = (id) => {
        if (timers.has(id)) return
        timers.set(id, setTimeout(() => {
          timers.delete(id)
          if (disposed) return
          const state = statusOf()?.get(id)
          if (state !== undefined && (state.running === true || state.pendingInteraction !== undefined)) return
          if (!allowed(id)) return
          // An opened Session already shows the result, so it never gets a card,
          // even while the window is in the background: stacking a card over a
          // transcript the user has open is what this plugin is meant to avoid.
          // The finish still rings, because the Session you are watching is the
          // one whose ending is easiest to miss.
          if (id === currentSessionId()) {
            if (!suppressNotify) notify('done')
            return
          }
          completions = [
            { sessionId: id, at: Date.now() },
            ...completions.filter((entry) => entry.sessionId !== id),
          ].slice(0, COMPLETION_LIMIT)
          emit()
          if (!suppressNotify) notify('done')
        }, SETTLE_MS))
      }

      const syncPending = (map) => {
        const incoming = []
        for (const [id, state] of map) {
          const pending = state.pendingInteraction
          if (pending === undefined || !allowed(id)) continue
          incoming.push({
            sessionId: id,
            key: String(pending.key ?? id),
            kind: String(pending.kind ?? 'question'),
            pending,
          })
        }
        const known = new Set(pendingItems.map((item) => item.key))
        const fresh = incoming.filter((item) => !known.has(item.key))
        for (const item of fresh) {
          const draftKey = draftKeyOf(item.sessionId, item.key)
          if (!drafts.has(draftKey) && Array.isArray(item.pending.questions)) {
            drafts = new Map(drafts).set(draftKey, initialQuestionDrafts(item.pending.questions))
          }
        }
        if (armed && fresh.length > 0 && !suppressNotify) notify('pending')
        const byKey = new Map(incoming.map((item) => [item.key, item]))
        const kept = pendingItems
          .filter((item) => byKey.has(item.key))
          .map((item) => byKey.get(item.key))
        const next = [...fresh, ...kept]
        const same = pendingItems.length === next.length
          && pendingItems.every((item, index) => item.key === next[index].key && item.pending === next[index].pending)
        if (same) return false
        pendingItems = next
        return true
      }

      /** Drop drafts whose request is gone; hidden-but-live requests (mode off) keep theirs. */
      const pruneDrafts = (map) => {
        if (drafts.size === 0) return false
        const live = new Set()
        for (const [id, state] of map) {
          const pending = state.pendingInteraction
          if (pending !== undefined) live.add(draftKeyOf(id, String(pending.key ?? id)))
        }
        let changed = false
        const next = new Map()
        for (const [key, value] of drafts) {
          if (live.has(key)) next.set(key, value)
          else changed = true
        }
        if (!changed) return false
        drafts = next
        return true
      }

      const syncRunning = (map) => {
        if (!primed) {
          for (const [id, state] of map) lastRunning.set(id, state.running === true)
          primed = true
          return false
        }
        let changed = false
        for (const [id, state] of map) {
          const now = state.running === true
          const was = lastRunning.get(id) === true
          lastRunning.set(id, now)
          if (now) {
            cancel(id)
            if (removeCompletion(id)) changed = true
            continue
          }
          if (!was) continue
          if (state.pendingInteraction !== undefined) continue
          if (!allowed(id)) continue
          schedule(id)
        }
        return changed
      }

      const refresh = () => {
        if (disposed) return
        const map = statusOf()
        if (map === undefined) return
        const pendingChanged = syncPending(map)
        const runningChanged = syncRunning(map)
        const openChanged = pruneOpen()
        const draftChanged = pruneDrafts(map)
        if (pendingChanged || runningChanged || openChanged || draftChanged) emit()
        armed = true
      }

      return {
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        getSnapshot() {
          return snapshot
        },
        refresh,
        setModes(next) {
          const merged = normalizeModes(next)
          if (MODE_KEYS.every((key) => merged[key] === modes[key])) return
          modes = merged
          for (const id of [...timers.keys()]) {
            if (!allowed(id)) cancel(id)
          }
          const kept = completions.filter((entry) => allowed(entry.sessionId))
          if (kept.length !== completions.length) {
            completions = kept
            emit()
          }
          // A mode turned on while requests are already pending adds those
          // cards, but re-reading old requests must not ring as if they just
          // arrived.
          suppressNotify = true
          try {
            refresh()
          } finally {
            suppressNotify = false
          }
        },
        attachStatus(source) {
          statusSource = source
        },
        detachStatus() {
          statusSource = undefined
        },
        dispose() {
          disposed = true
          for (const timer of timers.values()) clearTimeout(timer)
          timers.clear()
          listeners.clear()
        },
        dismiss(sessionId) {
          if (!removeCompletion(sessionId)) return
          emit()
        },
        dismissAll() {
          if (completions.length === 0) return
          completions = []
          emit()
        },
        /** Store one question batch's in-progress answer and repaint the stack. */
        setQuestionDraft(sessionId, key, next) {
          const draftKey = draftKeyOf(sessionId, key)
          if (drafts.get(draftKey) === next) return
          drafts = new Map(drafts).set(draftKey, next)
          emit()
        },
      }
    }

    /** Shared card chrome: tone dot, kind label, and a Session title that opens it. */
    function CardShell({ tone, kind, title, onOpen, children }) {
      return h(
        'section',
        { className: 'att-card', 'data-tone': tone },
        h(
          'header',
          { className: 'att-head' },
          h('span', { className: 'att-dot', 'data-tone': tone }),
          h('span', { className: 'att-kind' }, kind),
          h(
            'button',
            {
              type: 'button',
              className: 'att-title',
              title,
              onClick: onOpen,
            },
            title,
          ),
        ),
        h('div', { className: 'att-body' }, React.Children.toArray(children)),
      )
    }

    /** One pending approval: the same one-shot decision the composer card offers. */
    function ApprovalCard({ item, t, titleOf, openSession, resolveText }) {
      const pending = item.pending
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState(null)

      const reason = pending.displayReason !== undefined && pending.displayReason !== null
        ? resolveText(pending.displayReason)
        : typeof pending.reason === 'string' ? pending.reason : ''
      const toolName = typeof pending.toolName === 'string' ? pending.toolName : ''
      const headline = reason === ''
        ? t('approval.headline', { toolName: toolName === '' ? '?' : toolName })
        : reason

      const answer = (outcome) => {
        if (busy) return
        if (typeof pending.answer !== 'function') {
          setError(t('error.unsupported'))
          return
        }
        setBusy(true)
        setError(null)
        Promise.resolve()
          .then(() => pending.answer(outcome))
          .catch((cause) => {
            setBusy(false)
            setError(t('error', { message: messageOf(cause) }))
          })
      }

      return h(
        CardShell,
        {
          tone: 'warn',
          kind: t('kind.approval'),
          title: titleOf(item.sessionId),
          onOpen: () => openSession(item.sessionId),
        },
        h('p', { className: 'att-qtext' }, headline),
        toolName !== '' && reason !== '' ? h('div', { className: 'att-mono' }, toolName) : null,
        error === null ? null : h('p', { className: 'att-error' }, error),
        h(
          'div',
          { className: 'att-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'att-btn',
              'data-variant': 'danger',
              disabled: busy,
              onClick: () => answer('rejected'),
            },
            t('approval.reject'),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'att-btn',
              'data-variant': 'primary',
              disabled: busy,
              onClick: () => answer('allowed-once'),
            },
            t('approval.allowOnce'),
          ),
        ),
      )
    }

    /** One plan waiting for approval: the plan text plus approve / send back. */
    function PlanReviewCard({ item, plan, t, titleOf, openSession }) {
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState(null)

      const answer = (label) => {
        if (busy) return
        if (typeof item.pending.answer !== 'function') {
          setError(t('error.unsupported'))
          return
        }
        setBusy(true)
        setError(null)
        Promise.resolve()
          .then(() => item.pending.answer({ answers: [{ id: plan.id, selected: [label] }] }))
          .catch((cause) => {
            setBusy(false)
            setError(t('error', { message: messageOf(cause) }))
          })
      }

      return h(
        CardShell,
        {
          tone: 'warn',
          kind: t('kind.plan'),
          title: titleOf(item.sessionId),
          onOpen: () => openSession(item.sessionId),
        },
        h('p', { className: 'att-qtext' }, plan.question),
        h('pre', { className: 'att-plan' }, plan.plan),
        error === null ? null : h('p', { className: 'att-error' }, error),
        h(
          'div',
          { className: 'att-actions' },
          typeof plan.declineLabel !== 'string' ? null : h(
            'button',
            {
              type: 'button',
              className: 'att-btn',
              'data-variant': 'danger',
              disabled: busy,
              onClick: () => answer(plan.declineLabel),
            },
            t('plan.decline'),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'att-btn',
              'data-variant': 'primary',
              disabled: busy,
              onClick: () => answer(plan.approveLabel),
            },
            t('plan.approve'),
          ),
        ),
      )
    }

    /**
     * The question batch itself: options, custom text, per-question skip. The
     * popup and the composer takeover share this form so both edit the same
     * store-owned draft.
     */
    function QuestionForm({ item, questions, draft, setDraft, t }) {
      const pending = item.pending
      // The draft is owned by the attention store, not by this mounted card:
      // opening the Session unmounts the popup before the composer takeover
      // mounts, and the incomplete answer must still be there.
      const drafts = Array.isArray(draft) && draft.length === questions.length
        ? draft
        : initialQuestionDrafts(questions)
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState(null)

      const update = (index, patch) => {
        setDraft(drafts.map((current, position) => (
          position === index ? { ...current, ...patch } : current
        )))
      }

      const toggle = (index, label, multi) => {
        setDraft(drafts.map((current, position) => {
          if (position !== index) return current
          const selected = multi === true
            ? (current.selected.includes(label)
              ? current.selected.filter((value) => value !== label)
              : [...current.selected, label])
            : [label]
          return {
            ...current,
            selected,
            skipped: false,
            mode: multi === true ? current.mode : 'option',
          }
        }))
      }

      /** Focusing the field takes the selection (single-select) without clearing text. */
      const activate = (index) => {
        setDraft(drafts.map((current, position) => (
          position === index && current.mode !== 'custom' ? { ...current, mode: 'custom' } : current
        )))
      }

      const complete = drafts.every((draft, index) => {
        if (draft.skipped) return true
        const question = questions[index]
        if (question.multiSelect === true) {
          return draft.selected.length > 0 || draft.custom.trim() !== ''
        }
        if (draft.mode === 'custom') return draft.custom.trim() !== ''
        return draft.selected.length > 0
      })

      const submit = () => {
        if (busy) return
        if (typeof pending.answer !== 'function') {
          setError(t('error.unsupported'))
          return
        }
        const answers = questions.map((question, index) => {
          const draft = drafts[index]
          if (draft.skipped) return { id: question.id, selected: [] }
          const custom = draft.custom.trim()
          if (question.multiSelect === true) {
            return {
              id: question.id,
              selected: draft.selected,
              ...(custom === '' ? {} : { custom }),
            }
          }
          if (draft.mode === 'custom') {
            return {
              id: question.id,
              selected: [],
              ...(custom === '' ? {} : { custom }),
            }
          }
          return { id: question.id, selected: draft.selected }
        })
        setBusy(true)
        setError(null)
        Promise.resolve()
          .then(() => pending.answer({ answers }))
          .catch((cause) => {
            setBusy(false)
            setError(t('error', { message: messageOf(cause) }))
          })
      }

      return h(
        React.Fragment,
        null,
        h(
          'div',
          { className: 'att-rows' },
          questions.map((question, index) => h(
            'div',
            { key: question.id ?? String(index), className: 'att-body', style: { padding: 0 } },
            question.header === undefined || question.header === ''
              ? null
              : h('div', { className: 'att-qhead' }, question.header),
            h('p', { className: 'att-qtext' }, question.question),
            typeof question.detail !== 'string' || question.detail === ''
              ? null
              : h('pre', { className: 'att-plan' }, question.detail),
            ...(Array.isArray(question.options) ? question.options : []).map((option) => h(
              'button',
              {
                key: option.label,
                type: 'button',
                className: 'att-opt',
                'data-selected': (
                  question.multiSelect === true
                    ? drafts[index].selected.includes(option.label)
                    : drafts[index].mode === 'option' && drafts[index].selected.includes(option.label)
                ) ? 'true' : 'false',
                disabled: busy,
                onClick: () => toggle(index, option.label, question.multiSelect),
              },
              h('span', { className: 'att-opt-label' }, option.label),
              typeof option.description === 'string' && option.description !== ''
                ? h('span', { className: 'att-opt-desc' }, option.description)
                : null,
            )),
            h('textarea', {
              className: 'att-input',
              rows: 2,
              value: drafts[index].custom,
              disabled: busy,
              placeholder: t('question.custom'),
              'data-active': drafts[index].mode === 'custom' ? 'true' : 'false',
              onFocus: () => activate(index),
              onChange: (event) => update(index, {
                custom: event.target.value,
                mode: 'custom',
              }),
            }),
            questions.length > 1
              ? h(
                'button',
                {
                  type: 'button',
                  className: 'att-skip',
                  disabled: busy,
                  onClick: () => update(index, {
                    skipped: !drafts[index].skipped,
                    selected: [],
                    custom: '',
                    mode: 'option',
                  }),
                },
                drafts[index].skipped ? t('question.unskip') : t('question.skip'),
              )
              : null,
          )),
        ),
        error === null ? null : h('p', { className: 'att-error' }, error),
        h(
          'div',
          { className: 'att-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'att-btn',
              'data-variant': 'primary',
              disabled: busy || !complete,
              onClick: submit,
            },
            t('question.submit'),
          ),
        ),
      )
    }

    /** The popup-card presentation of a question batch. */
    function QuestionCard(props) {
      const { item, t, titleOf, openSession } = props
      return h(
        CardShell,
        {
          tone: 'warn',
          kind: t('kind.question'),
          title: titleOf(item.sessionId),
          onOpen: () => openSession(item.sessionId),
        },
        h(QuestionForm, props),
      )
    }

    /**
     * Composer takeover for a question whose draft started in the popup: the
     * main view shows the same store-owned draft while the popup card hides.
     */
    function ComposerQuestion({ matched, sessionId, store, t }) {
      const snapshot = React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
      return h(
        'section',
        { className: 'att-card att-composer', 'data-tone': 'warn' },
        h(
          'div',
          { className: 'att-body' },
          h(QuestionForm, {
            item: { sessionId, key: String(matched.key ?? sessionId), pending: matched },
            questions: Array.isArray(matched.questions) ? matched.questions : [],
            draft: snapshot.drafts.get(draftKeyOf(sessionId, String(matched.key ?? sessionId))),
            setDraft: (next) => store.setQuestionDraft(
              sessionId,
              String(matched.key ?? sessionId),
              next,
            ),
            t,
          }),
        ),
      )
    }

    /** Route one pending interaction to its presentation. */
    function PendingCard(props) {
      const { item } = props
      if (item.kind === 'approval') return h(ApprovalCard, props)
      const questions = Array.isArray(item.pending.questions) ? item.pending.questions : []
      const plan = planReviewOf(questions)
      if (plan !== undefined) return h(PlanReviewCard, { ...props, plan })
      return h(QuestionCard, { ...props, questions })
    }

    /** One aggregated card for sessions that finished while you were elsewhere. */
    function CompletionCard({ completions, t, titleOf, openSession, store }) {
      const shown = completions.slice(0, COMPLETION_ROWS)
      const extra = completions.length - shown.length
      return h(
        'section',
        { className: 'att-card' },
        h(
          'header',
          { className: 'att-head' },
          h('span', { className: 'att-dot', 'data-tone': 'done' }),
          h('span', { className: 'att-kind' }, t('kind.done')),
          h(
            'span',
            { className: 'att-kind', style: { marginLeft: 'auto', opacity: 0.8 } },
            completions.length === 1 ? '' : t('done.n', { n: completions.length }),
          ),
        ),
        h(
          'div',
          { className: 'att-body' },
          h(
            'div',
            { className: 'att-rows' },
            shown.map((entry) => h(
              'button',
              {
                key: entry.sessionId,
                type: 'button',
                className: 'att-row',
                title: titleOf(entry.sessionId),
                onClick: () => {
                  openSession(entry.sessionId)
                  store.dismiss(entry.sessionId)
                },
              },
              h('span', { className: 'att-row-title' }, titleOf(entry.sessionId)),
              h('span', { className: 'att-row-action' }, t('open')),
            )),
          ),
          extra > 0 ? h('div', { className: 'att-more' }, t('done.more', { n: extra })) : null,
          h(
            'div',
            { className: 'att-actions' },
            h(
              'button',
              { type: 'button', className: 'att-btn att-grow', onClick: () => store.dismissAll() },
              t('dismiss'),
            ),
          ),
        ),
      )
    }

    /**
     * Configuration page for the plugin's own Settings section. The switches
     * stage their edits and write them in one revision-fenced save; the Host
     * schema declares the fields volatile, so a saved choice reaches the card
     * stack without reloading the plugin or the page.
     */
    function ConfigSection({ t, form }) {
      // ConfigForm methods live on a class prototype; hand React closures so
      // it never calls `subscribe`/`getSnapshot` without their receiver.
      const subscribe = (listener) => form.subscribe(listener)
      const getSnapshot = () => form.getSnapshot()
      const snapshot = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
      const [draft, setDraft] = React.useState(null)
      const [saving, setSaving] = React.useState(false)
      const [failed, setFailed] = React.useState(false)
      const stored = normalizeModes(snapshot.value === undefined ? undefined : snapshot.value.modes)
      const modes = draft === null ? stored : draft
      const writable = snapshot.status === 'ready' && snapshot.writable === true && snapshot.revision !== undefined
      const dirty = draft !== null && MODE_KEYS.some((key) => draft[key] !== stored[key])

      const toggle = (key) => {
        if (!writable || saving) return
        setFailed(false)
        setDraft({ ...modes, [key]: !modes[key] })
      }

      const save = () => {
        if (!writable || saving || !dirty) return
        const ops = MODE_KEYS
          .filter((key) => draft[key] !== stored[key])
          .map((key) => ({ op: 'set', path: ['modes', key], value: draft[key] }))
        setSaving(true)
        setFailed(false)
        form.mutate(ops, snapshot.revision).then((ok) => {
          setSaving(false)
          if (ok) setDraft(null)
          else setFailed(true)
        }, () => {
          setSaving(false)
          setFailed(true)
        })
      }

      if (snapshot.status === 'loading' || snapshot.status === 'unavailable') {
        return h(
          'div',
          { className: 'att-cfg' },
          h('h2', { className: 'att-cfg-title' }, t('config.title')),
          h(
            'p',
            { className: 'att-cfg-intro', role: 'status' },
            t(snapshot.status === 'loading' ? 'config.loading' : 'config.unavailable'),
          ),
        )
      }

      return h(
        'div',
        { className: 'att-cfg' },
        h('h2', { className: 'att-cfg-title' }, t('config.title')),
        h('p', { className: 'att-cfg-intro' }, t('config.intro')),
        snapshot.writable !== true
          ? h('p', { className: 'att-cfg-intro', role: 'status' }, t('config.readOnly'))
          : null,
        h(
          'div',
          { className: 'att-cfg-modes', role: 'group', 'aria-label': t('config.modes') },
          MODE_KEYS.map((key) => h(
            'label',
            {
              key,
              className: 'att-cfg-row',
              'data-disabled': writable ? 'false' : 'true',
            },
            h('input', {
              type: 'checkbox',
              className: 'att-cfg-check',
              checked: modes[key] === true,
              disabled: !writable || saving,
              'aria-label': t(`config.mode.${key}`),
              'aria-describedby': `att-cfg-hint-${key}`,
              onChange: () => toggle(key),
            }),
            h(
              'span',
              { className: 'att-cfg-text' },
              h('span', { className: 'att-cfg-label' }, t(`config.mode.${key}`)),
              h('span', { className: 'att-cfg-hint', id: `att-cfg-hint-${key}` }, t(`config.mode.${key}.hint`)),
            ),
          )),
        ),
        h(
          'div',
          { className: 'att-cfg-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'att-btn',
              'data-variant': 'primary',
              disabled: !writable || !dirty || saving,
              onClick: save,
            },
            saving ? t('config.saving') : t('config.save'),
          ),
          failed
            ? h('p', { className: 'att-error', role: 'status' }, t('config.saveFailed'))
            : null,
        ),
      )
    }

    /**
     * Frame-wide stack. Pending cards for the Session already on screen are
     * hidden because the shipped composer takeover shows the same request.
     */
    function AttentionStack(props) {
      const { store, t, openSession, resolveText, useSessions, usePanelInfo } = props
      const snapshot = React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
      const byId = useSessions((state) => state.byId)
      const currentId = useSessions((state) => {
        const rows = state.byId === undefined ? {} : state.byId
        for (const id of Object.keys(rows)) {
          if ((rows[id].retainedBy?.mainView ?? 0) > 0) return id
        }
        return undefined
      })
      const panelActive = usePanelInfo((info) => info.activePanelId !== null)

      const title = (id) => {
        const row = byId === undefined ? undefined : byId[id]
        const value = row !== undefined && typeof row.title === 'string' ? row.title.trim() : ''
        return value === '' ? t('unnamed') : value
      }

      const visible = snapshot.pending.filter((item) => (
        panelActive === true || item.sessionId !== currentId
      ))

      const cards = visible.map((item) => {
        const draftKey = draftKeyOf(item.sessionId, item.key)
        return h(PendingCard, {
          key: draftKey,
          item,
          draft: snapshot.drafts.get(draftKey),
          setDraft: (next) => store.setQuestionDraft(item.sessionId, item.key, next),
          t,
          titleOf: title,
          openSession,
          resolveText,
        })
      })

      if (snapshot.completions.length > 0) {
        cards.push(h(CompletionCard, {
          key: 'att-completions',
          completions: snapshot.completions,
          t,
          titleOf: title,
          openSession,
          store,
        }))
      }

      if (cards.length === 0) return null
      return h(
        'div',
        {
          className: 'att-root',
          role: 'region',
          'aria-label': t('region'),
          // DSH 0.2.2-rc.2 narrowed macOS Desktop's automatic no-drag exclusion to
          // `data-window-drag` rows. This overlay is not inside one, but on a very
          // short window it can cover the header, so it declares its own region:
          // clicks and scrolls inside the stack must not start a window drag.
          'data-window-drag-exclude': true,
        },
        cards,
      )
    }

    const inject = ['slots', 'locale', 'sessions', 'uiSession', 'uiWorkspace']

    function apply(ctx) {
      // Every contribution is isolated: a Client service that is late, absent,
      // or throwing must never take the card stack down with it. Cordis
      // discards the whole plugin fiber when `apply` throws, so one failed
      // subscription used to leave the overlay without a single occupant —
      // the plugin loaded and looked enabled while showing nothing.
      const guard = (label, run) => {
        try {
          return run()
        } catch (error) {
          console.error(`[dsh-approval-popups] ${label}`, error)
          return undefined
        }
      }

      guard('dictionaries', () => ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-approval-popups: dictionaries'))
      guard('styles', () => ctx.effect(() => installStyles(), 'dsh-approval-popups: styles'))

      const chime = createChime()
      guard('audio unlock', () => ctx.effect(() => chime.listen(), 'dsh-approval-popups: audio unlock'))
      const store = createAttentionStore(ctx, (kind) => chime.play(kind))
      guard('store', () => ctx.effect(() => () => store.dispose(), 'dsh-approval-popups: store'))

      // A question draft that started in the popup follows the user into the
      // main view. Elect this entry only when such a draft exists; the shipped
      // question composer keeps every other request (including empty drafts and
      // plan reviews) exactly as it is.
      guard('composer draft', () => ctx.slots.inject('conversation.composer', () => ctx.slots.register({
        name: 'conversation.composer',
        priority: -5,
        locale: NS,
        select: ({ sessionId, pendingInteraction }) => {
          if (sessionId === undefined || pendingInteraction === undefined) return null
          if (pendingInteraction.kind !== 'question') return null
          const questions = Array.isArray(pendingInteraction.questions) ? pendingInteraction.questions : []
          if (questions.length === 0 || planReviewOf(questions) !== undefined) return null
          const key = String(pendingInteraction.key ?? sessionId)
          return hasQuestionDraft(store.getSnapshot().drafts.get(draftKeyOf(sessionId, key)))
            ? pendingInteraction
            : null
        },
        inject: (sessionId) => ({ sessionId, store }),
      }, ComposerQuestion)))

      // The configuration lives on the Host entry and reaches the browser
      // through the shared `configForms` service. It is optional here: without
      // it the plugin keeps the schema defaults and still shows cards.
      guard('configuration', () => ctx.inject(['configForms'], (scoped) => {
        const form = scoped.configForms.get(ENTRY_ID)
        const applyModes = () => {
          const value = form.getSnapshot().value
          if (value !== undefined) store.setModes(value.modes)
        }
        applyModes()
        scoped.effect(() => {
          const offForm = form.subscribe(applyModes)
          const offPage = ctx.slots.inject('settings.section', () => ctx.slots.register({
            name: 'settings.section',
            id: ENTRY_ID,
            order: 70,
            locale: NS,
            label: () => ctx.locale.bind(NS)('config.nav'),
            inject: () => ({ form }),
          }, ConfigSection))
          return () => {
            offForm()
            offPage()
          }
        }, 'dsh-approval-popups: settings page')
      }))

      // `uiSession.sessionStatus` is a sub-service that
      // `uiSession.sessionStatus` is a dotted Cordis service provided by
      // `@deepseek-ai/dsh-client-ui-session-status`. Cordis admits a dotted name
      // only on a fiber that declares it in `inject`; reading it through this
      // plugin's own context throws `cannot get property ... without inject`.
      // The scoped context `ctx.inject` hands the callback can read it, so the
      // provider passes the source in rather than letting the store look it up.
      guard('session status', () => ctx.inject(['uiSession.sessionStatus'], (scoped) => {
        const source = scoped.uiSession.sessionStatus
        store.attachStatus(source)
        const read = () => store.refresh()
        const dispose = source.subscribe(read)
        read()
        return () => {
          dispose()
          store.detachStatus()
        }
      }))

      // The sidebar opens a Session through the Session Controller, which
      // retains it as `mainView` and republishes the list row. Watching the
      // list is how an already-shown completion notice learns it was opened.
      ctx.effect(() => {
        const list = ctx.sessions === undefined ? undefined : ctx.sessions.list
        if (list === undefined || typeof list.subscribe !== 'function') return () => {}
        return list.subscribe(() => store.refresh())
      }, 'dsh-approval-popups: main view')

      const openSession = (sessionId) => {
        try {
          ctx.uiWorkspace.openSession(sessionId)
        } catch (error) {
          console.error('[dsh-approval-popups] could not open session', error)
        }
      }

      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: STACK_ID,
        order: 80,
        locale: NS,
        inject: () => ({
          store,
          openSession,
          resolveText: (value) => ctx.locale.resolveText(value),
        }),
      }, AttentionStack))
    }

    return {
      name: 'dsh-approval-popups-client',
      inject,
      apply,
    }
  },
})
