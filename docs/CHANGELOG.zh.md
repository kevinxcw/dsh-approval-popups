# 更新日志

本文件记录 `dsh-approval-popups` 的所有重要变更，格式参照
[Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循
[语义化版本](https://semver.org/lang/zh-CN/)。英文原文见
[CHANGELOG.md](https://github.com/kevinxcw/dsh-approval-popups/blob/main/CHANGELOG.md)。

## [未发布]

## [0.2.0] - 2026-12-15

### 新增

- **可以选择哪些会话模式触发提醒。** 插件新增配置页（设置 → 审批弹窗，也可从
  Plugins 页的 **Configure / 配置** 进入），分别开关普通会话、子代理和旁支会话。
  默认值保持 `0.1.8` 的行为：普通会话和旁支会话开启，子代理关闭。三个开关一起
  保存；Host schema 将它们声明为 volatile，保存后无需重载插件或页面即可作用到
  卡片堆。
- **模式开关同时约束卡片和提示音。** 待处理的审批、提问、计划审阅、结束提示及
  对应提示音只对已开启的模式出现。关闭某个模式会立刻撤回它的卡片；重新开启时
  会把已经挂起的交互补回卡片堆，但不会重放提示音。

### 变更

- **Host half 不再为空。** 它声明 `Config` schema，并在 `settings` 服务存在时
  把插件标记为由自己的配置页管理。针对 DSH `0.3.0-rc.2` 构建；
  `engines.dsh` 保持 `^0.3.0-rc.1`。

## [0.1.8] - 2026-12-13

### 修复

- **卡片终于真的读到状态表了。** `0.1.7` 用 `ctx.inject` 等到了
  `uiSession.sessionStatus`，但 store 仍然从插件自己的 ctx 上读
  `ctx.uiSession.sessionStatus`。Cordis 只允许在自己的 fiber `inject` 里声明过
  该点号服务的上下文访问它，所以那次读取会抛
  `cannot get property "uiSession.sessionStatus" without inject`——卡片堆挂上了，
  却永远是空的。现在由提供方把数据源交给 store（`attachStatus`），store 不再
  自己去解析服务。
- **用回归测试锁住访问规则。** 测试里同时模拟“插件上下文拒绝点号成员”和
  “注入后的 scoped 上下文能解析”，以后的重构没法再悄悄把会抛错的读取加回来。

## [0.1.7] - 2026-12-13

### 修复

- **DSH `0.3.0-rc.1` 下卡片堆不再消失。** `apply` 读取
  `uiSession.sessionStatus` 时，Cordis 只保证 `uiSession` 存在：状态表是
  `@deepseek-ai/dsh-client-ui-session-status` 合并到父服务上的子服务，而
  `0.3.0` 的客户端调度会让它晚于本插件就绪。未加保护的 `.subscribe` 抛错后，
  Cordis 会丢弃整个插件 fiber，插件显示为启用却完全没有注册 overlay，界面上
  什么都看不到。现在改用 `ctx.inject(['uiSession.sessionStatus'], …)` 等待
  服务就绪。
- **单项失败不再拖垮整个插件。** 词典注册、样式注入、音频解锁、store、
  状态订阅和会话列表监听各自隔离：任何一项抛错只会在控制台打印
  `[dsh-approval-popups] <步骤>`，卡片堆仍然会注册。

## [0.1.6] - 2026-12-13

### 变更

- **适配 DSH `0.3.0-rc.1`。** `engines.dsh` 从精确的 `0.2.2-rc.5` 改为范围
  `^0.3.0-rc.1`：DSH 升级到 `0.3.0` 正式版或后续 `0.3.x` 时，插件不会被兼容性
  预检拒绝。`@deepseek-ai/cordis` 同步升到 `4.2.0`，与运行时一致。
- **运行时代码无需改动。** 插件用到的客户端接口在 `0.3.0-rc.1` 中形状不变：
  `shell.overlay` 插槽注册、`ctx.locale.register`/`resolveText`、
  `uiSession.sessionStatus`（运行标记、`pendingInteraction`）、带
  `retainedBy.mainView` 的 `sessions.list`，以及 `uiWorkspace.openSession`。
  待处理的审批与提问对象仍然提供 `toolName`、`reason`、`displayReason`、
  `questions` 和 `answer()`，载荷格式一致。

## [0.1.5] - 2026-12-03

### 修复

- **正在查看的会话结束时会响提示音。** `0.1.4` 让 store 直接跳过主视图里打开的
  会话，卡片确实被抑制了，但 `notify('done')` 也一起被跳过，导致屏幕上那个会话
  跑完是静音的。现在主视图只抑制卡片：开着的会话结束仍然响一声结束音，窗口在后台
  时也一样。请求类提示音本来就是这种表现，两类通知重新保持一致。

## [0.1.4] - 2026-12-03

### 修复

- **打开会话后，结束提示不会再残留。** 以前提示要等你点「知道了」才消失，从侧边栏
  （或卡片标题）打开已经结束的会话，卡片仍然留在屏幕上。现在 store 会监听
  `sessions.list`：会话一旦成为保留的 `mainView`，对应条目立刻移除；同一张卡片里
  其它已结束的会话照常保留。窗口在后台时，已经打开着的会话完成也不再补提示——主
  视图本身就是「已读」，不需要再回来点一次。

## [0.1.3] - 2026-12-03

### 变更

- **适配 DSH `0.2.2-rc.5`。** `engines.dsh` 从 `0.2.2-rc.1` 改为当前运行的版本。
  DSH 会拒绝声明版本与运行时不一致的 bundle，所以在 `0.2.2-rc.5` 上插件会被兼容性
  预检禁用，直到这次改动。插件用到的 Client API（`uiSession.sessionStatus`、
  `sessions.list`、`slots`、`locale`、`uiWorkspace`）形状仍与插件预期一致，因此
  调用处无需修改。
- **浮层声明自己的窗口区域。** DSH `0.2.2-rc.2` 起，macOS 桌面端只对
  `data-window-drag` 行内的控件自动排除拖拽区域。卡片堆不在拖拽行内，但窗口很矮时
  可能盖住标题栏，所以根节点现在带 `data-window-drag-exclude`，避免在卡片上点击或
  滚动时拖动窗口。
- **提示音大幅加响、加长，新请求改为三声递进的音。** 旧版是两个 `0.05`–`0.06`
  峰值、起音后立刻指数衰减的短音，在笔记本扬声器上听起来只是一声很小的"嘀"。
  - 新请求现在依次响三声（740 → 988 → 1319 Hz），间隔 0.3 秒，听感上是三次
    独立起音，而不是糊成一声长音。会话结束仍保持单声低音（660 Hz），两种情况
    容易区分。
  - 单音峰值提高到新请求 `0.62`、结束音 `0.55`。所有音符经过一个 0.9 的共享
    `GainNode` 母总线，留出余量，不会削波。
  - 音符包络从"峰点后直接指数衰减"改为「起音 → 保持中段 → 释放」，整段时长内
    都保持可听，不再前几毫秒之后就掉到听不见。
  - 新请求时长从约 0.26 秒延长到约 1.05 秒；结束音从 0.18 秒延长到 0.55 秒。
- 同步更新 `README.md` 与 `docs/README.zh.md` 中关于提示音的描述，并新增本更新日志。

## [0.1.2] - 2026-11-16

### 变更

- 以 `0.1.2` 重新发布：此前的 `0.1.0`、`0.1.1` 在发布后不久从 npm registry 撤回
  （npm 不允许复用被撤回的版本号）。相比 `0.1.1` 没有运行时改动，只有
  `version` 字段和两份 README 里的版本引用不同。
- 该版本的 GitHub release 附带的 tarball 与发布到 npm 的完全一致，两个渠道安装
  的是同一个构建。

## [0.1.1] - 2026-11-14

### 变更

- 安装说明改为以 npm 包名为主（`dsh plugin --profile web add dsh-approval-popups`），
  release tarball 作为等价方式保留，并加上 npm 版本徽章。
- 预览图改用 `raw.githubusercontent.com` 上对应 release tag 的地址，保证在 npm
  包页面能正常显示。
- 中文 README 从 `README.zh.md` 移到 `docs/README.zh.md`。

## [0.1.0] - 2026-11-14

### 新增

- 插件首个版本：在 DSH Web UI 右下角提供卡片堆，不切换会话就能处理后台会话的
  待处理请求。
  - 审批卡片：**允许一次** / **拒绝**。
  - 提问卡片：单选、多选，支持自定义文字作为「另一个选项」、逐题**跳过**、
    整批提交。
  - 计划审阅卡片：展示计划内容，提供批准 / 打回。
  - 结束提示卡片：最多聚合 4 个刚刚结束的会话，一行一个，可**打开**或**知道了**。
  - 待处理请求读取自运行时的 `uiSession.sessionStatus` 投影；结束状态由会话的
    实时运行标记推导，并带沉降延迟，避免回合之间的间隔被误报为结束。子代理会话
    永不弹出，当前正在看的会话也不重复提示。
  - 卡片上的回答会结算原来的 pending 请求，等待中的会话继续执行，而不是一直暂停。
  - 每个窗口一个常驻卡片堆（`shell.overlay` slot），通过 DSH 主题 token 支持
    浅色/深色/第三方主题，文案来自插件自带的 zh/en locale 文件。
  - 提示音用 WebAudio 实时合成，不打包音频文件；受浏览器策略影响，页面首次点击
    或按键后才会发声。
  - 18 个 `node:test` 冒烟测试，覆盖 store 行为、卡片布局和主题配色。
