window.__ModuleLoader__.load({
  id: 'dsh-approval-popups',
  factory: (require) => {
    const React = require('react')
    const h = React.createElement
    const useIsomorphicLayoutEffect = typeof window !== 'undefined'
      && typeof window.requestAnimationFrame === 'function'
      ? React.useLayoutEffect
      : React.useEffect
    // React 19 treats `inert` as a boolean attribute; React 18 expects the
    // empty-string HTML spelling. The harness owns 18, DSH ships 19.
    const LEAVING_INERT = Number.parseInt(String(React.version ?? ''), 10) >= 19 ? true : ''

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

    /**
     * Main-panel ids that render a real Session and its native composer while
     * still occupying the workspace panel slot. AgentWorkStudio is a
     * full-panel host: selecting it sets `activePanelId` even though the
     * focused Session's transcript is on screen.
     */
    const SESSION_HOST_PANEL_IDS = new Set(['agent-work-studio'])

    /** How long a session must stay idle before it counts as finished. */
    const SETTLE_MS = 1600

    /** How many completions one card lists before collapsing the rest. */
    const COMPLETION_ROWS = 4

    /** How many completions the store keeps. */
    const COMPLETION_LIMIT = 12

    /** Time a leaving card stays mounted so its exit motion can finish. */
    const CARD_EXIT_MS = 480

    /** Duration of the spring that carries existing cards to their new slot. */
    const CARD_SHIFT_MS = 640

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
      '.att-root{position:fixed;right:16px;bottom:16px;z-index:80;width:min(432px,calc(100vw - 24px));',
      'pointer-events:none;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary)}',
      '.att-root *{box-sizing:border-box}',
      '.att-scroll{display:flex;flex-direction:column;gap:12px;max-height:min(76vh,780px);',
      'overflow-y:auto;overflow-x:clip;padding:14px;margin:-14px;pointer-events:auto;',
      'scrollbar-width:thin;scrollbar-color:var(--dsw-alias-scrollbar-bg-l2) transparent;',
      'overscroll-behavior:contain}',
      // The wrapper is the spring/FLIP layer; the card itself carries the
      // horizontal entry and exit motion, so the two effects never fight over
      // the same transform.
      '.att-item{position:relative;z-index:0;flex:none;min-width:0;will-change:transform}',
      '.att-item:not(:last-child){z-index:1}',
      '.att-item[data-phase="leaving"]{pointer-events:none}',
      '.att-card{--att-accent:var(--dsw-alias-brand-primary);position:relative;background:var(--dsw-alias-bg-layer-1);',
      'border:1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 84%,transparent);',
      // flex:none is load-bearing: overflow:hidden makes the automatic minimum
      // height of a flex item zero, so without it a tall card (many questions)
      // shrinks to the stack max-height and clips its own submit row.
      'border-radius:16px;flex:none;',
      'box-shadow:0 1px 2px rgba(0,0,0,.05),var(--dsw-elevation-prominent,0 12px 30px rgba(0,0,0,.16));',
      'overflow:hidden;transition:border-color .18s ease,box-shadow .18s ease}',
      '.att-composer{width:100%;max-width:100%}',
      '@supports (color:light-dark(#000,#fff)){',
      '.att-card{background:light-dark(var(--dsw-alias-bg-overlay),var(--dsw-alias-bg-layer-1))}}',
      '.att-card[data-tone="warn"]{--att-accent:var(--dsw-alias-state-warn-primary);',
      'border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 42%,var(--dsw-alias-border-l2))}',
      '.att-card[data-tone="done"]{--att-accent:var(--dsw-alias-state-success-primary);',
      'border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,var(--dsw-alias-border-l2))}',
      '.att-head{display:flex;align-items:center;gap:10px;padding:10px 12px 10px 11px;min-height:50px;',
      'background:linear-gradient(105deg,color-mix(in srgb,var(--att-accent) 10%,var(--dsw-alias-bg-layer-2)),',
      'var(--dsw-alias-bg-layer-2) 68%);border-bottom:1px solid var(--dsw-alias-border-l1)}',
      '.att-glyph{flex:none;width:30px;height:30px;display:grid;place-items:center;border-radius:10px;',
      'color:var(--att-accent);background:color-mix(in srgb,var(--att-accent) 12%,var(--dsw-alias-bg-layer-1));',
      'border:1px solid color-mix(in srgb,var(--att-accent) 22%,transparent)}',
      '.att-icon{display:block;flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;',
      'stroke-linecap:round;stroke-linejoin:round}',
      '.att-heading{display:flex;flex-direction:column;align-items:flex-start;gap:1px;flex:1;min-width:0}',
      '.att-kind{font-size:10.5px;line-height:15px;font-weight:650;letter-spacing:.065em;text-transform:uppercase;',
      'color:var(--dsw-alias-label-secondary)}',
      '.att-title{display:inline-flex;align-items:center;gap:2px;max-width:100%;min-width:0;padding:0;border:0;',
      'background:transparent;font:inherit;font-size:12.5px;line-height:18px;font-weight:500;',
      'color:var(--dsw-alias-label-secondary);text-align:left;cursor:pointer}',
      '.att-title-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.att-title:hover{color:var(--dsw-alias-label-primary)}',
      '.att-title-icon{width:12px;height:12px;opacity:.45;transition:transform .18s ease,opacity .18s ease}',
      '.att-title:hover .att-title-icon{opacity:.9;transform:translateX(1px)}',
      '.att-count{flex:none;margin-left:auto;padding:2px 8px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);',
      'background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 65%,transparent);font-size:11px;line-height:16px;',
      'color:var(--dsw-alias-label-secondary);white-space:nowrap}',
      '.att-body{display:flex;flex-direction:column;gap:10px;padding:13px}',
      '.att-qtext{margin:0;font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary);',
      'white-space:pre-wrap;word-break:break-word}',
      '.att-qhead{font-size:10.5px;line-height:15px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;',
      'color:var(--dsw-alias-label-tertiary)}',
      '.att-mono{align-self:flex-start;max-width:100%;padding:2px 7px;border-radius:6px;',
      'border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);',
      'font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);',
      'font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}',
      '.att-plan{max-height:150px;overflow:auto;margin:0;padding:9px 11px;border-radius:10px;',
      'border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);',
      'color:var(--dsw-alias-label-secondary);',
      'font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);',
      'font-size:11.5px;line-height:18px;white-space:pre-wrap}',
      '.att-rows{display:flex;flex-direction:column;gap:14px}',
      '.att-question{display:flex;flex-direction:column;gap:8px;min-width:0}',
      '.att-question+.att-question{padding-top:13px;border-top:1px solid var(--dsw-alias-border-l1)}',
      '.att-options{display:flex;flex-direction:column;gap:6px}',
      '.att-opt{display:flex;align-items:flex-start;gap:9px;width:100%;padding:9px 10px;border-radius:11px;',
      'border:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-bg-base) 55%,transparent);',
      'color:inherit;font:inherit;font-size:12.5px;line-height:18px;text-align:left;cursor:pointer;',
      'transition:background-color .16s ease,border-color .16s ease,box-shadow .16s ease}',
      '.att-opt:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);',
      'border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 28%,var(--dsw-alias-border-l2))}',
      '.att-opt[data-selected="true"]{border-color:var(--dsw-alias-brand-primary);',
      'background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);',
      'box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent)}',
      '.att-opt[data-selected="true"]:hover:not(:disabled){',
      'background:color-mix(in srgb,var(--dsw-alias-brand-primary) 15%,transparent)}',
      '.att-opt:disabled{opacity:.55;cursor:default}',
      '.att-opt-mark{flex:none;display:grid;place-items:center;width:17px;height:17px;margin-top:1px;',
      'border-radius:50%;border:1.5px solid var(--dsw-alias-border-l2);',
      'color:var(--dsw-alias-label-primary-foreground);background:transparent;',
      'transition:background-color .16s ease,border-color .16s ease}',
      '.att-opt[data-multi="true"] .att-opt-mark{border-radius:5px}',
      '.att-opt-mark .att-icon{width:12px;height:12px;opacity:0;transform:scale(.4);',
      'transition:opacity .16s ease,transform .2s cubic-bezier(.2,1.4,.4,1)}',
      '.att-opt[data-selected="true"] .att-opt-mark{border-color:var(--dsw-alias-brand-primary);',
      'background:var(--dsw-alias-brand-primary)}',
      '.att-opt[data-selected="true"] .att-opt-mark .att-icon{opacity:1;transform:scale(1)}',
      '.att-opt-copy{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}',
      '.att-opt-label{font-weight:500;overflow-wrap:anywhere}',
      '.att-opt-desc{font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-tertiary)}',
      '.att-input{width:100%;min-height:48px;max-height:132px;resize:vertical;padding:8px 10px;border-radius:10px;',
      'border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);',
      'color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:18px;',
      'transition:border-color .16s ease,box-shadow .16s ease,background-color .16s ease}',
      '.att-input::placeholder{color:var(--dsw-alias-label-tertiary)}',
      '.att-input:focus{outline:none;border-color:var(--dsw-alias-brand-primary);',
      'box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent)}',
      '.att-input[data-active="true"]{border-color:var(--dsw-alias-brand-primary);',
      'background:color-mix(in srgb,var(--dsw-alias-brand-primary) 4%,var(--dsw-alias-bg-base))}',
      '.att-actions{display:flex;justify-content:flex-end;align-items:center;gap:8px;flex-wrap:wrap}',
      '.att-btn{height:32px;min-height:32px;padding:0 14px;border-radius:10px;',
      'border:1px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-primary);',
      'font:inherit;font-size:12px;font-weight:550;cursor:pointer;white-space:nowrap;',
      'transition:background-color .16s ease,border-color .16s ease,box-shadow .16s ease,transform .12s ease}',
      '.att-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}',
      '.att-btn:active:not(:disabled){transform:translateY(1px)}',
      '.att-btn:disabled{opacity:.48;cursor:default;box-shadow:none}',
      '.att-btn[data-variant="primary"]{background:var(--dsw-alias-brand-primary);',
      'border-color:transparent;color:var(--dsw-alias-label-primary-foreground);',
      'box-shadow:0 4px 12px -6px color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent)}',
      '.att-btn[data-variant="primary"]:hover:not(:disabled){',
      'background-color:var(--dsw-alias-button-primary-hover);box-shadow:var(--dsw-shadow-lv1)}',
      '.att-btn[data-variant="primary"]:active:not(:disabled){',
      'background-color:var(--dsw-alias-button-primary-hover);',
      'box-shadow:inset 0 0 0 999px var(--dsw-alias-interactive-bg-hover)}',
      '.att-btn[data-variant="danger"]{color:var(--dsw-alias-state-error-primary);',
      'border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 26%,var(--dsw-alias-border-l2));',
      'background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 4%,transparent)}',
      '.att-btn[data-variant="danger"]:hover:not(:disabled){',
      'background:var(--dsw-alias-interactive-bg-hover-danger)}',
      '.att-grow{flex:1}',
      '.att-list{display:flex;flex-direction:column;gap:4px;margin:0 -4px}',
      '.att-row{display:flex;align-items:center;gap:8px;width:100%;padding:8px 6px;border:0;border-radius:9px;',
      'background:transparent;color:inherit;font:inherit;font-size:12.5px;line-height:18px;text-align:left;',
      'cursor:pointer;transition:background-color .16s ease}',
      '.att-row:hover{background:var(--dsw-alias-interactive-bg-hover)}',
      '.att-row-mark{flex:none;width:22px;height:22px;display:grid;place-items:center;border-radius:7px;',
      'background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 11%,transparent);',
      'color:var(--dsw-alias-state-success-primary)}',
      '.att-row-mark .att-icon{width:13px;height:13px}',
      '.att-row-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.att-row-action{flex:none;display:inline-flex;align-items:center;gap:1px;font-size:11.5px;font-weight:500;',
      'color:var(--dsw-alias-brand-primary);transition:transform .16s ease}',
      '.att-row:hover .att-row-action{transform:translateX(1px)}',
      '.att-row-action .att-title-icon{opacity:.7}',
      '.att-more{font-size:11.5px;color:var(--dsw-alias-label-tertiary)}',
      '.att-error{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary);',
      'word-break:break-word}',
      '.att-skip{align-self:flex-start;padding:0;border:0;background:transparent;font:inherit;font-size:11.5px;',
      'line-height:17px;color:var(--dsw-alias-label-tertiary);cursor:pointer;text-decoration:underline;',
      'text-underline-offset:2px}',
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
      // New cards arrive from the right edge; leaving cards leave the same way.
      // The keyframes overshoot and settle like a soft jelly instead of a linear
      // slide. Existing cards are moved by a FLIP spring in AttentionStack.
      '@keyframes att-enter-right{',
      '0%{opacity:0;transform:translate3d(44px,0,0) scale(.9) rotate(.8deg);',
      'animation-timing-function:cubic-bezier(.22,.61,.36,1)}',
      '58%{opacity:1;transform:translate3d(-5px,0,0) scale(1.024) rotate(-.35deg);',
      'animation-timing-function:cubic-bezier(.4,0,.2,1)}',
      '80%{transform:translate3d(2px,0,0) scale(.994) rotate(.1deg);',
      'animation-timing-function:cubic-bezier(.4,0,.2,1)}',
      '100%{opacity:1;transform:translate3d(0,0,0) scale(1) rotate(0)}}',
      '@keyframes att-leave-right{',
      '0%{opacity:1;transform:translate3d(0,0,0) scale(1);animation-timing-function:cubic-bezier(.35,0,.65,1)}',
      '22%{opacity:1;transform:translate3d(7px,0,0) scale(.99)}',
      '100%{opacity:0;transform:translate3d(56px,0,0) scale(.92)}}',
      '.att-item[data-phase="enter"] .att-card{animation:att-enter-right .64s both;animation-delay:.06s}',
      '.att-item[data-phase="leaving"] .att-card{animation:att-leave-right .48s both}',
      '@media (prefers-reduced-motion:reduce){',
      '.att-item[data-phase="enter"] .att-card{animation:none}',
      '.att-item[data-phase="leaving"] .att-card{animation:none}',
      '.att-item[data-phase="leaving"]{display:none}',
      '.att-btn,.att-opt,.att-opt-mark .att-icon,.att-row-action,.att-title-icon,.att-input{transition:none}',
      '.att-card{transition:none}}',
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

    /** Compare the small dependency lists that decide whether a card's payload changed. */
    function sameDeps(a, b) {
      if (a === b) return true
      if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
      for (let index = 0; index < a.length; index += 1) {
        if (!Object.is(a[index], b[index])) return false
      }
      return true
    }

    function prefersReducedMotion() {
      return typeof window !== 'undefined'
        && typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    }

    /**
     * Keep removed cards mounted just long enough to slide off the right edge.
     * Current cards keep their identity (and DOM node) when their payload
     * changes; a key that disappears becomes a frozen "leaving" entry. The
     * frozen entry stays in its old slot so the remaining cards do not jump
     * until the exit motion is over.
     */
    function useAnimatedCards(cards, exitMs) {
      const [entries, setEntries] = React.useState(() => (
        cards.map((card) => ({ card, phase: 'enter' }))
      ))
      const cardsRef = React.useRef(cards)
      cardsRef.current = cards
      const timers = React.useRef(new Map())

      useIsomorphicLayoutEffect(() => {
        setEntries((previous) => {
          const current = cardsRef.current
          const currentKeys = new Set(current.map((card) => card.key))
          const previousByKey = new Map(previous.map((entry) => [entry.card.key, entry]))
          let changed = false

          const next = current.map((card) => {
            const old = previousByKey.get(card.key)
            if (old === undefined || old.phase === 'leaving') {
              changed = true
              return { card, phase: 'enter' }
            }
            if (sameDeps(old.card.deps, card.deps)) return old
            changed = true
            return { card, phase: old.phase }
          })

          // Reinsert each ghost just before the first still-present card that
          // followed it before. This keeps the stack visually stable while an
          // item is leaving, including when several neighbours leave together.
          for (let index = 0; index < previous.length; index += 1) {
            const old = previous[index]
            if (currentKeys.has(old.card.key)) continue
            const ghost = old.phase === 'leaving' ? old : { card: old.card, phase: 'leaving' }
            if (ghost !== old) changed = true
            let anchor = null
            for (let following = index + 1; following < previous.length; following += 1) {
              if (currentKeys.has(previous[following].card.key)) {
                anchor = previous[following].card.key
                break
              }
            }
            const anchorAt = anchor === null
              ? -1
              : next.findIndex((entry) => entry.card.key === anchor)
            if (anchorAt === -1) next.push(ghost)
            else next.splice(anchorAt, 0, ghost)
          }

          const same = !changed
            && next.length === previous.length
            && next.every((entry, index) => entry === previous[index])
          return same ? previous : next
        })
      }, [cards])

      useIsomorphicLayoutEffect(() => {
        const leaving = new Set(entries
          .filter((entry) => entry.phase === 'leaving')
          .map((entry) => entry.card.key))
        // A card that returned before its exit timer fired is alive again.
        for (const [key, timer] of timers.current) {
          if (!leaving.has(key)) {
            clearTimeout(timer)
            timers.current.delete(key)
          }
        }
        for (const key of leaving) {
          if (timers.current.has(key)) continue
          const timer = setTimeout(() => {
            timers.current.delete(key)
            setEntries((previous) => {
              const next = previous.filter((entry) => !(
                entry.phase === 'leaving' && entry.card.key === key
              ))
              return next.length === previous.length ? previous : next
            })
          }, exitMs)
          timers.current.set(key, timer)
        }
      }, [entries, exitMs])

      React.useEffect(() => () => {
        for (const timer of timers.current.values()) clearTimeout(timer)
        timers.current.clear()
      }, [])

      return entries
    }

    /**
     * FLIP the cards that were already on screen to their new vertical slots.
     * New cards are appended below the existing ones, so making room moves the
     * old cards upward. Starting the spring at their previous top position is
     * what makes that move feel physical instead of teleporting.
     */
    function useJellyShift(entries, nodes) {
      const lastTops = React.useRef(new Map())

      useIsomorphicLayoutEffect(() => {
        const tops = new Map()
        for (const entry of entries) {
          if (entry.phase === 'leaving') continue
          const node = nodes.current.get(entry.card.key)
          if (node === undefined || typeof node.getBoundingClientRect !== 'function') continue
          const top = node.getBoundingClientRect().top
          tops.set(entry.card.key, top)
          const before = lastTops.current.get(entry.card.key)
          if (before === undefined || prefersReducedMotion()) continue
          const delta = before - top
          if (Math.abs(delta) < 1 || typeof node.animate !== 'function') continue
          if (typeof node.getAnimations === 'function') {
            for (const animation of node.getAnimations()) {
              if (animation.id === 'att-shift') animation.cancel()
            }
          }
          const direction = delta >= 0 ? -1 : 1
          const lift = Math.min(7, Math.max(3, Math.abs(delta) * 0.05))
          const animation = node.animate([
            {
              transform: `translate3d(0,${delta}px,0)`,
              offset: 0,
              easing: 'cubic-bezier(.22,.72,.28,1)',
            },
            {
              transform: `translate3d(0,${direction * lift}px,0)`,
              offset: 0.4,
              easing: 'cubic-bezier(.4,0,.3,1)',
            },
            {
              transform: `translate3d(0,${direction * lift * -0.35}px,0)`,
              offset: 0.6,
              easing: 'cubic-bezier(.4,0,.3,1)',
            },
            {
              transform: `translate3d(0,${direction * lift * 0.12}px,0)`,
              offset: 0.78,
              easing: 'ease-out',
            },
            { transform: `translate3d(0,${direction * lift * -0.04}px,0)`, offset: 0.9 },
            { transform: 'translate3d(0,0,0)', offset: 1 },
          ], { duration: CARD_SHIFT_MS, fill: 'none' })
          animation.id = 'att-shift'
        }
        lastTops.current = tops
      }, [entries, nodes])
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
     * shipped `uiSession:sessionStatus` service, read as the dotted property
     * `uiSession.sessionStatus`; completion is the edge of a session's live
     * running flag, debounced so a between-turn gap does not announce a finish.
     * A completion notice is withdrawn as soon as its Session is opened in the
     * main view, but the finish chime rings either way: the card is what
     * "already read" suppresses, not the sound.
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
      // `uiSession:sessionStatus` is a Cordis associated service, read as the
      // dotted property `uiSession.sessionStatus`: reading it needs the service
      // key in the reading fiber's own `inject`, so the store cannot look it up
      // on this context. The provider hands the source in instead.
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

    /**
     * Small stroke icons drawn from the current text color, so they follow the
     * active theme and need no image asset or icon dependency.
     */
    const ICONS = {
      approval: [
        'M12 3 5 6v5.1c0 4.3 2.9 7.5 7 9.2 4.1-1.7 7-4.9 7-9.2V6l-7-3Z',
        'm8.8 12.1 2.2 2.2 4.3-4.4',
      ],
      question: [
        'M20.5 11.2a7.8 7.8 0 0 1-7.8 7.8H5.4L3 21v-6.2a8.3 8.3 0 0 1 8-11.3h1.7a7.8 7.8 0 0 1 7.8 7.7Z',
        'M9.4 9.1a2.7 2.7 0 1 1 4.5 2.1c-.9.7-1.7 1.2-1.7 2.4',
        'M12.2 16.5h.01',
      ],
      plan: [
        'M9 4.5h6v2.3H9z',
        'M9 5.6H6.5v14h11v-14H15',
        'M8.8 11h6.4',
        'M8.8 14.5h4.4',
      ],
      done: [
        'M20.3 11.2V12a8.3 8.3 0 1 1-4.9-7.6',
        'm8.2 11.8 3.4 3.4 8.2-8.5',
      ],
      chevron: ['m9 6 6 6-6 6'],
      check: ['m5 12.6 4.4 4.4L19 6.5'],
    }

    function Icon({ name, className }) {
      return h(
        'svg',
        {
          className: className === undefined ? 'att-icon' : `att-icon ${className}`,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          focusable: 'false',
        },
        (ICONS[name] ?? ICONS.question).map((d) => h('path', { key: d, d })),
      )
    }

    /** Shared header: kind icon and label above a Session title that opens it. */
    function CardHeader({ tone, icon, kind, title, onOpen, extra }) {
      return h(
        'header',
        { className: 'att-head' },
        h('span', { className: 'att-glyph', 'data-tone': tone, 'aria-hidden': true }, h(Icon, { name: icon })),
        h(
          'span',
          { className: 'att-heading' },
          h('span', { className: 'att-kind' }, kind),
          title === undefined ? null : h(
            'button',
            {
              type: 'button',
              className: 'att-title',
              title,
              onClick: onOpen,
            },
            h('span', { className: 'att-title-text' }, title),
            h(Icon, { name: 'chevron', className: 'att-title-icon' }),
          ),
        ),
        extra === undefined || extra === '' ? null : h('span', { className: 'att-count' }, extra),
      )
    }

    /** Shared card chrome: tone accent, header and padded body. */
    function CardShell({ tone, icon, kind, title, onOpen, children }) {
      return h(
        'section',
        { className: 'att-card', 'data-tone': tone },
        h(CardHeader, { tone, icon, kind, title, onOpen }),
        h('div', { className: 'att-body' }, React.Children.toArray(children)),
      )
    }

    /** One pending approval: the same one-shot decision the composer card offers. */
    function ApprovalCard({ item, t, title, openSession, resolveText }) {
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
          icon: 'approval',
          kind: t('kind.approval'),
          title,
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
    function PlanReviewCard({ item, plan, t, title, openSession }) {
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
          tone: 'brand',
          icon: 'plan',
          kind: t('kind.plan'),
          title,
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
            { key: question.id ?? String(index), className: 'att-question' },
            question.header === undefined || question.header === ''
              ? null
              : h('div', { className: 'att-qhead' }, question.header),
            h('p', { className: 'att-qtext' }, question.question),
            typeof question.detail !== 'string' || question.detail === ''
              ? null
              : h('pre', { className: 'att-plan' }, question.detail),
            ...(Array.isArray(question.options) && question.options.length > 0 ? [
              h(
                'div',
                { key: 'options', className: 'att-options' },
                question.options.map((option) => {
                  const selected = question.multiSelect === true
                    ? drafts[index].selected.includes(option.label)
                    : drafts[index].mode === 'option' && drafts[index].selected.includes(option.label)
                  return h(
                    'button',
                    {
                      key: option.label,
                      type: 'button',
                      className: 'att-opt',
                      'data-selected': selected ? 'true' : 'false',
                      'data-multi': question.multiSelect === true ? 'true' : 'false',
                      'aria-pressed': selected ? 'true' : 'false',
                      disabled: busy,
                      onClick: () => toggle(index, option.label, question.multiSelect),
                    },
                    h(
                      'span',
                      { className: 'att-opt-mark', 'aria-hidden': true },
                      h(Icon, { name: 'check' }),
                    ),
                    h(
                      'span',
                      { className: 'att-opt-copy' },
                      h('span', { className: 'att-opt-label' }, option.label),
                      typeof option.description === 'string' && option.description !== ''
                        ? h('span', { className: 'att-opt-desc' }, option.description)
                        : null,
                    ),
                  )
                }),
              ),
            ] : []),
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
      const { item, t, title, openSession } = props
      return h(
        CardShell,
        {
          tone: 'brand',
          icon: 'question',
          kind: t('kind.question'),
          title,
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
    function CompletionCard({ completions, rows, t, openSession, store }) {
      const shown = rows.slice(0, COMPLETION_ROWS)
      const extra = completions.length - shown.length
      const count = completions.length === 1 ? '' : t('done.n', { n: completions.length })
      return h(
        'section',
        { className: 'att-card', 'data-tone': 'done' },
        h(CardHeader, { tone: 'done', icon: 'done', kind: t('kind.done'), extra: count }),
        h(
          'div',
          { className: 'att-body' },
          h(
            'div',
            { className: 'att-list' },
            shown.map((entry) => h(
              'button',
              {
                key: entry.sessionId,
                type: 'button',
                className: 'att-row',
                title: entry.title,
                onClick: () => {
                  openSession(entry.sessionId)
                  store.dismiss(entry.sessionId)
                },
              },
              h('span', { className: 'att-row-mark', 'aria-hidden': true }, h(Icon, { name: 'done' })),
              h('span', { className: 'att-row-title' }, entry.title),
              h(
                'span',
                { className: 'att-row-action' },
                t('open'),
                h(Icon, { name: 'chevron', className: 'att-title-icon' }),
              ),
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
      const activePanelId = usePanelInfo((info) => info.activePanelId)
      const sessionOnScreen = currentId !== undefined
        && (activePanelId === null || SESSION_HOST_PANEL_IDS.has(activePanelId))

      const titleOf = (id) => {
        const row = byId === undefined ? undefined : byId[id]
        const value = row !== undefined && typeof row.title === 'string' ? row.title.trim() : ''
        return value === '' ? t('unnamed') : value
      }

      // The stack is anchored at its bottom edge. Render older cards first and
      // append new ones below, so a new card grows the stack upward and pushes
      // every card already on screen up one slot. The FLIP spring below turns
      // that layout change into motion instead of a jump.
      const visible = snapshot.pending.filter((item) => (
        !sessionOnScreen || item.sessionId !== currentId
      )).slice().reverse()

      const liveCards = visible.map((item) => {
        const draftKey = draftKeyOf(item.sessionId, item.key)
        const title = titleOf(item.sessionId)
        return {
          key: draftKey,
          type: 'pending',
          item,
          title,
          // Drafts deliberately stay out of the animated card cache. Reading
          // the live draft from the store snapshot below keeps the controlled
          // textarea from committing the previous frame's text first, which
          // would cancel an in-progress IME composition and leave raw Latin
          // letters behind.
          deps: [item.pending, item.kind, title, t],
        }
      })

      if (snapshot.completions.length > 0) {
        const rows = snapshot.completions.map((entry) => ({
          ...entry,
          title: titleOf(entry.sessionId),
        }))
        liveCards.push({
          key: 'att-completions',
          type: 'completion',
          completions: snapshot.completions,
          rows,
          deps: [snapshot.completions, rows.map((row) => row.title).join('\u0000'), t],
        })
      }

      const entries = useAnimatedCards(liveCards, CARD_EXIT_MS)
      const nodes = React.useRef(new Map())
      useJellyShift(entries, nodes)

      if (entries.length === 0) return null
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
        h(
          'div',
          { className: 'att-scroll' },
          entries.map((entry) => {
            const card = entry.card
            const draft = card.type === 'pending'
              ? snapshot.drafts.get(draftKeyOf(card.item.sessionId, card.item.key))
              : undefined
            const content = card.type === 'pending'
              ? h(PendingCard, {
                item: card.item,
                draft,
                setDraft: (next) => store.setQuestionDraft(card.item.sessionId, card.item.key, next),
                t,
                title: card.title,
                openSession,
                resolveText,
              })
              : h(CompletionCard, {
                completions: card.completions,
                rows: card.rows,
                t,
                openSession,
                store,
              })
            return h(
              'div',
              {
                key: card.key,
                className: 'att-item',
                'data-card-key': card.key,
                'data-phase': entry.phase,
                'aria-hidden': entry.phase === 'leaving' ? 'true' : undefined,
                inert: entry.phase === 'leaving' ? LEAVING_INERT : undefined,
                ref: (node) => {
                  if (node === null || node === undefined) nodes.current.delete(card.key)
                  else nodes.current.set(card.key, node)
                },
              },
              content,
            )
          }),
        ),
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

      // `uiSession:sessionStatus` is the associated Cordis service key for the
      // sub-service provided by `@deepseek-ai/dsh-client-ui-session-status`;
      // the property remains dotted. Cordis admits the service only on a fiber
      // that declares its key in `inject`, so the provider uses the scoped
      // context `ctx.inject` hands the callback and passes the source in.
      guard('session status', () => ctx.inject(['uiSession:sessionStatus'], (scoped) => {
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
