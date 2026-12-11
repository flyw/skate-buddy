# SkateBuddy 优化建议清单（产品设计与技术工程）

> 本文档整理自当前项目代码与体验评审，所有条目均附带复选框（`- [ ]`），方便按优先级勾选筛选与排期落地。

---

## 一、核心卖点升级：主动式「耳边私教 + 微步骤 AI 闯关」

### 1.1「耳边私教」主动语音交互方案

轮滑是一个典型的 **Eyes-free / Hands-free（眼睛看娃、手扶着娃、没空盯屏幕）** 户外场景。主动语音陪练完全可以成为本产品的第一差异化卖点，关键在于把它从**“无障碍念屏机器人”**升级为**“站在旁边的真人现场私教”**。

- [x] **1. 严格区分「浏览态」与「带练态」**
  - **浏览态**（首页 / 课表 / 工具箱 / 我的）：默认保持安静，不自动念屏，让家长在家备课、翻看进度时不被打扰。
  - **带练态**（进入训练 `GuidedSessionView`）：自动激活「耳边私教模式」，并在顶栏或悬浮球明确提示当前处于「私教陪练中」。
- [x] **2. 从一次性连播改为「按训练节奏分时喂料」**
  - 拆分 [pageCoachScript.ts](file:///Users/yuan/WebstormProjects/RollerSkating/src/utils/pageCoachScript.ts) 中的长篇分段播报，改为 3 个真实训练时机：
    - **开练前（进模块时，≤10 秒）**：只播 2 句建立画面感（动作目标 + 家长站位）。
    - **练习中（计时器启动后）**：将「动作要领」「常见避坑」「鼓励提示」按时间轴穿插播报。
    - **按需展开**：用户主动点击悬浮球时，才展开完整步骤拆解或复述。
- [x] **3. 基于 Gemini Live 补齐「双向语音对话与指令控场」**
  - 为 [FloatingCoachOrb.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/ui/FloatingCoachOrb.tsx) 增加**「按住说话（Push-to-Talk）」**（户外比常开麦克风更抗风噪），家长扶娃时可随时口头提问（如“他老往后仰怎么办？”），由 Gemini Live 结合当前课程与摄像头画面口语回答。
  - 支持基础语音指令控场（如“下一个动作”“暂停计时”“再说一遍”），真正解放双手。
- [x] **4. 配套 UI 载体：实时字幕条 + 话量档位 + 入口收口**
  - **实时一句话字幕条**：户外嘈杂/风大时，在悬浮球旁同步显示当前播报的一句话精简字幕，附带 `跳过` / `重听` 按钮。
  - **3 档话量风格**：提供 `全程陪练（默认）` / `仅关键口令` / `静音` 三档切换。
  - **统一语音入口**：收口训练页顶栏喇叭、[DualCoachCard.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/DualCoachCard.tsx) 播报按钮与 [FloatingCoachOrb.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/ui/FloatingCoachOrb.tsx) 三处控制，避免状态打架。

### 1.2「微步骤 AI 闯关」逐动作达标过关方案

打通「动画步骤」「语音教练」「AI 镜头」三者的割裂状态，将每个动作分解升级为**“示范 → AI 实时指引 → 达标过关 → 自动切换下一步”**的体感闯关体验：

- [x] **1. 结构化动作分解数据模型（`StepCheckpoint`）**
  - 升级 [l1Modules.ts](file:///Users/yuan/WebstormProjects/RollerSkating/src/data/l1Modules.ts) 中的纯文本 `steps`（并逐步扩展到第 2–12 课），每一步分解至少包含：
    - `stepIdx`：联动 Canvas 动画定格/循环播放当前步骤示范。
    - `cameraAngle`：机位指引（`侧面` / `正面`），确保检测角度准确。
    - `voiceIntro`：进本步自动播报（≤1 句）的口令。
    - `passRule`：达标判定规则与保持时长（如 `1.5 秒`）。
    - `voiceFix`：超时（如 4 秒）未达标时的针对性纠偏。
    - `voicePass`：过关夸奖与衔接下一步的过渡语。
- [x] **2. 单步聚焦 +「充能过关环（Hold-to-Pass）」交互闭环**
  - 同屏展示「当前步骤小窗示范动画」+「实时镜头」。
  - 动作进入达标区间时显示绿色**充能进度环**（需连续保持约 `1.5 秒` 防误判）；未达标时只针对当前步骤薄弱点播报 1 句纠偏。
  - 充能满后触发**清脆音效 + 震动 + 过关动效 + AI 夸奖**，停顿约 `1.5 秒` 自动切入下一步并切换示范动画；全部步骤通关后自动完成本模块打卡与奖励弹窗。
- [x] **3. 混合判定引擎（本地 MediaPipe + Gemini Live）**
  - **本地 MediaPipe 毫秒级规则（主通道，离线可用）**：负责主干几何姿态（屈膝角度、蹲低深度、躯干前倾、双手平举、双膝跪地、单膝立起、单脚微抬高度、双手扶膝）。
  - **Gemini Live 视觉语义判定（补充通道）**：负责骨架点看不清的细节（脚尖 V 字外八、护具穿戴、摔倒轻拍卸力、家长辅助站位），返回结构化 `[PASS]` 或 1 句纠偏。
- [x] **4. 儿童防卡死安全阀（户外弱光/遮挡兜底）**
  - **儿童宽松阈值 + 宽容衰减**：短暂晃动时充能环缓慢回落而非瞬间清零。
  - **家长「一键判过 / 跳过」**：界面常驻（且超过 8 秒未自动过关时高亮）“宝贝做到了？家长点这里过关 →”，把最终裁判权留给家长。
  - **无镜头模式兼容**：不方便架手机时，支持沿用「单步动画 + 语音口令 + 家长手动点过关」的同款闯关节奏。

---

## 二、产品设计与用户体验优化清单（10 项）

- [x] **1. 主动语音播报节奏与控场失衡**
  - **现状问题**：[useSkatingStore.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/store/useSkatingStore.tsx#L453-L480) 结合 [pageCoachScript.ts](file:///Users/yuan/WebstormProjects/RollerSkating/src/utils/pageCoachScript.ts#L53-L317)，在切换任意 Tab、课程、步骤或模块 260ms 后自动连播全页文案（包含所有未勾选检查项与全部要点），且三处语音控制入口状态未完全统一。
  - **体验痛点**：家长仅想快速翻页查看时会被迫听完一两分钟长播报，户外场景易产生尴尬与打扰感。
  - **优化建议**：按「第一部分：耳边私教方案」重构触发时机、分段节奏与控制入口。

- [x] **2. Onboarding 过早抛出 API Key 配置门槛，且跳过逻辑误伤水平选择**
  - **现状问题**：[OnboardingFlow.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/onboarding/OnboardingFlow.tsx#L104-L118) 第 3 步即引导注册并粘贴 Google AI Studio API Key；点击右上角「跳过」（[L44-L48](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/onboarding/OnboardingFlow.tsx#L44-L48)）会直接执行 `completeOnboarding(1)`，绕过第 4 步水平选择。
  - **体验痛点**：普通家长尚未体验产品价值就被“开发者配置墙”劝退，且跳过绑定的同时丢失了起点评估。
  - **优化建议**：将 API Key 绑定移出 Onboarding，改为渐进式引导（先用本地语音 + 动画 + MediaPipe 零门槛体验，在 AI 镜头页解锁真人视觉点评时再引导绑定）；把「选择孩子当前水平」前置。

- [x] **3. 安全护具清单全局永久打勾，失去每次上鞋前的安全确认意义**
  - **现状问题**：`safetyChecks` 在 [useSkatingStore.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/store/useSkatingStore.tsx#L63) 中跨天、跨课永久保存；[StepPrep.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/StepPrep.tsx#L58-L88) 进入新课程时默认沿用历史勾选，且未勾选任何项也可直接点「下一步」。
  - **体验痛点**：儿童轮滑最关键的头盔、护腕、护膝及场地检查在首次勾选后便形同虚设。
  - **优化建议**：改为按「单次训练会话 / 当日」重置安全检查（或提供“今日上鞋前一键复核”）；未勾选核心护具点击「下一步」时增加温和的二次确认提示。

- [x] **4. 核心训练主流程存在断链与跳转错位**
  - **现状问题**：
    1. [StepPrep.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/StepPrep.tsx#L137-L143) 点击「热身视频」会执行 `closeSession(); setActiveTab('toolkit')`，直接退出当前训练会话。
    2. [TodayHomeView.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/home/TodayHomeView.tsx#L251-L279) 点击本课练习列表中的任意动作，均只调用 `openSession('learn')`，未传入对应的 `moduleIdx`。
  - **体验痛点**：看热身视频打断训练心流；从首页点第 2、3 个练习却总是打开第 1 个模块。
  - **优化建议**：在 `StepPrep` 内用 `BottomSheet` 或内嵌播放器直接播热身视频；首页点击具体练习项时直接定位到对应模块。

- [x] **5. 课程体验「头重脚轻」：第 1 课惊艳，第 2–12 课体验断层**
  - **现状问题**：[StepLearn.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/StepLearn.tsx#L70-L136) 中第 1 课拥有 4 个独立模块动画、步骤联动定格、4 点热点、30 秒耐力计时器与 20 次微抬脚计数器；而第 2–12 课切换顶部模块时，动画、教练口诀、核心要领与避坑完全不变，[GuidedSessionView.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/GuidedSessionView.tsx#L96-L100) 中练习时长也统一写死为 `5 min`。
  - **体验痛点**：用户被第 1 课拉高预期后，到后续课程切换模块却毫无变化，容易误以为是半成品或 Bug。
  - **优化建议**：为第 2–12 课的每个 drill 补充差异化的目标时长、分步拆解与专属提示，并在视觉上明确区分「全课通用要领」与「当前练习目标」。

- [x] **6. 「亲子产品」偏成人工具化，缺少面向孩子的激励与游戏化闭环**
  - **现状问题**：全站以高密度成人信息卡片为主；通关时仅弹出一条 2.4 秒 Toast（[useSkatingStore.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/store/useSkatingStore.tsx#L647-L655)）；缺少宝贝昵称/年龄档案、勋章/星星收集与大字游戏化任务视图。
  - **体验痛点**：小朋友学轮滑容易因枯燥或胆怯放弃，家长缺乏“能直接递给孩子看一眼获得成就感”的正反馈工具。
  - **优化建议**：增加轻量宝贝档案（昵称/头像，语音直呼名字）；加入通关庆祝动效与趣味勋章；倒计时练习提供大字任务视图给孩子看。

- [x] **7. 信息架构存在冗余，部分入口语义混淆**
  - **现状问题**：
    1. [PrepToolkitView.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/toolkit/PrepToolkitView.tsx)（工具箱 Tab）与训练内的 `StepPrep` / `StepCooldown` 高度重叠。
    2. [TodayHomeView.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/home/TodayHomeView.tsx#L61-L86) 顶栏同时放置无文字指南针（重开引导）、课程选择器（与课表 Tab 重复）与进度百分比（与我的 Tab 重复）。
    3. [TodayHomeView.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/home/TodayHomeView.tsx#L189-L215) 的「AI 实时镜头」卡片会因全局计时器运行而高亮并显示倒计时，但该计时器可能属于热身而非 AI 镜头。
  - **体验痛点**：入口分散增加认知负担，状态高亮与卡片语义不匹配。
  - **优化建议**：精简首页顶栏与 2×2 卡片；将「工具箱」升级为独立实用工具（护具尺码/穿戴指南、场地安全自检、摔倒自救速查、自由秒表）；AI 卡片仅在镜头或对应练习计时时高亮。

- [x] **8. 户外真实实操的「免手持、强光可读、防误触」考虑不足**
  - **现状问题**：[PoseAnalyzer.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/PoseAnalyzer.tsx#L558-L567) 触发即时点评仍偏依赖手动点击按钮；训练页底部两层控制栏叠加悬浮球占据近 1/4 屏幕高度，单手握持易误触；大量引导文案采用 `text-[10px]` / `text-[11px]` 与浅灰配色。
  - **体验痛点**：户外阳光下小字看不清，家长单手扶娃时难以腾出手频繁点按屏幕，也容易误触底部悬浮控件。
  - **优化建议**：
    - **用语音自然引导构图，不做僵硬取景框**：轮滑是动态移动场景，不画死板的人体轮廓框；当头盔/轮滑鞋出画或角度不佳时，由 Gemini Live 语音自然提醒（如“家长往后退一小步，把轮滑鞋也拍进来”），画面仅在角落保留极轻状态胶囊（如 `已拍到全身 ✓`，拍全后自动淡出）。
    - **免手持与防误触**：减少手动触发点评频次（改为自然语音对话 + 自动时机介入）；精简底部两层栏与悬浮球叠层，提高户外核心操作区字号与对比度。

- [x] **9. AI 姿态评估与当前课程目标脱节，且缺少训练复盘沉淀**
  - **现状问题**：[PoseAnalyzer.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/PoseAnalyzer.tsx#L46-L209) 无论处于哪一课，本地检测指标固定为“膝盖弯曲 / 躯干前倾 / 双手平衡”，且关闭摄像头后检测结果不会保留或写入 [StepReview.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/StepReview.tsx)。
  - **体验痛点**：练习与评估割裂，“拍完就忘”，无法形成“练 → 测 → 记 → 复盘”的闭环。
  - **优化建议**：按课程阶段动态调整检测重点与提示词；结束拍摄后生成简短「本次姿态小结」（达标率 + 主要问题），支持一键写入本课笔记。

- [x] **10. 教学视频强依赖 YouTube，中文与户外弱网场景下核心内容不可用**
  - **现状问题**：[StepLearn.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/StepLearn.tsx#L215-L233)、[StepCooldown.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/StepCooldown.tsx#L31-L48) 与 [PrepToolkitView.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/toolkit/PrepToolkitView.tsx#L71-L88) 全部内嵌 `youtube.com/embed`。
  - **体验痛点**：国内网络环境及公园弱网下，即使 `navigator.onLine` 为 `true`，iframe 也会空白或加载失败，导致热身、示范、拉伸三大模块失效。
  - **优化建议**：按语言/地区适配视频源（或提供自有轻量短视频/GIF），并为热身与拉伸补齐纯本地图文动作卡片与 Canvas/动图演示作为离线兜底。

---

## 三、技术架构、性能与工程化优化清单（10 项）

- [x] **1. 拆分巨型单 Context，消除计时器导致的全局每秒重渲染**
  - **现状问题**：[useSkatingStore.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/store/useSkatingStore.tsx#L189-L970)（978 行）将全部状态集中在单一 Context 中，且 [value 对象未做 `useMemo`](file:///Users/yuan/WebstormProjects/RollerSkating/src/store/useSkatingStore.tsx#L894-L969)，计时器每秒触发全局重渲染；`setInterval` 递减秒数在移动端切后台/息屏后会漂移。
  - **优化建议**：按更新频率拆分为独立 Context/Store（进度、计时器、语音/Gemini），或迁移至 Zustand；倒计时改为基于目标时间戳 `endTime` 计算剩余秒数。

- [x] **2. 修复 AI 姿态识别（PoseAnalyzer）的闭包 Bug、性能损耗与内存泄漏**
  - **现状问题**（[PoseAnalyzer.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/PoseAnalyzer.tsx)）：
    1. `detectLoop` 内部直接读取 `aiVoiceOn` 和 `voiceEnabled`（[L388](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/PoseAnalyzer.tsx#L388)），运行中切换开关存在 Stale Closure Bug。
    2. 60fps 循环内每帧 `new DrawingUtils(ctx)`（[L363](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/PoseAnalyzer.tsx#L363)）并每帧调用 `setAnalysis(...)`（[L378](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/PoseAnalyzer.tsx#L378)）。
    3. 组件卸载只调用 `stopCamera()`（[L443-L447](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/PoseAnalyzer.tsx#L443-L447)），未调用 `landmarkerRef.current?.close()` 释放 WASM/WebGL 资源。
    4. [package.json](file:///Users/yuan/WebstormProjects/RollerSkating/package.json#L24) 依赖 `@mediapipe/tasks-vision@^0.10.34`，代码却硬编码加载 `0.10.21` CDN WASM（[L316](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/PoseAnalyzer.tsx#L316)）。
    5. [evaluateSkatingPose](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/PoseAnalyzer.tsx#L46-L209) 无时间平滑，单帧关键点抖动会导致指标闪烁。
  - **优化建议**：用 ref 同步 `aiVoiceOn`/`voiceEnabled`；复用 `DrawingUtils` 实例并节流 `setAnalysis`（150–200ms）；卸载时 `close()` 模型；对齐 WASM 版本；对关节角度做滑动平均/EMA 平滑。

- [x] **3. 增强 Gemini Live WebSocket 的重连机制、错误文案国际化与安全性**
  - **现状问题**（[geminiLive.ts](file:///Users/yuan/WebstormProjects/RollerSkating/src/utils/geminiLive.ts)）：`ws.onclose` 仅设为 `disconnected`（[L391-L393](file:///Users/yuan/WebstormProjects/RollerSkating/src/utils/geminiLive.ts#L391-L393)），无断线自动重连；超时/错误提示硬编码中文（[L286](file:///Users/yuan/WebstormProjects/RollerSkating/src/utils/geminiLive.ts#L286)、[L380](file:///Users/yuan/WebstormProjects/RollerSkating/src/utils/geminiLive.ts#L380)、[L389](file:///Users/yuan/WebstormProjects/RollerSkating/src/utils/geminiLive.ts#L389)、[L397](file:///Users/yuan/WebstormProjects/RollerSkating/src/utils/geminiLive.ts#L397)）；模型名 `models/gemini-4-live`（[L5](file:///Users/yuan/WebstormProjects/RollerSkating/src/utils/geminiLive.ts#L5)）与音色 `Fola`（[L307](file:///Users/yuan/WebstormProjects/RollerSkating/src/utils/geminiLive.ts#L307)）写死。
  - **优化建议**：增加指数退避自动重连（配合 `online` 事件）；错误文案全量接入 `locale`；抽离模型/音色配置；面向公网部署时可增加后端 Ephemeral Token 中转支持。

- [x] **4. 修复音频资源泄漏、Web Speech 首次发音问题，并接入防息屏**
  - **现状问题**：[audio.ts](file:///Users/yuan/WebstormProjects/RollerSkating/src/utils/audio.ts#L1-L22) 每次 `playChime()` 都新建 `AudioContext` 且未关闭；[speech.ts](file:///Users/yuan/WebstormProjects/RollerSkating/src/utils/speech.ts#L18-L33) 同步调用 `getVoices()` 在移动端首次加载常返回空数组；训练计时与 AI 镜头期间无防息屏控制。
  - **优化建议**：`audio.ts` 复用单例 `AudioContext`；`speech.ts` 监听 `voiceschanged` 缓存语音列表；训练计时与镜头开启时申请 `navigator.wakeLock`。

- [x] **5. 首屏代码分割（Code Splitting）与包体积优化**
  - **现状问题**：构建产物 `dist/assets/index-CpbcqPwk.js` 为单个 **601 KB** bundle；[App.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/App.tsx) 与 [StepLearn.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/StepLearn.tsx#L13) 全量静态引入了 `PoseAnalyzer`（含 MediaPipe）以及中英文两套完整教学数据。
  - **优化建议**：用 `React.lazy` + `Suspense` 懒加载 `PoseAnalyzer`、非首屏 Tab 与引导流；按 `locale` 动态导入对应语言包；在 [vite.config.ts](file:///Users/yuan/WebstormProjects/RollerSkating/vite.config.ts) 配置 `manualChunks` 拆分第三方依赖。

- [x] **6. 完善 PWA 离线体验、实时网络监听与 iOS 适配**
  - **现状问题**：[StepLearn.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/StepLearn.tsx#L38-L40) 的 `isOnline` 仅挂载时读取一次，未监听 `online`/`offline`；[index.html](file:///Users/yuan/WebstormProjects/RollerSkating/index.html#L14) 的 `apple-touch-icon` 使用 SVG（iOS Safari 不支持），且 [L7](file:///Users/yuan/WebstormProjects/RollerSkating/index.html#L7) 禁用缩放（`user-scalable=no`）；[vite.config.ts](file:///Users/yuan/WebstormProjects/RollerSkating/vite.config.ts#L32-L34) 未配置 MediaPipe 模型/WASM 的离线缓存。
  - **优化建议**：抽离 `useOnlineStatus()` Hook；补充 PNG 格式 `apple-touch-icon` 与 PWA 图标；移除 `user-scalable=no`；在 Workbox 中为模型与 WASM 添加 `CacheFirst` 策略。

- [x] **7. 优化 Canvas 教学动画的省电策略与交互控制**
  - **现状问题**：[TechniqueCanvas.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/TechniqueCanvas.tsx#L81-L109) 在暂停状态或页面后台时仍以 60fps 持续重绘，且每帧调用 `wrapper.getBoundingClientRect()`（[L90](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/TechniqueCanvas.tsx#L90)）易触发布局抖动。
  - **优化建议**：在 `ResizeObserver` 中缓存尺寸；暂停或 `document.hidden` 时停止 `rAF`，仅在交互切换时按需绘制一帧；可增加进度条拖动以定格讲解关键瞬间。

- [x] **8. 引入 URL 路由与 History 管理，支持手机返回键与深链接**
  - **现状问题**：[App.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/App.tsx#L13-L42) 完全依赖内存状态管理 Tab、会话开关与训练步骤，手机按返回键会直接退出 PWA，刷新页面会丢失当前步骤。
  - **优化建议**：将 `tab`、`lessonId`、`step`、`module` 同步至 URL（轻量路由或 `history.pushState` / hash），支持系统返回键逐级回退与单课深链接。

- [x] **9. 补齐无障碍（a11y）细节与笔记持久化防抖**
  - **现状问题**：[BottomSheet.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/ui/BottomSheet.tsx#L24-L55) 缺少 `role="dialog"`、`aria-modal="true"`、Esc 关闭与焦点管理，且关闭按钮 `aria-label="关闭"`（[L47](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/ui/BottomSheet.tsx#L47)）与 [TechniqueCanvas.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/TechniqueCanvas.tsx#L149) 播放按钮均硬编码中文；[StepReview.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/training/StepReview.tsx#L145-L148) 每次敲击键盘都会触发全局 `state` 更新与 `localStorage` 同步写入。
  - **优化建议**：补全弹窗无障碍属性与全量 `aria-label` 国际化；为笔记输入增加 300ms 防抖并在离开页面时 flush。

- [x] **10. 建立工程化护栏：错误边界、自动化测试、Lint 与数据备份**
  - **现状问题**：[package.json](file:///Users/yuan/WebstormProjects/RollerSkating/package.json#L18-L22) 缺少 ESLint/Prettier 与测试框架；缺少 React `ErrorBoundary`；训练数据仅存本地 `localStorage` 无导出/导入备份。
  - **优化建议**：为顶层及 `PoseAnalyzer` / `TechniqueCanvas` 添加 `ErrorBoundary`；引入 Vitest 覆盖 `evaluateSkatingPose`、状态迁移与脚本分段等纯逻辑；在 [ProfileView.tsx](file:///Users/yuan/WebstormProjects/RollerSkating/src/components/profile/ProfileView.tsx) 增加训练记录 JSON 导出/导入功能。

---

## 四、建议落地优先级速查表

| 优先级 | 建议组合 | 核心收益 |
| :--- | :--- | :--- |
| **P0（立即处理）** | **耳边私教节奏化（浏览态静音 + 分时播报）** + **Onboarding 去 API Key 门槛** + **主流程断链修复** + **PoseAnalyzer 闭包与内存修复** + **AudioContext 单例化** | 消除核心可用性 Bug 与首屏流失墙，把“主动语音”从打扰变成卖点 |
| **P1（体验跃升）** | **第 1 课微步骤 AI 闯关原型（骑士起立 + 黄金站姿）** + **Gemini Live 按住语音对话 + 字幕条** + **安全清单按次重置** + **第 2–12 课内容补齐** + **Context 拆分与代码分割** + **AI 姿态小结沉淀到复盘** | 打通“逐动作 AI 指引过关”与“耳边私教”双向沟通闭环，大幅提升流畅度 |
| **P2（长期打磨）** | **亲子勋章与宝贝档案** + **国内视频源/离线图文兜底** + **URL 路由与返回键支持** + **PWA 图标与离线模型缓存** + **单测/ErrorBoundary/数据备份** | 完善儿童激励、国内弱网可用性与工程长期可维护性 |
