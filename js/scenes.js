export const scenes = [
  {
    id: 'opening',
    type: 'opening',
    opening: true,
    no: '开场',
    kicker: 'OPENING BRIDGE',
    title: '从志愿疲劳，到新生活期待',
    subtitle: '严肃选择之后，也该聊聊马上要用起来的新设备。',
    mainSteps: 6,
    logicSteps: [2, 3, 4, 5, 6],
    logic: [
      ['志愿与专业', '出分后最牵动人的严肃选择'],
      ['新生活期待', '手机和电脑也会马上进入日常'],
      ['手机更熟悉', '大多数人已经长期使用手机'],
      ['电脑更陌生', '很多人第一次买、第一次用'],
      ['本期聚焦', '参数、验机、系统、下载、分区']
    ],
    visual: 'opening',
    visualTitle: '志愿疲劳 → 大学生活期待 → 本期聚焦电脑',
    visualDesc: '从严肃决策切回具体生活，把电脑这件事讲清楚。',
    note: '手机坑相对少，电脑坑更多，所以这一期主要讲电脑。'
  },
  {
    id: 'selection',
    type: 'balance',
    navLabel: '选购',
    no: '01',
    kicker: 'FIRST LAPTOP GUIDE',
    title: '选购：买电脑先看使用场景，不要先盯参数',
    subtitle: '买电脑先想清楚“用来做什么”，再谈配置值不值。',
    logic: [['使用场景', '学习办公、游戏娱乐、内容创作'], ['预算平衡', '手机和电脑都要服务日常体验'], ['售后与品牌', '第一台电脑要考虑长期陪伴'], ['避开陷阱', '先建立判断框架，再看参数']],
    visual: 'balance',
    visualTitle: '使用场景 / 需求平衡系统',
    visualDesc: '先建立自己的需求坐标，再判断配置是否值得。',
    bottom: ['选购的底层逻辑', '买电脑先看使用场景，不要先盯参数。'],
    note: '记住：好工具会让你被放大，而不是被束缚。',
    cases: [
      {
    id: 'phone-computer-budget',
        caseTitle: 'Case 01：手机和电脑预算分配',
        phenomenon: '大学生活里，手机碎片使用更多',
        risk: '只盯电脑配置，忽略手机日常体验',
        method: '手机认大厂，电脑看场景、售后和坑点'
      }
    ]
  },
  {
    id: 'selection_traps',
    type: 'scanner',
    navLabel: '参数',
    no: '02',
    kicker: 'SPEC TRAP SCANNER',
    title: '参数陷阱：低价高配很诱人，但最容易坑小白',
    subtitle: '配置表越漂亮，越要看它背后的整机体验。',
    logic: [['诱人参数', '容量、显存、睿频、低价先吸引你'], ['启动扫描', '看配置背后的材料和持续表现'], ['露出风险', '低频、魔改、压不住、资料少'], ['回到验证', '查资料、查售后、查长期口碑']],
    visual: 'scanner',
    visualTitle: '参数扫描仪 / 配置伪装拆解器',
    visualDesc: '配置牌先很漂亮，扫描后才看到隐藏成本。',
    bottom: ['低价高配的识别逻辑', '越像捡漏，越要先查证。'],
    note: '不要买“看起来像大厂”的机器，要买“能被验证”的机器。',
    cases: [
      {
    id: 'low-price-high-spec',
        caseTitle: 'Case 01：低价高配神机',
        phenomenon: '三千价位，32GB 内存 + 8GB 独显 + 高睿频',
        risk: '低频内存 / 魔改显卡 / 散热差 / 售后弱',
        method: '查测评、拆机、长期口碑，不只看参数表'
      },
      {
    id: 'brand-word-game',
        caseTitle: 'Case 02：品牌文字游戏',
        phenomenon: '名字像一线大牌，或者像官方精选平台',
        risk: '碰瓷命名、注册名误导、非官方渠道',
        method: '看品牌主体、店铺资质、官方渠道'
      },
      {
    id: 'no-public-info',
        caseTitle: 'Case 03：查不到资料',
        phenomenon: '几乎没有正规测评、拆机、长期反馈',
        risk: '无法验证散热、做工、屏幕和售后',
        method: '查不到资料，本身就是风险信号'
      }
    ]
  },
  {
    id: 'inspection',
    type: 'inspection',
    navLabel: '验机',
    no: '03',
    kicker: 'UNBOXING COLD PERIOD',
    title: '验机激活：新电脑到手，先验机再联网',
    subtitle: '先确认机器本身没有明显问题，再进入联网激活。',
    logic: [['保持未联网', '先别急着登录账号和激活'], ['基础检查', '外观、屏幕、键盘、声音'], ['连接检查', 'Wi-Fi、蓝牙、接口逐个确认'], ['再做激活', '确认无误后再联网']],
    visual: 'inspection',
    visualTitle: '未联网检测舱',
    visualDesc: '保护罩内逐项点亮，激活按钮最后才解锁。',
    bottom: ['验机的底层逻辑', '不是跑分，而是确认“这台机器适不适合我”。'],
    note: '顺序决定主动权：先检查，再激活。',
    cases: [
      {
    id: 'white-screen-check',
        caseTitle: 'Case 01：纯白背景查屏幕',
        phenomenon: '看起来没问题，细看可能有亮点、暗点、坏点',
        risk: '联网激活后，退换会更麻烦',
        method: '联网前用纯白背景检查屏幕观感'
      },
      {
    id: 'bypass-network',
        caseTitle: 'Case 02：跳过联网',
        phenomenon: '系统引导一直要求连接 Wi-Fi',
        risk: '联网后可能自动激活，退换更被动',
        method: 'Shift+F10 → OOBE\\BYPASSNRO → 无 Internet'
      }
    ]
  },
  {
    id: 'system',
    type: 'system',
    navLabel: '系统',
    no: '04',
    kicker: 'SYSTEM SUBTRACTION',
    title: '系统设置：第一次进系统，先把没用的东西关掉',
    subtitle: '新电脑顺手的关键，是少一些打扰、少一些后台。',
    logic: [['拒绝默认', '不要一路下一步'], ['关闭干扰', '广告、推荐、追踪、定位'], ['整理界面', '桌面和开始菜单清爽'], ['控制更新', '理解自动更新和商店的连锁关系']],
    visual: 'system',
    visualTitle: '系统减法控制台',
    visualDesc: '把噪音模块逐个关掉，状态从臃肿变稳定。',
    bottom: ['系统减法逻辑', '先让机器安静下来，再慢慢加功能。'],
    note: '越高频的界面，越值得先清理。',
    cases: [
      {
    id: 'default-widgets',
        caseTitle: 'Case 01：默认推荐和小组件',
        phenomenon: '新闻流、推荐、小组件、定位请求一起出现',
        risk: '后台杂、界面乱、注意力被打断',
        method: '不需要的推荐、定位、小组件先关闭'
      },
      {
    id: 'windows-update',
        caseTitle: 'Case 02：Windows 自动更新',
        phenomenon: '赶着用电脑时，系统突然开始更新',
        risk: '开机、重启、关机时间不可控',
        method: '可以暂停更新，不要不懂就彻底禁用'
      },
      {
    id: 'microsoft-store-loop',
        caseTitle: 'Case 03：Microsoft Store 转圈',
        phenomenon: '商店下载应用一直转圈',
        risk: '优化工具可能把更新服务彻底关掉',
        method: '检查 Windows Update 和相关服务'
      }
    ]
  },
  {
    id: 'browser',
    type: 'browser',
    navLabel: '浏览器',
    no: '05',
    kicker: 'DIGITAL ENTRANCE',
    title: '浏览器个性化：浏览器首页要干净，搜索要能正常用',
    subtitle: '浏览器首页决定你每天打开电脑时，先被什么牵引。',
    logic: [['识别混乱', '广告、新闻流、弹窗、搜索混杂'], ['清掉入口', '把默认干扰先降下来'], ['重组常用', '网站、搜索、插件、壁纸'], ['形成习惯', '入口干净，注意力才容易回来']],
    visual: 'browser',
    visualTitle: '数字入口重建',
    visualDesc: '左边是被劫持的入口，右边是自己掌控的入口。',
    bottom: ['浏览器个性化逻辑', '电脑每天从哪里开始，注意力就会被哪里塑形。'],
    note: '个性化不是花哨，是让入口服务你，而不是反过来。',
    cases: [
      {
    id: 'chrome-search-stuck',
        caseTitle: 'Case 01：Chrome 搜索卡死',
        phenomenon: 'Chrome 地址栏搜索一直转圈',
        risk: '默认搜索是 Google，但当前网络访问不了',
        method: '换成百度、Bing 或其他可用搜索'
      },
      {
    id: 'itab-homepage',
        caseTitle: 'Case 02：iTab 首页整理',
        phenomenon: '首页充满广告、新闻流、推荐内容',
        risk: '每次打开浏览器都会被干扰',
        method: '用标签页插件整理网站和搜索入口'
      },
      {
    id: 'wallpaper-engine',
        caseTitle: 'Case 03：Wallpaper Engine 动态壁纸',
        phenomenon: '动态壁纸好看，但轻薄本发热、耗电、卡顿',
        risk: '复杂动态壁纸会占用显卡资源',
        method: '轻薄本优先静态壁纸'
      }
    ]
  },
  {
    id: 'download_storage',
    type: 'storage',
    navLabel: '空间',
    no: '06',
    kicker: 'SPACE DEFENSE',
    title: '软件下载分区：下载软件别点广告，安装路径别全塞 C 盘',
    subtitle: '软件来源和空间路径，决定电脑几年后还能不能顺手。',
    logic: [['守住下载入口', '广告下载、高速下载先拦住'], ['选择可信渠道', '官网和 Microsoft Store 走安全通道'], ['规划硬盘城市', 'C 盘系统区，D 盘资料区'], ['改安装路径', '软件和资料尽量别挤爆 C 盘']],
    visual: 'storage',
    visualTitle: '空间防线 / 硬盘城市规划',
    visualDesc: '下载入口和硬盘分区一起管理，空间秩序才稳。',
    bottom: ['软件与空间的长期逻辑', '今天改一个路径，未来少很多麻烦。'],
    note: '空间管理不是洁癖，是让电脑四年都能正常呼吸。',
    cases: [
      {
    id: 'fast-download',
        caseTitle: 'Case 01：高速下载 / 安全下载',
        phenomenon: '最显眼的是高速下载、安全下载按钮',
        risk: '可能是捆绑安装器，点进去送全家桶',
        method: '优先官网、官方商店、可信渠道'
      },
      {
    id: 'ad-link-first',
        caseTitle: 'Case 02：广告链接排第一',
        phenomenon: '搜索微信、QQ，最上方可能是广告链接',
        risk: '看起来像官网，实际是下载站或推广页',
        method: '认准官网标识和真实域名'
      },
      {
    id: 'chat-cache-c-drive',
        caseTitle: 'Case 03：微信 QQ 占满 C 盘',
        phenomenon: '群文件、图片、聊天记录越来越多',
        risk: '默认缓存路径在 C 盘，系统盘爆满',
        method: '安装路径和保存路径尽量改到 D 盘'
      },
      {
    id: 'heavy-apps-later',
        caseTitle: 'Case 04：PR / PS / AE 不要提前装',
        phenomenon: '新电脑到手就想把大型软件装满',
        risk: '占空间、占后台，还不一定马上用得上',
        method: '需要时再装，先用轻量工具过渡'
      }
    ]
  },
  {
    id: 'ai_curiosity',
    type: 'growth',
    navLabel: 'AI',
    no: '07',
    kicker: 'CURIOSITY MODE',
    title: 'AI 与好奇心：AI 可以玩，但第一台电脑别只盯着 AI',
    subtitle: 'AI 是工具的一部分，真正重要的是你愿意探索和解决问题。',
    logic: [['从想玩开始', '兴趣是最自然的入口'], ['搜索教程', '把问题拆成能查的关键词'], ['遇到报错', '路径、权限、文件开始变具体'], ['解决复盘', '能力在循环里长出来']],
    visual: 'growth',
    visualTitle: '能力生长系统',
    visualDesc: '真实问题推动搜索、排错、理解和增长。',
    bottom: ['结尾的表达逻辑', '先顺手，再生产力；先愿意打开，再谈长期成长。'],
    note: '第一台电脑的真正价值，是给你一个可以自己掌控的复杂世界。',
    cases: [
      {
    id: 'ai-error-explainer',
        caseTitle: 'Case 01：AI 解释报错',
        phenomenon: '装软件、玩游戏、改设置时遇到报错',
        risk: '自己看不懂英文或代码提示',
        method: '截图或复制报错给 AI，问原因和下一步'
      }
    ]
  }
];

export const nav = scenes.filter((scene) => !scene.opening).map((scene) => scene.navLabel);

export const sceneIdToIndex = new Map(scenes.map((scene, index) => [scene.id, index]));

export function getSceneIndexById(sceneId) {
  return sceneIdToIndex.has(sceneId) ? sceneIdToIndex.get(sceneId) : -1;
}

export function getCaseIndexById(sceneId, caseId) {
  const scene = scenes[getSceneIndexById(sceneId)];
  if (!scene || !caseId) return null;
  const index = (scene.cases || []).findIndex((item) => item.id === caseId);
  return index >= 0 ? index : null;
}

export function getCaseIdByIndex(sceneId, caseIndex) {
  const scene = scenes[getSceneIndexById(sceneId)];
  return scene?.cases?.[caseIndex]?.id || null;
}
