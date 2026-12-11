window.__ModuleLoader__.load({
  id: "dsh-trae-multi",
  factory(require) {
    const React = require("react");
    const ReactDOM = require("react-dom");
    const h = React.createElement;

    const name = "dsh-trae-multi";
    const inject = ["slots", "locale"];
    const SECTION_ID = "dsh-trae-multi";
    const NAMESPACE = "dsh-trae-multi";
    const BASE = "/plugins/dsh-trae-multi";
    const REFRESH_MS = 15000;

    const zh = {
      "nav.section": "Trae CN 多账号",
      "composer.credits": "积分",
      "composer.activeAccount": "当前使用",
      "composer.activeAuto": "自动选择",
      "composer.activePinned": "手动指定",
      "composer.activeUnknown": "未确定",
      "composer.state.ready": "可用",
      "composer.state.cooling": "冷却中",
      "composer.state.failed": "异常",
      "composer.state.unknown": "未知",
      "composer.lastRead": "最近刷新",
      "composer.ago": "前",
      "composer.justNow": "刚刚",
      "composer.minute": "分钟",
      "composer.hour": "小时",
      "composer.day": "天",
      "composer.loading": "读取积分…",
      "composer.unavailable": "积分不可用",
      "composer.total": "合计",
      "composer.remaining": "剩余",
      "composer.consumed": "已用",
      "composer.refresh": "刷新积分",
      "composer.openPlugin": "打开插件设置",
      "composer.noReading": "暂无读数",
      "composer.today": "今日",
      "page.title": "Trae CN 多账号",
      "page.desc":
        "每个 trae.cn 账号都会注册成独立的模型入口，可以同时使用、同时计费。想在一台机器上同时保留多个登录，就给每个账号一个独立的 Trae profile（--user-data-dir），各自登录一次后在这里加入。",
      "page.loading": "正在读取…",
      "page.refreshing": "刷新中…",
      "page.error": "读取失败",
      "page.updatedAt": "更新于",
      "action.refresh": "刷新",
      "action.rediscover": "重新发现模型",
      "action.addProfile": "添加登录目录",
      "action.removeProfile": "移除",
      "action.copy": "复制",
      "action.copied": "已复制",
      "action.confirm": "确认删除",
      "action.cancel": "取消",
      "label.profiles": "登录目录",
      "label.scan": "账号扫描",
      "scan.present": "目录",
      "scan.probed": "探测路径",
      "scan.absentHint": "以下路径在本机不存在（其他平台的备用位置），不算扫描失败",
      "tab.overview": "账号",
      "tab.models": "模型",
      "tab.scan": "扫描",
      "tab.settings": "目录与导入",
      "action.scanAccounts": "扫描账号",
      "msg.scanning": "正在扫描本机 Trae 客户端…",
      "msg.scanAdded": "新加入",
      "msg.scanKnown": "已在池中",
      "msg.scanNoNew": "没有发现新账号",
      "label.scanResult": "扫描结果",
      "label.scanClose": "关闭",
      "label.scanDuplicates": "重复登录",
      "label.scanHint":
        "插件直接扫描本机的 Trae 客户端：默认安装目录、你添加的登录目录，以及 ~/.dsh/trae-multi/profiles 下的每个子目录。扫到登录就写进账号池，并连同设备标识一起记录；不读其他插件的账号文件。",
      "label.scanFound": "已识别",
      "label.scanDirs": "扫描目录",
      "label.scanAt": "最近扫描",
      "label.scanSkipped": "未识别",
      "label.scanSkippedHint": "目录存在但读不到登录，通常是在那里还没登录过。",
      "action.rescan": "立即重新扫描",
      "msg.rescanDone": "扫描完成",
      "msg.scanDone": "扫描完成",
      "label.profilesHint":
        "想在一台机器上同时保留多个 trae.cn 登录，就给每个账号一个独立的 Trae profile：用 --user-data-dir=<目录> 启动 Trae 客户端，在那里登录一次，再把该目录加到这里。各目录里的登录互不注销。",
      "label.profilePlaceholder": "D:\\Trae CN profiles\\tony",
      "msg.profileAdded": "已添加登录目录",
      "msg.profileRemoved": "已移除登录目录",
      "msg.profileEmpty": "请先填写目录路径",
      "action.test": "测试",
      "action.testAll": "全部测试",
      "action.launchLogin": "独立设备添加账号",
      "action.reloginIsolated": "独立设备重登",
      "action.renew": "续期",
      "action.delete": "删除",
      "action.import": "导入",
      "action.importing": "导入中…",
      "label.accounts": "账号",
      "label.empty": "还没有任何 trae.cn 账号。",
      "label.emptyHint": "在上面粘贴凭据导入，或给每个账号一个独立登录目录。",
      "label.provider": "模型入口",
      "label.token": "token 到期",
      "label.tokenLeft": "剩余",
      "label.expired": "已过期",
      "label.device": "设备标识",
      "label.status": "状态",
      "label.ok": "可用",
      "label.cooling": "冷却中",
      "label.failed": "失败",
      "label.unused": "未探测",
      "label.aggregate": "汇总入口",
      "label.aggregateDesc": "在所有账号之间轮转，自动跳过失效账号",
      "label.catalog": "共享模型目录",
      "label.modelsUnit": "个模型",
      "label.modelsOn": "已启用",
      "label.modelsAll": "已发现",
      "label.profilesCount": "登录目录",
      "label.deviceOn": "各 profile 独立登录（互不注销）",
      "label.profilesSub": "各自独立登录，互不注销",
      "label.deviceOff": "尚未配置（只有默认 profile）",
      "label.profileMissing": "未记录登录目录",
      "label.profile": "登录目录",
      "label.readyCount": "可用账号",
      "label.activeAccount": "当前使用",
      "label.activeAuto": "自动",
      "label.activePinned": "手动指定",
      "label.chooseAccount": "选择使用账号",
      "label.useAuto": "自动（优先消耗快过期积分）",
      "label.expiring1d": "1 天内过期",
      "label.expiring3d": "3 天内过期",
      "msg.accountPinned": "已切换使用账号",
      "msg.accountAuto": "已恢复自动选择",
      "label.activeHint": "自动模式下优先使用「3 天内过期积分最多」的账号，其次看总余额",
      "label.checkinCount": "今日已签",
      "label.importHintShort": "支持转账记录数组、.trae-auth.cn.json 文档或它的 credentials 数组",
      "label.import": "粘贴凭据导入",
      "label.importHint":
        "支持三种格式：转账记录数组（access_token / refresh_token / uid / nickname / domain）、本插件自己的 .trae-auth.cn.json 文档、或它的 credentials 数组。",
      "label.placeholder": "在此粘贴 JSON…",
      "msg.imported": "已导入",
      "msg.rejected": "条被跳过",
      "msg.deleted": "已删除",
      "msg.tested": "测试结果",
      "msg.testAllDone": "全部测试完成",
      "msg.renewed": "已续期",
      "msg.renewFailed": "续期失败",
      "msg.noAccount": "没有可用的账号",
      "msg.copyFailed": "复制失败，请手动选择",
      "msg.launchingLogin": "正在启动 Trae CN…",
      "msg.loginLaunched": "已用独立设备号启动 Trae CN",
      "msg.loginLaunchedHint": "请在新窗口中完成登录，登录成功后会自动加入号池（设备号",
      "label.launchLoginHint": "自动创建新 profile 目录和独立 16 位设备号并启动 Trae CN，避免多账号互踢",
      "label.deviceConflict": "同设备冲突",
      "label.deviceConflictBanner": "检测到同设备号冲突",
      "label.deviceConflictHint": "共用同一设备号，Trae CN 服务端会互踢导致 401。请对失效账号点击「独立设备重登」。",
      "label.deviceConflictRow": "与以下账号共用同一设备号（会被互踢）",
      "label.invalidDevice": "设备号异常",
      "label.invalidDeviceHint": "当前设备号为回退 UUID（非独立数字设备号，无法续期且易触发 4011），请点击「独立设备重登」。",
      "label.models": "模型",
      "label.modelsHint":
        "勾选要在模型选择器里出现的模型。全部勾选等于不过滤；全部取消等于一个都不提供。改完立刻生效，不需要重启。",
      "label.modelTier": "计费方式",
      "label.tierCustom": "自定义（第三方）",
      "label.tierCustomHint": "你在 Trae 里自己接入的第三方模型，用你的 API 密钥直连；调用不消耗 Trae 积分",
      "label.tierInternal": "内部辅助模型",
      "label.tierInternalHint": "客户端自用的辅助模型（标题生成、输入优化等），不是对话里该选的对象",
      "label.tierLegacy": "旧版内置",
      "label.tierLegacyHint": "Trae CN 仍在提供，但不在官方内置模型列表里",
      "label.noBilling": "不消耗积分",
      "label.billedYes": "消耗积分",
      "label.tierOfficial": "Trae CN 官方",
      "label.tierCredit": "按积分计费",
      "label.tierOfficialHint": "TRAE 内置模型，按积分计费；会员在部分模型上有专属折扣",
      "label.tierCreditHint": "按积分率计费，无会员折扣",
      "label.creditRate": "积分/百万 token",
      "label.creditUnknown": "未标注",
      "label.memberRate": "订阅价",
      "label.fullRate": "原价",
      "label.offPercent": "按原价比例",
      "label.promoOffPeak": "错峰优惠",
      "label.promoSubsidy": "补贴价",
      "label.modelFilterTier": "计费",
      "label.filterAll": "全部",
      "msg.noModelsInTier": "该分类下没有模型",
      "label.modelSearch": "搜索模型…",
      "label.onlyEnabled": "只看已选",
      "action.refreshModels": "刷新模型列表",
      "msg.refreshingModels": "正在从 trae.cn 拉取模型…",
      "msg.modelsRefreshed": "模型列表已刷新",
      "msg.modelsRefreshFailed": "刷新失败",
      "label.nextRefresh": "下次自动刷新",
      "label.refreshEvery": "自动刷新间隔",
      "label.officialOnly": "只显示 Trae CN 官方模型",
      "label.officialOnlyHint": "模型选择器只提供官网内置模型列表里的模型",
      "label.offeredCount": "选择器提供",
      "action.selectAll": "全选",
      "action.selectNone": "全不选",
      "action.saveModels": "保存选择",
      "action.resetModels": "恢复默认",
      "msg.modelsSaved": "模型选择已保存",
      "msg.modelsReset": "已恢复默认（全部提供）",
      "msg.noModelMatch": "没有匹配的模型",
      "label.reasoning": "推理强度",
      "label.context": "上下文长度",
      "label.contextWindow": "窗口",
      "label.maxContext": "最大",
      "label.imageInput": "图片输入",
      "label.imageSupported": "上游支持图片",
      "label.imageHint": "启用图片输入；Trae 已标记支持的模型会自动启用",
      "label.defaultChoice": "官方默认",
      "label.savePrefs": "保存模型选项",
      "msg.prefsSaved": "推理强度、上下文与图片选项已保存",
      "label.prefsHint":
        "推理强度与上下文档位来自 Trae 官方模型目录；推理强度会成为模型选择器里的默认值，也可在对话模型菜单里临时切换。图片输入可按模型启用，Trae 明确支持图片的模型会自动开启。",
      "label.checkin": "每日签到",
      "label.checkinHint":
        "每个账号用自己登录设备的标识去领当天的签到积分。已领过、活动未开启、上游拒绝都会分别说明，不会静默跳过；9074 表示上游繁忙，会自动重试两轮并在下一轮继续。",
      "action.checkin": "签到",
      "action.checkinAll": "全部签到",
      "msg.checkinDone": "签到完成",
      "label.checkinDay": "签到日（北京时间）",
      "label.checkinNever": "今天还没有记录",
      "label.checkinCredits": "积分",
      "label.checkinOutcome.claimed": "签到成功",
      "label.checkinOutcome.already": "今日已签",
      "label.checkinOutcome.device-blocked": "本机名额已占用",
      "label.checkinOutcome.disabled": "活动未开启",
      "label.checkinOutcome.refused": "上游拒绝",
      "label.checkinOutcome.no-device": "缺设备标识",
      "label.checkinOutcome.busy": "上游繁忙 / 设备未被识别",
      "label.checkinOutcome.failed": "失败",
      "phase.starting": "插件启动中，稍候会自动刷新。",
      "phase.no-account": "已加载，但还没有可用的 trae.cn 账号。",
      "phase.disabled": "perAccount 与 aggregate 都关闭了，不会注册任何模型入口。",
      "phase.register-failed": "账号已读到，但注册模型入口失败，详情见下方错误。",
      "phase.failed": "插件启动过程中出错，详情见下方错误。",
      "phase.stopped": "插件已停止（配置被卸载或重载）。",
      "banner.lastError": "最近错误",
    };

    const en = {
      "nav.section": "Trae CN multi-account",
      "composer.credits": "credits",
      "composer.activeAccount": "in use",
      "composer.activeAuto": "auto",
      "composer.activePinned": "pinned",
      "composer.activeUnknown": "unknown",
      "composer.state.ready": "ready",
      "composer.state.cooling": "cooling",
      "composer.state.failed": "error",
      "composer.state.unknown": "unknown",
      "composer.lastRead": "updated",
      "composer.ago": "ago",
      "composer.justNow": "just now",
      "composer.minute": "min ",
      "composer.hour": "h ",
      "composer.day": "d ",
      "composer.loading": "reading credits…",
      "composer.unavailable": "credits unavailable",
      "composer.total": "total",
      "composer.remaining": "left",
      "composer.consumed": "spent",
      "composer.refresh": "Refresh credits",
      "composer.openPlugin": "Open plugin settings",
      "composer.noReading": "no reading yet",
      "composer.today": "today",
      "page.title": "Trae CN multi-account",
      "page.desc":
        "Every signed-in trae.cn account becomes its own model entry, so they run at the same time and bill separately. To keep several logins on one machine, give each account its own Trae profile (--user-data-dir), sign in there once, then add it here.",
      "page.loading": "Loading…",
      "page.refreshing": "Refreshing…",
      "page.error": "Could not load",
      "page.updatedAt": "Updated",
      "action.refresh": "Refresh",
      "action.rediscover": "Rediscover models",
      "action.addProfile": "Add login dir",
      "action.removeProfile": "Remove",
      "action.copy": "Copy",
      "action.copied": "Copied",
      "action.confirm": "Delete",
      "action.cancel": "Cancel",
      "label.profiles": "Login directories",
      "label.scan": "Account scan",
      "scan.present": "dirs",
      "scan.probed": "probed",
      "scan.absentHint": "These paths do not exist on this machine (other-platform fallbacks); not a scan failure",
      "tab.overview": "Accounts",
      "tab.models": "Models",
      "tab.scan": "Scan",
      "tab.settings": "Paths & import",
      "action.scanAccounts": "Scan accounts",
      "msg.scanning": "Scanning this machine's Trae clients…",
      "msg.scanAdded": "newly added",
      "msg.scanKnown": "already in the pool",
      "msg.scanNoNew": "No new account found",
      "label.scanResult": "Scan result",
      "label.scanClose": "Close",
      "label.scanDuplicates": "duplicate logins",
      "label.scanHint":
        "The plugin scans this machine's Trae clients itself: the default install directory, every login directory you added, and every subdirectory of ~/.dsh/trae-multi/profiles. A login it finds goes into the pool together with its device identity; it never reads another plugin's account file.",
      "label.scanFound": "recognised",
      "label.scanDirs": "directories scanned",
      "label.scanAt": "last scan",
      "label.scanSkipped": "not recognised",
      "label.scanSkippedHint": "The directory exists but holds no readable login — usually because nobody signed in there yet.",
      "action.rescan": "Scan now",
      "msg.rescanDone": "Scan finished",
      "msg.scanDone": "Scan finished",
      "label.profilesHint":
        "To keep several trae.cn logins on one machine, give each account its own Trae profile: start the Trae client with --user-data-dir=<dir>, sign in once there, then add that directory here. Logins in different directories never sign each other out.",
      "label.profilePlaceholder": "D:\\Trae CN profiles\\tony",
      "msg.profileAdded": "Login directory added",
      "msg.profileRemoved": "Login directory removed",
      "msg.profileEmpty": "Enter a directory path first",
      "action.test": "Test",
      "action.testAll": "Test all",
      "action.launchLogin": "Sign in new account",
      "action.reloginIsolated": "Re-login isolated",
      "action.renew": "Renew",
      "action.delete": "Remove",
      "action.import": "Import",
      "action.importing": "Importing…",
      "label.accounts": "Accounts",
      "label.empty": "No trae.cn account yet.",
      "label.emptyHint": "Paste credentials above, or give each account its own login directory.",
      "label.provider": "Model entry",
      "label.token": "Token expires",
      "label.tokenLeft": "left",
      "label.expired": "expired",
      "label.device": "Device id",
      "label.status": "Status",
      "label.ok": "Ready",
      "label.cooling": "Cooling down",
      "label.failed": "Failed",
      "label.unused": "Not probed",
      "label.aggregate": "Aggregate entry",
      "label.aggregateDesc": "Rotates across every account and skips the dead ones",
      "label.catalog": "Shared model catalog",
      "label.modelsUnit": "models",
      "label.modelsOn": "enabled",
      "label.modelsAll": "discovered",
      "label.profilesCount": "Login dirs",
      "label.deviceOn": "Separate profile logins (none signs another out)",
      "label.profilesSub": "independent logins",
      "label.deviceOff": "Not configured (default profile only)",
      "label.profileMissing": "no recorded profile",
      "label.profile": "Login dir",
      "label.readyCount": "Ready accounts",
      "label.activeAccount": "In use",
      "label.activeAuto": "auto",
      "label.activePinned": "pinned",
      "label.chooseAccount": "Billing account",
      "label.useAuto": "Automatic (spend expiring credits first)",
      "label.expiring1d": "expires in 1 day",
      "label.expiring3d": "expires in 3 days",
      "msg.accountPinned": "Billing account switched",
      "msg.accountAuto": "Automatic selection restored",
      "label.activeHint": "Automatic mode prefers the account with the most credits expiring within 3 days, then the largest balance",
      "label.checkinCount": "Claimed today",
      "label.importHintShort": "Accepts a transfer-record array, a .trae-auth.cn.json document, or its bare credentials array",
      "label.import": "Import credentials",
      "label.importHint":
        "Accepts a transfer-record array (access_token / refresh_token / uid / nickname / domain), this plugin's own .trae-auth.cn.json document, or its credentials array.",
      "label.placeholder": "Paste JSON here…",
      "msg.imported": "Imported",
      "msg.rejected": "skipped",
      "msg.deleted": "Removed",
      "msg.tested": "Result",
      "msg.testAllDone": "All tests finished",
      "msg.renewed": "Renewed",
      "msg.renewFailed": "Renew failed",
      "msg.noAccount": "No account available",
      "msg.copyFailed": "Copy failed, select it manually",
      "msg.launchingLogin": "Launching Trae CN…",
      "msg.loginLaunched": "Trae CN launched on an isolated device",
      "msg.loginLaunchedHint": "Sign in inside the new window; the plugin will add it automatically (device",
      "label.launchLoginHint": "Creates a new profile directory with a unique 16-digit device id and launches Trae CN so accounts never sign each other out",
      "label.deviceConflict": "Shared device",
      "label.deviceConflictBanner": "Shared device id detected",
      "label.deviceConflictHint": "share one device id; Trae CN revokes the older session (401). Click Re-login isolated on the affected account.",
      "label.deviceConflictRow": "Shares a device id with (sessions revoke each other)",
      "label.invalidDevice": "Invalid device id",
      "label.invalidDeviceHint": "Fallback UUID device id (cannot refresh and often triggers 4011). Click Re-login isolated to assign a dedicated numeric device id.",
      "label.models": "Models",
      "label.modelsHint":
        "Tick the models the model picker should offer. Everything ticked means no filter; nothing ticked means nothing is offered. Takes effect immediately, no restart.",
      "label.modelTier": "Billing",
      "label.tierCustom": "Custom (third-party)",
      "label.tierCustomHint": "A third-party model you wired up with your own API key; calling it costs no Trae credits",
      "label.tierInternal": "Internal helpers",
      "label.tierInternalHint": "Models the client runs for itself (title generation, input optimisation); not something to pick in a chat",
      "label.tierLegacy": "Legacy built-in",
      "label.tierLegacyHint": "Still served by Trae CN but not on the official built-in model list",
      "label.noBilling": "no credits",
      "label.billedYes": "billed",
      "label.tierOfficial": "Trae CN official",
      "label.tierCredit": "Credit-billed",
      "label.tierOfficialHint": "TRAE built-in model, billed in credits; members get a discount on some of them",
      "label.tierCreditHint": "Billed on the plain credit rate, no member discount",
      "label.creditRate": "credits / M tokens",
      "label.creditUnknown": "not stated",
      "label.memberRate": "member",
      "label.fullRate": "full",
      "label.offPercent": "of list price",
      "label.promoOffPeak": "off-peak",
      "label.promoSubsidy": "subsidy",
      "label.modelFilterTier": "Billing",
      "label.filterAll": "All",
      "msg.noModelsInTier": "No model in this group",
      "label.modelSearch": "Search models…",
      "label.onlyEnabled": "Only ticked",
      "action.refreshModels": "Refresh models",
      "msg.refreshingModels": "Pulling the model list from trae.cn…",
      "msg.modelsRefreshed": "Model list refreshed",
      "msg.modelsRefreshFailed": "Refresh failed",
      "label.nextRefresh": "Next auto refresh",
      "label.refreshEvery": "Auto refresh every",
      "label.officialOnly": "Trae CN official models only",
      "label.officialOnlyHint": "the pickers offer only models on the official built-in list",
      "label.offeredCount": "offered to pickers",
      "action.selectAll": "Select all",
      "action.selectNone": "Select none",
      "action.saveModels": "Save selection",
      "action.resetModels": "Reset to default",
      "msg.modelsSaved": "Model selection saved",
      "msg.modelsReset": "Reset to default (everything offered)",
      "msg.noModelMatch": "No model matches",
      "label.reasoning": "Reasoning effort",
      "label.context": "Context length",
      "label.contextWindow": "Window",
      "label.maxContext": "Max",
      "label.imageInput": "Image input",
      "label.imageSupported": "Image supported upstream",
      "label.imageHint": "Enable image input; models marked multimodal by Trae are enabled automatically",
      "label.defaultChoice": "Official default",
      "label.savePrefs": "Save model options",
      "msg.prefsSaved": "Reasoning, context and image options saved",
      "label.prefsHint":
        "Reasoning and context tiers come from Trae's catalogue. Effort is the model picker default and can still be overridden per chat; image input can be opted into per model, while Trae-declared multimodal models stay enabled.",
      "label.checkin": "Daily check-in",
      "label.checkinHint":
        "Each account claims today's check-in credits with the device id its own login registered. Already claimed, activity closed and upstream refusal are reported separately rather than skipped silently; 9074 means upstream back-pressure, retried twice and again on the next round.",
      "action.checkin": "Claim",
      "action.checkinAll": "Claim all",
      "msg.checkinDone": "Check-in finished",
      "label.checkinDay": "Check-in day (Beijing)",
      "label.checkinNever": "no record for today yet",
      "label.checkinCredits": "credits",
      "label.checkinOutcome.claimed": "claimed",
      "label.checkinOutcome.already": "already claimed",
      "label.checkinOutcome.device-blocked": "device slot taken",
      "label.checkinOutcome.disabled": "activity closed",
      "label.checkinOutcome.refused": "refused",
      "label.checkinOutcome.no-device": "no device id",
      "label.checkinOutcome.busy": "Upstream busy / device not recognised",
      "label.checkinOutcome.failed": "failed",
      "phase.starting": "The plugin is starting; this page refreshes by itself.",
      "phase.no-account": "Loaded, but there is no usable trae.cn account yet.",
      "phase.disabled": "Both perAccount and aggregate are off, so no model entry is registered.",
      "phase.register-failed": "Accounts were read, but registering the model entries failed — see the error below.",
      "phase.failed": "The plugin failed while starting — see the error below.",
      "phase.stopped": "The plugin has stopped (its configuration was unloaded or reloaded).",
      "banner.lastError": "Last error",
    };

    const CSS = `
.dtm-page{display:flex;flex-direction:column;gap:14px;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-primary);max-width:980px;min-width:0}
.dtm-head{display:flex;align-items:flex-start;gap:12px;justify-content:space-between;flex-wrap:wrap}
.dtm-head-main{min-width:0;display:flex;flex-direction:column;gap:4px}
.dtm-title{margin:0;font-size:16px;font-weight:600;line-height:24px;color:var(--dsw-alias-label-primary)}
.dtm-desc{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);max-width:680px}
.dtm-stamp{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary)}
.dtm-card{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:14px 16px;display:flex;flex-direction:column;gap:10px;min-width:0}
.dtm-card-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.dtm-card-title{margin:0;font-size:13px;font-weight:600;line-height:20px;display:flex;align-items:center;gap:8px}
.dtm-count{font-size:11px;line-height:16px;font-weight:500;padding:1px 7px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary)}
.dtm-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:10px}
.dtm-kpi{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-2);padding:10px 12px;display:flex;flex-direction:column;gap:2px;min-width:0}
.dtm-kpi-label{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dtm-kpi-value{font-size:18px;line-height:24px;font-weight:600;font-variant-numeric:tabular-nums}
.dtm-kpi-sub{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dtm-meta{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);min-width:0}
.dtm-meta b{font-weight:600;color:var(--dsw-alias-label-primary)}
.dtm-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;padding:1px 6px;border-radius:6px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.dtm-rows{display:flex;flex-direction:column;gap:10px;min-width:0}
.dtm-row{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-2);padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0}
.dtm-row-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0}
.dtm-avatar{width:28px;height:28px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;flex:none;border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1)}
.dtm-name{font-weight:600;font-size:13px;line-height:20px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:220px}
.dtm-pill{font-size:11px;line-height:17px;padding:1px 8px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);white-space:nowrap;display:inline-flex;align-items:center;gap:4px}
.dtm-dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}
.dtm-pill-ok{color:var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary)}
.dtm-pill-warn{color:var(--dsw-alias-state-warn-primary);border-color:var(--dsw-alias-state-warn-primary)}
.dtm-pill-bad{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}
.dtm-pill-idle{color:var(--dsw-alias-state-idle-primary);border-color:var(--dsw-alias-border-l2)}
.dtm-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.dtm-row-head .dtm-actions{margin-left:auto}
.dtm-btn{box-sizing:border-box;font:inherit;font-size:12px;line-height:18px;padding:4px 12px;border-radius:8px;min-height:28px;cursor:pointer;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);white-space:nowrap}
.dtm-btn:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.dtm-btn:disabled{opacity:.45;cursor:default}
.dtm-btn-primary{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.dtm-btn-danger{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}
.dtm-btn-ghost{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary);padding:4px 8px}
.dtm-btn-ghost:hover:not(:disabled){border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}
.dtm-failure{font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary);word-break:break-word}
.dtm-input{box-sizing:border-box;width:100%;padding:7px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px}
.dtm-input:focus,.dtm-textarea:focus{outline:none;border-color:var(--dsw-alias-brand-primary)}
.dtm-inline{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.dtm-inline .dtm-input{flex:1;min-width:220px;width:auto}
.dtm-profiles{display:flex;flex-direction:column;gap:6px}
.dtm-profile-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2)}
.dtm-textarea{box-sizing:border-box;width:100%;min-height:96px;resize:vertical;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:18px;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.dtm-note{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);margin:0}
.dtm-models-toolbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.dtm-models-toolbar .dtm-input{flex:1;min-width:180px;width:auto}
.dtm-models{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:2px 10px;max-height:340px;overflow:auto;padding:2px}
.dtm-check{display:flex;align-items:center;gap:8px;font-size:12px;line-height:20px;min-width:0;cursor:pointer;padding:3px 6px;border-radius:6px}
.dtm-check:hover{background:var(--dsw-alias-bg-layer-2)}
.dtm-check input{accent-color:var(--dsw-alias-brand-primary);margin:0;flex:none}
.dtm-check span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dtm-check code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;color:var(--dsw-alias-label-secondary);flex:none;opacity:.75}
.dtm-pill-btn{box-sizing:border-box;font:inherit;font-size:12px;line-height:18px;height:24px;padding:0 8px;border-radius:999px;cursor:pointer;border:1px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;gap:5px;white-space:nowrap;flex:none;transition:border-color .12s,color .12s}
.dtm-pill-btn:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.dtm-pill-btn-on{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.dtm-pill-btn-label{font-variant-numeric:tabular-nums;font-weight:600}
.dtm-cred-panel{box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-overlay);box-shadow:0 8px 28px rgba(0,0,0,.16);padding:10px 11px;display:flex;flex-direction:column;gap:8px;font-size:12px;line-height:17px;color:var(--dsw-alias-label-primary)}
.dtm-cred-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:-2px}
.dtm-cred-title{font-weight:600;font-size:11px;letter-spacing:.02em;color:var(--dsw-alias-label-secondary);text-transform:uppercase}
.dtm-cred-head-actions{display:flex;align-items:center;gap:2px}
.dtm-cred-icon{box-sizing:border-box;width:22px;height:22px;padding:0;border:none;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex:none}
.dtm-cred-icon:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.dtm-cred-icon:disabled{opacity:.45;cursor:default}
.dtm-cred-summary{display:flex;align-items:baseline;gap:5px;flex-wrap:wrap}
.dtm-cred-big{font-size:22px;line-height:26px;font-weight:650;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.dtm-cred-of{font-size:11px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.dtm-cred-warn{margin-left:auto;font-size:10px;color:var(--dsw-alias-state-warn-primary)}
.dtm-cred-empty{margin:0;padding:2px 0}
.dtm-cred-active{font-size:9px;line-height:13px;padding:0 4px;border-radius:4px;background:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-bg-overlay);font-weight:600;flex:none}
.dtm-cred-active-line{font-size:11px;line-height:15px;color:var(--dsw-alias-label-secondary);display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.dtm-cred-active-line b{color:var(--dsw-alias-label-primary);font-weight:600}
.dtm-cred-mode{font-size:9px;line-height:13px;padding:0 4px;border-radius:4px;border:1px solid var(--dsw-alias-border-l2)}
.dtm-cred-dot{width:5px;height:5px;border-radius:50%;flex:none;display:inline-block}
.dtm-cred-dot-ok{background:var(--dsw-alias-state-success-primary)}
.dtm-cred-dot-warn{background:var(--dsw-alias-state-warn-primary)}
.dtm-cred-dot-bad{background:var(--dsw-alias-state-error-primary)}
.dtm-cred-dot-idle{background:var(--dsw-alias-state-idle-primary)}
.dtm-cred-name{display:flex;align-items:center;gap:6px;min-width:0}
.dtm-cred-name-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dtm-cred-values{display:inline-flex;flex-direction:column;align-items:flex-end;gap:0;flex:none}
.dtm-cred-time{font-size:9px;line-height:12px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.dtm-cred-foot{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dtm-cred-rows{display:flex;flex-direction:column;gap:0;max-height:180px;overflow:auto}
.dtm-cred-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 0;border-bottom:1px solid var(--dsw-alias-border-l1);font-size:12px}
.dtm-cred-row:last-child{border-bottom:none}
.dtm-cred-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary)}
.dtm-cred-value{display:inline-flex;align-items:baseline;gap:3px;font-variant-numeric:tabular-nums;flex:none}
.dtm-cred-value b{font-weight:600}
.dtm-cred-unit{font-size:10px;color:var(--dsw-alias-label-secondary)}
.dtm-cred-error{font-size:10px;color:var(--dsw-alias-state-error-primary);max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dtm-cred-foot{font-size:10px;line-height:14px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;border-top:1px solid var(--dsw-alias-border-l1);padding-top:6px}
.dtm-mono-quiet{opacity:.55;text-decoration:line-through}
.dtm-select{box-sizing:border-box;font:inherit;font-size:12px;line-height:18px;height:26px;padding:0 6px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);max-width:190px;cursor:pointer}
.dtm-select:disabled{opacity:.5;cursor:default}
.dtm-active-mode{font-size:10px;line-height:14px;padding-left:4px;opacity:.8}
.dtm-expiring{color:var(--dsw-alias-state-warn-primary)}
.dtm-expiring b{color:var(--dsw-alias-state-warn-primary)}
.dtm-expiring-1d{color:var(--dsw-alias-state-error-primary);font-weight:600}
.dtm-tabs{display:flex;gap:2px;border-bottom:1px solid var(--dsw-alias-border-l1);margin-bottom:2px;overflow-x:auto}
.dtm-tab{box-sizing:border-box;font:inherit;font-size:12px;line-height:18px;padding:7px 11px;border:none;border-bottom:2px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;margin-bottom:-1px}
.dtm-tab:hover{color:var(--dsw-alias-label-primary)}
.dtm-tab-on{color:var(--dsw-alias-brand-primary);border-bottom-color:var(--dsw-alias-brand-primary);font-weight:600}
.dtm-tab-count{font-size:10px;line-height:14px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.dtm-tab-on .dtm-tab-count{color:var(--dsw-alias-brand-primary)}
.dtm-tabpanel{display:flex;flex-direction:column;gap:14px;min-width:0}
.dtm-tiers{display:flex;gap:6px;flex-wrap:wrap}
.dtm-chip{box-sizing:border-box;font:inherit;font-size:12px;line-height:18px;padding:3px 10px;border-radius:999px;min-height:26px;cursor:pointer;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;gap:6px}
.dtm-chip:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.dtm-chip-on{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2)}
.dtm-chip-count{font-size:10px;line-height:14px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.dtm-chip-on .dtm-chip-count{color:var(--dsw-alias-brand-primary)}
.dtm-model-group{display:flex;flex-direction:column;gap:6px;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l1)}
.dtm-model-group-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dtm-model-group-head .dtm-note{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dtm-check-rich{align-items:flex-start;padding:5px 6px;border-radius:8px}
.dtm-check-rich input{margin-top:2px}
.dtm-check-main{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1}
.dtm-check-name{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dtm-check-meta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:11px;line-height:16px}
.dtm-rate{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary);font-weight:600}
.dtm-rate-none{color:var(--dsw-alias-label-secondary);font-weight:400;font-style:italic}
.dtm-rate-unit{color:var(--dsw-alias-label-secondary)}
.dtm-tag{font-size:10px;line-height:15px;padding:0 5px;border-radius:5px;border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);white-space:nowrap}
.dtm-tag-sub{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary)}
.dtm-tag-quiet{border-color:transparent;background:var(--dsw-alias-bg-layer-2)}
.dtm-check-id{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;color:var(--dsw-alias-label-secondary);opacity:.7;flex:none;margin-top:2px;max-width:40%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dtm-pref{display:flex;align-items:center;gap:4px;font-size:10px;line-height:16px;color:var(--dsw-alias-label-secondary)}
.dtm-pref select{font:inherit;max-width:94px;padding:0 3px;border-radius:5px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary)}
.dtm-checkin{display:flex;flex-direction:column;gap:0}
.dtm-checkin-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:12px;line-height:18px;padding:7px 0;border-bottom:1px solid var(--dsw-alias-border-l1)}
.dtm-checkin-row:last-child{border-bottom:none}
.dtm-checkin-name{font-weight:600;min-width:80px;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dtm-checkin-row .dtm-actions{margin-left:auto}
.dtm-msg{font-size:12px;line-height:18px;padding:7px 11px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);word-break:break-word}
.dtm-msg-ok{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary)}
.dtm-msg-bad{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}
.dtm-msg-warn{border-color:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary)}
.dtm-sect{display:flex;flex-direction:column;gap:10px}
.dtm-details{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:0;min-width:0}
.dtm-details>summary{cursor:pointer;padding:12px 16px;font-size:13px;font-weight:600;line-height:20px;list-style:none;display:flex;align-items:center;gap:8px}
.dtm-details>summary::-webkit-details-marker{display:none}
.dtm-details>summary::before{content:"";width:0;height:0;border-left:5px solid currentColor;border-top:4px solid transparent;border-bottom:4px solid transparent;opacity:.6;transition:transform .15s}
.dtm-details[open]>summary::before{transform:rotate(90deg)}
.dtm-details-body{padding:0 16px 14px;display:flex;flex-direction:column;gap:10px}
`;

    const request = async (path, options) => {
      const response = await fetch(`${BASE}${path}`, {
        headers: { accept: "application/json", ...(options?.body === undefined ? {} : { "content-type": "application/json" }) },
        ...options,
      });
      const text = await response.text();
      let payload;
      try {
        payload = text === "" ? {} : JSON.parse(text);
      } catch {
        payload = { error: text.slice(0, 300) };
      }
      if (!response.ok) throw new Error(payload?.error ?? `HTTP ${response.status}`);
      return payload;
    };

    const pad = (value) => String(value).padStart(2, "0");

    const formatWhen = (iso) => {
      if (typeof iso !== "string" || iso === "") return "—";
      const when = new Date(iso);
      if (Number.isNaN(when.getTime())) return iso;
      return `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())} ${pad(when.getHours())}:${pad(when.getMinutes())}`;
    };

    const formatClock = (iso) => {
      const when = iso === undefined ? new Date() : new Date(iso);
      if (Number.isNaN(when.getTime())) return "—";
      return `${pad(when.getHours())}:${pad(when.getMinutes())}:${pad(when.getSeconds())}`;
    };

    /**
     * "刚刚 / 3 分钟前 / 2 小时前" for a reading timestamp.
     *
     * The credit panel is a live readout, so the useful question is "how stale is
     * this number", not "at which wall-clock second was it taken". Anything under
     * a minute reads as 刚刚, because the host's reading cache is 60 s anyway.
     *
     * Module scope, not a component local: the pill and the settings page both
     * want it, and a component-local copy is invisible to the other.
     */
    const elapsedLabel = (iso, t) => {
      if (typeof iso !== "string" || iso === "") return "—";
      const then = new Date(iso).getTime();
      if (!Number.isFinite(then)) return "—";
      const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
      if (seconds < 60) return t("composer.justNow");
      const minutes = Math.round(seconds / 60);
      if (minutes < 60) return `${minutes}${t("composer.minute")}${t("composer.ago")}`;
      const hours = Math.round(minutes / 60);
      if (hours < 24) return `${hours}${t("composer.hour")}${t("composer.ago")}`;
      const days = Math.round(hours / 24);
      return `${days}${t("composer.day")}${t("composer.ago")}`;
    };

    /** "3 天 4 小时" style remaining lifetime; null when the value is not a date. */
    const remaining = (iso) => {
      if (typeof iso !== "string" || iso === "") return null;
      const ms = new Date(iso).getTime() - Date.now();
      if (!Number.isFinite(ms)) return null;
      if (ms <= 0) return { text: "expired", tone: "bad" };
      const days = Math.floor(ms / 86400000);
      const hours = Math.floor((ms % 86400000) / 3600000);
      const minutes = Math.floor((ms % 3600000) / 60000);
      const text = days > 0 ? `${days}d ${hours}h` : hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
      return { text, tone: ms < 24 * 3600000 ? "warn" : "ok" };
    };

    const copyText = async (text) => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch {
        /* fall through to the legacy path */
      }
      try {
        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand("copy");
        area.remove();
        return ok;
      } catch {
        return false;
      }
    };

    function TraeMultiPanel(props) {
      const t = typeof props?.t === "function" ? props.t : (key) => zh[key] ?? key;
      const [state, setState] = React.useState(null);
      const [error, setError] = React.useState(null);
      const [busy, setBusy] = React.useState("");
      const [message, setMessage] = React.useState(null);
      const [pasted, setPasted] = React.useState("");
      const [profileDraft, setProfileDraft] = React.useState("");
      const [modelDraft, setModelDraft] = React.useState(null);
      const [effortDraft, setEffortDraft] = React.useState(null);
      const [contextDraft, setContextDraft] = React.useState(null);
      const [imageDraft, setImageDraft] = React.useState(null);
      const [modelQuery, setModelQuery] = React.useState("");
      const [onlyEnabled, setOnlyEnabled] = React.useState(false);
      const [tierFilter, setTierFilter] = React.useState("all");
      const [importOpen, setImportOpen] = React.useState(false);
      const [confirmDelete, setConfirmDelete] = React.useState("");
      const [copied, setCopied] = React.useState("");
      const [stamp, setStamp] = React.useState(new Date().toISOString());
      const [scanReport, setScanReport] = React.useState(null);
      const [activeTab, setActiveTab] = React.useState("overview");
      const busyRef = React.useRef("");
      busyRef.current = busy;

      const load = React.useCallback(async () => {
        try {
          const next = await request("/state", { method: "GET" });
          setState(next);
          setError(null);
          setStamp(new Date().toISOString());
        } catch (failure) {
          setError(failure?.message ?? String(failure));
        }
      }, []);

      React.useEffect(() => {
        void load();
        const timer = setInterval(() => {
          // Never poll over an in-flight action: the response of that action is
          // what the page should end up showing.
          if (busyRef.current !== "") return;
          if (typeof document !== "undefined" && document.hidden) return;
          void load();
        }, REFRESH_MS);
        return () => clearInterval(timer);
      }, [load]);

      const run = async (key, task) => {
        setBusy(key);
        setMessage(null);
        try {
          const result = await task();
          if (result !== undefined) setMessage(result);
        } catch (failure) {
          setMessage({ tone: "bad", text: failure?.message ?? String(failure) });
        } finally {
          setBusy("");
          void load();
        }
      };

      const onImport = () =>
        run("import", async () => {
          if (pasted.trim() === "") throw new Error(t("label.placeholder"));
          let payload;
          try {
            payload = JSON.parse(pasted);
          } catch (failure) {
            throw new Error(`JSON: ${failure?.message ?? String(failure)}`);
          }
          const result = await request("/import", { method: "POST", body: JSON.stringify(payload) });
          setPasted("");
          if (result?.state) setState(result.state);
          const imported = Array.isArray(result?.imported) ? result.imported.length : 0;
          const rejected = Array.isArray(result?.rejected) ? result.rejected : [];
          return {
            tone: imported > 0 ? "ok" : "bad",
            text:
              imported > 0
                ? `${t("msg.imported")} ${imported}${rejected.length > 0 ? ` · ${rejected.length} ${t("msg.rejected")}: ${rejected.join("; ")}` : ""}`
                : `${t("msg.noAccount")}: ${rejected.join("; ")}`,
          };
        });

      const onDelete = (account) =>
        run(`delete:${account.id}`, async () => {
          const result = await request("/delete", { method: "POST", body: JSON.stringify({ accountId: account.id }) });
          if (result?.state) setState(result.state);
          setConfirmDelete("");
          return { tone: "ok", text: `${t("msg.deleted")} ${account.name}` };
        });

      const onRenew = (account) =>
        run(`renew:${account.id}`, async () => {
          const result = await request("/refresh", {
            method: "POST",
            body: JSON.stringify({ accountId: account.id, force: true }),
          });
          if (result?.state) setState(result.state);
          const failed = Array.isArray(result?.failed) ? result.failed : [];
          return failed.length === 0
            ? { tone: "ok", text: `${t("msg.renewed")} ${account.name}` }
            : { tone: "bad", text: `${t("msg.renewFailed")} ${failed.join("; ")}` };
        });

      const probeText = (account, probe) => {
        const ok = probe.ok === true || (probe.status === 200 && !probe.error);
        return {
          ok,
          tone: ok ? "ok" : "bad",
          text: `${t("msg.tested")} ${account.name}: HTTP ${probe.status ?? 0}${probe.ms === undefined ? "" : ` · ${probe.ms}ms`}${
            probe.error ? ` · ${probe.error}` : ""
          }${!ok && probe.bodyHead ? ` · ${String(probe.bodyHead).slice(0, 240)}` : ""}`,
        };
      };

      const onTest = (account) =>
        run(`test:${account.id}`, async () => {
          const result = await request("/test", { method: "POST", body: JSON.stringify({ accountId: account.id }) });
          if (result?.state) setState(result.state);
          const verdict = probeText(account, result?.result ?? {});
          return { tone: verdict.tone, text: verdict.text };
        });

      const onTestAll = () =>
        run("test:all", async () => {
          const rows = Array.isArray(state?.accounts) ? state.accounts : [];
          if (rows.length === 0) throw new Error(t("msg.noAccount"));
          const failures = [];
          let ok = 0;
          let lastState;
          for (const account of rows) {
            try {
              const result = await request("/test", { method: "POST", body: JSON.stringify({ accountId: account.id }) });
              lastState = result?.state ?? lastState;
              const verdict = probeText(account, result?.result ?? {});
              if (verdict.ok) ok += 1;
              else failures.push(verdict.text);
            } catch (failure) {
              failures.push(`${account.name}: ${failure?.message ?? String(failure)}`);
            }
          }
          if (lastState) setState(lastState);
          return {
            tone: failures.length === 0 ? "ok" : "bad",
            text: `${t("msg.testAllDone")} · ${ok}/${rows.length}${failures.length === 0 ? "" : ` · ${failures.join("; ")}`}`,
          };
        });

      /**
       * Scan this machine's Trae clients and report what the pass actually changed.
       *
       * "scanned 3 directories" says nothing about whether the click did anything,
       * so every directory is classified against the pool the page held BEFORE the
       * call: an account id that was already there is "known", one that was not is
       * "added". The result is kept in a panel instead of a one-line message,
       * because a directory that could not be read is the reason a login the user
       * expects is still missing — that reason must survive longer than a toast.
       */
      /** Pin a billing account, or clear the pin with `null` for automatic. */
      const onPickAccount = (accountId) =>
        run("account", async () => {
          const result = await request("/account", { method: "POST", body: JSON.stringify({ accountId }) });
          if (result?.state) setState(result.state);
          const name = accounts.find((account) => account.id === accountId)?.name ?? "";
          return {
            tone: "ok",
            text: accountId === null ? t("msg.accountAuto") : `${t("msg.accountPinned")}: ${name}`,
          };
        });

      const onLaunchLogin = (account) =>
        run(account ? `relogin:${account.id}` : "launch-login", async () => {
          const payload = account ? { accountId: account.id } : {};
          const result = await request("/launch-login", { method: "POST", body: JSON.stringify(payload) });
          if (result?.state) setState(result.state);
          const who = account?.name ? ` (${account.name})` : "";
          const did = result?.deviceId ? ` ${result.deviceId})` : ")";
          return {
            tone: "ok",
            text: `${t("msg.loginLaunched")}${who} · ${t("msg.loginLaunchedHint")}${did}`,
          };
        });

      const onScan = () =>
        run("scan", async () => {
          const before = new Set((Array.isArray(state?.accounts) ? state.accounts : []).map((account) => account.id));
          const result = await request("/scan", { method: "POST", body: JSON.stringify({}) });
          if (result?.state) setState(result.state);
          const found = Array.isArray(result?.scanned) ? result.scanned : [];
          const skipped = Array.isArray(result?.skipped) ? result.skipped : [];
          const added = found.filter((row) => !before.has(row.accountId));
          const known = found.filter((row) => before.has(row.accountId));
          const duplicates = skipped.filter((row) => String(row.reason ?? "").startsWith("duplicate login"));
          const blocked = skipped.filter((row) => !String(row.reason ?? "").startsWith("duplicate login"));
          setScanReport({
            at: new Date().toISOString(),
            dirs: result?.dirs ?? 0,
            added,
            known,
            blocked,
            duplicates,
          });
          return {
            tone: added.length > 0 ? "ok" : known.length > 0 ? "ok" : "bad",
            text:
              added.length > 0
                ? `${t("msg.rescanDone")} · +${added.length} ${t("msg.scanAdded")}`
                : `${t("msg.scanDone")} · ${t("msg.scanNoNew")} (${known.length} ${t("msg.scanKnown")})`,
          };
        });

      /**
       * Pull a fresh model list from trae.cn right now.
       *
       * Distinct from `/refresh` (which renews tokens): this one re-runs catalog
       * discovery and reports what came back, including the upstream failures that
       * made a pass fall back to the static list. It also resets the automatic
       * timer's clock, because the answer is now current.
       */
      const onRefreshModels = () =>
        run("models:refresh", async () => {
          const result = await request("/models/refresh", { method: "POST", body: JSON.stringify({}) });
          if (result?.state) setState(result.state);
          const failures = Array.isArray(result?.failures) ? result.failures : [];
          return {
            tone: result?.models > 0 ? "ok" : "bad",
            text:
              `${t("msg.modelsRefreshed")} · ${result?.models ?? 0} ${t("label.modelsAll")}` +
              ` / ${result?.offered ?? 0} ${t("label.offeredCount")}` +
              (result?.viaAccount ? ` · via ${result.viaAccount}` : "") +
              (failures.length === 0 ? "" : ` · ${failures.join("; ")}`),
          };
        });

      const onRediscover = () =>
        run("refresh", async () => {
          const result = await request("/refresh", { method: "POST", body: JSON.stringify({}) });
          if (result?.state) setState(result.state);
          return {
            tone: "ok",
            text: `${t("label.catalog")}: ${result?.state?.models ? (result.state.models.all ?? []).length : 0} ${t("label.modelsUnit")}`,
          };
        });

      const onAddProfile = () =>
        run("profile:add", async () => {
          const dir = profileDraft.trim();
          if (dir === "") throw new Error(t("msg.profileEmpty"));
          const result = await request("/profiles", { method: "POST", body: JSON.stringify({ dir }) });
          if (result?.state) setState(result.state);
          setProfileDraft("");
          return { tone: "ok", text: `${t("msg.profileAdded")}: ${dir}` };
        });

      const onRemoveProfile = (dir) =>
        run(`profile:remove:${dir}`, async () => {
          const result = await request("/profiles", { method: "POST", body: JSON.stringify({ remove: dir }) });
          if (result?.state) setState(result.state);
          return { tone: "ok", text: `${t("msg.profileRemoved")}: ${dir}` };
        });

      const onCopy = async (label, value) => {
        const ok = await copyText(value);
        if (!ok) {
          setMessage({ tone: "bad", text: t("msg.copyFailed") });
          return;
        }
        setCopied(label);
        setTimeout(() => setCopied((current) => (current === label ? "" : current)), 1500);
      };

      const allModels = Array.isArray(state?.models?.all) ? state.models.all : [];
      const selection = Array.isArray(state?.models?.selection) ? state.models.selection : null;
      // null = never chosen (everything offered); a list = exactly those; [] = none.
      const ticked = modelDraft ?? (selection === null ? allModels.map((model) => model.id) : selection);
      const tickedSet = new Set(ticked);
      const imageSelected = new Set(imageDraft ?? state?.models?.imageModelIds ?? []);
      const toggleImageModel = (id, checked) => {
        const next = new Set(imageDraft ?? state?.models?.imageModelIds ?? []);
        if (checked) next.add(id);
        else next.delete(id);
        setImageDraft([...next]);
      };

      const toggleModel = (id) => {
        const next = new Set(tickedSet);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setModelDraft(allModels.map((model) => model.id).filter((value) => next.has(value)));
      };

      const onSelectAll = () => setModelDraft(allModels.map((model) => model.id));
      const onSelectNone = () => setModelDraft([]);

      const onSaveModels = () =>
        run("models", async () => {
          const ids = modelDraft ?? ticked;
          const result = await request("/models", {
            method: "POST",
            body: JSON.stringify({ enabledModelIds: ids }),
          });
          if (result?.state) setState(result.state);
          setModelDraft(null);
          return { tone: "ok", text: `${t("msg.modelsSaved")} · ${ids.length}/${allModels.length}` };
        });

      const onResetModels = () =>
        run("models:reset", async () => {
          const result = await request("/models", { method: "POST", body: JSON.stringify({ enabledModelIds: null }) });
          if (result?.state) setState(result.state);
          setModelDraft(null);
          return { tone: "ok", text: t("msg.modelsReset") };
        });

      const onSavePreferences = () =>
        run("models:preferences", async () => {
          const result = await request("/models/preferences", {
            method: "POST",
            body: JSON.stringify({
              thinkingEfforts: effortDraft ?? {},
              contextBudgets: contextDraft ?? {},
              imageModelIds: imageDraft ?? state?.models?.imageModelIds ?? [],
            }),
          });
          if (result?.state) setState(result.state);
          setEffortDraft(null);
          setContextDraft(null);
          setImageDraft(null);
          return { tone: "ok", text: t("msg.prefsSaved") };
        });

      const onCheckin = (account) =>
        run(`checkin:${account.id ?? "all"}`, async () => {
          const body = account?.id === undefined ? { force: true } : { accountId: account.id, force: true };
          const result = await request("/checkin", { method: "POST", body: JSON.stringify(body) });
          if (result?.state) setState(result.state);
          const results = Array.isArray(result?.results) ? result.results : result?.result ? [result.result] : [];
          const ok = results.filter((item) => item.outcome === "claimed" || item.outcome === "already").length;
          const bad = results.filter((item) => item.outcome !== "claimed" && item.outcome !== "already");
          return {
            tone: bad.length === 0 ? "ok" : "bad",
            text:
              `${t("msg.checkinDone")} · ${ok}/${results.length}` +
              (bad.length === 0 ? "" : ` · ${bad.map((item) => `${item.message ?? item.outcome}`).join("; ")}`),
          };
        });

      const accounts = Array.isArray(state?.accounts) ? state.accounts : [];
      const deviceConflicts = Array.isArray(state?.deviceConflicts) ? state.deviceConflicts : [];
      const profileList = Array.isArray(state?.profileDirs) ? state.profileDirs : [];
      const checkinRows = Array.isArray(state?.checkin?.rows) ? state.checkin.rows : [];
      const checkinOf = (accountId) => checkinRows.find((item) => item.accountId === accountId);
      const readyCount = accounts.filter((account) => !account.cooling && !account.lastFailure).length;
      const claimedCount = checkinRows.filter((row) => row.outcome === "claimed" || row.outcome === "already").length;

      const query = modelQuery.trim().toLowerCase();
      const matchesQuery = (model) =>
        query === "" || `${model.name ?? ""} ${model.id ?? ""}`.toLowerCase().includes(query);
      const passesTier = (model) => tierFilter === "all" || (model.source ?? "legacy") === tierFilter;
      const visibleModels = allModels.filter((model) => {
        if (onlyEnabled && !tickedSet.has(model.id)) return false;
        if (!passesTier(model)) return false;
        return matchesQuery(model);
      });
      // Group by WHAT THE MODEL IS, because that decides both who bills you and
      // whether the row belongs in a chat picker at all. Official and legacy rows
      // spent Trae credits; custom rows spend the user's own provider key and no
      // credits; internal rows are the client's plumbing.
      const sourceOf = (model) => model.source ?? "legacy";
      const countBy = (source) => allModels.filter((model) => sourceOf(model) === source).length;
      // Inside a group the rows are ordered by what they cost, cheapest first —
      // that is the question someone paying credits actually asks.
      const priceOf = (model) => (typeof model.creditRate === "number" ? model.creditRate : Number.POSITIVE_INFINITY);
      const groups = [
        { key: "official", title: t("label.tierOfficial"), hint: t("label.tierOfficialHint") },
        { key: "legacy", title: t("label.tierLegacy"), hint: t("label.tierLegacyHint") },
        { key: "internal", title: t("label.tierInternal"), hint: t("label.tierInternalHint") },
        { key: "custom", title: t("label.tierCustom"), hint: t("label.tierCustomHint") },
      ]
        .map((group) => ({
          ...group,
          rows: visibleModels.filter((model) => sourceOf(model) === group.key).slice().sort((a, b) => priceOf(a) - priceOf(b)),
        }))
        .filter((group) => group.rows.length > 0);

      const phase = state?.phase;
      const phaseMessage = typeof phase === "string" && phase !== "ready" ? t(`phase.${phase}`) : undefined;
      const showPhase = phaseMessage !== undefined && phaseMessage !== `phase.${phase}` ? phaseMessage : undefined;

      const header = h(
        "div",
        { className: "dtm-head" },
        h(
          "div",
          { className: "dtm-head-main" },
          h("h3", { className: "dtm-title" }, t("page.title")),
          h("p", { className: "dtm-desc" }, t("page.desc")),
        ),
        h(
          "div",
          { className: "dtm-actions" },
          h(
            "button",
            {
              type: "button",
              className: "dtm-btn dtm-btn-primary",
              disabled: busy !== "",
              title: t("label.launchLoginHint"),
              onClick: () => void onLaunchLogin(),
            },
            busy === "launch-login" ? t("msg.launchingLogin") : t("action.launchLogin"),
          ),
          h(
            "button",
            {
              type: "button",
              className: "dtm-btn",
              disabled: busy !== "",
              title: t("label.scanHint"),
              onClick: onScan,
            },
            busy === "scan" ? t("msg.scanning") : t("action.scanAccounts"),
          ),
          h(
            "button",
            {
              type: "button",
              className: "dtm-btn",
              disabled: busy !== "",
              onClick: () => {
                setBusy("load");
                void load().finally(() => setBusy(""));
              },
            },
            busy === "load" ? t("page.refreshing") : t("action.refresh"),
          ),
          h(
            "button",
            { type: "button", className: "dtm-btn", disabled: busy !== "" || accounts.length === 0, onClick: onTestAll },
            busy === "test:all" ? t("page.loading") : t("action.testAll"),
          ),
        ),
      );

      const kpis = h(
        "div",
        { className: "dtm-kpis" },
        h(
          "div",
          { className: "dtm-kpi" },
          h("span", { className: "dtm-kpi-label" }, t("label.readyCount")),
          h("span", { className: "dtm-kpi-value" }, `${readyCount}/${accounts.length}`),
          h("span", { className: "dtm-kpi-sub" }, state?.aggregateProvider ?? "—"),
        ),
        h(
          "div",
          { className: "dtm-kpi" },
          h("span", { className: "dtm-kpi-label" }, t("label.modelsOn")),
          h("span", { className: "dtm-kpi-value" }, String(ticked.length)),
          h("span", { className: "dtm-kpi-sub" }, `${t("label.modelsAll")} ${allModels.length}`),
        ),
        h(
          "div",
          { className: "dtm-kpi" },
          h("span", { className: "dtm-kpi-label" }, t("label.profilesCount")),
          h("span", { className: "dtm-kpi-value" }, String(profileList.length)),
          h("span", { className: "dtm-kpi-sub" }, profileList.length > 0 ? t("label.profilesSub") : t("label.deviceOff")),
        ),
        h(
          "div",
          { className: "dtm-kpi" },
          h("span", { className: "dtm-kpi-label" }, t("label.checkinCount")),
          h("span", { className: "dtm-kpi-value" }, `${claimedCount}/${accounts.length}`),
          h("span", { className: "dtm-kpi-sub" }, state?.checkin?.day ?? "—"),
        ),
      );

      const accountRows = h(
        "div",
        { className: "dtm-rows" },
        accounts.length === 0
          ? h(
              "div",
              { className: "dtm-sect" },
              h("p", { className: "dtm-note" }, t("label.empty")),
              h("p", { className: "dtm-note" }, t("label.emptyHint")),
              h(
                "div",
                { className: "dtm-actions" },
                h(
                  "button",
                  {
                    type: "button",
                    className: "dtm-btn dtm-btn-primary",
                    disabled: busy !== "",
                    title: t("label.launchLoginHint"),
                    onClick: () => void onLaunchLogin(),
                  },
                  busy === "launch-login" ? t("msg.launchingLogin") : t("action.launchLogin"),
                ),
              ),
            )
          : accounts.map((account) => {
              const checkinRow = checkinOf(account.id);
              const conflictPeers = Array.isArray(account.deviceConflictWith) ? account.deviceConflictWith : [];
              const hasConflict = conflictPeers.length > 0;
              const hasInvalidDevice = account.invalidDevice === true;
              const isRateLimited =
                typeof account.lastFailure === "string" &&
                (/^HTTP 429\b/i.test(account.lastFailure) || account.lastFailure.includes("soft_rate"));
              const tone = account.cooling ? "warn" : account.lastFailure ? "bad" : hasConflict || hasInvalidDevice ? "warn" : "ok";
              const statusText = account.cooling ? t("label.cooling") : account.lastFailure ? t("label.failed") : t("label.ok");
              const left = remaining(account.tokenExpiresAt);
              const tokenLine = formatWhen(account.tokenExpiresAt);
              const checkinTone =
                checkinRow === undefined
                  ? "idle"
                  : checkinRow.outcome === "claimed" || checkinRow.outcome === "already"
                    ? "ok"
                    : checkinRow.outcome === "busy" || checkinRow.outcome === "disabled"
                      ? "warn"
                      : "bad";
              const deleting = confirmDelete === account.id;
              return h(
                "div",
                { className: "dtm-row", key: account.id },
                h(
                  "div",
                  { className: "dtm-row-head" },
                  h("span", { className: "dtm-avatar" }, String(account.name ?? account.short ?? "?").slice(0, 1).toUpperCase()),
                  h("span", { className: "dtm-name", title: account.name ?? "" }, account.name ?? account.short),
                  account.active === true
                    ? h(
                        "span",
                        { className: "dtm-pill dtm-pill-warn", title: t("label.activeHint") },
                        h("i", { className: "dtm-dot" }),
                        t("label.activeAccount"),
                      )
                    : null,
                  h("span", { className: `dtm-pill dtm-pill-${tone}` }, h("i", { className: "dtm-dot" }), statusText),
                  hasConflict
                    ? h(
                        "span",
                        {
                          className: "dtm-pill dtm-pill-bad",
                          title: `${t("label.deviceConflictRow")}: ${conflictPeers.join(", ")}`,
                        },
                        h("i", { className: "dtm-dot" }),
                        t("label.deviceConflict"),
                      )
                    : null,
                  hasInvalidDevice
                    ? h(
                        "span",
                        {
                          className: "dtm-pill dtm-pill-bad",
                          title: t("label.invalidDeviceHint"),
                        },
                        h("i", { className: "dtm-dot" }),
                        t("label.invalidDevice"),
                      )
                    : null,
                  h(
                    "button",
                    {
                      type: "button",
                      className: "dtm-btn dtm-btn-ghost",
                      title: `${t("action.copy")} ${account.provider}`,
                      onClick: () => void onCopy(account.provider, account.provider),
                    },
                    h("code", { className: "dtm-mono" }, account.provider),
                    copied === account.provider ? ` ${t("action.copied")}` : "",
                  ),
                  h(
                    "div",
                    { className: "dtm-actions" },
                    hasConflict || hasInvalidDevice || account.lastFailure
                      ? h(
                          "button",
                          {
                            type: "button",
                            className:
                              hasConflict || hasInvalidDevice || !isRateLimited ? "dtm-btn dtm-btn-primary" : "dtm-btn",
                            disabled: busy !== "",
                            title: t("label.launchLoginHint"),
                            onClick: () => void onLaunchLogin(account),
                          },
                          busy === `relogin:${account.id}` ? t("msg.launchingLogin") : t("action.reloginIsolated"),
                        )
                      : null,
                    h(
                      "button",
                      { type: "button", className: "dtm-btn", disabled: busy !== "", onClick: () => void onTest(account) },
                      busy === `test:${account.id}` ? t("page.loading") : t("action.test"),
                    ),
                    h(
                      "button",
                      { type: "button", className: "dtm-btn", disabled: busy !== "", onClick: () => void onRenew(account) },
                      busy === `renew:${account.id}` ? t("page.loading") : t("action.renew"),
                    ),
                    h(
                      "button",
                      {
                        type: "button",
                        className: "dtm-btn",
                        disabled: busy !== "",
                        onClick: () => void onCheckin({ id: account.id }),
                      },
                      busy === `checkin:${account.id}` ? t("page.loading") : t("action.checkin"),
                    ),
                    deleting
                      ? h(
                          "button",
                          { type: "button", className: "dtm-btn dtm-btn-danger", disabled: busy !== "", onClick: () => void onDelete(account) },
                          busy === `delete:${account.id}` ? t("page.loading") : t("action.confirm"),
                        )
                      : h(
                          "button",
                          { type: "button", className: "dtm-btn dtm-btn-ghost", disabled: busy !== "", onClick: () => setConfirmDelete(account.id) },
                          t("action.delete"),
                        ),
                    deleting
                      ? h("button", { type: "button", className: "dtm-btn dtm-btn-ghost", onClick: () => setConfirmDelete("") }, t("action.cancel"))
                      : null,
                  ),
                ),
                h(
                  "div",
                  { className: "dtm-meta" },
                  account.remaining === undefined
                    ? null
                    : h("span", null, `${t("composer.remaining")}: `, h("b", null, `${Math.round(account.remaining)} / ${Math.round(account.total ?? 0)}`)),
                  account.expiring3d === undefined || account.expiring3d === 0
                    ? null
                    : h(
                        "span",
                        { className: "dtm-expiring" },
                        `${t("label.expiring3d")}: `,
                        h("b", null, String(Math.round(account.expiring3d))),
                        account.expiring1d === undefined || account.expiring1d === 0
                          ? null
                          : h("span", { className: "dtm-expiring-1d" }, ` · ${t("label.expiring1d")} ${Math.round(account.expiring1d)}`),
                      ),
                  h("span", null, `${t("label.token")}: `, h("b", null, tokenLine)),
                  left === null
                    ? null
                    : h(
                        "span",
                        { className: `dtm-pill dtm-pill-${left.tone}`, title: t("label.tokenLeft") },
                        left.text === "expired" ? t("label.expired") : `${t("label.tokenLeft")} ${left.text}`,
                      ),
                  account.deviceId === undefined
                    ? null
                    : h("span", { title: account.deviceId }, `${t("label.device")}: `, h("b", null, account.deviceId)),
                ),
                h(
                  "div",
                  { className: "dtm-meta" },
                  h(
                    "span",
                    { title: account.profileDir ?? "" },
                    `${t("label.profile")}: `,
                    h("code", { className: "dtm-mono" }, account.profileDir ?? t("label.profileMissing")),
                  ),
                  h(
                    "span",
                    { title: checkinRow?.message ?? "" },
                    `${t("label.checkin")}: `,
                    h("span", { className: `dtm-pill dtm-pill-${checkinTone}` }, checkinRow === undefined ? t("label.checkinNever") : t(`label.checkinOutcome.${checkinRow.outcome}`)),
                    checkinRow?.credits === undefined ? null : h("b", null, ` +${checkinRow.credits}`),
                  ),
                ),
                hasConflict
                  ? h(
                      "div",
                      { className: "dtm-failure" },
                      `${t("label.deviceConflictRow")}: ${conflictPeers.join("、")} (${account.deviceId ?? ""})`,
                    )
                  : null,
                hasInvalidDevice ? h("div", { className: "dtm-failure" }, t("label.invalidDeviceHint")) : null,
                account.lastFailure ? h("div", { className: "dtm-failure" }, account.lastFailure) : null,
              );
            }),
      );

      const accountsCard = h(
        "div",
        { className: "dtm-card" },
        h(
          "div",
          { className: "dtm-card-head" },
          h(
            "h3",
            { className: "dtm-card-title" },
            t("label.accounts"),
            h("span", { className: "dtm-count" }, String(accounts.length)),
          ),
          state?.activeAccount?.name === undefined
            ? null
            : h(
                "div",
                { className: "dtm-actions" },
                h(
                  "span",
                  { className: `dtm-pill dtm-pill-${state.activeAccount.mode === "pinned" ? "warn" : "ok"}` },
                  h("i", { className: "dtm-dot" }),
                  `${t("label.activeAccount")}: ${state.activeAccount.name}`,
                  h(
                    "span",
                    { className: "dtm-active-mode" },
                    state.activeAccount.mode === "pinned" ? t("label.activePinned") : t("label.activeAuto"),
                  ),
                ),
                h(
                  "select",
                  {
                    className: "dtm-select",
                    value: state.activeAccount.mode === "pinned" ? state.activeAccount.id : "",
                    disabled: busy !== "",
                    title: t("label.activeHint"),
                    onChange: (event) => void onPickAccount(event.target.value === "" ? null : event.target.value),
                  },
                  h("option", { value: "" }, t("label.useAuto")),
                  ...accounts.map((account) =>
                    h("option", { value: account.id, key: account.id }, account.name ?? account.short),
                  ),
                ),
              ),
        ),
        accountRows,
      );

      const modelCard = h(
        "div",
        { className: "dtm-card" },
        h(
          "div",
          { className: "dtm-card-head" },
          h(
            "h3",
            { className: "dtm-card-title" },
            t("label.models"),
            h("span", { className: "dtm-count" }, `${ticked.length}/${allModels.length}`),
          ),
          h(
            "div",
            { className: "dtm-actions" },
            h("button", { type: "button", className: "dtm-btn", disabled: busy !== "", onClick: onSelectAll }, t("action.selectAll")),
            h("button", { type: "button", className: "dtm-btn", disabled: busy !== "", onClick: onSelectNone }, t("action.selectNone")),
            h(
              "button",
              { type: "button", className: "dtm-btn", disabled: busy !== "", onClick: onRefreshModels },
              busy === "models:refresh" ? t("msg.refreshingModels") : t("action.refreshModels"),
            ),
            h(
              "button",
              { type: "button", className: "dtm-btn dtm-btn-ghost", disabled: busy !== "", onClick: onResetModels },
              busy === "models:reset" ? t("page.loading") : t("action.resetModels"),
            ),
            h(
              "button",
              { type: "button", className: "dtm-btn dtm-btn-primary", disabled: busy !== "" || modelDraft === null, onClick: onSaveModels },
              busy === "models" ? t("page.loading") : t("action.saveModels"),
            ),
            h(
              "button",
              {
                type: "button",
                className: "dtm-btn dtm-btn-primary",
                disabled: busy !== "" || (effortDraft === null && contextDraft === null && imageDraft === null),
                onClick: onSavePreferences,
              },
              busy === "models:preferences" ? t("page.loading") : t("label.savePrefs"),
            ),
          ),
        ),
        h("p", { className: "dtm-note" }, t("label.modelsHint")),
        h("p", { className: "dtm-note" }, t("label.prefsHint")),
        h(
          "div",
          { className: "dtm-meta" },
          state?.catalog?.officialOnly === false
            ? null
            : h("span", null, `${t("label.officialOnly")} · `, h("b", null, t("label.officialOnlyHint"))),
          h(
            "span",
            null,
            `${t("label.offeredCount")}: `,
            // A model is "offered" when it is official (so the picker may show it)
            // AND the user left it ticked. `visibleModels` already applies the
            // search/tier filters, so counting it here would report the grid on
            // screen instead of what the picker really offers.
            h("b", null, `${allModels.filter((model) => (model.source ?? "official") === "official" && tickedSet.has(model.id)).length}/${allModels.length}`),
          ),
          state?.catalog?.refreshedAt === undefined
            ? null
            : h("span", null, `${t("page.updatedAt")}: `, h("b", null, formatWhen(state.catalog.refreshedAt))),
          state?.catalog?.nextRefreshAt === undefined
            ? null
            : h("span", null, `${t("label.nextRefresh")}: `, h("b", null, formatWhen(state.catalog.nextRefreshAt))),
          state?.catalog?.intervalMinutes === undefined
            ? null
            : h("span", null, `${t("label.refreshEvery")}: `, h("b", null, `${state.catalog.intervalMinutes} min`)),
        ),
        allModels.length === 0
          ? h("p", { className: "dtm-note" }, t("label.empty"))
          : h(
              "div",
              { className: "dtm-models-toolbar" },
              h("input", {
                className: "dtm-input",
                type: "search",
                placeholder: t("label.modelSearch"),
                value: modelQuery,
                onChange: (event) => setModelQuery(event.target.value),
              }),
              h(
                "label",
                { className: "dtm-check" },
                h("input", { type: "checkbox", checked: onlyEnabled, onChange: () => setOnlyEnabled((value) => !value) }),
                h("span", null, t("label.onlyEnabled")),
              ),
              h("span", { className: "dtm-note" }, `${visibleModels.length}/${allModels.length}`),
            ),
        allModels.length === 0
          ? null
          : h(
              "div",
              { className: "dtm-tiers" },
              ...[
                { key: "all", label: t("label.filterAll"), count: allModels.length },
                { key: "official", label: t("label.tierOfficial"), count: countBy("official") },
                { key: "legacy", label: t("label.tierLegacy"), count: countBy("legacy") },
                { key: "internal", label: t("label.tierInternal"), count: countBy("internal") },
                { key: "custom", label: t("label.tierCustom"), count: countBy("custom") },
              ].map((chip) =>
                h(
                  "button",
                  {
                    type: "button",
                    key: chip.key,
                    className: `dtm-chip${tierFilter === chip.key ? " dtm-chip-on" : ""}`,
                    onClick: () => setTierFilter(chip.key),
                  },
                  chip.label,
                  h("span", { className: "dtm-chip-count" }, String(chip.count)),
                ),
              ),
            ),
        allModels.length === 0
          ? null
          : groups.length === 0
            ? h("p", { className: "dtm-note" }, t("msg.noModelMatch"))
            : groups.map((group) =>
                h(
                  "div",
                  { className: "dtm-model-group", key: group.tier },
                  h(
                    "div",
                    { className: "dtm-model-group-head" },
                    h(
                      "span",
                      { className: `dtm-pill dtm-pill-${group.key === "official" ? "ok" : "idle"}` },
                      group.title,
                    ),
                    h("span", { className: "dtm-count" }, String(group.rows.length)),
                    // Only say "no credits" when it is TRUE for the whole group.
                    // Internal helpers are not uniformly free: this machine's
                    // directory rates aquila at 0.4 and browser_use_subagent at
                    // 0.13, so the tag is derived from the rows, not assumed.
                    group.rows.every((model) => model.billed === false)
                      ? h("span", { className: "dtm-tag dtm-tag-quiet" }, t("label.noBilling"))
                      : group.rows.every((model) => model.billed === true)
                        ? h("span", { className: "dtm-tag dtm-tag-quiet" }, t("label.billedYes"))
                        : null,
                    h("span", { className: "dtm-note" }, group.hint),
                  ),
                  h(
                    "div",
                    { className: "dtm-models" },
                    group.rows.map((model) =>
                      h(
                        "label",
                        { className: "dtm-check dtm-check-rich", key: model.id, title: model.id },
                        h("input", {
                          type: "checkbox",
                          checked: tickedSet.has(model.id),
                          onChange: () => toggleModel(model.id),
                        }),
                        h(
                          "span",
                          { className: "dtm-check-main" },
                          h("span", { className: "dtm-check-name" }, model.name ?? model.id),
                          h(
                            "span",
                            { className: "dtm-check-meta" },
                            typeof model.creditRate === "number"
                              ? h("b", { className: "dtm-rate" }, String(model.creditRate))
                              : h("span", { className: "dtm-rate dtm-rate-none" }, t("label.creditUnknown")),
                            h("span", { className: "dtm-rate-unit" }, t("label.creditRate")),
                            typeof model.memberRate === "number"
                              ? h(
                                  "span",
                                  {
                                    className: "dtm-tag dtm-tag-sub",
                                    title: `${t("label.memberRate")} ${model.memberBefore ?? "?"} → ${model.memberRate}${typeof model.memberDiscountPercent === "number" ? ` (${model.memberDiscountPercent}%)` : ""}`,
                                  },
                                  `${t("label.memberRate")} ${model.memberRate}`,
                                )
                              : null,
                            model.current && typeof model.current.discountPercent === "number" && model.current.discountPercent < 100
                              ? h(
                                  "span",
                                  {
                                    className: "dtm-tag",
                                    // `discountPercent` is a PAY RATIO in percent: 25 means you
                                    // pay 25% (二五折), so it is rendered as written — dividing
                                    // it by ten would claim a 2.5折 discount that does not exist.
                                    title: `${t("label.fullRate")} ${model.current.beforeRate ?? "?"} → ${model.current.rate ?? "?"}`,
                                  },
                                  `${model.current.discountPercent}%`,
                                )
                              : null,
                            model.promoKey === "off_peak_discount" || model.promoKey === "off_peak_member_discount_18_9"
                              ? h("span", { className: "dtm-tag dtm-tag-quiet" }, t("label.promoOffPeak"))
                              : null,
                          ),
                          h(
                            "span",
                            { className: "dtm-check-meta" },
                            typeof model.contextWindow === "number"
                              ? h(
                                  "span",
                                  { className: "dtm-tag dtm-tag-quiet", title: t("label.contextWindow") },
                                  `${t("label.contextWindow")} ${model.contextWindow >= 1000 ? `${Math.round(model.contextWindow / 1000)}K` : model.contextWindow}`,
                                )
                              : null,
                            typeof model.maxContextWindow === "number"
                              ? h(
                                  "span",
                                  { className: "dtm-tag dtm-tag-quiet", title: t("label.maxContext") },
                                  `${t("label.maxContext")} ${model.maxContextWindow >= 1000 ? `${Math.round(model.maxContextWindow / 1000)}K` : model.maxContextWindow}`,
                                )
                              : null,
                            Object.keys(model.effortOptions ?? {}).length > 0
                              ? h("span", { className: "dtm-tag dtm-tag-quiet" }, `${t("label.reasoning")}: ${Object.keys(model.effortOptions).join(", ")}`)
                              : null,
                            model.imageEnabled === true
                              ? h("span", { className: "dtm-tag dtm-tag-quiet" }, t("label.imageSupported"))
                              : null,
                          ),
                          Object.keys(model.effortOptions ?? {}).length > 0
                            ? h(
                                "span",
                                { className: "dtm-pref", title: t("label.reasoning") },
                                t("label.reasoning"),
                                h(
                                  "select",
                                  {
                                    value: (effortDraft ?? state?.models?.thinkingEfforts ?? {})[model.id] ?? "",
                                    onChange: (event) => {
                                      const value = event.target.value;
                                      const next = { ...(effortDraft ?? state?.models?.thinkingEfforts ?? {}) };
                                      if (value === "") next[model.id] = null;
                                      else next[model.id] = value;
                                      setEffortDraft(next);
                                    },
                                  },
                                  h("option", { value: "" }, t("label.defaultChoice")),
                                  ...Object.keys(model.effortOptions).map((level) =>
                                    h("option", { key: level, value: level }, level),
                                  ),
                                ),
                              )
                            : null,
                          Array.isArray(model.contextOptions) && model.contextOptions.length > 1
                            ? h(
                                "span",
                                { className: "dtm-pref", title: t("label.context") },
                                t("label.context"),
                                h(
                                  "select",
                                  {
                                    value: (contextDraft ?? state?.models?.contextBudgets ?? {})[model.id] ?? "",
                                    onChange: (event) => {
                                      const value = event.target.value;
                                      const next = { ...(contextDraft ?? state?.models?.contextBudgets ?? {}) };
                                      if (value === "") next[model.id] = null;
                                      else next[model.id] = Number(value);
                                      setContextDraft(next);
                                    },
                                  },
                                  h("option", { value: "" }, t("label.defaultChoice")),
                                  ...model.contextOptions.map((value) =>
                                    h("option", { key: value, value: value }, value >= 1000 ? `${value / 1000}K` : String(value)),
                                  ),
                                ),
                              )
                            : null,
                          h(
                            "span",
                            {
                              className: "dtm-pref",
                              title: model.imageSupportedByTrae === true ? t("label.imageSupported") : t("label.imageHint"),
                            },
                            h("input", {
                              type: "checkbox",
                              "aria-label": t("label.imageInput"),
                              checked: model.imageSupportedByTrae === true || imageSelected.has(model.id),
                              disabled: model.imageSupportedByTrae === true,
                              onChange: (event) => toggleImageModel(model.id, event.target.checked),
                            }),
                            t("label.imageInput"),
                          ),
                        ),
                        h("code", { className: "dtm-check-id" }, model.id),
                      ),
                    ),
                  ),
                ),
              ),
      );

      const checkinCard = h(
        "div",
        { className: "dtm-card" },
        h(
          "div",
          { className: "dtm-card-head" },
          h("h3", { className: "dtm-card-title" }, t("label.checkin")),
          h(
            "div",
            { className: "dtm-actions" },
            h("span", { className: "dtm-note" }, `${t("label.checkinDay")} ${state?.checkin?.day ?? "—"}`),
            h(
              "button",
              {
                type: "button",
                className: "dtm-btn dtm-btn-primary",
                disabled: busy !== "" || accounts.length === 0,
                onClick: () => void onCheckin(undefined),
              },
              busy === "checkin:all" ? t("page.loading") : t("action.checkinAll"),
            ),
          ),
        ),
        h("p", { className: "dtm-note" }, t("label.checkinHint")),
        h(
          "div",
          { className: "dtm-checkin" },
          checkinRows.length === 0
            ? h("p", { className: "dtm-note" }, t("label.checkinNever"))
            : checkinRows.map((row) => {
                const tone =
                  row.outcome === undefined
                    ? "idle"
                    : row.outcome === "claimed" || row.outcome === "already"
                      ? "ok"
                      : row.outcome === "busy" || row.outcome === "disabled"
                        ? "warn"
                        : "bad";
                return h(
                  "div",
                  { className: "dtm-checkin-row", key: row.accountId },
                  h("span", { className: "dtm-checkin-name", title: row.name ?? "" }, row.name ?? String(row.accountId).slice(0, 8)),
                  row.outcome === undefined
                    ? h("span", { className: "dtm-pill dtm-pill-idle" }, t("label.checkinNever"))
                    : h("span", { className: `dtm-pill dtm-pill-${tone}` }, h("i", { className: "dtm-dot" }), t(`label.checkinOutcome.${row.outcome}`)),
                  row.credits === undefined ? null : h("span", { className: "dtm-note" }, `${t("label.checkinCredits")} +${row.credits}`),
                  row.at === undefined ? null : h("span", { className: "dtm-note" }, formatWhen(row.at)),
                  row.message === undefined ? null : h("span", { className: "dtm-note", title: row.message }, row.message),
                  h(
                    "div",
                    { className: "dtm-actions" },
                    h(
                      "button",
                      {
                        type: "button",
                        className: "dtm-btn",
                        disabled: busy !== "",
                        onClick: () => void onCheckin({ id: row.accountId }),
                      },
                      busy === `checkin:${row.accountId}` ? t("page.loading") : t("action.checkin"),
                    ),
                  ),
                );
              }),
        ),
      );

      /**
       * The scan report panel.
       *
       * Rendered only after a manual scan, and it stays until closed: the point is
       * to answer "why is my other account still not here" after the click, which a
       * self-erasing message cannot do. Four groups, because they mean different
       * things: what this click added, what was already known, which duplicate
       * logins were dropped, and which directories could not be read at all.
       */
      const scanReportCard =
        scanReport === null
          ? null
          : h(
              "div",
              { className: "dtm-card" },
              h(
                "div",
                { className: "dtm-card-head" },
                h(
                  "h3",
                  { className: "dtm-card-title" },
                  t("label.scanResult"),
                  h("span", { className: "dtm-count" }, `${scanReport.dirs} ${t("label.scanDirs")}`),
                ),
                h(
                  "div",
                  { className: "dtm-actions" },
                  h("span", { className: "dtm-note" }, formatClock(scanReport.at)),
                  h(
                    "button",
                    { type: "button", className: "dtm-btn dtm-btn-ghost", onClick: () => setScanReport(null) },
                    t("label.scanClose"),
                  ),
                ),
              ),
              scanReport.added.length === 0 && scanReport.known.length === 0
                ? h("p", { className: "dtm-note" }, t("msg.scanNoNew"))
                : h(
                    "div",
                    { className: "dtm-sect" },
                    ...scanReport.added.map((row) =>
                      h(
                        "div",
                        { className: "dtm-profile-row", key: `add:${row.accountId}` },
                        h("span", { className: "dtm-pill dtm-pill-ok" }, h("i", { className: "dtm-dot" }), `+ ${row.name}`),
                        h("code", { className: "dtm-mono" }, row.accountId.slice(0, 8)),
                        h("code", { className: "dtm-mono", title: row.dir }, row.dir),
                      ),
                    ),
                    ...scanReport.known.map((row) =>
                      h(
                        "div",
                        { className: "dtm-profile-row", key: `known:${row.accountId}` },
                        h("span", { className: "dtm-pill dtm-pill-idle" }, row.name),
                        h("span", { className: "dtm-note" }, t("msg.scanKnown")),
                        h("code", { className: "dtm-mono", title: row.dir }, row.dir),
                      ),
                    ),
                  ),
              scanReport.duplicates.length === 0
                ? null
                : h(
                    "div",
                    { className: "dtm-sect" },
                    h("p", { className: "dtm-note" }, t("label.scanDuplicates")),
                    ...scanReport.duplicates.map((row) =>
                      h(
                        "div",
                        { className: "dtm-meta", key: `dup:${row.dir}` },
                        h("code", { className: "dtm-mono", title: row.dir }, row.dir),
                        h("span", { className: "dtm-note" }, String(row.reason ?? "").replace(/^duplicate login for /, "")),
                      ),
                    ),
                  ),
              scanReport.blocked.length === 0
                ? null
                : h(
                    "div",
                    { className: "dtm-sect" },
                    h("p", { className: "dtm-note" }, t("label.scanSkippedHint")),
                    ...scanReport.blocked.map((row) =>
                      h(
                        "div",
                        { className: "dtm-meta", key: `blocked:${row.dir}` },
                        h("code", { className: "dtm-mono", title: row.dir }, row.dir),
                        h("span", { className: "dtm-note" }, row.reason),
                      ),
                    ),
                  ),
            );

      const scanState = state?.scan ?? {};
      const scanFound = Array.isArray(scanState.found) ? scanState.found : [];
      const scanSkipped = Array.isArray(scanState.skipped) ? scanState.skipped : [];
      const scanCard = h(
        "div",
        { className: "dtm-card" },
        h(
          "div",
          { className: "dtm-card-head" },
          h(
            "h3",
            { className: "dtm-card-title" },
            t("label.scan"),
            // "found / directories that exist here". The old "2/6" counted probe
            // paths from other platforms, which read as four failures.
            h(
              "span",
              { className: "dtm-count", title: `${scanState.dirs ?? 0} ${t("scan.probed")}` },
              `${scanFound.length}/${scanState.present ?? scanState.dirs ?? 0} ${t("scan.present")}`,
            ),
          ),
          h(
            "div",
            { className: "dtm-actions" },
            scanState.at === undefined ? null : h("span", { className: "dtm-note" }, `${t("label.scanAt")} ${formatClock(scanState.at)}`),
            h(
              "button",
              { type: "button", className: "dtm-btn", disabled: busy !== "", onClick: onScan },
              busy === "scan" ? t("page.loading") : t("action.rescan"),
            ),
          ),
        ),
        h("p", { className: "dtm-note" }, t("label.scanHint")),
        scanFound.length === 0
          ? null
          : h(
              "div",
              { className: "dtm-profiles" },
              scanFound.map((row) =>
                h(
                  "div",
                  { className: "dtm-profile-row", key: `${row.accountId}:${row.dir}` },
                  h("span", { className: "dtm-pill dtm-pill-ok" }, h("i", { className: "dtm-dot" }), row.name),
                  h("code", { className: "dtm-mono", title: `account ${row.accountId}` }, row.accountId.slice(0, 8)),
                  h("code", { className: "dtm-mono", title: row.dir }, row.dir),
                ),
              ),
            ),
        (Array.isArray(scanState.absent) ? scanState.absent : []).length === 0
          ? null
          : h(
              "div",
              { className: "dtm-sect" },
              h("p", { className: "dtm-note" }, t("scan.absentHint")),
              ...(scanState.absent ?? []).map((dir) =>
                h(
                  "div",
                  { className: "dtm-meta", key: `absent:${dir}` },
                  h("code", { className: "dtm-mono dtm-mono-quiet", title: dir }, dir),
                ),
              ),
            ),
        scanSkipped.length === 0
          ? null
          : h(
              "div",
              { className: "dtm-sect" },
              h("p", { className: "dtm-note" }, t("label.scanSkippedHint")),
              ...scanSkipped.map((row) =>
                h(
                  "div",
                  { className: "dtm-meta", key: `skip:${row.dir}` },
                  h("code", { className: "dtm-mono", title: row.dir }, row.dir),
                  h("span", { className: "dtm-note" }, row.reason),
                ),
              ),
            ),
      );

      const profilesCard = h(
        "div",
        { className: "dtm-card" },
        h(
          "div",
          { className: "dtm-card-head" },
          h(
            "h3",
            { className: "dtm-card-title" },
            t("label.profiles"),
            h("span", { className: "dtm-count" }, String(profileList.length)),
          ),
        ),
        h("p", { className: "dtm-note" }, t("label.profilesHint")),
        profileList.length === 0
          ? null
          : h(
              "div",
              { className: "dtm-profiles" },
              profileList.map((dir) =>
                h(
                  "div",
                  { className: "dtm-profile-row", key: dir },
                  h("code", { className: "dtm-mono", title: dir }, dir),
                  h(
                    "div",
                    { className: "dtm-actions" },
                    h("button", { type: "button", className: "dtm-btn dtm-btn-ghost", onClick: () => void onCopy(dir, dir) }, copied === dir ? t("action.copied") : t("action.copy")),
                    h(
                      "button",
                      {
                        type: "button",
                        className: "dtm-btn",
                        disabled: busy !== "",
                        onClick: () => void onRemoveProfile(dir),
                      },
                      busy === `profile:remove:${dir}` ? t("page.loading") : t("action.removeProfile"),
                    ),
                  ),
                ),
              ),
            ),
        h(
          "div",
          { className: "dtm-inline" },
          h("input", {
            className: "dtm-input",
            type: "text",
            spellCheck: false,
            placeholder: t("label.profilePlaceholder"),
            value: profileDraft,
            onChange: (event) => setProfileDraft(event.target.value),
          }),
          h(
            "button",
            { type: "button", className: "dtm-btn", disabled: busy !== "", onClick: onAddProfile },
            busy === "profile:add" ? t("page.loading") : t("action.addProfile"),
          ),
        ),
      );

      const importer = h(
        "details",
        { className: "dtm-details", open: importOpen, onToggle: (event) => setImportOpen(event.currentTarget.open) },
        h("summary", null, t("label.import")),
        h(
          "div",
          { className: "dtm-details-body" },
          h("p", { className: "dtm-note" }, t("label.importHint")),
          h("textarea", {
            className: "dtm-textarea",
            placeholder: t("label.placeholder"),
            value: pasted,
            spellCheck: false,
            onChange: (event) => setPasted(event.target.value),
          }),
          h(
            "div",
            { className: "dtm-actions" },
            h(
              "button",
              { type: "button", className: "dtm-btn dtm-btn-primary", disabled: busy !== "", onClick: onImport },
              busy === "import" ? t("action.importing") : t("action.import"),
            ),
            h(
              "button",
              { type: "button", className: "dtm-btn dtm-btn-ghost", disabled: busy !== "", onClick: onRediscover },
              busy === "refresh" ? t("page.loading") : t("action.rediscover"),
            ),
          ),
        ),
      );

      return h(
        "div",
        { className: "dtm-page" },
        header,
        showPhase === undefined ? null : h("div", { className: "dtm-msg dtm-msg-warn" }, showPhase),
        error === null ? null : h("div", { className: "dtm-msg dtm-msg-bad" }, `${t("page.error")}: ${error}`),
        message === null ? null : h("div", { className: `dtm-msg dtm-msg-${message.tone === "ok" ? "ok" : "bad"}` }, message.text),
        deviceConflicts.length === 0
          ? null
          : h(
              "div",
              { className: "dtm-msg dtm-msg-bad" },
              `${t("label.deviceConflictBanner")}：${deviceConflicts
                .map((group) => `${(group.accounts ?? []).map((item) => item.name).join(" / ")} (${group.deviceId})`)
                .join("；")} — ${t("label.deviceConflictHint")}`,
            ),
        state?.lastError === undefined ? null : h("div", { className: "dtm-msg dtm-msg-bad" }, `${t("banner.lastError")}: ${state.lastError}`),
        scanReportCard,
        h(
          "div",
          { className: "dtm-tabs", role: "tablist" },
          ...[
            { key: "overview", label: t("tab.overview"), count: accounts.length },
            { key: "models", label: t("tab.models"), count: ticked.length },
            { key: "scan", label: t("tab.scan"), count: scanState.present ?? scanFound.length },
            { key: "settings", label: t("tab.settings"), count: profileList.length },
          ].map((tab) =>
            h(
              "button",
              {
                type: "button",
                key: tab.key,
                role: "tab",
                "aria-selected": activeTab === tab.key ? "true" : "false",
                className: `dtm-tab${activeTab === tab.key ? " dtm-tab-on" : ""}`,
                onClick: () => setActiveTab(tab.key),
              },
              tab.label,
              h("span", { className: "dtm-tab-count" }, String(tab.count)),
            ),
          ),
        ),
        // One panel at a time. Every panel stays MOUNTED in state terms only — the
        // non-active ones are not rendered, so a hidden tab costs nothing.
        activeTab === "overview"
          ? h("div", { className: "dtm-tabpanel", role: "tabpanel" }, kpis, accountsCard, checkinCard)
          : activeTab === "models"
            ? h("div", { className: "dtm-tabpanel", role: "tabpanel" }, modelCard)
            : activeTab === "scan"
              ? h("div", { className: "dtm-tabpanel", role: "tabpanel" }, scanCard)
              : h("div", { className: "dtm-tabpanel", role: "tabpanel" }, profilesCard, importer),
        h("span", { className: "dtm-stamp" }, `${t("page.updatedAt")} ${formatClock(stamp)}`),
      );
    }

    /**
     * The credit pill in the composer row, plus the popover it opens.
     *
     * WHAT IT SHOWS. Total remaining credits across every signed-in account, which
     * is the number a user acts on: the aggregate provider spreads requests over
     * all of them, so "how much do I have left" is a sum, not one account's figure.
     *
     * WHY THE POPOVER PORTS. `conversation.input.right` sits inside the docked
     * composer, which contains fixed overlays (the slot's own contract says so).
     * A popover rendered in place would be clipped by the composer card, so the
     * panel is created on `document.body` and positioned against the pill's rect.
     *
     * WHY THE GATE. The slot is shared by every connector plugin. This component
     * draws nothing unless the session's selected model belongs to this plugin, so
     * two plugins never fight over one row.
     */
    function TraeCreditsPill(props) {
      const t = typeof props?.t === "function" ? props.t : (key) => zh[key] ?? key;
      const openSettings = typeof props?.onOpenSettings === "function" ? props.onOpenSettings : undefined;
      const useProjection = props?.useProjection;
      const injectedProvider = typeof props?.modelProvider === "string" ? props.modelProvider : "";

      // WHICH PROVIDER IS SELECTED — two independent answers, because neither is
      // reliable on its own:
      //
      //  1. the Host's `modelSelection` projection, when it has been filled in;
      //  2. otherwise the composer's own model button label, matched against the
      //     display names this plugin registered.
      //
      // (2) exists because the projection reports `{lastUsed: null, next: null}`
      // on a fresh page even when one of this plugin's models is selected —
      // measured on this Host — and gating on (1) alone hid the pill exactly when
      // it was wanted. The label is what the user is looking at, so it is also
      // the most honest signal available.
      const projection = typeof useProjection === "function" ? useProjection("modelSelection") : undefined;
      const providerOfProjection = (value) => {
        if (value === undefined || value === null) return "";
        if (typeof value === "string") return value;
        const direct = value.next?.provider ?? value.lastUsed?.provider ?? value.provider;
        if (typeof direct === "string" && direct !== "") return direct;
        const model = value.model ?? value.selection;
        const inner = model?.provider;
        return typeof inner === "string" ? inner : "";
      };

      /** Read the composer's current model label, or "" when it is not mounted. */
      const readComposerModelLabel = () => {
        try {
          const slot = document.querySelector('[data-slot="conversation.input.model"]');
          const button = slot === null ? null : slot.querySelector("button");
          const label = button === null ? "" : button.getAttribute("aria-label") ?? button.title ?? "";
          // Forms seen: "选择模型，当前 Kimi-K3 · x1.83" and a bare "Kimi-K3 · x1.83".
          const match = /当前\s*(.+?)(?:\s*·|$)/.exec(label);
          return (match === null ? label : match[1]).trim();
        } catch {
          return "";
        }
      };

      const [composerLabel, setComposerLabel] = React.useState(readComposerModelLabel);
      const [snapshot, setSnapshot] = React.useState(null);

      /**
       * Whether the CURRENT session runs on this plugin's model.
       *
       * Strict: the pill must not appear for a DeepSeek or Codex session, because
       * Trae credits are not what that session spends. Two signals are consulted:
       *
       *  - the Host's `modelSelection` projection, when it is filled in;
       *  - the composer's own model-button label, matched against this plugin's
       *    model roster (the button shows a MODEL name, not a provider name).
       *
       * The label path exists because the projection reports `{lastUsed: null,
       * next: null}` on a fresh page even when one of our models is selected.
       */
      const providerFromProjection = providerOfProjection(projection);
      const ours = (value) =>
        typeof value === "string" && (value === "trae-multi-cn" || value.startsWith("trae-cn-"));
      const roster = Array.isArray(snapshot?.modelNames) ? snapshot.modelNames : [];
      const label = String(composerLabel ?? "").trim();
      const labelIsOurs = label !== "" && roster.some((name) => String(name).trim() === label);
      /**
       * Precedence, and why it is not a plain OR:
       *
       *  - a projection that names SOME provider is authoritative — it is the Host
       *    telling us what this session runs on, and a stale-looking label must not
       *    override it. Saying NO here is how a DeepSeek session keeps this pill
       *    out of its composer even if the label happens to read like ours;
       *  - only when the projection says nothing do the label and the injected
       *    provider decide, because that is the case they exist for.
       */
      const projectionNamesProvider = providerFromProjection !== "";
      const mine = projectionNamesProvider
        ? ours(providerFromProjection)
        : ours(injectedProvider) || labelIsOurs;
      const [loading, setLoading] = React.useState(false);
      const [open, setOpen] = React.useState(false);
      const [anchor, setAnchor] = React.useState(null);
      const pillRef = React.useRef(null);

      const load = React.useCallback(
        async (force) => {
          setLoading(true);
          try {
            const result = await request("/credits", { method: "POST", body: JSON.stringify(force === true ? { force: true } : {}) });
            setSnapshot(result);
          } catch (failure) {
            setSnapshot({ accounts: [], error: failure?.message ?? String(failure) });
          } finally {
            setLoading(false);
          }
        },
        [],
      );

      // Track the composer's model label. Switching models changes the DOM only,
      // so a MutationObserver on the model slot is what lets the pill appear and
      // disappear without a reload.
      React.useEffect(() => {
        if (typeof document === "undefined" || typeof MutationObserver === "undefined") return undefined;
        const slot = document.querySelector('[data-slot="conversation.input.model"]');
        const read = () => setComposerLabel(readComposerModelLabel());
        read();
        if (slot === null) {
          const timer = setInterval(read, 2000);
          return () => clearInterval(timer);
        }
        const observer = new MutationObserver(read);
        observer.observe(slot, { subtree: true, childList: true, attributes: true, characterData: true });
        return () => observer.disconnect();
      }, []);

      // The roster is what the gate compares the composer label against, so the
      // first read happens unconditionally — otherwise the gate could never turn
      // itself on. Once the roster is known the poll only runs while `mine`.
      const needsRoster = snapshot === null;
      React.useEffect(() => {
        if (!mine && !needsRoster) return undefined;
        void load(false);
        if (!mine) return undefined;
        const timer = setInterval(() => {
          if (typeof document !== "undefined" && document.hidden) return;
          void load(false);
        }, 120000);
        return () => clearInterval(timer);
      }, [mine, needsRoster, load]);

      // The provider display names arrive with the first /credits answer, so the
      // gate may flip from "unknown" to "yes" one render later. Re-read once it
      // lands rather than waiting for the observer.
      React.useEffect(() => {
        if (snapshot !== null) setComposerLabel(readComposerModelLabel());
      }, [snapshot]);

      // The portal host lives in a ref rather than state: it is a DOM node, and
      // putting it in state would need a second render before the panel could
      // appear, so the click would look like it did nothing for one frame.
      const hostRef = React.useRef(null);
      const ensureHost = () => {
        if (hostRef.current !== null) return;
        const host = document.createElement("div");
        host.setAttribute("data-dtm-credits-panel", "");
        document.body.appendChild(host);
        hostRef.current = host;
      };
      const dropHost = () => {
        if (hostRef.current === null) return;
        hostRef.current.remove();
        hostRef.current = null;
      };
      React.useEffect(() => {
        if (!open) return undefined;
        const onKey = (event) => {
          if (event.key === "Escape") setOpen(false);
        };
        const onDown = (event) => {
          const host = hostRef.current;
          if (host !== null && host.contains(event.target)) return;
          if (pillRef.current !== null && pillRef.current.contains(event.target)) return;
          setOpen(false);
        };
        document.addEventListener("keydown", onKey);
        document.addEventListener("mousedown", onDown);
        return () => {
          document.removeEventListener("keydown", onKey);
          document.removeEventListener("mousedown", onDown);
        };
      }, [open]);

      // Unmount cleanup: never leave a portal host behind in the body.
      React.useEffect(
        () => () => {
          if (hostRef.current !== null) {
            hostRef.current.remove();
            hostRef.current = null;
          }
        },
        [],
      );

      if (!mine) return null;

      const accounts = Array.isArray(snapshot?.accounts) ? snapshot.accounts : [];
      const readable = accounts.filter((row) => row.error === undefined);
      const remaining = readable.reduce((sum, row) => sum + (row.remaining ?? 0), 0);
      const total = readable.reduce((sum, row) => sum + (row.total ?? 0), 0);
      const consumed = readable.reduce((sum, row) => sum + (row.consumed ?? 0), 0);
      const failed = accounts.length - readable.length;
      // The freshest successful reading decides the footer's "最近刷新": the panel
      // is only as current as its oldest row, but the newest one is what the user
      // just triggered by pressing refresh.
      const latestAt = readable.reduce((best, row) => {
        const value = typeof row.at === "string" ? row.at : undefined;
        if (value === undefined) return best;
        return best === undefined || value > best ? value : best;
      }, undefined);
      const showNumber = readable.length > 0;
      const display = showNumber ? remaining.toFixed(remaining >= 100 ? 0 : 1) : null;
      const activeAccount = snapshot?.activeAccount;

      const pill = h(
        "button",
        {
          type: "button",
          ref: pillRef,
          className: `dtm-pill-btn${open ? " dtm-pill-btn-on" : ""}`,
          title: t("composer.credits"),
          onClick: () => {
            if (pillRef.current !== null) {
              const rect = pillRef.current.getBoundingClientRect();
              setAnchor({ top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right });
            }
            const next = !open;
            // Create (or drop) the portal host HERE, not in an effect: the render
            // that follows this click must already have somewhere to portal into,
            // otherwise it renders the pill alone and nothing schedules another
            // pass — the panel would never appear.
            if (next) ensureHost();
            else dropHost();
            setOpen(next);
          },
        },
        h(
          "svg",
          { width: 12, height: 12, viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" },
          h("path", {
            d: "M8 1.6l1.9 4 4.4.6-3.2 3.1.8 4.4L8 11.6l-3.9 2.1.8-4.4L1.7 6.2l4.4-.6z",
            stroke: "currentColor",
            strokeWidth: 1.2,
            strokeLinejoin: "round",
          }),
        ),
        h("span", { className: "dtm-pill-btn-label" }, loading && !showNumber ? t("composer.loading") : display ?? t("composer.unavailable")),
      );

      const rows = accounts.map((row) => {
        // Three facts per account, in the order a user judges them: is it usable,
        // what is left, and how old is that number. A row whose read failed shows
        // the failure instead of a stale balance, because a stale balance is
        // indistinguishable from a real one at a glance.
        const state = typeof row.state === "string" ? row.state : "unknown";
        const stateTone = state === "ready" ? "ok" : state === "cooling" ? "warn" : state === "failed" ? "bad" : "idle";
        // `??` binds tighter than `?:`, so the obvious spelling of this picks the
        // wrong branch; spell it out.
        const at = typeof row.at === "string" ? row.at : row.atMs === undefined ? undefined : new Date(row.atMs).toISOString();
        return h(
          "div",
          { className: "dtm-cred-row", key: row.accountId },
          h(
            "span",
            { className: "dtm-cred-name", title: `${row.provider ?? ""}${row.lastFailure === undefined ? "" : ` — ${row.lastFailure}`}` },
            h("i", { className: `dtm-cred-dot dtm-cred-dot-${stateTone}`, title: t(`composer.state.${state}`) }),
            h("span", { className: "dtm-cred-name-text" }, row.name ?? String(row.accountId).slice(0, 8)),
            row.active === true
              ? h("span", { className: "dtm-cred-active", title: t("composer.activeAccount") }, t("composer.activeAccount"))
              : null,
          ),
          h(
            "span",
            { className: "dtm-cred-values" },
            row.error === undefined
              ? h(
                  "span",
                  { className: "dtm-cred-value" },
                  h("b", null, (row.remaining ?? 0).toFixed(row.remaining >= 100 ? 0 : 1)),
                  h("span", { className: "dtm-cred-unit" }, t("composer.remaining")),
                )
              : h("span", { className: "dtm-cred-error", title: row.error }, t("composer.unavailable")),
            h("span", { className: "dtm-cred-time", title: at === undefined ? "" : at }, elapsedLabel(at, t)),
          ),
        );
      });

      const panelContent = h(
        "div",
        { className: "dtm-cred-panel" },
        h(
          "div",
          { className: "dtm-cred-head" },
          h("span", { className: "dtm-cred-title" }, t("composer.credits")),
          h(
            "div",
            { className: "dtm-cred-head-actions" },
            h(
              "button",
              {
                type: "button",
                className: "dtm-cred-icon",
                title: t("composer.refresh"),
                "aria-label": t("composer.refresh"),
                disabled: loading,
                onClick: () => void load(true),
              },
              h(
                "svg",
                { width: 13, height: 13, viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" },
                h("path", {
                  d: "M13.2 8a5.2 5.2 0 1 1-1.5-3.7M13.4 1.9v3.1h-3.1",
                  stroke: "currentColor",
                  strokeWidth: 1.35,
                  strokeLinecap: "round",
                  strokeLinejoin: "round",
                }),
              ),
            ),
            openSettings === undefined
              ? null
              : h(
                  "button",
                  {
                    type: "button",
                    className: "dtm-cred-icon",
                    title: t("composer.openPlugin"),
                    "aria-label": t("composer.openPlugin"),
                    onClick: () => {
                      setOpen(false);
                      openSettings();
                    },
                  },
                  h(
                    "svg",
                    { width: 13, height: 13, viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" },
                    h("path", {
                      d: "M6.4 2.6H3.4a.8.8 0 0 0-.8.8v9.2a.8.8 0 0 0 .8.8h9.2a.8.8 0 0 0 .8-.8V9.6M9.4 2.6h4v4M13.4 2.6L7.6 8.4",
                      stroke: "currentColor",
                      strokeWidth: 1.35,
                      strokeLinecap: "round",
                      strokeLinejoin: "round",
                    }),
                  ),
                ),
          ),
        ),
        showNumber
          ? h(
              "div",
              { className: "dtm-cred-summary" },
              h("span", { className: "dtm-cred-big" }, remaining.toFixed(remaining >= 100 ? 0 : 1)),
              h("span", { className: "dtm-cred-of" }, `/ ${total.toFixed(0)}`),
              failed === 0 ? null : h("span", { className: "dtm-cred-warn" }, `${failed} × ${t("composer.unavailable")}`),
            )
          : h("p", { className: "dtm-note dtm-cred-empty" }, t("composer.noReading")),
        activeAccount === undefined || activeAccount === null
          ? null
          : h(
              "div",
              { className: "dtm-cred-active-line" },
              h("span", null, t("composer.activeAccount")),
              h("b", null, activeAccount.name ?? String(activeAccount.id).slice(0, 8)),
              h(
                "span",
                { className: "dtm-cred-mode" },
                activeAccount.mode === "pinned"
                  ? t("composer.activePinned")
                  : activeAccount.mode === "auto"
                    ? t("composer.activeAuto")
                    : t("composer.activeUnknown"),
              ),
            ),
        showNumber
          ? h(
              "div",
              { className: "dtm-cred-rows" },
              rows.length === 0 ? h("p", { className: "dtm-note" }, t("composer.noReading")) : rows,
            )
          : null,
        h(
          "div",
          { className: "dtm-cred-foot" },
          h("span", null, `${t("composer.consumed")} ${consumed.toFixed(consumed >= 100 ? 0 : 1)}`),
          h(
            "span",
            { title: latestAt ?? "" },
            `${t("composer.lastRead")} ${elapsedLabel(latestAt, t)}`,
          ),
        ),
      );

      if (hostRef.current !== null && anchor !== null && open) {
        const width = 224;
        const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 1024;
        const viewportHeight = typeof window !== "undefined" ? window.innerHeight : 768;
        const left = Math.max(8, Math.min(anchor.right - width, viewportWidth - width - 8));
        // Anchor the panel's bottom to the pill's top so it grows upward: the pill
        // lives at the bottom of the window, where a downward popover would be cut.
        const bottom = Math.max(8, viewportHeight - anchor.top + 8);
        const style = { position: "fixed", left: `${left}px`, bottom: `${bottom}px`, width: `${width}px`, zIndex: 2147483000 };
        return [pill, ReactDOM.createPortal(h("div", { style }, panelContent), hostRef.current)];
      }
      return pill;
    }

    function TraeMultiIcon(props) {
      const size = typeof props?.size === "number" ? props.size : 16;
      return h(
        "svg",
        { width: size, height: size, viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" },
        h("circle", { cx: 8, cy: 5, r: 2.6, stroke: "currentColor", strokeWidth: 1.3 }),
        h("path", {
          d: "M2.8 13.2c0-2.4 2.3-4.2 5.2-4.2s5.2 1.8 5.2 4.2",
          stroke: "currentColor",
          strokeWidth: 1.3,
          strokeLinecap: "round",
        }),
        h("path", { d: "M11.6 3.1h2.6M12.9 1.8v2.6", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round" }),
      );
    }

    /**
     * Open this plugin's settings page from the composer pill.
     *
     * The GUI has no client-side navigation Service for a settings section, so the
     * only route is the DOM the settings panel itself renders. Two selectors, both
     * measured against the shipped shell: the panel is `[data-shortcut-modal="settings"]`,
     * and its trigger is the sidebar button declaring `aria-haspopup="dialog"` with
     * an `aria-expanded` state. The section row is then found by its visible label.
     *
     * Every step is best-effort: a shell revision that renames these must leave the
     * click doing nothing rather than throwing inside the composer.
     */
    const SETTINGS_PANEL = '[data-shortcut-modal="settings"]';
    const RETRY_DELAYS = [40, 110, 220, 380, 560, 780, 1040];

    /**
     * Open this plugin's settings page from the composer pill.
     *
     * There is no client-side navigation Service for a settings section, so this
     * walks the shell's own DOM. The route measured on this Host:
     *
     *   account-menu button at the sidebar foot (`aria-label="账号菜单"`)
     *     → the menu's "设置" row (a `[role=menuitem]` whose text starts with it)
     *       → the section row labelled like this plugin's nav entry
     *
     * Every step is best-effort and re-tried on a short schedule, because the menu
     * and the panel both render asynchronously. A shell revision that renames any
     * of these leaves the click doing nothing — never throwing inside the composer.
     */
    function openSettingsSection(label) {
      if (typeof document === "undefined") return false;
      const after = (delay, fn) => setTimeout(fn, delay);
      const textsOf = (node) => (node?.textContent ?? "").trim();
      const findSectionRow = (root, wanted) => {
        if (root === null || wanted === "") return undefined;
        for (const node of root.querySelectorAll("button, [role='tab'], [role='menuitem'], [role='option'], li, a")) {
          if (textsOf(node) === wanted) return node;
        }
        // A row may carry the nav glyph as its own child, making textContent longer
        // than the label; fall back to a prefix match.
        for (const node of root.querySelectorAll("button, [role='tab'], [role='menuitem'], [role='option'], li, a")) {
          if (textsOf(node).startsWith(wanted)) return node;
        }
        return undefined;
      };
      try {
        const wanted = String(label ?? "").trim();
        // Already open? Just find the row.
        if (document.querySelector(SETTINGS_PANEL) !== null) {
          const row = findSectionRow(document.querySelector(SETTINGS_PANEL), wanted);
          if (row !== undefined) {
            row.click();
            return true;
          }
        }
        const accountButton = document.querySelector('button[aria-label="账号菜单"]');
        if (accountButton === null) return false;
        accountButton.click();
        RETRY_DELAYS.forEach((delay) => {
          after(delay, () => {
            try {
              const menu = Array.from(document.querySelectorAll("[role='menuitem']")).find((item) =>
                textsOf(item).startsWith("设置"),
              );
              if (menu === undefined) return;
              menu.click();
              // The settings panel and its section list mount after the menu closes.
              RETRY_DELAYS.forEach((inner) => {
                after(inner, () => {
                  try {
                    const row = findSectionRow(document.querySelector(SETTINGS_PANEL), wanted);
                    if (row !== undefined) row.click();
                  } catch {
                    /* panel moved */
                  }
                });
              });
            } catch {
              /* menu closed before we looked */
            }
          });
        });
        return true;
      } catch {
        return false;
      }
    }

    /** Register a slot seat, surviving a callback that runs (and throws) later. */
    const registerSeat = (ctx, slotKey, register, describe) => {
      const fail = (error) => {
        console.error(`[dsh-trae-multi] ${describe} failed to register (host provider unaffected):`, error);
      };
      try {
        return ctx.slots.inject(slotKey, () => {
          note("seat:callback", slotKey);
          try {
            note("slots:shape", `typeof slots=${typeof ctx.slots} keys=${ctx.slots ? Object.keys(ctx.slots).join(",") : "n/a"} register=${ctx.slots ? typeof ctx.slots.register : "n/a"}`);
            const dispose = register();
            note("seat:done", slotKey);
            return dispose;
          } catch (error) {
            note("seat:threw", `${slotKey} ${(error && error.message) || error}`);
            fail(error);
            return () => {};
          }
        });
      } catch (error) {
        fail(error);
        return () => {};
      }
    };

    // The dynamic client half gets no `styles` service: the only style seat is
    // the closure symbol `styles`, which a `factory(require)` signature cannot
    // reach. Touching `ctx.styles` raises a guard error, and because this whole
    // apply() body is wrapped in one try/catch that error used to abort the run
    // before any slot was registered. Own the <style> tag directly instead.
    const STYLE_ATTR = "data-plugin";

    function mountStyles() {
      const existing = document.querySelector(`style[${STYLE_ATTR}="${name}"]`);
      if (existing !== null) {
        // A live reload replaces this module but keeps the tag: refresh its text so
        // an edited stylesheet actually shows up instead of the first copy.
        if (existing.textContent !== CSS) existing.textContent = CSS;
        return () => {};
      }
      const tag = document.createElement("style");
      tag.setAttribute(STYLE_ATTR, name);
      tag.textContent = CSS;
      document.head.appendChild(tag);
      return () => tag.remove();
    }

    // Temporary diagnostics: the dynamic half has no console access from the
    // agent side, so each step records itself where a page probe can read it.
    const note = (step, extra) => {
      try {
        window.__dtmDebug = window.__dtmDebug || [];
        window.__dtmDebug.push(extra === undefined ? step : `${step}: ${String(extra)}`);
      } catch {
        /* diagnostics must never break the plugin */
      }
    };

    function apply(ctx) {
      note("apply:enter");
      try {
        ctx.effect(() => ctx.locale.register(NAMESPACE, { zh, en }), "dsh-trae-multi: settings copy");
        note("locale:registered");
        const t = ctx.locale.bind(NAMESPACE);
        note("locale:bound");
        ctx.effect(mountStyles, "dsh-trae-multi: styles");
        note("styles:mounted");

        const registerSection = () =>
          registerSeat(
            ctx,
            // ctx.slots.inject() waits on a slot NAME. The `name#id` form used
            // by the Trae protocol is a log identity, not a slot key, so passing
            // it here parks the callback forever and nothing is ever registered.
            "settings.section",
            () => {
              const disposers = [];
              try {
                disposers.push(
                  ctx.slots.register(
                    {
                      name: "settings.section",
                      id: SECTION_ID,
                      order: 31,
                      label: () => t("nav.section"),
                      locale: NAMESPACE,
                      inject: () => ({ t }),
                    },
                    TraeMultiPanel,
                  ),
                );
                try {
                  disposers.push(
                    ctx.slots.inject("settings.section.icon", () =>
                      ctx.slots.register({ name: "settings.section.icon", id: SECTION_ID, locale: NAMESPACE }, TraeMultiIcon),
                    ),
                  );
                } catch (error) {
                  console.error("[dsh-trae-multi] settings nav icon failed to register (page unaffected):", error);
                }
              } catch (error) {
                for (const dispose of disposers) {
                  try {
                    dispose();
                  } catch {
                    /* best effort */
                  }
                }
                throw error;
              }
              return () => {
                for (const dispose of disposers) {
                  try {
                    dispose();
                  } catch {
                    /* best effort */
                  }
                }
              };
            },
            "settings section page",
          );

        note("seat:registering");
        registerSection();
        note("seat:registered");

        // The composer credit pill. Registered unconditionally — the component
        // itself draws nothing unless the session's model belongs to this plugin,
        // so a user on DeepSeek or Codex pays nothing for the registration.
        const registerComposerCredits = () => {
          try {
            return ctx.slots.inject("conversation.input.right", () => {
              try {
                return ctx.slots.register(
                  {
                    name: "conversation.input.right",
                    id: "dsh-trae-multi-credits",
                    order: 6,
                    locale: NAMESPACE,
                    // `useProjection` is supplied BY THE HOST to every slot
                    // contributor — it is a hook, so it arrives as a prop and is
                    // called from the component. Do NOT pass one here: an
                    // `inject` value would shadow the Host's own and break the
                    // projection it is meant to read.
                    inject: () => ({
                      t,
                      onOpenSettings: () => openSettingsSection(t("nav.section")),
                    }),
                  },
                  TraeCreditsPill,
                );
              } catch (error) {
                note("credits:threw", (error && error.message) || error);
                console.error("[dsh-trae-multi] composer credits slot failed (host provider unaffected):", error);
                return () => {};
              }
            });
          } catch (error) {
            console.error("[dsh-trae-multi] composer credits inject failed:", error);
            return () => {};
          }
        };
        ctx.effect(registerComposerCredits, "dsh-trae-multi: composer credits");
        note("credits:registered");
      } catch (error) {
        note("apply:threw", (error && error.message) || error);
        console.error("[dsh-trae-multi] client card failed to load (host provider unaffected):", error);
      }
    }

    const exports = {};
    exports.apply = apply;
    exports.inject = inject;
    exports.name = name;
    return exports;
  },
});
