window.__ModuleLoader__.load({
  id: '@local/dsh-folio',
  factory(require) {
    'use strict';

    const React = require('react');
    const { useCallback, useEffect, useRef, useState } = React;
    const h = React.createElement;

    /** Locale namespace owned by this plugin. */
    const NS = 'folio';

    const zh = {
      'view.tab': '记忆手帐',
      'panel.title': '记忆手帐',
      'panel.wordmark': 'Folio',
      'panel.subtitle': '项目与全局记忆的校对台：检索、修订、归档。',
      'actions.new': '记一笔',
      'actions.dream': '整理记忆',
      'search.lan':'语义查找', 'search.explain':'启用后将查询和当前范围的有效候选发送至您配置的可信服务；未启用时使用本地检索。','search.hybrid':'语义重排','search.local':'本地检索',
      'actions.dreamHint': '去重、标记冲突、确认被多次引用的条目',
      'actions.dreaming': '整理中…',
      'actions.refresh': '刷新',
      'actions.edit': '编辑',
      'actions.save': '保存',
      'actions.saving': '保存中…',
      'actions.cancel': '取消',
      'actions.archive': '归档',
      'actions.archiving': '归档中…',
      'actions.restore': '恢复',
      'actions.restoring': '恢复中…',
      'actions.undo': '撤销',
      'actions.confirm': '确认',
      'actions.back': '返回',
      'actions.loadMore': '加载更多',
      'actions.dismiss': '关闭',
      'actions.retry': '重试',
      'actions.reload': '重新读取',
      'actions.reloadDiscard': '重新读取（放弃修改）',
      'actions.assignProject': '归入项目',
      'actions.assignGlobal': '归入全局',
      'actions.adopt': '确认采用',
      'actions.clearSearch': '清除搜索',
      'actions.discard': '放弃修改',
      'actions.keepEditing': '继续编辑',
      'actions.working': '处理中…',
      'scope.project': '本项目',
      'scope.projectOther': '项目 · {name}',
      'scope.projectDetail': '项目 · {name}',
      'scope.global': '全局',
      'scope.unassigned': '未归类',
      'scope.all': '全部',
      'tabs.memories': '记忆',
      'tabs.review': '待确认',
      'tabs.reviewCount': '待确认，{n} 条待处理',
      'tabs.profile': '画像',
      'tabs.archived': '已归档',
      'search.placeholder': '搜索标题或正文',
      'list.count': '共 {total} 条',
      'list.matches': '{total} 条匹配',
      'list.shown': '已显示 {shown} / {total}',
      'list.allShown': '已全部显示',
      'list.kindAll': '全部类型',
      'list.loadingMore': '正在加载…',
      'kind.fact': '事实',
      'kind.decision': '决策',
      'kind.preference': '偏好',
      'kind.constraint': '约束',
      'kind.pitfall': '教训',
      'kind.profile': '画像',
      'kind.rule': '规则',
      'state.review': '待确认',
      'state.archived': '已归档',
      'detail.emptyTitle': '选一条记忆读一读',
      'detail.emptyHint': '左侧是项目的记忆脊线；也可以按 / 搜索，或记一笔新的事实。',
      'detail.loading': '正在读取…',
      'detail.confirmRestore': '恢复这条记忆？它会重新成为有效记忆。',
      'detail.confirmAssignProject': '把这条未归类记忆归入当前项目？',
      'detail.confirmAssignGlobal': '把这条未归类记忆归入全局？',
      'quality.line':'{fresh} · 文本结构 {score}/100（非真实性评分）',
      'quality.current':'未到复核期','quality.due':'应复核，已降低注入优先级','quality.expired':'已过期，不自动引用','quality.needs-evidence':'证据不足或相矛盾，不自动引用','quality.checked':'证据日期：{date}',
      'detail.assignHint': '未归类条目只能归入项目或全局。',
      'detail.longBodyHint': '正文较长，加载全文后才能编辑。',
      'detail.loadRemain': '继续加载（还有 {n} 字）',
      'detail.rev': '第 {rev} 版',
      'detail.id': 'ID {id}',
      'detail.source': '来源 {source}',
      'detail.priority': '权重 {priority}/5',
      'detail.sourceOperator': '手动',
      'detail.sourceAgent': '代理',
      'detail.sourceQuote': '引用',
      'editor.newTitle': '新条目',
      'editor.editTitle': '编辑条目',
      'editor.title': '标题',
      'editor.body': '正文',
      'editor.kind': '类型',
      'editor.scope': '范围',
      'editor.titlePlaceholder': '一句话说清这条记忆',
      'editor.bodyPlaceholder': '写下可复用的事实、决定或约束…',
      'editor.count': '{n} / {max}',
      'editor.hint': '正文至少 5 字；不要写入密钥、令牌等敏感信息。',
      'editor.invalid': '标题不能为空，正文至少 5 字。',
      'editor.dirty': '有未保存的修改',
      'outcome.existing': '已有相同记忆，已为你打开。',
      'outcome.active': '已保存为有效记忆。',
      'outcome.review': '已保存，等待确认。',
      'outcome.suppressed': '已有更完整或更新的记忆，这次没有写入。',
      'toast.archived': '已归档',
      'toast.restored': '已恢复',
      'toast.updated': '已更新',
      'toast.assigned': '已归类',
      'toast.saved': '已保存',
      'toast.dream': '整理完成',
      'dream.report': '检查 {reviewed} · 去重 {duplicates} · 冲突 {conflicts} · 自动确认 {profiles}',
      'settings.title': "记忆设置",
      'settings.back': "返回记忆",
      'settings.intro': "语义服务、项目复盘和全局复盘分别设置。",
      'settings.on': "已启用",
      'settings.off': "已关闭",
      'settings.unknown': "状态未知",
      'settings.owner': "仅主会话的所有者可管理此设置。",
      'settings.loadError': "无法读取设置，请重试。",
      'settings.saveError': "未能保存，请检查后重试。",
      'settings.reload': "重新读取（放弃草稿）",
      'settings.stale': "项目或设置版本已变化，请重新读取。",
      'semantic.title': "语义服务",
      'semantic.scope': "此设置适用于整个记忆库。自动召回使用当前项目及全局记忆；手动语义查找遵循搜索所选范围。",
      'semantic.privacy': "启用后，查询及符合条件的记忆标题与正文会发送到此服务。敏感信息筛查可能漏检。仅使用可信服务；HTTP 不加密。关闭或服务不可用时使用本地检索。",
      'semantic.enabled': "启用语义服务",
      'semantic.url': "可信服务地址",
      'semantic.invalid': "请输入完整的 HTTP 或 HTTPS 源地址，不含凭据、路径、参数或片段。",
      'semantic.required': "启用前请填写可信服务地址。",
      'semantic.loading': "正在读取语义设置…",
      'semantic.save': "保存语义设置",
      'semantic.saved': "语义设置已保存。",
      'dream.tools': "手动操作",
      'dream.localError': "未能完成本地整理，请重试。",
      'dream.reflectError': "未能排队，请重试或查看当前聊天。",
      'dream.run.ok': "成功",
      'dream.run.failed': "失败",
      'dream.run.started': "已启动",
      'dream.run.cancelled': "已取消",
      'dream.localTitle': '本地规则整理',
      'dream.localDesc': '在当前项目上下文中去重、检查冲突并自动确认符合条件的条目；立即执行，不调用模型。',
      'dream.localAction': '立即整理',
      'dream.reflectTitle': '当前会话复盘',
      'dream.reflectDesc': '让当前会话的主模型现在复盘本项目记忆，结果在聊天中查看。',
      'dream.reflectGlobalDesc': '在当前聊天中请主模型复盘全局规则。此操作不是后台复盘，模型仍可看到当前对话上下文。',
      'dream.reflectAction': '开始复盘',
      'dream.reflectGlobalAction': '开始全局复盘',
      'dream.tidyGlobalAction': '整理全局规则',
      'dream.scopeStatus': '{scope}：{status}',
      'dream.hiddenEdits': '未保存的时段或模型修改已保留；勾选启用可继续编辑。',
      'dream.reflectQueued': '已排队：请转到聊天查看复盘结果。',
      'dream.bgTitle': '后台复盘',
      'dream.scope': '复盘范围',
      'dream.bgDesc': '仅对当前项目生效。启用后，符合条件的记忆摘录会在设定时段发送给所选模型，可能产生费用。只生成候选建议，不会自动改写记忆。',
      'dream.bgGlobalDesc': '全局后台复盘默认关闭。启用后，所选服务商只会收到明确标为全局的规则、约束、偏好和模式记忆摘录，不会收到项目记忆、私有记忆或会话历史。复盘仅生成附有证据引用的建议，不会自动改写记忆，可能产生费用。',
      'dream.localGlobalDesc': '仅归档全局规则、约束、偏好和模式中符合条件的完全重复条目；立即执行，不调用模型。',
      'dream.reportGlobal': '检查 {reviewed} · 去重 {duplicates}',
      'dream.enabled': '启用后台复盘',
      'dream.enabledGlobal': '启用全局后台复盘',
      'dream.offHint': '默认关闭；启用后按当前项目的时区与时间窗口运行。',
      'dream.offGlobalHint': '启用后使用单独设置的全局时区与时间窗口。',
      'dream.provider': '服务商',
      'dream.model': '模型',
      'dream.zone': '时区',
      'dream.zoneHint': 'IANA 时区，如 Asia/Shanghai',
      'dream.start': '开始',
      'dream.end': '结束',
      'dream.windowHint': '本地时钟 HH:MM，可跨午夜。',
      'dream.target': '当前目标：{provider}/{model} · {zone} · {start}–{end}',
      'dream.cwd': '项目：{cwd}',
      'dream.noRoutes': '没有可用的已安装模型路由，暂时无法启用。',
      'dream.noCwd': '尚未读取项目信息，请重新读取设置。',
      'dream.save': '保存复盘设置',
      'dream.saved': '复盘设置已保存。',
      'dream.loading': '正在读取复盘设置…',
      'dream.lastTitle': '上次后台复盘',
      'dream.lastNever': '还没有后台复盘记录。',
      'dream.lastLine': '状态 {status} · {date} · 候选 {proposed} 条',
      'dream.suggestTitle': '候选建议',
      'dream.suggestHint': '候选不会自动写入记忆，可由主模型在对话中核验。',
      'dream.suggestEmpty': '暂无候选建议。',
      'dream.consentEnable': '确认启用后台复盘？',
      'dream.consentUpdate': '确认更新后台目标？',
      'dream.consentBody': '启用后，本项目记忆摘录会发送给 {provider}/{model}，可能产生费用；只产生候选建议，可由主模型在对话中核验，不会自动改写记忆。',
      'dream.consentGlobalBody': '仅明确标为全局的规则、约束、偏好和模式记忆摘录会发送给 {provider}/{model}，可能产生费用。不发送项目记忆、私有记忆或会话历史；仅生成附有证据引用的建议，不自动改写记忆。',
      'dream.draftKept': '另一范围的草稿已保留。',
      'dream.evidence': '证据：{refs}',
      'dream.confirmEnable': '确认启用',
      'dream.confirmUpdate': '确认更新',
      'dream.unsaved': '有未保存的修改',
      'dream.invalidTime': '请输入两个不同的 HH:MM 时间（可跨午夜）。',
      'dream.invalidZone': '请填写时区。',
      'dream.invalidRoute': '请选择服务商与模型。',
      'empty.memories': '这个范围还没有记忆',
      'empty.memoriesHint': '记一笔值得跨会话复用的事实，或在对话里让代理保存。',
      'empty.search': '没有匹配的记忆',
      'empty.searchHint': '换个关键词，或清空搜索回到全部条目。',
      'empty.review': '没有待确认的条目',
      'empty.reviewHint': '代理建议的记忆会先停在这里，等你确认。',
      'empty.profile': '还没有画像条目',
      'empty.profileHint': '代理写入的偏好、约束和规则会集中在这里。',
      'empty.archived': '没有归档的记忆',
      'empty.archivedHint': '归档保留可恢复的旧版本，不会删除。',
      'error.prefix': '操作未完成：{message}',
      'error.unknown': '未知错误',
      'error.noSession': '缺少会话上下文',
      'error.transport': '无法连接 Folio 服务：{message}',
      'error.noValue': 'Folio 服务没有返回结果',
      'aria.scope': '范围',
      'aria.search': '搜索记忆',
      'aria.list': '记忆列表',
      'aria.detail': '条目详情',
    };

    const en = {
      'view.tab': 'Memory folio',
      'panel.title': 'Memory folio',
      'panel.wordmark': 'Folio',
      'panel.subtitle': 'A proofreading desk for project and global memory: search, revise, archive.',
      'actions.new': 'New note',
      'actions.dream': 'Tidy notes',
      'search.lan':'Semantic search', 'search.explain':'When enabled, send this query and eligible scoped notes to your configured trusted service; otherwise search locally.','search.hybrid':'Semantic ranking','search.local':'Local search',
      'actions.dreamHint': 'Merge duplicates, flag conflicts, and confirm repeatedly cited entries',
      'actions.dreaming': 'Tidying…',
      'actions.refresh': 'Refresh',
      'actions.edit': 'Edit',
      'actions.save': 'Save',
      'actions.saving': 'Saving…',
      'actions.cancel': 'Cancel',
      'actions.archive': 'Archive',
      'actions.archiving': 'Archiving…',
      'actions.restore': 'Restore',
      'actions.restoring': 'Restoring…',
      'actions.undo': 'Undo',
      'actions.confirm': 'Confirm',
      'actions.back': 'Back',
      'actions.loadMore': 'Load more',
      'actions.dismiss': 'Dismiss',
      'actions.retry': 'Retry',
      'actions.reload': 'Reload',
      'actions.reloadDiscard': 'Reload (discard changes)',
      'actions.assignProject': 'File under project',
      'actions.assignGlobal': 'File under global',
      'actions.adopt': 'Accept',
      'actions.clearSearch': 'Clear search',
      'actions.discard': 'Discard changes',
      'actions.keepEditing': 'Keep editing',
      'actions.working': 'Working…',
      'scope.project': 'This project',
      'scope.projectOther': 'Project · {name}',
      'scope.projectDetail': 'Project · {name}',
      'scope.global': 'Global',
      'scope.unassigned': 'Unfiled',
      'scope.all': 'All',
      'tabs.memories': 'Memories',
      'tabs.review': 'Review',
      'tabs.reviewCount': 'Review, {n} waiting',
      'tabs.profile': 'Profile',
      'tabs.archived': 'Archived',
      'search.placeholder': 'Search titles and bodies',
      'list.count': '{total} entries',
      'list.matches': '{total} matches',
      'list.shown': 'Showing {shown} of {total}',
      'list.allShown': 'All shown',
      'list.kindAll': 'All kinds',
      'list.loadingMore': 'Loading…',
      'kind.fact': 'Fact',
      'kind.decision': 'Decision',
      'kind.preference': 'Preference',
      'kind.constraint': 'Constraint',
      'kind.pitfall': 'Pitfall',
      'kind.profile': 'Profile',
      'kind.rule': 'Rule',
      'state.review': 'Review',
      'state.archived': 'Archived',
      'detail.emptyTitle': 'Read a memory',
      'detail.emptyHint': "The left edge is the project's memory spine. Press / to search, or write a new fact.",
      'detail.loading': 'Opening…',
      'detail.confirmRestore': 'Restore this memory? It becomes active again.',
      'detail.confirmAssignProject': 'File this unfiled memory under the current project?',
      'detail.confirmAssignGlobal': 'File this unfiled memory under global?',
      'quality.line':'{fresh} · Text structure {score}/100 (not a truth score)',
      'quality.current':'Not due for review','quality.due':'Review due; lower recall priority','quality.expired':'Expired; excluded from automatic recall','quality.needs-evidence':'Insufficient or conflicting evidence; not auto-recalled','quality.checked':'Evidence date: {date}',
      'detail.assignHint': 'Unfiled entries can only be filed under a project or global.',
      'detail.longBodyHint': 'This body is long; load it all before editing.',
      'detail.loadRemain': 'Load the rest ({n} chars left)',
      'detail.rev': 'rev {rev}',
      'detail.id': 'id {id}',
      'detail.source': 'from {source}',
      'detail.priority': 'Priority {priority}/5',
      'detail.sourceOperator': 'manual',
      'detail.sourceAgent': 'agent',
      'detail.sourceQuote': 'quote',
      'editor.newTitle': 'New entry',
      'editor.editTitle': 'Edit entry',
      'editor.title': 'Title',
      'editor.body': 'Body',
      'editor.kind': 'Kind',
      'editor.scope': 'Scope',
      'editor.titlePlaceholder': 'One sentence that states the memory',
      'editor.bodyPlaceholder': 'Write a reusable fact, decision, or constraint…',
      'editor.count': '{n} / {max}',
      'editor.hint': 'At least 5 characters; never store keys or tokens.',
      'editor.invalid': 'A title is required, and the body needs at least 5 characters.',
      'editor.dirty': 'You have unsaved changes',
      'outcome.existing': 'The same memory exists; opened it for you.',
      'outcome.active': 'Saved as an active memory.',
      'outcome.review': 'Saved and waiting for review.',
      'outcome.suppressed': 'A fuller or newer memory exists; nothing was written.',
      'toast.archived': 'Archived',
      'toast.restored': 'Restored',
      'toast.updated': 'Updated',
      'toast.assigned': 'Filed',
      'toast.saved': 'Saved',
      'toast.dream': 'Tidy-up finished',
      'dream.report': 'Checked {reviewed} · deduped {duplicates} · conflicts {conflicts} · promoted {profiles}',
      'settings.title': "Memory settings",
      'settings.back': "Back to memories",
      'settings.intro': "Manage the semantic service, project reflection, and global reflection separately.",
      'settings.on': "On",
      'settings.off': "Off",
      'settings.unknown': "Status unknown",
      'settings.owner': "Only the owner in a main session can manage this setting.",
      'settings.loadError': "Could not load settings. Try again.",
      'settings.saveError': "Could not save settings. Check your entries and try again.",
      'settings.reload': "Reload and discard draft",
      'settings.stale': "The project or settings version changed. Reload before editing again.",
      'semantic.title': "Semantic service",
      'semantic.scope': "This setting applies to the entire memory library. Automatic recall uses current project and global memories; manual semantic search uses your selected search scope.",
      'semantic.privacy': "If enabled, queries and eligible memory titles and bodies are sent to this service. Screening may miss sensitive information. Use only a trusted service; HTTP is not encrypted. Retrieval stays local if the service is off or unavailable.",
      'semantic.enabled': "Enable semantic service",
      'semantic.url': "Trusted service URL",
      'semantic.invalid': "Enter a complete HTTP or HTTPS origin with no credentials, path, parameters, or fragment.",
      'semantic.required': "Enter a trusted service URL before enabling.",
      'semantic.loading': "Loading semantic settings…",
      'semantic.save': "Save semantic settings",
      'semantic.saved': "Semantic settings saved.",
      'dream.tools': "Manual actions",
      'dream.localError': "Could not tidy this project. Try again.",
      'dream.reflectError': "Could not queue reflection. Try again or check the current chat.",
      'dream.run.ok': "Succeeded",
      'dream.run.failed': "Failed",
      'dream.run.started': "Started",
      'dream.run.cancelled': "Cancelled",
      'dream.localTitle': 'Local tidy-up',
      'dream.localDesc': 'Check for duplicates and conflicts and auto-confirm eligible notes in this project context. Runs immediately without a model.',
      'dream.localAction': 'Tidy now',
      'dream.reflectTitle': 'Current-session reflection',
      'dream.reflectDesc': 'Ask this conversation\'s main model to reflect on this project now; read the result in the chat.',
      'dream.reflectGlobalDesc': 'Ask the main model in this chat to review global rules. This is not a background run: the chat model can still see the current conversation context.',
      'dream.reflectAction': 'Start reflection',
      'dream.reflectGlobalAction': 'Start global reflection',
      'dream.tidyGlobalAction': 'Tidy global rules',
      'dream.scopeStatus': '{scope}: {status}',
      'dream.hiddenEdits': 'Unsaved model or schedule changes are kept. Check Enable to continue editing.',
      'dream.reflectQueued': 'Queued: switch to the chat to read the reflection.',
      'dream.bgTitle': 'Background reflection',
      'dream.scope': 'Reflection scope',
      'dream.bgDesc': 'Applies only to the current project. When enabled, eligible memory excerpts are sent to the selected model during the time window and may incur charges. Reflection produces suggestions only; it never edits memories automatically.',
      'dream.bgGlobalDesc': 'Global background reflection is off by default. If enabled, the selected provider receives only excerpts from rules, constraints, preferences, and patterns explicitly marked as global. Project memory, private memory, and session history are not sent. Runs may incur charges and produce only evidence-linked suggestions, never automatic edits.',
      'dream.localGlobalDesc': 'Archive eligible exact duplicates of global rules, constraints, preferences, and patterns. Runs immediately without a model.',
      'dream.reportGlobal': 'Checked {reviewed} · deduped {duplicates}',
      'dream.enabled': 'Enable background reflection',
      'dream.enabledGlobal': 'Enable global background reflection',
      'dream.offHint': 'Off by default; when enabled it runs with this project\'s time zone and window.',
      'dream.offGlobalHint': 'If enabled, global reflection uses its own time zone and window.',
      'dream.provider': 'Provider',
      'dream.model': 'Model',
      'dream.zone': 'Time zone',
      'dream.zoneHint': 'IANA zone, e.g. Asia/Shanghai',
      'dream.start': 'Start',
      'dream.end': 'End',
      'dream.windowHint': 'Local clock HH:MM; an overnight window is allowed.',
      'dream.target': 'Current target: {provider}/{model} · {zone} · {start}–{end}',
      'dream.cwd': 'Project: {cwd}',
      'dream.noRoutes': 'No installed model route is available, so background reflection cannot be enabled yet.',
      'dream.noCwd': 'Project info is not loaded yet; reload the settings.',
      'dream.save': 'Save reflection settings',
      'dream.saved': 'Reflection settings saved.',
      'dream.loading': 'Loading reflection settings…',
      'dream.lastTitle': 'Last background run',
      'dream.lastNever': 'No background run yet.',
      'dream.lastLine': 'Status {status} · {date} · {proposed} candidates',
      'dream.suggestTitle': 'Candidate suggestions',
      'dream.suggestHint': 'Candidates are never written automatically; the main model can verify them in the chat.',
      'dream.suggestEmpty': 'No candidate suggestions yet.',
      'dream.consentEnable': 'Enable background reflection?',
      'dream.consentUpdate': 'Update the background target?',
      'dream.consentBody': 'Once enabled, excerpts from this project are sent to {provider}/{model} and may incur cost. It only produces candidate suggestions, which the main model can verify in the chat; memory is never rewritten automatically.',
      'dream.consentGlobalBody': 'Only excerpts from rules, constraints, preferences, and patterns explicitly marked as global are sent to {provider}/{model}. This may incur charges. Project memory, private memory, and session history are not sent. Runs produce only evidence-linked suggestions, never automatic edits.',
      'dream.draftKept': 'Unsaved changes in the other scope are kept.',
      'dream.evidence': 'Evidence: {refs}',
      'dream.confirmEnable': 'Enable',
      'dream.confirmUpdate': 'Update',
      'dream.unsaved': 'Unsaved changes',
      'dream.invalidTime': 'Enter two different times in HH:MM format (overnight allowed).',
      'dream.invalidZone': 'Enter a time zone.',
      'dream.invalidRoute': 'Choose a provider and model.',
      'empty.memories': 'No memory in this scope yet',
      'empty.memoriesHint': 'Write a fact worth reusing across sessions, or ask the agent to save one.',
      'empty.search': 'No matching memory',
      'empty.searchHint': 'Try another word, or clear the search.',
      'empty.review': 'Nothing to review',
      'empty.reviewHint': 'Memories suggested by the agent wait here for your confirmation.',
      'empty.profile': 'No profile entries yet',
      'empty.profileHint': 'Preferences, constraints, and rules the agent writes live here.',
      'empty.archived': 'No archived memory',
      'empty.archivedHint': 'Archived items are recoverable old versions, never deleted.',
      'error.prefix': 'Action not completed: {message}',
      'error.unknown': 'Unknown error',
      'error.noSession': 'No session context',
      'error.transport': 'Cannot reach the Folio service: {message}',
      'error.noValue': 'The Folio service returned no result',
      'aria.scope': 'Scope',
      'aria.search': 'Search memory',
      'aria.list': 'Memory list',
      'aria.detail': 'Entry details',
    };

    const labels = {
      keepUrl:['停用时保留已保存的地址，不提交新地址。','Disabling keeps the saved URL and discards the edited address.'],
      dreaming:['整理与复盘','Dreaming'], identity:['常驻规则','Pinned rules'], soul:['SOUL','SOUL'], semantic:['语义检索','Semantic search'],
      rulesHint:['主会话和子代理从首轮接收已批准的全局规则与偏好。只提供协作约束，不授予工具权限。','Main and child agents receive approved global rules and preferences from turn one. These grant no tool permissions.'],
      soulHint:['只在主会话首轮起注入，子代理不接收。SOUL 描述身份、取舍和工作风格，不是规则清单。','Only main sessions receive SOUL from turn one. It describes identity, priorities and style, not rules.'],
      composeSoul:['起草 SOUL','Draft SOUL'], total:['规则与 SOUL 合计','Rules and SOUL combined'],
      pending:['待复盘 {n} 条','{n} pending'], off:['后台已关闭，仍可本地整理。','Background review is off. Local tidy is available.'], running:['后台复盘中…','Reviewing…'], used:['本轮额度已用，失败不自动重试。','Window used. No automatic retries.'], empty:['没有新版本，不调用模型。','Nothing new. No model call.'], single:['还需一条相关规则做对照。','Waiting for a related rule to compare.'], route:['模型不可用，请核对服务商和模型。','Model unavailable. Check your route.'], busy:['其他范围正在复盘。','Another review is running.'], ready:['当前在运行时段内。','Inside the scheduled window.'], waiting:['等待运行时段。','Waiting for the scheduled window.'],
      next:['运行窗口 · {date} {start}–{end} · {zone}','Window · {date} {start}–{end} · {zone}'], refresh:['刷新','Refresh'], now:['立即后台复盘','Run now'], auto:['定时','Scheduled'], manual:['手动','Manual'], charge:['发送最多 {n} 条摘录至 {route}，可能计费。占用 {day} 的唯一一次额度，失败也计入。','Send up to {n} excerpts to {route}. Charges may apply. Uses the only attempt for {day}, even on failure.'],
      interrupted:['中断','Interrupted'],provider:['模型未完成响应，请检查服务。','Incomplete response. Check the provider.'],invalid:['回复格式或引用无效，未采纳。','Invalid response or citations. Nothing saved.'],storage:['未写入，请检查本地存储。','Could not save. Check local storage.'],timeout:['模型响应超时。','The model timed out.'],changed:['设置、时段或来源变化，结果已取消。','Cancelled after settings, timing or sources changed.'],
      config:['模型与时段','Model & schedule'], evidence:['查看原文','Read sources'], collapse:['收起原文','Hide sources'],done:['已处理','Done'],ignored:['忽略','Ignore'],reopen:['重新打开','Reopen'],history:['已处理与已忽略','Resolved & ignored'], due:['待核验','Due for review'],conflicts:['同题异文','Same topic, different text'],archived:['近期去重','Recent duplicates'],undo:['恢复至待确认','Restore to review'], local:['本地整理','Local tidy'], free:['不调用模型','No model call'],chat:['在当前聊天复盘','Review in chat'],check:['仅供核对，不自动修改原文。','For review only. No automatic rewrites.'],
      breakdown:['规则 {rules} 字 · SOUL {soul} 字','Rules: {rules} · SOUL: {soul} characters'],
      budget:['{n} / {limit} 字 · 含分隔文字','{n} / {limit} characters, including labels'],active:['生效中','Active'], expired:['已失效','Inactive'],queue:['待你批准','Awaiting approval'],compose:['起草常驻内容','Draft an entry'],type:['内容类型','Entry type'],pin:['全局规则与偏好','Global rules & preferences'],pick:['选择一条全局记忆','Select a global memory'],short:['仅写跨项目适用的短句，不含敏感信息、链接或授权。','Write a short cross-project statement. No secrets, links or permissions.'],voice:['描述 Agent 的身份、取舍和工作习惯。新版本获批后替换旧版。','Describe identity, priorities and habits. Approval replaces the previous SOUL.'], nominate:['提交待审批','Submit for approval'],approve:['批准常驻','Approve'],reject:['拒绝','Reject'],revoke:['撤下','Revoke'], agent:['Agent 提议','Agent proposal'],user:['我的草稿','My draft'],noActive:['尚未设置常驻内容。','No active entries.'],noQueue:['没有待审批内容。','No pending proposals.'],replace:['批准后替换同一来源的旧版。','Replaces the previous version on approval.'],revise:['修订','Revise'],
    };
    for (const [key,[cn,us]] of Object.entries(labels)) { zh['desk.'+key]=cn; en['desk.'+key]=us; }
    const CSS = `
.folio {
  --f-text: var(--dsw-alias-label-primary, #1f2328);
  --f-text-2: var(--dsw-alias-label-secondary, #666);
  --f-text-3: var(--dsw-alias-label-tertiary, #888);
  --f-bg-1: var(--dsw-alias-bg-layer-1, transparent);
  --f-bg-3: var(--dsw-alias-bg-layer-3, #fff);
  --f-border: var(--dsw-alias-border-l2, #d9d9d9);
  --f-border-strong: var(--dsw-alias-border-l3, #bdbdbd);
  --f-accent: var(--dsw-alias-brand-primary, #4f8cff);
  --f-accent-text: var(--dsw-alias-brand-text, #4f8cff);
  --f-on-accent: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-label-on-color, #fff));
  --f-danger: var(--dsw-alias-state-error-primary, #cf3d3d);
  --f-warn: var(--dsw-alias-state-warn-primary, #c98a1b);
  --f-warn-text: color-mix(in srgb, var(--f-warn) 55%, var(--f-text));
  --f-danger-text: color-mix(in srgb, var(--f-danger) 70%, var(--f-text));
  --f-hover: var(--dsw-alias-interactive-bg-hover, #8080801a);
  --f-shadow: var(--dsw-elevation-panel, 0 3px 8px 0 #00000008, 0 0 16px 0 #00000005);
  --f-mono: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
  --f-serif: ui-serif, "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", serif;
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  min-height: 0;
  margin-block: 1px calc(-1 * var(--dsh-composer-height, 152px));
  overflow: hidden;
  background: var(--f-bg-1);
  color: var(--f-text);
  font-size: 13px;
  line-height: 1.55;
  container-type: inline-size;
}
.folio * { box-sizing: border-box; }
.folio button { font-family: inherit; }
.folio button:focus-visible,
.folio input:focus-visible,
.folio textarea:focus-visible,
.folio select:focus-visible { outline: 2px solid var(--f-accent); outline-offset: 2px; }

.folio-head {
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 24px 10px;
}
.folio-titles { min-width: 0; }
.folio-titleline { display: flex; align-items: baseline; gap: 8px; }
.folio-title { margin: 0; font-size: 19px; line-height: 1.25; font-weight: 600; letter-spacing: .01em; }
.folio-wordmark { font-family: var(--f-serif); font-style: italic; font-size: 12.5px; letter-spacing: .04em; color: var(--f-text-3); }
.folio-sub { margin: 3px 0 0; font-size: 12px; color: var(--f-text-3); }
.folio-headactions { flex: none; display: flex; align-items: center; gap: 6px; }

.folio-btn {
  height: 30px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border: 1px solid var(--f-border);
  border-radius: 6px;
  background: transparent;
  color: var(--f-text);
  font-size: 12.5px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}
.folio-btn:hover { background: var(--f-hover); border-color: var(--f-border-strong); }
.folio-btn.is-active { background: var(--f-hover); border-color: var(--f-border-strong); color: var(--f-text); }
.folio-btn:disabled { opacity: .5; cursor: not-allowed; }
.folio-btn-primary { background: var(--f-accent); border-color: transparent; color: var(--f-on-accent); font-weight: 500; }
.folio-btn-primary:hover { background: var(--f-accent); border-color: transparent; filter: brightness(.96); }
.folio-btn-danger { border-color: color-mix(in srgb, var(--f-danger) 45%, transparent); color: var(--f-danger-text); }
.folio-btn-danger:hover { background: color-mix(in srgb, var(--f-danger) 8%, transparent); border-color: var(--f-danger); }
.folio-iconbtn { width: 30px; padding: 0; justify-content: center; color: var(--f-text-2); }

.folio-tabbar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 0 24px;
  border-bottom: 1px solid var(--f-border);
}
.folio-tabs { display: flex; align-items: center; min-width: 0; overflow-x: auto; scrollbar-width: none; }
.folio-tabs::-webkit-scrollbar { display: none; }
.folio-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-right: 16px;
  padding: 9px 1px 10px;
  border: 0;
  background: transparent;
  color: var(--f-text-2);
  font-size: 12.5px;
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
}
.folio-tab:hover { color: var(--f-text); }
.folio-tab.is-active { color: var(--f-text); font-weight: 600; }
.folio-tab.is-active::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; border-radius: 2px 2px 0 0; background: var(--f-accent); }
.folio-dot { font-variant-numeric: tabular-nums; font-size: .85em; color: var(--f-warn); }

.folio-search {
  flex: 0 1 220px;
  min-width: 132px;
  height: 30px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 8px;
  border: 1px solid var(--f-border);
  border-radius: 6px;
  color: var(--f-text-3);
}
.folio-search:focus-within { border-color: var(--f-accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--f-accent) 15%, transparent); }
.folio-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--f-text); font: inherit; font-size: 12.5px; }
.folio-search input::placeholder { color: var(--f-text-3); }
.folio-kbd { flex: none; padding: 0 4px; border: 1px solid var(--f-border); border-radius: 4px; font-size: 10px; line-height: 1.4; color: var(--f-text-3); }
.folio-clear { border: 0; background: transparent; color: var(--f-text-3); font-size: 14px; line-height: 1; padding: 0 2px; cursor: pointer; }
.folio-clear:hover { color: var(--f-text); }

.folio-banner {
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 8px 24px 0;
  padding: 7px 10px;
  border: 1px solid color-mix(in srgb, var(--f-danger) 45%, transparent);
  border-radius: 6px;
  background: color-mix(in srgb, var(--f-danger) 7%, transparent);
  color: var(--f-danger-text);
  font-size: 12px;
}
.folio-banner > span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.folio-report {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 8px 24px 0;
  padding: 7px 10px;
  border: 1px solid color-mix(in srgb, var(--f-warn) 32%, transparent);
  border-radius: 6px;
  background: color-mix(in srgb, var(--f-warn) 6%, transparent);
  color: var(--f-text-2);
  font-size: 11.5px;
}
.folio-report > span { flex: 1; min-width: 0; }

/* The settings screen inherits host color and type, with dividers rather than cards. */
.folio-settings { flex: 1; min-height: 0; overflow: auto; }
.folio-settingsinner { max-width: 680px; margin: auto; padding: 20px 24px calc(28px + var(--dsh-composer-height, 0px)); overflow-wrap: anywhere; }
.folio-settingsheader { display: grid; justify-items: start; gap: 8px; padding-bottom: 20px; }
.folio-settingsection { display: grid; gap: 12px; padding: 20px 0; border-top: 1px solid var(--f-border); }
.folio-dreamsechead, .folio-dreamfoot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.folio-dreamsechead { justify-content: space-between; }
.folio-dreamtitle { margin: 0; font-size: 15px; font-weight: 600; }
.folio-settings h4 { margin: 0; font-size: 13px; font-weight: 600; }
.folio-settings p { margin: 0; color: var(--f-text-2); }
.folio-settingstate { color: var(--f-text-2); }
.folio-settingstate.is-on { color: var(--f-accent-text); }
.folio-dreamgrid, .folio-settinggroup { display: grid; gap: 12px; min-width: 0; }
.folio-dreamgrid .folio-field { min-width: 0; margin: 0; }
.folio-dreamgrid .folio-field input, .folio-dreamgrid .folio-field select { min-height: 40px; }
.folio-dreamscope.folio-field { flex-direction: row; align-items: center; gap: 8px; margin: 0; }
.folio-dreamscope.folio-field select { width: auto; min-height: 36px; }
.folio-dreamscope.folio-field select:focus-visible { outline: 2px solid var(--f-accent); outline-offset: 2px; }
.folio-settings .folio-btn, .folio-settingsentry { min-height: 36px; }
.folio-dreamcheck { display: flex; align-items: center; gap: 8px; min-height: 36px; }
.folio-dreamcheck input { accent-color: var(--f-accent); height: 18px; width: 18px; margin: 0; }
.folio-settinggroup { border-top: 1px solid var(--f-border); padding-top: 14px; }
.folio-dreamerror { color: var(--f-danger-text); }
.folio-dreamdirty { color: var(--f-warn-text); }
.folio-dreamconfirm { display: grid; gap: 8px; border-inline-start: 2px solid var(--f-warn); padding-inline-start: 12px; }
.folio-dreamconfirm:focus { outline: 2px solid var(--f-accent); outline-offset: 3px; }
.folio-suggest { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; }
.folio-suggest li { padding-left: 8px; border-left: 2px solid var(--f-border-strong); }
.folio-suggest b { display: block; font-size: 12px; font-weight: 600; line-height: 1.5; }
.folio-suggest span { font-size: 11px; line-height: 1.55; color: var(--f-text-3); }
.folio-suggestrefs { display: block; }
.folio-settingsheader { padding-bottom: 0; gap: 14px; }
.folio-settingsheader > div:first-child { width: 100%; display: flex; align-items: center; justify-content: space-between; }
.folio-settingsnav { display: flex; flex-wrap: wrap; gap: 4px 20px; }
.folio-settingsnav button, .folio-textbtn { border: none; background: none; color: var(--f-text-2); font-size: 13px; padding: 8px 0; cursor: pointer; }
.folio-settingsnav button[aria-pressed=true] { color: var(--f-text); box-shadow: inset 0 -2px var(--f-accent); font-weight: 600; }
.folio-textbtn { color: var(--f-accent-text); }
.folio-desk { display:grid; grid-template-columns:minmax(0,1fr); gap:10px; min-width:0; }
.folio-desk > small, .folio-settings small { font-size: 12px; color: var(--f-text-2); }
.folio-settings summary { cursor:pointer; font-weight: 550; padding-block:7px; }
.folio-settings summary:focus-visible { outline:2px solid var(--f-accent); }
.folio-settings details[open] > summary { margin-bottom:6px; }
.folio-overview { padding: 10px 14px; background:color-mix(in srgb,var(--f-accent) 6%,var(--f-bg-1)); border-inline-start: 3px solid var(--f-accent); gap:5px; }
.folio-overview strong { font-size:17px; font-variant-numeric:tabular-nums; }
.folio-settings .folio-suggest li { padding: 12px 0; border:none; border-bottom:1px solid var(--f-border); }
.folio-settings .folio-suggest b {font-size:14px;}
.folio-settings .folio-suggest { gap:0; }
.folio-original { border-inline-start:2px solid var(--f-border-strong); padding-inline-start:12px; max-height:240px; overflow:auto; white-space:pre-wrap; }
.folio-settings .folio-field textarea { min-height:112px; }
.folio-settings meter { width:100%; height:9px; accent-color:var(--f-accent); }
.folio-settings .folio-timepair { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
.folio-settings button:disabled { cursor:default; opacity:.55; }
@container (max-width: 440px) { .folio-settingsnav { gap: 4px 12px; } .folio-settingsnav button {font-size:12px;} .folio-settings .folio-timepair {grid-template-columns:minmax(0,1fr);} }

.folio-body { flex: 1; min-height: 0; display: flex; }

.folio-listpane {
  flex: none;
  width: clamp(300px, 38%, 420px);
  min-width: 0;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--f-border);
}
.folio-listhead { flex: none; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 14px 8px 24px; }
.folio-seg { display: inline-flex; border: 1px solid var(--f-border); border-radius: 6px; overflow: hidden; }
.folio-seg button {
  border: 0;
  border-right: 1px solid var(--f-border);
  background: transparent;
  color: var(--f-text-2);
  font-size: 11.5px;
  line-height: 1.4;
  padding: 4px 8px;
  cursor: pointer;
  white-space: nowrap;
}
.folio-seg button:last-child { border-right: 0; }
.folio-seg button:hover { background: var(--f-hover); color: var(--f-text); }
.folio-seg button.is-active { background: var(--f-hover); color: var(--f-text); font-weight: 600; }
.folio-select {
  height: 25px;
  max-width: 112px;
  padding: 0 6px;
  border: 1px solid var(--f-border);
  border-radius: 6px;
  background: transparent;
  color: var(--f-text-2);
  font: inherit;
  font-size: 11.5px;
}
.folio-count { margin-left: auto; font-size: 11px; color: var(--f-text-3); font-variant-numeric: tabular-nums; white-space: nowrap; }

.folio-listscroll {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0 0 calc(var(--dsh-composer-height, 0px) + 20px);
}
.folio-spine { position: absolute; left: 13px; top: 0; bottom: 0; width: 1px; background: var(--f-border); pointer-events: none; }
.folio-row {
  position: relative;
  display: block;
  width: calc(100% - 18px);
  margin-left: 18px;
  padding: 11px 14px 11px 16px;
  border: 0;
  border-bottom: 1px solid color-mix(in srgb, var(--f-border) 75%, transparent);
  background: transparent;
  color: inherit;
  text-align: left;
  font: inherit;
  cursor: pointer;
}
.folio-row::before { content: ''; position: absolute; left: -5px; top: 23px; width: 7px; height: 1px; background: var(--f-border-strong); }
.folio-row:hover { background: var(--f-hover); }
.folio-row.is-selected { background: color-mix(in srgb, var(--f-accent) 7%, transparent); }
.folio-row.is-selected::before { left: -9px; width: 11px; background: var(--f-accent); }
.folio-row.is-review::before { background: var(--f-warn); }
.folio-rowtitle { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.folio-rowtitletext { min-width: 0; font-size: 13.5px; font-weight: 600; line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.folio-badge-review {
  flex: none;
  padding: 0 5px;
  border: 1px solid color-mix(in srgb, var(--f-warn) 45%, transparent);
  border-radius: 999px;
  color: var(--f-warn-text);
  font-size: 10px;
  font-weight: 400;
  line-height: 16px;
}
.folio-rowsnippet {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin: 3px 0 0;
  color: var(--f-text-2);
  font-size: 12.5px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.folio-rowmeta { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; margin-top: 5px; color: var(--f-text-3); font-size: 11px; font-variant-numeric: tabular-nums; }
.folio-sep { opacity: .55; }
.folio-listfoot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 14px 9px 24px;
  border-top: 1px solid var(--f-border);
  color: var(--f-text-3);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.folio-linkbtn { border: 0; background: transparent; color: var(--f-accent-text); font: inherit; font-size: 11.5px; padding: 0; cursor: pointer; }
.folio-linkbtn:hover { text-decoration: underline; }
.folio-linkbtn:disabled { opacity: .5; cursor: not-allowed; text-decoration: none; }

.folio-skel { padding: 14px 18px 14px 24px; }
.folio-skelbar { height: 10px; margin-bottom: 8px; border-radius: 3px; background: var(--f-hover); }
.folio-listempty { padding: 30px 24px; color: var(--f-text-3); }
.folio-listempty h3 { margin: 0 0 6px; color: var(--f-text-2); font-size: 13.5px; font-weight: 600; }
.folio-listempty p { margin: 0; font-size: 12px; line-height: 1.6; }

.folio-detailpane { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.folio-detailhead {
  flex: none;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 11px 24px 9px;
  border-bottom: 1px solid color-mix(in srgb, var(--f-border) 60%, transparent);
}
.folio-detailheadleft { min-width: 0; display: flex; align-items: center; gap: 8px; }
.folio-kicker { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--f-text-3); font-size: 11px; letter-spacing: .02em; }
.folio-detailactions { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 4px; }
.folio-action {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 7px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--f-text-2);
  font: inherit;
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
}
.folio-action:hover { background: var(--f-hover); color: var(--f-text); }
.folio-action:disabled { opacity: .45; cursor: not-allowed; background: transparent; }
.folio-action-primary { color: var(--f-accent-text); font-weight: 600; }
.folio-action-danger { color: var(--f-danger-text); }
.folio-action-danger:hover { background: color-mix(in srgb, var(--f-danger) 9%, transparent); color: var(--f-danger-text); }
.folio-back { display: none; }

.folio-detailscroll { flex: 1; min-height: 0; overflow-y: auto; padding: 20px 28px calc(var(--dsh-composer-height, 0px) + 28px) 30px; }
.folio-detailinner { max-width: 680px; }
.folio-detailtitle { margin: 6px 0 8px; font-size: 21px; line-height: 1.35; font-weight: 600; letter-spacing: .005em; overflow-wrap: anywhere; }
.folio-detailmeta { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; color: var(--f-text-3); font-size: 11.5px; font-variant-numeric: tabular-nums; }
.folio-weight { height: 11px; margin-left: 2px; display: inline-flex; align-items: flex-end; gap: 2px; }
.folio-weight i { width: 2px; height: 6px; border-radius: 1px; background: var(--f-border-strong); }
.folio-weight i:nth-child(2) { height: 7px; }
.folio-weight i:nth-child(3) { height: 8px; }
.folio-weight i:nth-child(4) { height: 9px; }
.folio-weight i:nth-child(5) { height: 10px; }
.folio-weight i.is-on { background: var(--f-accent); }
.folio-bodytext { max-width: 66ch; margin-top: 18px; color: var(--f-text); font-size: 13.5px; line-height: 1.85; white-space: pre-wrap; overflow-wrap: anywhere; }
.folio-detailfoot {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  margin-top: 24px;
  padding-top: 10px;
  border-top: 1px solid color-mix(in srgb, var(--f-border) 60%, transparent);
  color: var(--f-text-3);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.folio-detailfoot code { font-family: var(--f-mono); font-size: 10px; }

.folio-confirmbar, .folio-askbar {
  flex: none;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
  margin: 8px 24px 0;
  padding: 9px 11px;
  border-radius: 6px;
  font-size: 12px;
}
.folio-confirmbar { border: 1px solid color-mix(in srgb, var(--f-warn) 40%, transparent); background: color-mix(in srgb, var(--f-warn) 7%, transparent); }
.folio-askbar { border: 1px solid color-mix(in srgb, var(--f-accent) 35%, transparent); background: color-mix(in srgb, var(--f-accent) 6%, transparent); }
.folio-confirmbar > span, .folio-askbar > span { flex: 1; min-width: 180px; }
.folio-confirmbar .folio-btn, .folio-askbar .folio-btn { height: 27px; font-size: 12px; }

.folio-detailempty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 24px calc(var(--dsh-composer-height, 0px) + 24px);
  color: var(--f-text-3);
  text-align: center;
}
.folio-glyph { margin-bottom: 10px; opacity: .3; }
.folio-detailempty h3 { margin: 0 0 6px; color: var(--f-text-2); font-size: 13.5px; font-weight: 600; }
.folio-detailempty p { max-width: 36ch; margin: 0; font-size: 12px; line-height: 1.65; }

.folio-editor { max-width: 680px; }
.folio-field { display: flex; flex-direction: column; gap: 5px; margin-bottom: 14px; }
.folio-fieldlabel { display: flex; justify-content: space-between; gap: 8px; color: var(--f-text-2); font-size: 11px; letter-spacing: .02em; }
.folio-countline { color: var(--f-text-3); font-size: 10.5px; font-variant-numeric: tabular-nums; }
.folio-field input, .folio-field textarea, .folio-field select {
  width: 100%;
  border: 1px solid var(--f-border);
  border-radius: 6px;
  background: transparent;
  color: var(--f-text);
  font: inherit;
  font-size: 13px;
  line-height: 1.6;
  padding: 7px 9px;
}
.folio-field input:focus, .folio-field textarea:focus, .folio-field select:focus {
  outline: none;
  border-color: var(--f-accent);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--f-accent) 15%, transparent);
}
.folio-field textarea { min-height: 220px; resize: vertical; }
.folio-fieldrow { display: flex; gap: 12px; flex-wrap: wrap; }
.folio-fieldrow .folio-field { flex: 1 1 150px; }
.folio-static { padding: 7px 0; color: var(--f-text-2); font-size: 12.5px; }
.folio-hint { margin: 0; color: var(--f-text-3); font-size: 11px; line-height: 1.55; }
.folio-detailhint { margin-top: 8px; }

.folio-toast {
  position: absolute;
  left: 50%;
  bottom: calc(var(--dsh-composer-height, 0px) + 14px);
  z-index: 30;
  max-width: calc(100% - 40px);
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 12px;
  transform: translateX(-50%);
  border: 1px solid var(--f-border-strong);
  border-radius: 8px;
  background: var(--f-bg-3);
  box-shadow: var(--f-shadow);
  color: var(--f-text);
  font-size: 12px;
}
.folio-toastaction { border: 0; background: transparent; color: var(--f-accent-text); font: inherit; font-weight: 600; padding: 0; cursor: pointer; }
.folio-toastaction:hover { text-decoration: underline; }

.folio mark, .folio .folio-hit {
  border-radius: 3px;
  padding: 0 1px;
  background: color-mix(in srgb, var(--f-warn) 35%, transparent);
  color: inherit;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}

@container (max-width: 760px) {
  .folio-head { padding: 14px 16px 8px; }
  .folio-title { font-size: 17px; }
  .folio-sub { display: none; }
  .folio-tabbar { gap: 10px; padding: 0 16px; }
  .folio-search { flex-basis: 150px; }
  .folio-kbd { display: none; }
  .folio-banner, .folio-report { margin-left: 14px; margin-right: 14px; }
  .folio-listpane { width: 100%; border-right: 0; }
  .folio-listhead { padding-left: 16px; padding-right: 12px; }
  .folio-listfoot { padding-left: 16px; padding-right: 12px; }
  .folio-spine { left: 9px; }
  .folio-row { width: calc(100% - 14px); margin-left: 14px; padding-left: 10px; padding-right: 12px; }
  .folio-row::before { left: -4px; }
  .folio-row.is-selected::before { left: -8px; }
  .folio-detailpane { display: none; }
  .folio.is-detail .folio-listpane { display: none; }
  .folio.is-detail .folio-detailpane { display: flex; }
  .folio-back { display: inline-flex; }
  .folio-detailhead { padding: 8px 14px; }
  .folio-detailscroll { padding: 16px 18px calc(var(--dsh-composer-height, 0px) + 20px); }
  .folio-confirmbar, .folio-askbar { margin-left: 14px; margin-right: 14px; }
  .folio-head { flex-wrap: wrap; gap: 8px; }
  .folio-headactions { flex: 0 1 auto; flex-wrap: wrap; }
  .folio-settingsinner { padding-inline: 16px; }
  .folio-settings .folio-btn, .folio-settingsentry, .folio-dreamcheck { min-height: 44px; }
  .folio-dreamgrid .folio-field input, .folio-dreamgrid .folio-field select,
  .folio-dreamscope.folio-field select { min-height: 44px; font-size: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .folio * { transition: none !important; animation: none !important; }
}
`;

    const KIND_ORDER = ['fact', 'decision', 'preference', 'constraint', 'pitfall', 'profile', 'rule'];
    const WRITABLE_KINDS = ['fact', 'decision', 'preference', 'constraint', 'pitfall','rule'];
    const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
    const DREAM_FIELDS = ['provider', 'model', 'zone', 'start', 'end'];

    function dreamHasEdits({ draft, info } = {}) {
      return !!(draft && info?.settings && (draft.enabled !== info.settings.enabled
        || DREAM_FIELDS.some((field) => draft[field] !== info.settings[field])));
    }

    function checkDreamInfo(data, scope, cwd) {
      if (data?.scope !== scope || typeof data.cwd !== 'string' || !data.cwd
        || typeof data.settings?.enabled !== 'boolean') throw new Error();
      if (cwd && cwd !== data.cwd) throw new Error('项目已切换，请刷新设置');
    }

    /* A request may finish in an inactive scope; it must only update its own entry. */
    function claimDreamRequest(requests, key, action) {
      const id = key + ':' + action;
      if (requests.has(id)) return null;
      const token = Symbol();
      requests.set(id, token);
      const current = () => requests.get(id) === token;
      return { current, finish: () => { if (current()) requests.delete(id); } };
    }

    /** Connection service captured in apply(); components read it lazily. */
    let rpcConnection = null;

    function messageOf(error, t) {
      if (error && typeof error.message === 'string' && error.message) return error.message;
      return t('error.unknown');
    }

    /**
     * The only transport: owner-only host RPC. The business object is carried in
     * `value`; nothing is written to the session transcript (unlike a command).
     */
    async function request(connection, sessionId, op, t) {
      if (!sessionId) throw new Error(t('error.noSession'));
      let result;
      try {
        const response = await fetch('/api/folio/dispatch',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId,op})});
        if(response.status===403||response.status===401)throw Error('Owner access required');
        result = await response.json();
      } catch (error) {
        throw new Error(t('error.transport', { message: (error && error.message) || String(error) }));
      }
      if (!result || result.ok !== true) {
        const reason = result && result.error ? (result.error.message || result.error.code) : '';
        throw new Error(reason || t('error.unknown'));
      }
      if (result.value === undefined || result.value === null) throw new Error(t('error.noValue'));
      return result.value;
    }

    function settingsErrorKey(error, fallback) {
      const message = String(error?.message || '');
      if (/Owner access required|仅供所有者|仅在未派生的主会话/.test(message)) return 'settings.owner';
      if (/项目已切换|设置版本已变化/.test(message)) return 'settings.stale';
      if (/模型路由/.test(message)) return 'dream.invalidRoute';
      if (/时区和非零时段/.test(message)) return 'dream.invalidTime';
      if (/Invalid time zone/i.test(message)) return 'dream.invalidZone';
      return fallback;
    }

    function semanticProblem(settings) {
      const value = settings.url.trim();
      if (!value) return settings.enabled ? 'semantic.required' : '';
      try {
        const url = new URL(value);
        if (/^https?:\/\//i.test(value) && ['http:', 'https:'].includes(url.protocol)
          && !url.username && !url.password && url.pathname === '/' && !/[?#]/.test(value)) return '';
      } catch { /* Show the inline validation message. */ }
      return 'semantic.invalid';
    }

    function pageArgs(state, offset) {
      const args = { offset };
      if (state.scope !== 'all') args.scope = state.scope;
      if (state.tab === 'profile') {
        args.action = 'profile';
        return args;
      }
      if (state.kind) args.kind = state.kind;
      if (state.tab === 'archived') args.state = 'archived';
      if (state.query) {
        args.action = 'search';
        args.q = state.query;
      } else {
        args.action = 'list';
      }
      return args;
    }

    function appendRows(previous, next) {
      const seen = new Set(previous.map((row) => row.id));
      const out = previous.slice();
      for (const row of next) {
        if (!row || !row.id || seen.has(row.id)) continue;
        seen.add(row.id);
        out.push(row);
      }
      return out;
    }

    function mergeRows(lists) {
      const seen = new Set();
      const out = [];
      for (const list of lists) {
        for (const row of list || []) {
          if (!row || !row.id || seen.has(row.id)) continue;
          seen.add(row.id);
          out.push(row);
        }
      }
      out.sort((a, b) => String(b.updated || '').localeCompare(String(a.updated || '')));
      return out;
    }

    function baseName(path) {
      if (!path) return '';
      const parts = String(path).split(/[\\/]+/u).filter(Boolean);
      return parts.length > 0 ? parts[parts.length - 1] : String(path);
    }

    function scopeLabel(scope, cwd, t) {
      if (scope === '*') return t('scope.global');
      if (scope === ':unassigned') return t('scope.unassigned');
      if (!scope) return '';
      if (cwd && scope === cwd) return t('scope.project');
      return t('scope.projectOther', { name: baseName(scope) || scope });
    }

    function scopeDetailLabel(scope, cwd, t) {
      if (scope === '*') return t('scope.global');
      if (scope === ':unassigned') return t('scope.unassigned');
      return t('scope.projectDetail', { name: baseName(scope) || baseName(cwd) || '—' });
    }

    function kindLabel(kind, t) {
      if (!kind) return '';
      return KIND_ORDER.indexOf(kind) >= 0 ? t('kind.' + kind) : String(kind);
    }

    function sourceLabel(source, t) {
      const raw = String(source || '');
      const head = raw.split(':')[0];
      const known = { operator: 'detail.sourceOperator', agent: 'detail.sourceAgent', quote: 'detail.sourceQuote' };
      return known[head] ? t(known[head]) : (raw || '—');
    }

    function pad2(value) {
      return value < 10 ? '0' + value : String(value);
    }

    function fmtTime(iso) {
      const date = new Date(iso);
      if (isNaN(date.getTime())) return '—';
      const now = new Date();
      const year = date.getFullYear() === now.getFullYear() ? '' : date.getFullYear() + '-';
      return year + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()) + ' ' + pad2(date.getHours()) + ':' + pad2(date.getMinutes());
    }

    function fmtFull(iso) {
      const date = new Date(iso);
      if (isNaN(date.getTime())) return '—';
      return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()) + ' ' + pad2(date.getHours()) + ':' + pad2(date.getMinutes());
    }

    function shortId(id) {
      const raw = String(id || '');
      return raw.length > 10 ? raw.slice(0, 8) : raw;
    }

    function toCount(value) {
      const n = Number(value);
      return Number.isFinite(n) ? n : 0;
    }

    /** Highlight long-enough query tokens; returns a string or an element array. */
    function highlight(text, query) {
      const source = String(text == null ? '' : text);
      const tokens = String(query || '').trim().split(/\s+/u).filter((token) => token.length >= 2);
      if (tokens.length === 0) return source;
      const escaped = tokens.map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      const pattern = new RegExp('(' + escaped.join('|') + ')', 'giu');
      const lowered = new Set(tokens.map((token) => token.toLowerCase()));
      const pieces = source.split(pattern);
      if (pieces.length === 1) return source;
      return pieces.map((piece, index) => (
        lowered.has(piece.toLowerCase())
          ? h('mark', { key: index, className: 'folio-hit' }, piece)
          : piece
      ));
    }

    function joinMeta(parts) {
      const out = [];
      let first = true;
      parts.forEach((part, index) => {
        if (part === null || part === undefined || part === '') return;
        if (!first) out.push(h('span', { key: 'sep' + index, className: 'folio-sep', 'aria-hidden': 'true' }, '·'));
        out.push(h('span', { key: 'part' + index }, part));
        first = false;
      });
      return out;
    }

    function IconSearch() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('circle', { cx: 7, cy: 7, r: 4.1, stroke: 'currentColor', strokeWidth: 1.4 }),
        h('path', { d: 'M10.1 10.1 13.3 13.3', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }));
    }

    function IconPlus() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M8 3.2v9.6M3.2 8h9.6', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }));
    }

    function IconRefresh() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M13 8a5 5 0 1 1-1.45-3.5', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
        h('path', { d: 'M13.1 2.5v3h-3', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }));
    }

    function IconSpark() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M8 1.8 9.2 5.6 13 6.8 9.2 8 8 11.8 6.8 8 3 6.8 6.8 5.6 8 1.8Z', fill: 'currentColor' }),
        h('path', { d: 'M12.6 11.2 13.1 12.6 14.5 13.1 13.1 13.6 12.6 15 12.1 13.6 10.7 13.1 12.1 12.6 12.6 11.2Z', fill: 'currentColor', opacity: .55 }));
    }

    function IconChevron(open) {
      return h('svg', {
        width: 12,
        height: 12,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': 'true',
        style: { transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s ease-out' },
      }, h('path', { d: 'M4 6.5 8 10l4-3.5', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }));
    }

    function IconEdit() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M11.2 2.9 13.1 4.8 6.2 11.7 3.4 12.4 4.1 9.6 11.2 2.9Z', stroke: 'currentColor', strokeWidth: 1.4, strokeLinejoin: 'round' }));
    }

    function IconArchive() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M2.6 4.4h10.8v2.2H2.6zM3.6 6.6h8.8v6.2H3.6z', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round' }),
        h('path', { d: 'M6.4 9.1h3.2', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' }));
    }

    function IconRestore() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M3.1 8a4.9 4.9 0 1 0 1.6-3.6', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
        h('path', { d: 'M3 3.1v2.8h2.8', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }));
    }

    function IconBack() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M9.6 3.4 5.4 8l4.2 4.6', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }));
    }

    function IconFolio(size) {
      return h('svg', { width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M17.35 9.7C14.1 8.2 10.75 7.6 7.2 8V27.1C10.75 26.7 14.1 27.3 17.35 28.8V9.7Z', fill: 'currentColor', fillOpacity: .88 }),
        h('path', { d: 'M18.65 9.7C21.9 8.2 25.25 7.6 28.8 8V27.1C25.25 26.7 21.9 27.3 18.65 28.8V9.7Z', fill: 'currentColor', fillOpacity: .45 }),
        h('path', { d: 'M22.15 6.7H24.75V14.4L23.45 13.35L22.15 14.4V6.7Z', fill: 'currentColor' }));
    }

    function IdentityDesk({op,t,soul}) {
      const [data,setData]=useState(null), [busy,setBusy]=useState(false), [error,setError]=useState('');
      const [source,setSource]=useState(''), [drafts,setDrafts]=useState({}), [original,setOriginal]=useState(null);
      const field=soul?'soul':source, body=drafts[field]||'',setBody=text=>setDrafts(old=>({...old,[field]:text}));
      const label=(k,args)=>t('desk.'+k,args);
      const n=soul?null:data?.sources.find(x=>x.id===source), max=soul?data?.soulMax:160;
      const length=Array.from(body).length;
      const request=async(action,params={})=>{
        if(busy)return;setBusy(true);setError('');
        try{
          const result=await op({action,...params});
          if(action==='identitySource')setOriginal({...result,key:params.key});
          else {setData(result);setOriginal(null);if(action==='nominate')setBody('');}
        }catch(e){setError(messageOf(e,t));}finally{setBusy(false);}
      };
      useEffect(()=>{void request('identity')},[]);
      const button=(k,click,disabled=false,primary=false)=>h('button',{type:'button',className:'folio-btn'+(primary?' folio-btn-primary':''),disabled:busy||disabled,onClick:click},label(k));
      const sourceButton=(id,rev,key)=>original?.key===key?button('collapse',()=>setOriginal(null)):button('evidence',()=>request('identitySource',{id,rev,key}));
      const evidence=key=>original?.key===key?h('div',{className:'folio-original'},h('b',null,original.title+' · v'+original.rev),h('p',null,original.body)):null;
      const list=(rows,pending)=>h('div',{className:'folio-settinggroup'},h('h4',null,label(pending?'queue':'active')+' · '+rows.length),
        !rows.length?h('p',null,label(pending?'noQueue':'noActive')):rows.map(r=>h('div',{className:'folio-desk',key:r.id},
          h('small',null,[r.kind==='soul'?'SOUL':t('kind.'+r.kind),label(r.author),!r.valid?label('expired'):null,r.source?'v'+r.revision:null].filter(Boolean).join(' · ')),
          h('div',{dir:'auto'},r.text),pending&&r.prior?h('small',null,label('replace')):null,evidence(r.id),
          pending?h('small',null,data.used+' → '+label('budget',{n:r.projected,limit:data.limit})):null,
          h('div',{className:'folio-dreamfoot'},r.source&&r.valid?sourceButton(r.source,r.revision,r.id):null,
            pending?button('approve',()=>request('identityApprove',{id:r.id}),!r.valid||r.projected>data.limit,true):button('revise',()=>{if(!soul)setSource(r.source);setDrafts(old=>({...old,[r.source||'soul']:r.text}));editor.current.open=true;editor.current.querySelector('textarea').focus()},!r.valid),
            button(pending?'reject':'revoke',()=>request(pending?'identityReject':'identityRevoke',{id:r.id}))))));
      const editor=useRef(null);
      const matches=r=>(r.kind==='soul')===soul;
      return h('section',{key:soul?'soul':'rules',className:'folio-settingsection','data-folio-identity':soul?'soul':'rules'},
        h('div',{className:'folio-dreamsechead'},h('h3',{className:'folio-dreamtitle'},label(soul?'soul':'identity')),button('refresh',()=>request('identity'))),
        h('p',null,label(soul?'soulHint':'rulesHint')),error?h('div',{role:'alert',className:'folio-dreamerror'},error):null,
        !data?null:h('div',{className:'folio-desk'},h('small',null,label('breakdown',{rules:data.rulesUsed,soul:data.soulUsed})),h('small',null,label('total')+' · '+label('budget',{n:data.used,limit:data.limit})),h('meter',{min:0,max:data.limit,value:data.used,'aria-label':label('total')}),
          list(data.pending.filter(matches),true),list(data.approved.filter(matches),false),
          h('details',{ref:editor,className:'folio-settinggroup'},h('summary',null,label(soul?'composeSoul':'compose')),
            h('div',{className:'folio-dreamgrid'},soul?null:h('label',{className:'folio-field'},label('pin'),
              h('select',{disabled:busy,value:source,onChange:e=>{setSource(e.target.value);setOriginal(null)}},
                h('option',{value:''},label('pick')),data.sources.map(x=>h('option',{key:x.id,value:x.id},x.title+' · v'+x.rev)))),
              n?h('div',null,sourceButton(n.id,n.rev,'compose'),evidence('compose')):null,
              h('label',{className:'folio-field'},label(soul?'voice':'short'),h('textarea',{value:body,disabled:busy,onChange:e=>setBody(e.target.value)})),
              h('div',{className:'folio-dreamsechead'},h('small',null,length+' / '+max),button('nominate',()=>request('nominate',{kind:soul?'soul':n.kind,id:n?.id,rev:n?.rev,body}),!body.trim()||length>max||(!soul&&!n),true))))));
    }

    function FolioView(props) {
      const t = typeof props.t === 'function' ? props.t : (key) => key;
      const tRef = useRef(t);
      tRef.current = t;
      const sessionId = props.sessionId;
      const selectCwd = useCallback((state) => {
        const summary = state && state.byId ? state.byId[sessionId] : null;
        return (summary && summary.cwd) || '';
      }, [sessionId]);
      const cwd = props.useSessions(selectCwd) || '';

      const [tab, setTab] = useState('memories');
      const [scope, setScope] = useState('project');
      const [kind, setKind] = useState('');
      const [q, setQ] = useState('');
      const [query, setQuery] = useState('');
      const [lanKey,setLanKey]=useState(''),[retrieval,setRetrieval]=useState('');
      const searchKey=JSON.stringify([sessionId,cwd,scope,kind,tab,query]);
      const [items, setItems] = useState([]);
      const [total, setTotal] = useState(0);
      const [loading, setLoading] = useState(true);
      const [error, setError] = useState(null);
      const [errorAction, setErrorAction] = useState(null);
      const [selectedId, setSelectedId] = useState(null);
      const [detail, setDetail] = useState(null);
      const [detailLoading, setDetailLoading] = useState(false);
      const [mode, setMode] = useState('empty');
      const [draft, setDraft] = useState(null);
      const [confirm, setConfirm] = useState(null);
      const [askDiscard, setAskDiscard] = useState(null);
      const [notice, setNotice] = useState(null);
      const [reviewCount, setReviewCount] = useState(0);
      const [saving, setSaving] = useState(false);
      const [busy, setBusy] = useState('');
      const [bodyLoading, setBodyLoading] = useState(false);
      const [settingsOpen, setSettingsOpen] = useState(false);
      const [desk,setDesk]=useState('dreaming');
      const [semanticSettings, setSemanticSettings] = useState(null);
      const [semanticDraft, setSemanticDraft] = useState(null);
      const [semanticError, setSemanticError] = useState('');
      const [semanticLoading, setSemanticLoading] = useState(false);
      const [semanticSaving, setSemanticSaving] = useState(false);
      const [semanticSaved, setSemanticSaved] = useState(false);
      const [dreamSelection, setDreamSelection] = useState('project');
      const [dreamEntries, setDreamEntries] = useState({});
      const dreamKey = JSON.stringify([sessionId, cwd, dreamSelection]);
      const globalDream = dreamSelection === 'global';
      const otherDreamKey = JSON.stringify([sessionId, cwd, globalDream ? 'project' : 'global']);
      const {
        info: dreamInfo, draft: dreamDraft, loading: dreamLoading, saving: dreamSaving,
        error: dreamError, retry: dreamErrorRetry, confirm: dreamConfirm, saved: dreamSaved,
        dreaming, dreamReport, tidyError, reflecting, reflected, reflectError, deskJob, deskError, originals, askRun,
      } = dreamEntries[dreamKey] || {};
      const updateDream = useCallback((key, patch) => {
        setDreamEntries((entries) => {
          const previous = entries[key] || {};
          const next = typeof patch === 'function' ? patch(previous) : patch;
          return { ...entries, [key]: { ...previous, ...next } };
        });
      }, []);
      const patchDream = (patch) => updateDream(dreamKey, patch);

      const seq = useRef(0);
      const detailSeq = useRef(0);
      const offsetRef = useRef(0);
      const reviewPages = useRef({ main: 0, unfiled: 0, mainTotal: 0, unfiledTotal: 0 });
      const searchRef = useRef(null);
      const detailScrollRef = useRef(null);
      const rootRef = useRef(null);
      const dreamRequests = useRef(new Map());
      const activeDreamKey = useRef(dreamKey);
      activeDreamKey.current = dreamKey;
      const semanticSeq = useRef(0);
      const settingsEntry = useRef(null);
      const settingsHeading = useRef(null);
      const dreamConsent = useRef(null);
      const dreamSave = useRef(null);
      const restoreFocus = useRef(false);
      const semanticScope = useRef(null);

      const searchable = tab === 'memories' || tab === 'archived';
      const effectiveQuery = searchable ? query : '';
      const showDetail = mode !== 'empty' || detailLoading;
      const detailId = detail ? detail.item.id : null;
      const canEdit = !!(detail && detail.item.state !== 'archived' && detail.item.body.length >= detail.bodyLength);
      const draftValid = !!(draft && draft.title.trim().length > 0 && draft.body.trim().length >= 5);
      const rootClass = 'folio' + (showDetail ? ' is-detail' : '');
      const semanticDirty = !!(semanticDraft && semanticSettings && (semanticDraft.enabled !== semanticSettings.enabled || semanticDraft.url.trim() !== semanticSettings.url));
      const dreamSettings = dreamInfo && dreamInfo.settings ? dreamInfo.settings : null;
      const dreamRoutes = dreamInfo && Array.isArray(dreamInfo.routes)
        ? dreamInfo.routes.filter((route) => route && route.provider && route.model)
        : [];
      const dreamProviders = [];
      for (const route of dreamRoutes) if (dreamProviders.indexOf(route.provider) < 0) dreamProviders.push(route.provider);
      const dreamModels = dreamDraft
        ? dreamRoutes
          .filter((route) => route.provider === dreamDraft.provider)
          .map((route) => route.model)
          .filter((model, index, list) => list.indexOf(model) === index)
        : [];
      const dreamTargetChanged = dreamDraft && dreamSettings && DREAM_FIELDS.some((key) => {
        const next = key === 'zone' ? dreamDraft.zone.trim() : dreamDraft[key];
        return next !== dreamSettings[key];
      });
      const dreamDirty = !!(dreamDraft && dreamSettings && (dreamDraft.enabled !== dreamSettings.enabled
        || (dreamDraft.enabled && dreamTargetChanged)));
      const dreamConsentKind = dreamDirty && dreamDraft.enabled ? (dreamSettings.enabled ? 'update' : 'enable') : '';

      /* `t` is read through the render closure; keeping it out of these deps
         prevents a new bound `t` from re-triggering the fetch effect. */
      const op = useCallback((payload) => request(rpcConnection, sessionId, payload, tRef.current), [sessionId]);

      const refreshReviewDot = useCallback(async () => {
        try {
          const mainArgs = { action: 'list', state: 'review' };
          if (scope !== 'all') mainArgs.scope = scope;
          const [main, unfiled] = await Promise.all([
            op(mainArgs),
            op({ action: 'list', scope: 'unassigned', state: 'review' }),
          ]);
          setReviewCount(toCount(main && main.total) + toCount(unfiled && unfiled.total));
        } catch (ignored) {
          /* The main load surfaces failures; the dot is best-effort. */
        }
      }, [op, scope]);

      const loadSemantic = useCallback(async () => {
        const token = ++semanticSeq.current;
        setSemanticLoading(true);
        setSemanticError('');
        setSemanticSaved(false);
        try {
          const data = await op({ action: 'semanticSettings' });
          if (token !== semanticSeq.current) return;
          if (typeof data?.enabled !== 'boolean' || typeof data.url !== 'string') throw new Error();
          setSemanticSettings(data);
          setSemanticDraft(data);
        } catch (caught) {
          if (token !== semanticSeq.current) return;
          setSemanticSettings(null);
          setSemanticDraft(null);
          setSemanticError(settingsErrorKey(caught, 'settings.loadError'));
        } finally {
          if (token === semanticSeq.current) setSemanticLoading(false);
        }
      }, [op]);

      const loadDream = useCallback(async (discard = false) => {
        const job = claimDreamRequest(dreamRequests.current, dreamKey, 'settings');
        if (!job) return;
        updateDream(dreamKey, { loading: true, saved: false, confirm: '', error: '', retry: '' });
        try {
          const data = await op({ action: 'dreamSettings', scope: dreamSelection });
          if (!job.current()) return;
          checkDreamInfo(data, dreamSelection, cwd);
          updateDream(dreamKey, (entry) => !discard && dreamHasEdits(entry) ? {} : { info: data, draft: draftFromDream(data.settings) });
        } catch (caught) {
          if (!job.current()) return;
          // Even an explicit reload only replaces the draft after a successful read.
          updateDream(dreamKey, { error: settingsErrorKey(caught, 'settings.loadError'), retry: 'load' });
        } finally {
          if (job.current()) updateDream(dreamKey, { loading: false });
          job.finish();
        }
      }, [op, dreamSelection, dreamKey, cwd, updateDream]);

      const load = useCallback(async (reset) => {
        const token = ++seq.current;
        setLoading(true);
        setError(null);
        setErrorAction(null);
        try {
          if (tab === 'review') {
            if (reset) reviewPages.current = { main: 0, unfiled: 0, mainTotal: 0, unfiledTotal: 0 };
            const pages = reviewPages.current;
            const jobs = [];
            const sources = [];
            if (reset || pages.main < pages.mainTotal) {
              const args = { action: 'list', state: 'review', offset: pages.main };
              if (scope !== 'all') args.scope = scope;
              if (kind) args.kind = kind;
              jobs.push(op(args));
              sources.push('main');
            }
            if (reset || pages.unfiled < pages.unfiledTotal) {
              const args = { action: 'list', scope: 'unassigned', state: 'review', offset: pages.unfiled };
              if (kind) args.kind = kind;
              jobs.push(op(args));
              sources.push('unfiled');
            }
            const results = await Promise.all(jobs);
            if (token !== seq.current) return;
            results.forEach((page, index) => {
              const source = sources[index];
              pages[source] += Array.isArray(page.items) ? page.items.length : 0;
              pages[source + 'Total'] = toCount(page.total);
            });
            const lists = results.map((page) => (Array.isArray(page.items) ? page.items.filter((row) => row && row.state !== 'hidden') : []));
            setItems((previous) => (reset ? mergeRows(lists) : mergeRows([previous].concat(lists))));
            setTotal(pages.mainTotal + pages.unfiledTotal);
          } else {
            const offset = reset ? 0 : offsetRef.current;
            const args=pageArgs({tab,scope,kind,query:effectiveQuery},offset);
            if(tab==='memories'&&args.q&&lanKey===searchKey)args.semantic=true;
            const data=await op(args); if(token===seq.current)setRetrieval(args.semantic?(data.mode||'local'):'');
            if (token !== seq.current) return;
            const rows = Array.isArray(data.items) ? data.items.filter((row) => row && row.state !== 'hidden') : [];
            setItems((previous) => (reset ? rows : appendRows(previous, rows)));
            setTotal(toCount(data.total));
            offsetRef.current = offset + rows.length;
          }
        } catch (caught) {
          if (token === seq.current) {
            fail(caught, { label: tRef.current('actions.retry'), run: () => { void load(true); } });
          }
        } finally {
          if (token === seq.current) setLoading(false);
        }
      }, [tab, scope, kind, effectiveQuery, op, lanKey, searchKey]);

      useEffect(() => {
        const timer = window.setTimeout(() => setQuery(q.trim()), 300);
        return () => window.clearTimeout(timer);
      }, [q]);

      /* Drop record selections and edit forms on Session change. Reflection
         forms stay isolated under their Session, cwd, and scope key. */
      useEffect(() => {
        seq.current += 1;
        detailSeq.current += 1;
        setItems([]);
        setTotal(0);
        setSelectedId(null);
        setDetail(null);
        setDetailLoading(false);
        setMode('empty');
        setDraft(null);
        setConfirm(null);
        setAskDiscard(null);
        setError(null);
        setErrorAction(null);
        setNotice(null);
        semanticSeq.current += 1;
        setSemanticSettings(null);
        setSemanticDraft(null);
        setSemanticError('');
        setSemanticLoading(false);
        setSemanticSaving(false);
        setSemanticSaved(false);
        setBodyLoading(false);
        setSaving(false);
        setBusy('');
      }, [sessionId]);

      useEffect(() => {
        void load(true);
      }, [load]);

      useEffect(() => {
        void refreshReviewDot();
      }, [refreshReviewDot]);

      useEffect(() => {
        if (!settingsOpen) return;
        if (semanticScope.current !== sessionId || (!semanticDirty && !semanticSaving)) void loadSemantic();
        semanticScope.current = sessionId;
      }, [settingsOpen, loadSemantic]);

      useEffect(() => {
        if (!settingsOpen) return;
        // Refresh on entry or scope change, not while this scope has a draft.
        if (!dreamHasEdits(dreamEntries[dreamKey])) void loadDream();
        else updateDream(dreamKey, { confirm: '' });
      }, [settingsOpen, dreamKey, loadDream, updateDream]);

      useEffect(() => {
        if (settingsOpen) settingsHeading.current?.focus();
        else if (restoreFocus.current) {
          restoreFocus.current = false;
          settingsEntry.current?.focus();
        }
      }, [settingsOpen]);

      useEffect(() => {
        if (settingsOpen && dreamConfirm) dreamConsent.current?.focus();
      }, [settingsOpen, dreamKey, dreamConfirm]);

      useEffect(() => {
        if (!notice) return undefined;
        const timer = window.setTimeout(() => setNotice(null), notice.action ? 9000 : 5000);
        return () => window.clearTimeout(timer);
      }, [notice]);

      useEffect(() => {
        if (typeof window === 'undefined' || !window.document) return undefined;
        const onKey = (event) => {
          const target = event.target;
          const host = rootRef.current;
          if (!host || !target || typeof host.contains !== 'function' || !host.contains(target)) return;
          const editing = !!(target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
          if (event.key === '/' && !editing && searchRef.current) {
            event.preventDefault();
            if (searchRef.current) searchRef.current.focus();
          }
        };
        window.document.addEventListener('keydown', onKey);
        return () => window.document.removeEventListener('keydown', onKey);
      }, []);

      useEffect(() => {
        const element = detailScrollRef.current;
        if (element) element.scrollTop = 0;
      }, [detailId, mode]);

      useEffect(() => () => {
        seq.current += 1;
        detailSeq.current += 1;
        dreamRequests.current.clear();
        semanticSeq.current += 1;
      }, []);

      function fail(caught, action) {
        setError(messageOf(caught, tRef.current));
        setErrorAction(action || null);
      }

      function notify(text, action) {
        setNotice(action ? { text, action } : { text });
      }

      function draftDirty() {
        if (mode === 'new') return !!(draft && (draft.title.trim() || draft.body.trim()));
        if (mode !== 'edit' || !draft || !detail) return false;
        return draft.title !== detail.item.title || draft.body !== detail.item.body || draft.kind !== detail.item.kind;
      }

      function startNew() {
        const preferred = kind && WRITABLE_KINDS.indexOf(kind) >= 0
          ? kind
          : (tab === 'profile' ? 'preference' : 'fact');
        setDraft({
          id: null,
          rev: null,
          title: '',
          body: '',
          kind: preferred,
          scope: scope === 'global' ? 'global' : 'project',
        });
        setMode('new');
        setSelectedId(null);
        setDetail(null);
        setConfirm(null);
        setAskDiscard(null);
      }

      function beginNew() {
        if (draftDirty()) {
          setAskDiscard({ target: 'new' });
          return;
        }
        startNew();
      }

      function loadDetail(item) {
        const token = ++detailSeq.current;
        setSelectedId(item.id);
        setMode('read');
        setDetail(null);
        setDetailLoading(true);
        setConfirm(null);
        setAskDiscard(null);
        setDraft(null);
        setError(null);
        setErrorAction(null);
        const args = { action: 'get', id: item.id };
        if (item.scope === ':unassigned') args.scope = 'unassigned';
        op(args).then((data) => {
          if (token !== detailSeq.current) return;
          const got = data && data.item ? data.item : null;
          if (!got) throw new Error(t('error.noValue'));
          setDetail({ item: got, assessment:data.assessment, bodyLength: typeof data.bodyLength === 'number' ? data.bodyLength : got.body.length });
          setDetailLoading(false);
        }).catch((caught) => {
          if (token !== detailSeq.current) return;
          setDetailLoading(false);
          setMode('empty');
          setSelectedId(null);
          fail(caught);
        });
      }

      function selectRow(item) {
        if (draftDirty()) {
          setAskDiscard({ target: 'select', item });
          return;
        }
        loadDetail(item);
      }

      function goBack() {
        if (draftDirty()) {
          setAskDiscard({ target: 'back' });
          return;
        }
        setMode('empty');
        setSelectedId(null);
        setDetail(null);
        setDraft(null);
        setConfirm(null);
      }

      function beginEdit() {
        if (!detail || !canEdit) return;
        setDraft({
          id: detail.item.id,
          rev: detail.item.rev,
          title: detail.item.title,
          body: detail.item.body,
          kind: detail.item.kind,
          scope: detail.item.scope,
        });
        setMode('edit');
        setConfirm(null);
        setAskDiscard(null);
      }

      function cancelEdit() {
        if (draftDirty()) {
          setAskDiscard({ target: 'cancel' });
          return;
        }
        setDraft(null);
        setMode(detail ? 'read' : 'empty');
      }

      function resolveAsk(proceed) {
        const ask = askDiscard;
        setAskDiscard(null);
        if (!proceed || !ask) return;
        if (ask.target === 'select' && ask.item) {
          setDraft(null);
          setMode('read');
          loadDetail(ask.item);
        } else if (ask.target === 'back') {
          setDraft(null);
          setDetail(null);
          setSelectedId(null);
          setMode('empty');
        } else if (ask.target === 'new') {
          startNew();
        } else {
          setDraft(null);
          setMode(detail ? 'read' : 'empty');
        }
      }

      function outcomeText(outcome) {
        const keys = {
          existing: 'outcome.existing',
          active: 'outcome.active',
          review: 'outcome.review',
          suppressed: 'outcome.suppressed',
        };
        return t(keys[outcome] || 'toast.saved');
      }

      async function submitNew() {
        if (!draft || saving) return;
        const title = draft.title.trim();
        const body = draft.body.trim();
        if (!title || body.length < 5) {
          fail(new Error(t('editor.invalid')));
          return;
        }
        setSaving(true);
        setError(null);
        setErrorAction(null);
        try {
          const data = await op({ action: 'save', kind: draft.kind, title, body, scope: draft.scope });
          setDraft(null);
          if (data && data.item) {
            setDetail({ item: data.item, bodyLength: data.item.body.length });
            setSelectedId(data.item.id);
            setMode('read');
          } else {
            setSelectedId(null);
            setDetail(null);
            setMode('empty');
          }
          notify(outcomeText(data && data.outcome));
          if (data && data.outcome === 'review' && tab !== 'review') setTab('review');
          void load(true);
          void refreshReviewDot();
        } catch (caught) {
          fail(caught);
        } finally {
          setSaving(false);
        }
      }

      async function submitEdit() {
        if (!draft || saving) return;
        const title = draft.title.trim();
        const body = draft.body.trim();
        if (!title || body.length < 5) {
          fail(new Error(t('editor.invalid')));
          return;
        }
        setSaving(true);
        setError(null);
        setErrorAction(null);
        try {
          const data = await op({ action: 'update', id: draft.id, rev: draft.rev, title, body, kind: draft.kind });
          const item = data && data.item ? data.item : null;
          if (!item) throw new Error(t('error.noValue'));
          setDetail({ item, bodyLength: item.body.length });
          setDraft(null);
          setMode('read');
          notify(t('toast.updated'));
          void load(true);
        } catch (caught) {
          fail(caught, detail ? { label: t('actions.reloadDiscard'), run: () => {
            const target = detail.item;
            setDraft(null);
            loadDetail(target);
          } } : null);
        } finally {
          setSaving(false);
        }
      }

      async function archiveItem() {
        if (!detail || busy) return;
        const target = detail.item;
        setBusy('archive');
        setError(null);
        setErrorAction(null);
        try {
          const data = await op({ action: 'archive', id: target.id, rev: target.rev });
          const archived = data && data.item ? data.item : target;
          setDetail(null);
          setSelectedId(null);
          setMode('empty');
          setConfirm(null);
          notify(t('toast.archived'), {
            label: t('actions.undo'),
            run: async () => {
              try {
                await op({ action: 'restore', id: archived.id, rev: archived.rev });
                notify(t('toast.restored'));
                void load(true);
                void refreshReviewDot();
              } catch (caught) {
                fail(caught);
              }
            },
          });
          void load(true);
          void refreshReviewDot();
        } catch (caught) {
          fail(caught);
        } finally {
          setBusy('');
        }
      }

      async function doRestore() {
        if (!detail || busy) return;
        const target = detail.item;
        setBusy('restore');
        setError(null);
        setErrorAction(null);
        try {
          await op({ action: 'restore', id: target.id, rev: target.rev });
          /* The entry left this queue: archived becomes active, review is
             adopted. Returning to the list keeps the pane and the list in
             agreement instead of showing a row the list no longer holds. */
          setDetail(null);
          setSelectedId(null);
          setMode('empty');
          setConfirm(null);
          notify(t('toast.restored'));
          void load(true);
          void refreshReviewDot();
        } catch (caught) {
          fail(caught);
        } finally {
          setBusy('');
        }
      }

      async function doAssign(targetScope) {
        if (!detail || busy) return;
        const target = detail.item;
        setBusy('assign');
        setError(null);
        setErrorAction(null);
        try {
          await op({ action: 'assign', id: target.id, rev: target.rev, scope: targetScope });
          /* Filed out of the unfiled queue; the row is gone from this list. */
          setDetail(null);
          setSelectedId(null);
          setMode('empty');
          setConfirm(null);
          notify(t('toast.assigned'));
          void load(true);
          void refreshReviewDot();
        } catch (caught) {
          fail(caught);
        } finally {
          setBusy('');
        }
      }

      async function deskAction(action,params={},sourceKey=null) {
        if(sourceKey&&originals?.key===sourceKey){patchDream({originals:null});return;}
        const job = claimDreamRequest(dreamRequests.current, dreamKey, 'settings');
        if (!job) return;
        patchDream({ deskJob:action,askRun:false,deskError:'',originals:null });
        try {
          const data=await op({action,scope:dreamSelection,expectedCwd:dreamInfo.cwd,...params});
          if (!job.current()) return;
          if(sourceKey){patchDream({originals:{key:sourceKey,rows:data}});return;}
          checkDreamInfo(data,dreamSelection,cwd);
          patchDream(previous=>({info:data,draft:dreamHasEdits(previous)?previous.draft:draftFromDream(data.settings),...(data.report?{dreamReport:data.report}:{})}));
          if (activeDreamKey.current === dreamKey&&['dreamTidy','dreamUndo'].includes(action)) {
            void load(true);
            void refreshReviewDot();
          }
        } catch (caught) {
          if (job.current()) patchDream({deskError:messageOf(caught,t)});
        } finally {
          if (job.current()) patchDream({deskJob:''});
          job.finish();
        }
      }

      async function saveSemantic() {
        if (!semanticDirty || semanticLoading || semanticSaving) return;
        const settings=!semanticDraft.enabled&&semanticSettings.enabled?{enabled:false,url:semanticSettings.url}:semanticDraft;
        const problem = semanticProblem(settings);
        if (problem) { setSemanticError(problem); return; }
        const token = ++semanticSeq.current;
        setSemanticSaving(true);
        setSemanticError('');
        setSemanticSaved(false);
        try {
          const data = await op({ action: 'setSemanticSettings', settings: { enabled: settings.enabled, url: settings.url.trim() } });
          if (token !== semanticSeq.current) return;
          if (typeof data?.enabled !== 'boolean' || typeof data.url !== 'string') throw new Error();
          setSemanticSettings(data);
          setSemanticDraft(data);
          setSemanticSaved(true);
          // A new endpoint must never receive an old manual search without a new click.
          setLanKey('');
          setRetrieval('');
        } catch (caught) {
          if (token === semanticSeq.current) setSemanticError(settingsErrorKey(caught, 'settings.saveError'));
        } finally {
          if (token === semanticSeq.current) setSemanticSaving(false);
        }
      }

      function draftFromDream(settings) {
        return {
          enabled: !!(settings && settings.enabled),
          provider: (settings && settings.provider) || '',
          model: (settings && settings.model) || '',
          zone: (settings && settings.zone) || '',
          start: (settings && settings.start) || '',
          end: (settings && settings.end) || '',
          rev: settings && typeof settings.rev === 'number' ? settings.rev : 0,
        };
      }

      function cleanDreamDraft(source) {
        return {
          enabled: !!source.enabled,
          provider: String(source.provider || '').trim(),
          model: String(source.model || '').trim(),
          zone: String(source.zone || '').trim(),
          start: String(source.start || ''),
          end: String(source.end || ''),
          rev: source.rev,
        };
      }

      function dreamProblem(source) {
        if (!source) return 'dream.invalidRoute';
        if (!source.enabled) return '';
        if (!dreamRoutes.some((route) => route.provider === source.provider && route.model === source.model)) return 'dream.invalidRoute';
        try { new Intl.DateTimeFormat('en', { timeZone: source.zone.trim() }); }
        catch { return 'dream.invalidZone'; }
        if (!TIME_RE.test(source.start) || !TIME_RE.test(source.end) || source.start === source.end) return 'dream.invalidTime';
        return '';
      }

      function changeDreamScope(next) {
        if (next === dreamSelection || !['project', 'global'].includes(next)) return;
        patchDream({ confirm: '' });
        setDreamSelection(next);
      }

      function dreamSetField(key, value) {
        patchDream(({ draft: previous }) => {
          if (!previous) return {};
          const draft = { ...previous, [key]: value };
          if (key === 'provider') {
            const models = dreamRoutes
              .filter((route) => route.provider === value)
              .map((route) => route.model);
            draft.model = models.includes(previous.model) ? previous.model : (models[0] || '');
          }
          return { draft, confirm: '', askRun:false, saved: false, error: '', retry: '' };
        });
      }

      async function persistDream(settings) {
        if (!dreamInfo?.cwd) {
          patchDream({ error: 'dream.noCwd', retry: 'load' });
          return;
        }
        const job = claimDreamRequest(dreamRequests.current, dreamKey, 'settings');
        if (!job) return;
        patchDream({ saving: true, error: '', retry: '' });
        try {
          /* cwd is still the current project even for the global policy. */
          const data = await op({ action: 'setDreamSettings', scope: dreamSelection, expectedCwd: dreamInfo.cwd, settings });
          if (!job.current()) return;
          checkDreamInfo(data, dreamSelection, dreamInfo.cwd);
          const draft = draftFromDream(data.settings);
          // Disabling does not submit or erase edits to the now-hidden schedule.
          if (!settings.enabled) {
            for (const key of DREAM_FIELDS) {
              if (dreamDraft[key] !== dreamSettings[key]) draft[key] = dreamDraft[key];
            }
          }
          patchDream({ info: data, draft, confirm: '', saved: true });
        } catch (caught) {
          if (!job.current()) return;
          const key = settingsErrorKey(caught, 'settings.saveError');
          patchDream({ confirm: '', error: key, retry: key === 'settings.stale' ? 'reload' : '' });
        } finally {
          if (job.current()) patchDream({ saving: false });
          job.finish();
        }
      }

      function submitDream() {
        if (!dreamDirty || dreamSaving || dreamLoading) return;
        const problem = dreamProblem(dreamDraft);
        if (problem) {
          patchDream({ error: problem, retry: '' });
          return;
        }
        patchDream({ error: '', retry: '', confirm: dreamConsentKind });
        if (dreamConsentKind) return;
        const source = dreamDraft.enabled ? dreamDraft : { ...dreamSettings, enabled: false };
        void persistDream(cleanDreamDraft(source));
      }

      async function startReflection() {
        if (dreamLoading || !dreamInfo?.cwd) return;
        const job = claimDreamRequest(dreamRequests.current, dreamKey, 'reflect');
        if (!job) return;
        patchDream({ reflecting: true, reflected: false, reflectError: '' });
        try {
          const data = await op({ action: 'startReflection', scope: dreamSelection, expectedCwd: dreamInfo.cwd });
          if (!job.current()) return;
          if (data?.queued !== true) throw new Error();
          patchDream({ reflected: true });
        } catch (caught) {
          if (job.current()) patchDream({ reflectError: settingsErrorKey(caught, 'dream.reflectError') });
        } finally {
          if (job.current()) patchDream({ reflecting: false });
          job.finish();
        }
      }

      function loadMoreBody() {
        if (!detail || bodyLoading) return;
        const targetId = detail.item.id;
        const targetSeq = detailSeq.current;
        setBodyLoading(true);
        const args = { action: 'get', id: targetId, offset: detail.item.body.length };
        if (detail.item.scope === ':unassigned') args.scope = 'unassigned';
        op(args).then((data) => {
          const chunk = data && data.item ? String(data.item.body || '') : '';
          if (targetSeq === detailSeq.current) {
            setDetail((previous) => {
              if (!previous || previous.item.id !== targetId) return previous;
              const body = previous.item.body + chunk;
              const bodyLength = chunk
                ? (typeof data.bodyLength === 'number' ? data.bodyLength : body.length)
                : body.length;
              return { item: { ...previous.item, body }, bodyLength };
            });
          }
          setBodyLoading(false);
        }).catch((caught) => {
          setBodyLoading(false);
          fail(caught);
        });
      }

      function onLoadMore() {
        if (loading || items.length >= total) return;
        void load(false);
      }

      function detailKicker(item) {
        if (!item) return '';
        const parts = [kindLabel(item.kind, t)];
        if (item.state === 'review') parts.push(t('state.review'));
        if (item.state === 'archived') parts.push(t('state.archived'));
        return parts.filter(Boolean).join(' · ');
      }

      function weightMeter(priority) {
        const value = Math.max(0, Math.min(5, toCount(priority)));
        return h('span', {
          className: 'folio-weight',
          role: 'img',
          title: t('detail.priority', { priority: value }),
          'aria-label': t('detail.priority', { priority: value }),
        }, [0, 1, 2, 3, 4].map((index) => h('i', { key: index, className: index < value ? 'is-on' : '' })));
      }

      function renderSearch() {
        return h('div', { className: 'folio-search' },
          h('span', { 'aria-hidden': 'true' }, IconSearch()),
          h('input', {
            ref: searchRef,
            type: 'text',
            value: q,
            placeholder: t('search.placeholder'),
            'aria-label': t('aria.search'),
            autoComplete: 'off',
            spellCheck: false,
            onChange: (event) => {setLanKey('');setRetrieval('');setQ(event.target.value)},
            onKeyDown: (event) => {
              if (event.key === 'Escape') {
                setQ('');
                if (event.currentTarget) event.currentTarget.blur();
              }
            },
          }),
          (q.trim() && query===q.trim() && tab==='memories') ? h('button',{type:'button',className:'folio-btn',title:t('search.explain'),onClick:()=>{if(lanKey===searchKey)void load(true);else setLanKey(searchKey)}},t(lanKey===searchKey && retrieval?'search.'+retrieval:'search.lan')) : null,
          q
            ? h('button', { className: 'folio-clear', type: 'button', onClick: () => setQ(''), 'aria-label': t('actions.clearSearch') }, '×')
            : h('span', { className: 'folio-kbd', 'aria-hidden': 'true' }, '/'));
      }

      function renderHead() {
        return h('div', { className: 'folio-head' },
          h('div', { className: 'folio-titles' },
            h('div', { className: 'folio-titleline' },
              h('h2', { className: 'folio-title' }, t('panel.title')),
              h('span', { className: 'folio-wordmark', 'aria-hidden': 'true' }, t('panel.wordmark'))),
            h('p', { className: 'folio-sub' }, t('panel.subtitle'))),
          h('div', { className: 'folio-headactions' },
            h('button', {
              className: 'folio-btn folio-iconbtn',
              type: 'button',
              title: t('actions.refresh'),
              'aria-label': t('actions.refresh'),
              disabled: loading,
              onClick: () => { void load(true); void refreshReviewDot(); },
            }, IconRefresh()),
            h('button', {
              className: 'folio-btn folio-settingsentry',
              type: 'button',
              ref: settingsEntry,
              'data-folio-settings-entry': '',
              onClick: () => { restoreFocus.current = true; setSettingsOpen(true); },
            }, t('settings.title')),
            h('button', {
              className: 'folio-btn folio-btn-primary',
              type: 'button',
              onClick: beginNew,
            }, IconPlus(), h('span', null, t('actions.new')))));
      }

      function settingStatus(saved, loading, loadingKey, scopeLabel) {
        const key = loading ? loadingKey : !saved ? 'settings.unknown' : saved.enabled ? 'settings.on' : 'settings.off';
        const status = t(key);
        return h('span', { className: 'folio-settingstate' + (!loading && saved?.enabled ? ' is-on' : ''), role: 'status' },
          scopeLabel ? t('dream.scopeStatus', { scope: scopeLabel, status }) : status);
      }

      function settingError(key, retryLabel, retry) {
        if (!key) return null;
        return h('div', { className: 'folio-dreamfoot folio-dreamerror' },
          h('span', { role: 'alert' }, t(key)),
          retry ? h('button', { type: 'button', className: 'folio-btn', onClick: retry }, t(retryLabel)) : null);
      }

      function settingHeading(titleKey, id, saved, loading, loadingKey) {
        return h('div', { className: 'folio-dreamsechead' },
          h('h3', { className: 'folio-dreamtitle', id }, t(titleKey)), settingStatus(saved, loading, loadingKey));
      }

      function renderSemanticSettings() {
        const busy = semanticLoading || semanticSaving;
        const change = (key, value) => {
          setSemanticDraft((previous) => ({ ...previous, [key]: value }));
          setSemanticError('');
          setSemanticSaved(false);
        };
        return h('section', { className: 'folio-settingsection', 'aria-labelledby': 'folio-semantic-title', 'data-folio-semantic-settings': '' },
          settingHeading('semantic.title', 'folio-semantic-title', semanticSettings, semanticLoading, 'semantic.loading'),
          h('p', null, t('semantic.scope')),
          h('p', { id: 'folio-semantic-privacy' }, t('semantic.privacy')),
          !semanticDraft ? settingError(semanticError, 'actions.retry', () => { void loadSemantic(); }) :
            h('form', { className: 'folio-dreamgrid', noValidate: true, onSubmit: (event) => { event.preventDefault(); void saveSemantic(); } },
              h('label', { className: 'folio-dreamcheck' },
                h('input', { type: 'checkbox', name: 'enabled', checked: semanticDraft.enabled, disabled: busy, 'aria-describedby': 'folio-semantic-privacy', onChange: (event) => change('enabled', event.target.checked) }),
                t('semantic.enabled')),
              h('label', { className: 'folio-field' },
                h('span', { className: 'folio-fieldlabel' }, t('semantic.url')),
                h('input', { type: 'url', name: 'url', value: semanticDraft.url, placeholder: 'https://example.com', maxLength: 2048, autoComplete: 'off', spellCheck: false, disabled: busy,
                  'aria-invalid': semanticError === 'semantic.required' || semanticError === 'semantic.invalid' ? true : undefined,
                  onChange: (event) => change('url', event.target.value) })),
              settingError(semanticError),
              !semanticDraft.enabled&&semanticSettings.enabled&&semanticDraft.url!==semanticSettings.url?h('small',null,t('desk.keepUrl')):null,
              h('div', { className: 'folio-dreamfoot' },
                h('button', { className: 'folio-btn folio-btn-primary', type: 'submit', disabled: busy || !semanticDirty, 'data-folio-semantic-save': '' }, t(semanticSaving ? 'actions.saving' : 'semantic.save')),
                h('span', { role: 'status', className: semanticDirty && !semanticSaved ? 'folio-dreamdirty' : undefined }, semanticSaved ? t('semantic.saved') : semanticDirty ? t('dream.unsaved') : ''))));
      }

      function renderDreamSettings() {
        const draft = dreamDraft;
        const busy = dreamSaving || dreamLoading || !!deskJob;
        const target = draft ? t('dream.target', { provider: draft.provider || '—', model: draft.model || '—', zone: draft.zone.trim() || '—', start: draft.start || '—', end: draft.end || '—' }) : '';
        const savedTarget = dreamSettings?.enabled ? t('dream.target', dreamSettings) : '';
        const field = (key, control) => h('label', { className: 'folio-field' }, h('span', { className: 'folio-fieldlabel' }, t('dream.' + key)), control);
        const select = (key, options, disabled) => field(key, h('select', {
          name: key, value: draft[key], disabled: busy || disabled, onChange: (event) => dreamSetField(key, event.target.value),
        }, h('option', { value: '' }, '—'), (draft[key] && !options.includes(draft[key]) ? options.concat(draft[key]) : options).map((value) => h('option', { key: value, value }, value))));
        const input = (key, type, props) => field(key, h('input', {
          name: key, type, value: draft[key], disabled: busy, onChange: (event) => dreamSetField(key, event.target.value), ...props,
        }));
        const hasEdits = dreamHasEdits(dreamEntries[dreamKey]);
        const retry = dreamErrorRetry && !busy ? () => { void loadDream(hasEdits); } : null;
        const dirtyLabel = !hasEdits ? '' : t(draft.enabled || dreamDirty ? 'dream.unsaved' : 'dream.hiddenEdits');
        const otherHasEdits = dreamHasEdits(dreamEntries[otherDreamKey]);
        const known = !!(draft && dreamInfo?.cwd);
        const last = dreamInfo?.last;
        const runStatus = last?.status==='interrupted'?t('desk.interrupted'):last && ['ok', 'started', 'failed', 'cancelled'].includes(last.status) ? t('dream.run.' + last.status) : t('settings.unknown');
        const label=(k,v)=>t('desk.'+k,v), status=dreamInfo?.status,local=dreamInfo?.local;
        const act=(title,onClick,disabled=false,primary=false)=>h('button',{type:'button',className:'folio-btn'+(primary?' folio-btn-primary':''),disabled:busy||disabled,onClick},title);
        const proof=key=>originals?.key===key?h('div',{className:'folio-original'},originals.rows.map(r=>h('div',{key:r.id},h('b',null,r.title+' · v'+r.rev),h('p',{dir:'auto'},r.body)))):null;
        const proposals=rows=>h('ul',{className:'folio-suggest'},rows.map(p=>h('li',{key:p.token,className:'folio-desk'},
          h('b',{dir:'auto'},p.title),h('p',{dir:'auto'},p.reason),
          h('small',null,(p.resolution?label(p.resolution)+' · ':'')+t('dream.evidence',{refs:p.refs.map(r=>r.id.slice(0,8)+' · v'+r.rev).join(', ')})),proof(p.token),
          h('div',{className:'folio-dreamfoot'},act(label(originals?.key===p.token?'collapse':'evidence'),()=>deskAction('dreamReview',{token:p.token,decision:'read'},p.token)),
            (p.resolution?['reopen']:['done','ignored']).map(decision=>h(React.Fragment,{key:decision},act(label(decision),()=>deskAction('dreamReview',{token:p.token,decision}))))))));
        const localList=(k,rows,total)=>!rows?.length?null:h('details',null,h('summary',null,label(k)+' · '+(total||rows.length)),
          rows.flat().map((r,i)=>{const key=k+i+r.id;return h('div',{key},h('div',{className:'folio-dreamsechead'},h('span',null,r.title+' · v'+r.rev),
            act(k==='archived'?label('undo'):label(originals?.key===key?'collapse':'evidence'),()=>deskAction(k==='archived'?'dreamUndo':'dreamSource',{id:r.id,rev:r.rev},k==='archived'?null:key))),proof(key))}));
        return h('section', { className: 'folio-settingsection', 'aria-labelledby': 'folio-dream-title', 'data-folio-dream-settings': '' },
          h('div', { className: 'folio-dreamsechead' },
            h('h3', { className: 'folio-dreamtitle', id: 'folio-dream-title' }, 'Dreaming'),
            settingStatus(dreamSettings, dreamLoading, 'dream.loading', t('scope.' + dreamSelection))),
          h('div', { className: 'folio-dreamfoot' },
            h('label', { className: 'folio-field folio-dreamscope' }, t('dream.scope'),
              h('select', { name: 'reflectionScope', value: dreamSelection, onChange: (event) => changeDreamScope(event.target.value) },
                h('option', { value: 'project' }, t('scope.project')),
                h('option', { value: 'global' }, t('scope.global')))),
            h('span', { role: 'status', className: 'folio-dreamdirty' }, otherHasEdits ? t('dream.draftKept') : '')),
          !globalDream&&(dreamInfo?.cwd || cwd) ? h('small', null, t('dream.cwd', { cwd: dreamInfo?.cwd || cwd })) : null,
          deskError?h('div',{role:'alert',className:'folio-dreamerror'},deskError):null,
          known&&status?h('div',{className:'folio-desk folio-overview','aria-live':'polite'},
            h('div',{className:'folio-dreamsechead'},h('strong',null,label('pending',{n:status.pending})),act(label('refresh'),()=>deskAction('dreamSettings'))),
            h('p',null,label(deskJob==='dreamNow'?'running':status.reason)),
            status.next?h('small',null,label('next',{date:status.next,...dreamSettings})):null,
            last?h('small',null,(status.detail?label(status.detail.triggerType)+' · ':'')+t('dream.lastLine',{status:runStatus,date:last.date,proposed:last.proposed})):null,
            status.detail?.reason?h('div',{className:'folio-dreamdirty'},label(status.detail.reason)):null,
            status.canRun&&!askRun?h('div',null,act(label('now'),()=>patchDream({askRun:true}),hasEdits)):null,
            askRun&&status.canRun?h('div',{className:'folio-dreamconfirm'},label('charge',{n:status.batch,route:dreamSettings.provider+'/'+dreamSettings.model,day:status.day}),h('div',{className:'folio-dreamfoot'},act(t('actions.cancel'),()=>patchDream({askRun:false})),act(label('now'),()=>deskAction('dreamNow',{rev:dreamSettings.rev,day:status.day}),false,true))):null):null,
          known?h('div',{className:'folio-desk'},h('div',{className:'folio-dreamsechead'},h('h4',null,label('local')+' · '+label('free')),act(t(globalDream?'dream.tidyGlobalAction':'dream.localAction'),()=>deskAction('dreamTidy'),false,true)),
            h('p',null,t(globalDream?'dream.localGlobalDesc':'dream.localDesc')),renderReport(),
            localList('conflicts',local?.conflicts,local?.conflictTotal),localList('due',local?.due,local?.dueTotal),localList('archived',local?.archived)):null,
          known?h('div',{className:'folio-settinggroup'},h('h4',null,t('dream.suggestTitle')+' · '+dreamInfo.suggestions.length),
            dreamInfo.suggestions.length?h('small',null,label('check')):h('small',null,t('dream.suggestEmpty')),proposals(dreamInfo.suggestions),
            dreamInfo.resolved?.length?h('details',null,h('summary',null,label('history')+' · '+dreamInfo.resolved.length),proposals(dreamInfo.resolved)):null):null,
          h('details',{key:dreamKey,className:'folio-settinggroup',open:hasEdits||!!dreamError||undefined},h('summary',null,label('config')+(dirtyLabel?' · '+dirtyLabel:'')),h('div',{className:'folio-desk'},
          h('p', { id: 'folio-dream-privacy' }, t(globalDream ? 'dream.bgGlobalDesc' : 'dream.bgDesc')),
          savedTarget ? h('p', null, savedTarget) : null,
          !known ? settingError(dreamError || (!busy && dreamInfo ? 'dream.noCwd' : ''), 'actions.retry', retry) :
            h('form', { className: 'folio-dreamgrid', noValidate: true, onSubmit: (event) => { event.preventDefault(); if (!dreamConfirm) submitDream(); } },
              h('label', { className: 'folio-dreamcheck' },
                h('input', { type: 'checkbox', name: 'enabled', checked: draft.enabled, disabled: busy, 'aria-describedby': 'folio-dream-privacy', onChange: (event) => dreamSetField('enabled', event.target.checked) }),
                t(globalDream ? 'dream.enabledGlobal' : 'dream.enabled')),
              draft.enabled ? h('div', { className: 'folio-dreamgrid' },
                select('provider', dreamProviders, false),
                select('model', dreamModels, !draft.provider),
                input('zone', 'text', { placeholder: t('dream.zoneHint'), maxLength: 100, autoComplete: 'off', spellCheck: false }),
                h('div',{className:'folio-timepair'},input('start', 'time'), input('end', 'time')),
                !dreamProviders.length ? h('p', null, t('dream.noRoutes')) : null,
                h('p', null, t('dream.windowHint'))) : h('p', null, t(globalDream ? 'dream.offGlobalHint' : 'dream.offHint')),
              settingError(dreamError, hasEdits ? 'settings.reload' : 'actions.retry', retry),
              h('div', { className: 'folio-dreamfoot' },
                h('button', { className: 'folio-btn folio-btn-primary', type: 'submit', ref: dreamSave, disabled: busy || !dreamDirty || !!dreamConfirm, 'data-folio-dream-save': '' }, t(dreamSaving ? 'actions.saving' : 'dream.save')),
                hasEdits?act(t('actions.discard'),()=>patchDream({draft:draftFromDream(dreamSettings),confirm:'',error:'',retry:''})):null,
                h('span', { role: 'status' }, dreamSaved ? t('dream.saved') : ''),
                h('span', { role: 'status', className: 'folio-dreamdirty' }, dirtyLabel)),
              dreamConfirm ? h('div', { className: 'folio-dreamconfirm', role: 'group', tabIndex: -1, ref: dreamConsent, 'aria-labelledby': 'folio-dream-consent-title', 'aria-describedby': 'folio-dream-consent-body', 'data-folio-dream-consent': '' },
                h('h4', { id: 'folio-dream-consent-title' }, t(dreamConfirm === 'update' ? 'dream.consentUpdate' : 'dream.consentEnable')),
                h('p', { id: 'folio-dream-consent-body' }, t(globalDream ? 'dream.consentGlobalBody' : 'dream.consentBody', { provider: draft.provider, model: draft.model })),
                h('p', null, target),
                h('div', { className: 'folio-dreamfoot' },
                  h('button', { className: 'folio-btn', type: 'button', disabled: busy, onClick: () => { patchDream({ confirm: '' }); requestAnimationFrame(() => { if (activeDreamKey.current === dreamKey) dreamSave.current?.focus(); }); } }, t('actions.cancel')),
                  h('button', { className: 'folio-btn folio-btn-primary', type: 'button', disabled: busy, onClick: () => { void persistDream(cleanDreamDraft(draft)); } }, t(dreamSaving ? 'actions.saving' : dreamConfirm === 'update' ? 'dream.confirmUpdate' : 'dream.confirmEnable')))) : null),
          )),
          h('div', { className: 'folio-settinggroup' },
            h('h4', null, label('chat')),
            h('div', null, h('button', { className: 'folio-btn', type: 'button', disabled: reflecting || !known || dreamLoading, onClick: () => { void startReflection(); } }, t(reflecting ? 'actions.working' : globalDream ? 'dream.reflectGlobalAction' : 'dream.reflectAction'))),
            h('p', null, t(globalDream ? 'dream.reflectGlobalDesc' : 'dream.reflectDesc')),
            reflected ? h('p', { role: 'status' }, t('dream.reflectQueued')) : null,
            settingError(reflectError)));
      }

      function renderSettings() {
        return h('div', { className: 'folio-settings', role: 'region', 'aria-labelledby': 'folio-settings-title', 'data-folio-settings': '' },
          h('div', { className: 'folio-settingsinner' },
            h('header', { className: 'folio-settingsheader' },
              h('div',null,h('h2', { className: 'folio-title', tabIndex: -1, id: 'folio-settings-title', ref: settingsHeading }, t('settings.title')),
              h('button', { className: 'folio-btn', type: 'button', 'data-folio-settings-back': '', onClick: () => { patchDream({ confirm: '',askRun:false }); setSettingsOpen(false); } }, IconBack(), t('settings.back'))),
              h('nav',{className:'folio-settingsnav'},['dreaming','identity','soul','semantic'].map(k=>h('button',{key:k,type:'button','aria-pressed':desk===k,onClick:()=>setDesk(k)},t('desk.'+k))))),
            h('div',{hidden:desk!=='dreaming'},renderDreamSettings()),
            h('div',{hidden:desk!=='identity'&&desk!=='soul'},h(IdentityDesk,{key:sessionId,op,t,soul:desk==='soul'})),
            h('div',{hidden:desk!=='semantic'},renderSemanticSettings())));
      }

      function renderBanner() {
        if (!error) return null;
        return h('div', { className: 'folio-banner', role: 'alert' },
          h('span', null, t('error.prefix', { message: error })),
          errorAction
            ? h('button', {
              className: 'folio-action',
              type: 'button',
              onClick: () => {
                const run = errorAction.run;
                setError(null);
                setErrorAction(null);
                run();
              },
            }, errorAction.label)
            : null,
          h('button', {
            className: 'folio-action',
            type: 'button',
            'aria-label': t('actions.dismiss'),
            onClick: () => { setError(null); setErrorAction(null); },
          }, '×'));
      }

      function renderTabbar() {
        const tabs = [
          ['memories', t('tabs.memories')],
          ['review', t('tabs.review')],
          ['profile', t('tabs.profile')],
          ['archived', t('tabs.archived')],
        ];
        return h('div', { className: 'folio-tabbar' },
          h('div', { className: 'folio-tabs', role: 'group', 'aria-label': t('panel.title') },
            tabs.map(([key, label]) => h('button', {
              key,
              type: 'button',
              className: 'folio-tab' + (tab === key ? ' is-active' : ''),
              'aria-pressed': tab === key,
              'aria-label': key === 'review' && reviewCount > 0 ? t('tabs.reviewCount', { n: reviewCount }) : undefined,
              onClick: () => {if(scope==='unassigned' && key!=='archived')setScope('project');setTab(key)},
            }, label, key === 'review' && reviewCount > 0
              ? h('span', { className: 'folio-dot', 'aria-hidden': 'true' }, reviewCount)
              : null))),
          searchable ? renderSearch() : null);
      }

      function renderReport() {
        if (!dreamReport) return null;
        const report = {
          reviewed: toCount(dreamReport.reviewed),
          duplicates: toCount(dreamReport.duplicates),
          conflicts: toCount(dreamReport.conflicts),
          profiles: toCount(dreamReport.profiles),
        };
        return h('div', { className: 'folio-report', role: 'status' },
          h('span', { 'aria-hidden': 'true' }, IconSpark()),
          h('span', null, t(globalDream ? 'dream.reportGlobal' : 'dream.report', report)),
          h('button', {
            className: 'folio-action',
            type: 'button',
            'aria-label': t('actions.dismiss'),
            onClick: () => patchDream({ dreamReport: null }),
          }, '×'));
      }

      function renderScopeSeg() {
        const options = [
          ['project', t('scope.project')],
          ['global', t('scope.global')],
          ['all', t('scope.all')],
          ...(tab==='archived'?[['unassigned',t('scope.unassigned')]]:[]),
        ];
        return h('div', { className: 'folio-seg', role: 'group', 'aria-label': t('aria.scope') },
          options.map(([key, label]) => h('button', {
            key,
            type: 'button',
            className: scope === key ? 'is-active' : '',
            'aria-pressed': scope === key,
            onClick: () => setScope(key),
          }, label)));
      }

      function renderSkeletons() {
        return [0, 1, 2, 3].map((index) => h('div', { className: 'folio-skel', key: 'skel' + index },
          h('div', { className: 'folio-skelbar', style: { width: index % 2 === 0 ? '62%' : '48%' } }),
          h('div', { className: 'folio-skelbar', style: { width: '92%' } }),
          h('div', { className: 'folio-skelbar', style: { width: '38%' } })));
      }

      function renderListEmpty() {
        const keys = tab === 'review'
          ? ['empty.review', 'empty.reviewHint']
          : tab === 'archived'
            ? ['empty.archived', 'empty.archivedHint']
            : tab === 'profile'
              ? ['empty.profile', 'empty.profileHint']
              : effectiveQuery
                ? ['empty.search', 'empty.searchHint']
                : ['empty.memories', 'empty.memoriesHint'];
        return h('div', { className: 'folio-listempty' },
          h('h3', null, t(keys[0])),
          h('p', null, t(keys[1])));
      }

      function renderRow(item) {
        const review = item.state === 'review';
        const meta = [
          kindLabel(item.kind, t),
          scopeLabel(item.scope, cwd, t),
          fmtTime(item.updated),
        ];
        return h('button', {
          key: item.id,
          type: 'button',
          className: 'folio-row' + (selectedId === item.id ? ' is-selected' : '') + (review ? ' is-review' : ''),
          title: item.title,
          onClick: () => selectRow(item),
        },
          h('span', { className: 'folio-rowtitle' },
            h('span', { className: 'folio-rowtitletext' }, highlight(item.title, effectiveQuery)),
            review ? h('span', { className: 'folio-badge-review' }, t('state.review')) : null),
          h('span', { className: 'folio-rowsnippet' }, highlight(item.body, effectiveQuery)),
          h('span', { className: 'folio-rowmeta' }, joinMeta(meta)));
      }

      function renderListPane() {
        const count = effectiveQuery ? t('list.matches', { total }) : t('list.count', { total });
        return h('div', { className: 'folio-listpane', role: 'region', 'aria-label': t('aria.list') },
          h('div', { className: 'folio-listhead' },
            renderScopeSeg(),
            tab === 'profile'
              ? null
              : h('select', {
                className: 'folio-select',
                value: kind,
                'aria-label': t('editor.kind'),
                onChange: (event) => setKind(event.target.value),
              },
                h('option', { value: '' }, t('list.kindAll')),
                KIND_ORDER.map((key) => h('option', { key, value: key }, kindLabel(key, t)))),
            h('span', { className: 'folio-count' }, count)),
          h('div', {
            className: 'folio-listscroll',
            'aria-busy': loading ? 'true' : 'false',
          },
            h('span', { className: 'folio-spine', 'aria-hidden': 'true' }),
            loading && items.length === 0
              ? renderSkeletons()
              : items.length === 0
                ? renderListEmpty()
                : items.map(renderRow)),
          items.length > 0
            ? h('div', { className: 'folio-listfoot' },
              h('span', null, items.length < total
                ? t('list.shown', { shown: items.length, total })
                : t('list.allShown')),
              items.length < total
                ? h('button', {
                  className: 'folio-linkbtn',
                  type: 'button',
                  disabled: loading,
                  onClick: onLoadMore,
                }, loading ? t('list.loadingMore') : t('actions.loadMore'))
                : null)
            : null);
      }

      function renderConfirm() {
        if (!confirm) return null;
        const text = confirm.kind === 'restore'
          ? t('detail.confirmRestore')
          : confirm.scope === 'global'
            ? t('detail.confirmAssignGlobal')
            : t('detail.confirmAssignProject');
        return h('div', { className: 'folio-confirmbar' },
          h('span', null, text),
          h('button', {
            className: 'folio-btn',
            type: 'button',
            disabled: !!busy,
            onClick: () => setConfirm(null),
          }, t('actions.cancel')),
          h('button', {
            className: 'folio-btn folio-btn-primary',
            type: 'button',
            disabled: !!busy,
            onClick: () => {
              if (confirm.kind === 'restore') doRestore();
              else doAssign(confirm.scope);
            },
          }, busy ? t('actions.working') : t('actions.confirm')));
      }

      function renderAsk() {
        if (!askDiscard) return null;
        return h('div', { className: 'folio-askbar', role: 'alert' },
          h('span', null, t('editor.dirty')),
          h('button', { className: 'folio-btn', type: 'button', onClick: () => resolveAsk(false) }, t('actions.keepEditing')),
          h('button', { className: 'folio-btn folio-btn-danger', type: 'button', onClick: () => resolveAsk(true) }, t('actions.discard')));
      }

      function renderReadActions() {
        if (!detail) return null;
        const item = detail.item;
        const actions = [];
        actions.push(h('button', {
          key: 'reload',
          className: 'folio-action',
          type: 'button',
          title: t('actions.reload'),
          'aria-label': t('actions.reload'),
          onClick: () => loadDetail(item),
        }, IconRefresh()));
        if (item.state === 'archived') {
          actions.push(h('button', {
            key: 'restore',
            className: 'folio-action folio-action-primary',
            type: 'button',
            disabled: busy === 'restore',
            onClick: () => setConfirm({ kind: 'restore' }),
          }, IconRestore(), h('span', null, busy === 'restore' ? t('actions.restoring') : t('actions.restore'))));
        } else if (item.scope === ':unassigned') {
          actions.push(h('button', {
            key: 'assignProject',
            className: 'folio-action',
            type: 'button',
            disabled: busy === 'assign',
            onClick: () => setConfirm({ kind: 'assign', scope: 'project' }),
          }, t('actions.assignProject')));
          actions.push(h('button', {
            key: 'assignGlobal',
            className: 'folio-action',
            type: 'button',
            disabled: busy === 'assign',
            onClick: () => setConfirm({ kind: 'assign', scope: 'global' }),
          }, t('actions.assignGlobal')));
        } else {
          if (item.state === 'review') {
            actions.push(h('button', {
              key: 'adopt',
              className: 'folio-action folio-action-primary',
              type: 'button',
              disabled: busy === 'restore',
              onClick: () => setConfirm({ kind: 'restore' }),
            }, h('span', null, t('actions.adopt'))));
          }
          actions.push(h('button', {
            key: 'edit',
            className: 'folio-action',
            type: 'button',
            disabled: !canEdit,
            title: canEdit ? t('actions.edit') : t('detail.longBodyHint'),
            onClick: beginEdit,
          }, IconEdit(), h('span', null, t('actions.edit'))));
          actions.push(h('button', {
            key: 'archive',
            className: 'folio-action folio-action-danger',
            type: 'button',
            disabled: busy === 'archive',
            onClick: archiveItem,
          }, IconArchive(), h('span', null, busy === 'archive' ? t('actions.archiving') : t('actions.archive'))));
        }
        return actions;
      }

      function renderEditorActions() {
        return [
          h('button', {
            key: 'cancel',
            className: 'folio-action',
            type: 'button',
            disabled: saving,
            onClick: cancelEdit,
          }, t('actions.cancel')),
          h('button', {
            key: 'save',
            className: 'folio-action folio-action-primary',
            type: 'button',
            disabled: saving || !draftValid,
            onClick: mode === 'new' ? submitNew : submitEdit,
          }, saving ? t('actions.saving') : t('actions.save')),
        ];
      }

      function renderDetailHead() {
        let kicker = '';
        if (mode === 'new') kicker = t('editor.newTitle');
        else if (mode === 'edit') kicker = t('editor.editTitle');
        else if (detail) kicker = detailKicker(detail.item);
        else if (detailLoading) kicker = t('detail.loading');
        return h('div', { className: 'folio-detailhead' },
          h('div', { className: 'folio-detailheadleft' },
            h('button', {
              className: 'folio-action folio-back',
              type: 'button',
              disabled: saving,
              onClick: goBack,
              'aria-label': t('actions.back'),
            }, IconBack(), h('span', null, t('actions.back'))),
            h('span', { className: 'folio-kicker' }, kicker)),
          h('div', { className: 'folio-detailactions' },
            mode === 'new' || mode === 'edit' ? renderEditorActions() : renderReadActions()));
      }

      function renderRead() {
        if (!detail) return null;
        const item = detail.item;
        const remaining = detail.bodyLength - item.body.length;
        return h('div', { className: 'folio-detailscroll', ref: detailScrollRef },
          h('div', { className: 'folio-detailinner' },
            h('h3', { className: 'folio-detailtitle', dir: 'auto' }, item.title),
            h('div', { className: 'folio-detailmeta' },
              joinMeta([
                kindLabel(item.kind, t),
                scopeDetailLabel(item.scope, cwd, t),
                fmtFull(item.updated),
              ]),
              weightMeter(item.priority)),
            detail.assessment ? h('p',{className:'folio-hint folio-detailhint'}, t('quality.line',{fresh:t('quality.'+detail.assessment.freshness),score:detail.assessment.structureScore}),detail.assessment.lastCheck?' · '+t('quality.checked',{date:detail.assessment.lastCheck.evidenceDate}):''):null,
            item.scope === ':unassigned'
              ? h('p', { className: 'folio-hint folio-detailhint' }, t('detail.assignHint'))
              : null,
            h('div', { className: 'folio-bodytext', dir: 'auto' }, item.body),
            remaining > 0
              ? h('div', null,
                h('button', {
                  className: 'folio-linkbtn',
                  type: 'button',
                  disabled: bodyLoading,
                  onClick: loadMoreBody,
                }, bodyLoading ? t('list.loadingMore') : t('detail.loadRemain', { n: remaining })),
                h('p', { className: 'folio-hint' }, t('detail.longBodyHint')))
              : null,
            h('div', { className: 'folio-detailfoot' },
              h('span', null, t('detail.rev', { rev: item.rev })),
              h('span', { title: item.id }, t('detail.id', { id: shortId(item.id) })),
              h('span', { title: item.source || '' }, t('detail.source', { source: sourceLabel(item.source, t) })),
              h('span', null, t('detail.priority', { priority: toCount(item.priority) })))));
      }

      function renderEditor() {
        if (!draft) return null;
        const isNew = mode === 'new';
        const bodyMax = Math.max(8192, draft.body.length);
        const kindOptions = WRITABLE_KINDS.slice();
        if (kindOptions.indexOf(draft.kind) < 0) kindOptions.unshift(draft.kind);
        return h('div', { className: 'folio-detailscroll', ref: detailScrollRef },
          h('div', { className: 'folio-detailinner folio-editor' },
            h('div', { className: 'folio-field' },
              h('div', { className: 'folio-fieldlabel' },
                h('span', null, t('editor.title')),
                h('span', { className: 'folio-countline' }, t('editor.count', { n: draft.title.length, max: 220 }))),
              h('input', {
                type: 'text',
                value: draft.title,
                maxLength: 220,
                autoFocus: true,
                dir: 'auto',
                placeholder: t('editor.titlePlaceholder'),
                'aria-label': t('editor.title'),
                onChange: (event) => setDraft({ ...draft, title: event.target.value }),
              })),
            h('div', { className: 'folio-fieldrow' },
              h('div', { className: 'folio-field' },
                h('div', { className: 'folio-fieldlabel' }, h('span', null, t('editor.kind'))),
                h('select', {
                  value: draft.kind,
                  'aria-label': t('editor.kind'),
                  onChange: (event) => setDraft({ ...draft, kind: event.target.value }),
                }, kindOptions.map((key) => h('option', { key, value: key }, kindLabel(key, t))))),
              h('div', { className: 'folio-field' },
                h('div', { className: 'folio-fieldlabel' }, h('span', null, t('editor.scope'))),
                isNew
                  ? h('div', { className: 'folio-seg' },
                    [['project', t('scope.project')], ['global', t('scope.global')]].map(([key, label]) => h('button', {
                      key,
                      type: 'button',
                      className: draft.scope === key ? 'is-active' : '',
                      'aria-pressed': draft.scope === key,
                      onClick: () => setDraft({ ...draft, scope: key }),
                    }, label)))
                  : h('div', { className: 'folio-static' }, detail ? scopeDetailLabel(detail.item.scope, cwd, t) : ''))),
            h('div', { className: 'folio-field' },
              h('div', { className: 'folio-fieldlabel' },
                h('span', null, t('editor.body')),
                h('span', { className: 'folio-countline' }, t('editor.count', { n: draft.body.length, max: bodyMax }))),
              h('textarea', {
                value: draft.body,
                maxLength: bodyMax,
                rows: 12,
                dir: 'auto',
                placeholder: t('editor.bodyPlaceholder'),
                'aria-label': t('editor.body'),
                onChange: (event) => setDraft({ ...draft, body: event.target.value }),
              })),
            h('p', { className: 'folio-hint' }, t('editor.hint'))));
      }

      function renderDetailEmpty() {
        return h('div', { className: 'folio-detailempty' },
          h('div', { className: 'folio-glyph' }, IconFolio(40)),
          h('h3', null, t('detail.emptyTitle')),
          h('p', null, t('detail.emptyHint')));
      }

      function renderDetailPane() {
        return h('div', { className: 'folio-detailpane', role: 'region', 'aria-label': t('aria.detail') },
          renderDetailHead(),
          renderConfirm(),
          renderAsk(),
          detailLoading
            ? h('div', { className: 'folio-detailscroll' },
              h('div', { className: 'folio-detailinner' },
                h('div', { className: 'folio-skelbar', style: { width: '46%', height: '16px' } }),
                h('div', { className: 'folio-skelbar', style: { width: '92%' } }),
                h('div', { className: 'folio-skelbar', style: { width: '88%' } }),
                h('div', { className: 'folio-skelbar', style: { width: '90%' } }),
                h('div', { className: 'folio-skelbar', style: { width: '54%' } })))
            : mode === 'new' || mode === 'edit'
              ? renderEditor()
              : detail
                ? renderRead()
                : renderDetailEmpty());
      }

      function renderToast() {
        if (!notice) return null;
        return h('div', { className: 'folio-toast', role: 'status', 'aria-live': 'polite' },
          h('span', null, notice.text),
          notice.action
            ? h('button', {
              className: 'folio-toastaction',
              type: 'button',
              onClick: () => {
                const run = notice.action.run;
                setNotice(null);
                run();
              },
            }, notice.action.label)
            : null);
      }

      return h('div', {
        className: rootClass,
        ref: rootRef,
        'data-folio': '',
      },
        h('style', { 'data-folio-style': '' }, CSS),
        settingsOpen ? renderSettings() : h(React.Fragment, null,
          renderHead(), renderTabbar(), renderBanner(), renderReport(),
          h('div', { className: 'folio-body' }, renderListPane(), renderDetailPane()),
          renderToast()));
    }

    const inject = ['slots', 'locale', 'connection'];

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-folio: dictionaries');
      const t = ctx.locale.bind(NS);
      rpcConnection = ctx.get('connection');
      ctx.effect(() => ctx.slots.inject('conversation.view', () => ctx.slots.register({
        name: 'conversation.view',
        id: 'folio',
        order: 20,
        locale: NS,
        label: () => t('view.tab'),
      }, FolioView)), 'dsh-folio: conversation view');
    }

    const api = { inject, apply };

    if (globalThis.__FOLIO_TEST__) {
      api.__test = {
        request,
        pageArgs,
        appendRows,
        mergeRows,
        scopeLabel,
        dictionaries: { zh, en },
      };
    }

    return api;
  },
});
