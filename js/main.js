import { scenes, nav, getSceneIndexById, getCaseIndexById } from './scenes.js';
import { audioSources, createAudioPlayer as createBufferPlayer } from './player.js';
import { TimelineResolver } from './timeline.js';

const stage = document.getElementById('stage');
const audio = document.getElementById('voiceAudio');
const logicSteps = [2, 3, 4, 6];
const baseStep = 7;
let current = 0;
let step = 0;
let inputLocked = false;
let autoplayMode = false;
let forcedCase = null;
let visualTimeline = [];
let subtitles = [];
let timelineResolver = null;
let lastTimelineItem = null;
let lastCaption = null;
let lastResolvedVisualKey = '';
let appState = {
  mode: 'manual',
  time: 0,
  sceneId: scenes[0]?.id || null,
  step: 0,
  caseId: null,
  caseVisible: false,
  subtitleId: null,
  isPlaying: false
};
let autoplayFrame = 0;
let timelineStatus = 'loading';
let timelineErrorMessage = '';
let pendingAutoPlay = false;
let audioStatus = 'idle';
let audioErrorMessage = '';
let subtitleOffset = -0.08;
let volumeMultiplier = 2;
let activeCaptionKey = '';
let activeCaptionSince = 0;

stage.dataset.mode = 'manual';

function logicHTML(scene) {
  return scene.logic.map(([heading, body], index) => `
    <div class="logic-item" data-enter="${scene.logicSteps?.[index] ?? logicSteps[index] ?? (index + 2)}">
      <div class="logic-dot"></div>
      <div><h3>${heading}</h3><p>${body}</p></div>
    </div>
  `).join('');
}

function progressHTML(activeIndex) {
  return nav.map((label, index) => `
    <div class="prog-item ${index === activeIndex ? 'active' : ''}">
      <div class="prog-dot">${String(index + 1).padStart(2, '0')}</div>${label}
    </div>
  `).join('');
}

function getNavIndex(sceneIndex) {
  if (sceneIndex <= 0) return -1;
  return Math.max(0, Math.min(nav.length - 1, sceneIndex - 1));
}

function getBaseStep(scene) {
  return scene.mainSteps || baseStep;
}

function getCaseSchedule(scene) {
  let cursor = getBaseStep(scene) + 1;
  return (scene.cases || []).map((item, index) => {
    const holdSteps = item.holdSteps || 2;
    const id = item.id || `case-${index + 1}`;
    const start = cursor;
    const end = start + holdSteps - 1;
    cursor = end + 1;
    return { ...item, id, index, start, end, holdSteps };
  });
}

function getSceneMax(sceneIndex = current) {
  const scene = scenes[sceneIndex];
  const schedule = getCaseSchedule(scene);
  if (!schedule.length) return getBaseStep(scene);
  return schedule[schedule.length - 1].end + 1;
}

function caseCardsHTML(scene) {
  const schedule = getCaseSchedule(scene);
  if (!schedule.length) return '';

  return schedule.map((item) => `
    <article class="case-card" data-case-start="${item.start}" data-case-end="${item.end}" data-case-index="${item.index}" data-case-id="${item.id}" data-hold-steps="${item.holdSteps}">
      <h3>${item.caseTitle}</h3>
      <div class="case-line"><b>现象</b><span>${item.phenomenon}</span></div>
      <div class="case-line"><b>风险</b><span>${item.risk}</span></div>
      <div class="case-line"><b>处理</b><span>${item.method}</span></div>
    </article>
  `).join('');
}

function visualLabel(scene) {
  return `<div class="visual-label" data-enter="3"><h2>${scene.visualTitle}</h2><p>${scene.visualDesc}</p></div>`;
}

function openingVisual(scene) {
  return `${visualLabel(scene)}
    <div class="opening-bridge">
      <div class="fatigue-stack glass" data-enter="3">
        <b>志愿 / 专业</b><small>严肃选择消耗注意力</small>
        <div class="choice-paper">院校排序</div>
        <div class="choice-paper">专业取舍</div>
        <div class="choice-paper">未来路径</div>
      </div>
      <div class="opening-arrow a" data-enter="4"></div>
      <div class="campus-glow" data-enter="4"></div>
      <div class="campus-card glass" data-enter="4"><b>大学生活期待</b><small>宿舍、课程、社团、设备都要开始准备</small></div>
      <div class="opening-arrow b" data-enter="5"></div>
      <div class="device-compare" data-enter="5">
        <div class="device-tile phone glass"><b>手机</b><small>高频使用，认准大厂，坑相对少</small></div>
        <div class="device-tile laptop glass"><b>电脑</b><small>第一次买，参数和流程坑更多</small></div>
      </div>
      <div class="focus-computer" data-enter="6"><b>本期聚焦电脑</b><small>选购、参数、验机、系统、下载、分区</small></div>
    </div>`;
}

function balanceVisual(scene) {
  return `${visualLabel(scene)}
    <div class="balance-system">
      <div class="balance-orbit" data-enter="3"></div>
      <div class="balance-core" data-enter="3">✓</div>
      <div class="need-node one glass" data-enter="4"><div><b>游戏娱乐</b><small>性能、散热、屏幕</small></div></div>
      <div class="need-node two glass" data-enter="4"><div><b>学习办公</b><small>续航、键盘、便携</small></div></div>
      <div class="need-node three glass" data-enter="4"><div><b>内容开发</b><small>内存、接口、稳定</small></div></div>
      <div class="balance-chip c1 glass" data-enter="5">性能</div>
      <div class="balance-chip c2 glass" data-enter="5">续航</div>
      <div class="balance-chip c3 glass" data-enter="5">便携</div>
      <div class="balance-chip c4 glass" data-enter="5">预算</div>
    </div>`;
}

function scannerVisual(scene) {
  return `${visualLabel(scene)}
    <div class="scanner-lab">
      <div class="spec-card glass" data-enter="3">
        <h3>低价神机配置牌</h3>
        <div class="spec-row"><span>内存</span><strong>32GB</strong></div>
        <div class="spec-row"><span>独显</span><strong>8GB</strong></div>
        <div class="spec-row"><span>睿频</span><strong>超高</strong></div>
        <div class="spec-row"><span>价格</span><strong>很香</strong></div>
      </div>
      <div class="scanner-frame" data-enter="4">
        <div class="scan-beam"></div>
        <div class="risk-tag r1" data-enter="5"><b>低频内存</b><small>容量大但速度慢</small></div>
        <div class="risk-tag r2" data-enter="5"><b>魔改显卡</b><small>型号像但来源怪</small></div>
        <div class="risk-tag r3" data-enter="6"><b>散热压不住</b><small>峰值高不等于稳</small></div>
        <div class="risk-tag r4" data-enter="6"><b>资料缺失</b><small>评测和拆机难查</small></div>
        <div class="risk-tag r5" data-enter="6"><b>售后不稳</b><small>出了问题很被动</small></div>
        <div class="scanner-verdict" data-enter="7">先验证，再下单</div>
      </div>
    </div>`;
}

function inspectionVisual(scene) {
  const checks = [
    ['外观', '边角 / 接缝'],
    ['屏幕', '亮点 / 漏光'],
    ['键盘', '按键 / 触控板'],
    ['声音', '扬声器 / 麦克风'],
    ['Wi-Fi', '连接稳定'],
    ['蓝牙', '配对正常'],
    ['接口', '充电 / USB']
  ];

  return `${visualLabel(scene)}
    <div class="inspection-bay">
      <div class="shield" data-enter="3"></div>
      <div class="laptop-shell" data-enter="3"><div class="laptop-screen"></div><div class="laptop-base"></div></div>
      <div class="check-grid">
        ${checks.map((item, index) => `<div class="check-pill" data-enter="${index < 2 ? 4 : index < 5 ? 5 : 6}"><b>${item[0]}</b><small>${item[1]}</small></div>`).join('')}
      </div>
      <div class="activate-lock glass" data-enter="4"><span></span></div>
    </div>`;
}

function systemVisual(scene) {
  const modules = [
    ['广告推荐', '开始菜单 / 锁屏'],
    ['定位服务', '按需开启'],
    ['新闻流', '小组件噪音'],
    ['小助理', '低频就隐藏'],
    ['个性化追踪', '减少后台画像'],
    ['开机自启', '只留必要项']
  ];

  return `${visualLabel(scene)}
    <div class="system-console">
      <div class="desktop-panel glass" data-enter="3">
        <div class="desktop-top"></div>
        <div class="desktop-body">
          ${modules.map((item, index) => `<div class="noise-module" data-off-step="${index < 2 ? 4 : index < 4 ? 5 : 6}"><b>${item[0]}</b><small>${item[1]}</small><span class="switch"></span></div>`).join('')}
        </div>
      </div>
      <div class="status-meter glass" data-enter="5">
        <h3>系统状态条</h3>
        <div class="meter-track"><span></span></div>
        <p class="meter-caption"></p>
      </div>
    </div>`;
}

function browserVisual(scene) {
  return `${visualLabel(scene)}
    <div class="browser-rebuild">
      <div class="browser-window messy glass" data-enter="3">
        <div class="browser-bar"><i class="dot"></i><i class="dot"></i><i class="dot"></i></div>
        <div class="browser-body">
          <div class="ad-block" data-enter="3">广告位</div>
          <div class="popup-block" data-enter="4">弹窗推荐</div>
          <div class="search-chaos" data-enter="4"></div>
          <div class="news-block" data-enter="4">新闻流 / 热搜 / 乱序入口</div>
        </div>
      </div>
      <div class="arrow-rebuild" data-enter="5"></div>
      <div class="browser-window clean glass" data-enter="5">
        <div class="browser-bar"><i class="dot"></i><i class="dot"></i><i class="dot"></i></div>
        <div class="browser-body">
          <div class="clean-grid">
            <div class="clean-search" data-enter="5">搜索切换 / 地址栏优先</div>
            <div class="clean-tile" data-enter="6"><b>常用网站</b><small>学习 / 邮箱</small></div>
            <div class="clean-tile" data-enter="6"><b>插件</b><small>翻译 / 截图</small></div>
            <div class="clean-tile" data-enter="6"><b>壁纸</b><small>舒服即可</small></div>
            <div class="clean-tile" data-enter="7"><b>课程</b><small>分类固定</small></div>
            <div class="clean-tile" data-enter="7"><b>资料</b><small>云端入口</small></div>
            <div class="clean-tile" data-enter="7"><b>工具</b><small>快捷访问</small></div>
          </div>
        </div>
      </div>
    </div>`;
}

function storageVisual(scene) {
  return `${visualLabel(scene)}
    <div class="storage-city">
      <div class="drive-map glass" data-enter="3">
        <div class="drive-zone system">
          <div class="zone-title"><b>C 盘系统区</b><small>系统 / 驱动 / 必要组件</small></div>
          <div class="city-block"></div><div class="city-block"></div><div class="city-block"></div>
        </div>
        <div class="drive-zone data">
          <div class="zone-title"><b>D 盘资料区</b><small>软件 / 游戏 / 文档 / 聊天记录</small></div>
          <div class="city-block"></div><div class="city-block"></div><div class="city-block"></div><div class="city-block"></div>
        </div>
      </div>
      <div class="download-lane glass" data-enter="4">
        <div class="download-token bad" data-off-step="5">广告下载</div>
        <div class="download-token bad" data-off-step="5">高速下载</div>
        <div class="download-token good" data-enter="6">官网</div>
        <div class="download-token good" data-enter="6">Microsoft Store</div>
      </div>
      <div class="install-path" data-enter="7">安装路径：C:\\ → D:\\</div>
    </div>`;
}

function growthVisual(scene) {
  const nodes = [
    ['想玩游戏', '真实兴趣启动'],
    ['搜索教程', '关键词变具体'],
    ['遇到报错', '权限 / 路径 / 文件'],
    ['解决问题', '一次次排错'],
    ['能力增长', '理解电脑怎么工作']
  ];

  return `${visualLabel(scene)}
    <div class="growth-system">
      <div class="loop-ring" data-enter="3"></div>
      ${nodes.map((node, index) => `<div class="loop-node n${index + 1} glass" data-enter="${index < 2 ? 4 : index < 4 ? 5 : 6}"><b>${node[0]}</b><small>${node[1]}</small></div>`).join('')}
      <div class="loop-arrow a1" data-enter="4"></div>
      <div class="loop-arrow a2" data-enter="5"></div>
      <div class="loop-arrow a3" data-enter="5"></div>
      <div class="loop-arrow a4" data-enter="6"></div>
      <div class="loop-arrow a5" data-enter="6"></div>
      <div class="growth-summary" data-enter="7">电脑技术不是背出来的，是在折腾中长出来的。</div>
    </div>`;
}

function visualHTML(scene) {
  if (scene.visual === 'opening') return openingVisual(scene);
  if (scene.visual === 'balance') return balanceVisual(scene);
  if (scene.visual === 'scanner') return scannerVisual(scene);
  if (scene.visual === 'inspection') return inspectionVisual(scene);
  if (scene.visual === 'system') return systemVisual(scene);
  if (scene.visual === 'browser') return browserVisual(scene);
  if (scene.visual === 'storage') return storageVisual(scene);
  return growthVisual(scene);
}

function sceneHTML(scene, index) {
  const sceneClass = `scene ${index === 0 ? 'active' : ''} ${scene.opening ? 'opening' : ''}`.trim();
  const numMarkup = scene.opening ? `<div class="num opening-mark" data-enter="1">${scene.no}</div>` : `<div class="num" data-enter="1">${scene.no}</div>`;
  const footerMarkup = scene.opening ? '' : `
      <footer class="bottom" data-enter="${getBaseStep(scene)}">
        <div class="bottom-left"><span class="pill">当前讲解</span><h3>${scene.bottom[0]}</h3><p>${scene.bottom[1]}</p></div>
        <div class="progress">${progressHTML(getNavIndex(index))}</div>
      </footer>`;

  return `
    <section class="${sceneClass}" data-scene="${index}" data-scene-id="${scene.id}" data-step="0">
      <div class="kicker" data-enter="1">${scene.kicker}</div>
      <div class="title-block">
        ${numMarkup}
        <div>
          <h1 data-enter="1">${scene.title}</h1>
          <div class="subtitle" data-enter="1">${scene.subtitle}</div>
        </div>
      </div>
      <aside class="logic"><div class="logic-line"></div>${logicHTML(scene)}</aside>
      <div class="main-visual"><div class="visual-stage">${visualHTML(scene)}</div>${caseCardsHTML(scene)}</div>
      ${footerMarkup}
      <div class="note" data-enter="${getBaseStep(scene)}">${scene.note}</div>
      <div class="hint"></div>
    </section>`;
}

stage.insertAdjacentHTML('beforeend', scenes.map(sceneHTML).join(''));
stage.insertAdjacentHTML('beforeend', `
  <div class="playback-panel" id="playbackPanel" aria-label="播放控制">
    <div class="playback-actions">
      <button class="playback-btn" type="button" data-action="back20">-20s</button>
      <button class="playback-btn" type="button" data-action="autoplay">A 自动</button>
      <button class="playback-btn" type="button" data-action="forward20">+20s</button>
      <button class="playback-btn" type="button" data-action="subMinus">提前</button>
      <button class="playback-btn" type="button" data-action="subPlus">延后</button>
      <button class="playback-btn" type="button" data-action="subReset">重置</button>
      <button class="playback-btn" type="button" data-action="replay">R 重播</button>
    </div>
    <div class="playback-readout">
      <span id="playbackTime">00:00.0</span>
      <span id="playbackMode">手动模式</span>
      <span id="playbackVisual">S0 / Step 0</span>
      <span id="playbackData">timeline loading</span>
      <span id="playbackOffset">Sub -0.08s</span>
      <span id="playbackGain">Gain 2.0x</span>
    </div>
    <div class="playback-wave" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  </div>
  <div class="subtitle-overlay" id="captionStrip"><span class="subtitle-text" id="captionText"></span></div>
  <div class="timeline-error" id="timelineError" hidden></div>
  <div class="debug-panel" id="debugPanel" hidden>
    <h3>Timeline Debug</h3>
    <div class="debug-grid">
      <b>time</b><span id="debugTime">0.0</span>
      <b>sceneId</b><span id="debugSceneId">manual</span>
      <b>scene</b><span id="debugScene">0</span>
      <b>step</b><span id="debugStep">0</span>
      <b>case</b><span id="debugCase">-</span>
      <b>mode</b><span id="debugMode">manual</span>
      <span class="debug-wide" id="debugLabel">时间轴未加载</span>
      <span class="debug-wide" id="debugCaption"></span>
    </div>
  </div>
`);

const sceneEls = [...document.querySelectorAll('.scene')];
const playbackPanel = document.getElementById('playbackPanel');
const autoplayButton = playbackPanel.querySelector('[data-action="autoplay"]');
const playbackTime = document.getElementById('playbackTime');
const playbackMode = document.getElementById('playbackMode');
const playbackVisual = document.getElementById('playbackVisual');
const playbackData = document.getElementById('playbackData');
const playbackOffset = document.getElementById('playbackOffset');
const playbackGain = document.getElementById('playbackGain');
const captionStrip = document.getElementById('captionStrip');
const captionTextEl = document.getElementById('captionText');
const timelineErrorEl = document.getElementById('timelineError');
const debugPanel = document.getElementById('debugPanel');
const debugTime = document.getElementById('debugTime');
const debugSceneId = document.getElementById('debugSceneId');
const debugScene = document.getElementById('debugScene');
const debugStep = document.getElementById('debugStep');
const debugCase = document.getElementById('debugCase');
const debugMode = document.getElementById('debugMode');
const debugLabel = document.getElementById('debugLabel');
const debugCaption = document.getElementById('debugCaption');

function toFiniteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function formatTime(seconds) {
  const safeSeconds = Math.max(0, toFiniteNumber(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const rest = safeSeconds - minutes * 60;
  return `${String(minutes).padStart(2, '0')}:${rest.toFixed(1).padStart(4, '0')}`;
}

function normalizeList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.value)) return data.value;
  return [];
}

async function loadJSON(path, label) {
  try {
    const response = await fetch(path, { cache: 'no-store' });
    if (!response.ok) throw new Error(`素材路径不存在或不可访问：${path} (${response.status})`);
    return response.json();
  } catch (error) {
    console.error(`[${label}] ${path}`, error);
    throw new Error(`${label}：${error.message}`);
  }
}

async function loadTimeline() {
  timelineStatus = 'loading';
  updatePlaybackPanel(lastTimelineItem, lastCaption);

  const [timelineData, subtitleData] = await Promise.all([
    loadJSON('./data/visualTimeline.json', 'visualTimeline 加载失败'),
    loadJSON('./data/subtitles.json', '字幕加载失败')
  ]);

  timelineResolver = new TimelineResolver({
    visualTimeline: timelineData,
    subtitles: subtitleData,
    scenes,
    subtitleOffset
  });
  visualTimeline = timelineResolver.visualTimeline;
  subtitles = timelineResolver.subtitles;

  if (timelineResolver.validation.errors.length) {
    console.error('[timeline validation errors]', timelineResolver.validation.errors);
    throw new Error(`timeline validation failed: ${timelineResolver.validation.errors.length} error(s)`);
  }
  if (timelineResolver.validation.warnings.length) {
    console.warn('[timeline validation warnings]', timelineResolver.validation.warnings);
  }

  timelineStatus = 'loaded';
  timelineErrorMessage = '';
  timelineErrorEl.hidden = true;
  debugLabel.textContent = `timeline ready: ${visualTimeline.length} visual anchors / ${subtitles.length} subtitles`;
  updatePlaybackPanel(lastTimelineItem, lastCaption);
  return { visualTimeline, subtitles };
}

function hideAudioErrorIfClear() {
  if (timelineStatus === 'failed' || audioStatus === 'failed') return;
  if (timelineErrorEl.textContent.includes('音频加载失败')) {
    timelineErrorEl.hidden = true;
    timelineErrorEl.textContent = '';
  }
}

function showAudioError(error) {
  audioStatus = 'failed';
  audioErrorMessage = '音频加载失败。若出现下载器弹窗，请关闭 IDM 对 localhost 的接管，或使用 Web Audio 模式。';
  timelineErrorEl.textContent = audioErrorMessage;
  timelineErrorEl.hidden = false;
  debugLabel.textContent = audioErrorMessage;
  console.error('[音频加载失败] ./assets/audio/voice.mp3 或 ./assets/audio/voice.m4a', error);
  updatePlaybackPanel(lastTimelineItem, lastCaption);
}

const player = createBufferPlayer(audio, {
  volumeMultiplier,
  onStatus(status) {
    audioStatus = status;
    if (status !== 'failed') {
      audioErrorMessage = '';
      hideAudioErrorIfClear();
    }
    updatePlaybackPanel(lastTimelineItem, lastCaption);
  },
  onError(error) {
    showAudioError(error);
  },
  onEnded() {
    stopAutoplayLoop();
    if (autoplayMode) setAutoplayMode(false, { pauseAudio: false, clearForcedCase: false });
    updatePlaybackPanel(lastTimelineItem, lastCaption);
  }
});

function prepareAudioSource() {
  audioStatus = 'web audio preloading';
  updatePlaybackPanel(lastTimelineItem, lastCaption);
  player.load()
    .then(() => {
      updatePlaybackPanel(lastTimelineItem, lastCaption);
    })
    .catch((error) => {
      console.warn('[audio preload skipped]', error);
      if (audioStatus !== 'failed') audioStatus = 'web audio idle';
      updatePlaybackPanel(lastTimelineItem, lastCaption);
    });
  return Promise.resolve(audioStatus);
}

function showTimelineError(error) {
  timelineStatus = 'failed';
  timelineErrorMessage = '时间轴数据加载失败：请通过本地服务器打开，不要直接双击 HTML。';
  timelineErrorEl.textContent = timelineErrorMessage;
  timelineErrorEl.hidden = false;
  console.error('[timeline-error]', error);
  updatePlaybackPanel(lastTimelineItem, lastCaption);
}

function getVisualStateAtTime(seconds) {
  return timelineResolver?.findVisualStateAtTime(seconds) || null;
}

function getCaptionKey(caption) {
  if (!caption) return '';
  return caption.id || `${caption.start}:${caption.end}:${caption.text}`;
}

function findCaptionAtTime(seconds, offset = subtitleOffset) {
  return timelineResolver?.findSubtitleAtTime(seconds, offset) || null;
}

function getCaptionAtTime(seconds, offset = subtitleOffset, commit = true) {
  const mediaTime = Math.max(0, toFiniteNumber(seconds));
  const candidate = findCaptionAtTime(mediaTime, offset);
  if (commit) {
    activeCaptionKey = getCaptionKey(candidate);
    activeCaptionSince = mediaTime;
  }
  return candidate;
}

function getCurrentCaseIndex(sceneIndex = current, sceneStep = step) {
  if (forcedCase && forcedCase.scene === sceneIndex) return forcedCase.caseIndex;
  const schedule = getCaseSchedule(scenes[sceneIndex]);
  const activeCase = schedule.find((item) => sceneStep >= item.start && sceneStep <= item.end);
  return activeCase ? activeCase.index : null;
}

function findTimeByVisualState(sceneIndex = current, sceneStep = step, caseIndex = getCurrentCaseIndex(sceneIndex, sceneStep)) {
  if (!timelineResolver) return player.getCurrentTime();

  const numericScene = toFiniteNumber(sceneIndex, current);
  const numericStep = toFiniteNumber(sceneStep, step);
  const numericCase = caseIndex === null || caseIndex === undefined ? null : Number(caseIndex);
  const sceneId = scenes[numericScene]?.id || scenes[current]?.id;
  const caseId = numericCase !== null && Number.isFinite(numericCase)
    ? scenes[numericScene]?.cases?.[numericCase]?.id || null
    : null;

  return timelineResolver.findTimeByVisualState(sceneId, numericStep, caseId, player.getCurrentTime());
}

function updatePlaybackPanel(item = lastTimelineItem, caption = lastCaption) {
  const time = player.getCurrentTime();
  playbackTime.textContent = formatTime(time);
  playbackMode.textContent = autoplayMode ? (player.isPlaying ? '自动播放' : '自动暂停') : '手动模式';
  playbackVisual.textContent = `${scenes[current]?.id || `S${String(current).padStart(2, '0')}`} / Step ${step} / Case ${forcedCase ? (forcedCase.caseId || forcedCase.caseIndex + 1) : '-'}`;
  const timelineLabel = timelineStatus === 'loaded'
    ? `timeline loaded ${visualTimeline.length}`
    : timelineStatus === 'failed'
      ? 'timeline failed'
      : 'timeline loading';
  const audioLabel = audioStatus || 'audio idle';
  playbackData.textContent = `${timelineLabel} / ${audioLabel}`;
  playbackOffset.textContent = `Sub ${subtitleOffset >= 0 ? '+' : ''}${subtitleOffset.toFixed(2)}s`;
  playbackGain.textContent = `Gain ${volumeMultiplier.toFixed(1)}x`;
  autoplayButton.classList.toggle('is-active', autoplayMode);

  const captionText = caption?.text || '';
  captionTextEl.textContent = captionText;
  captionStrip.classList.toggle('has-caption', Boolean(autoplayMode && captionText));

  debugTime.textContent = formatTime(time);
  debugSceneId.textContent = item?.sceneId || (autoplayMode ? 'timeline' : 'manual');
  debugScene.textContent = String(current);
  debugStep.textContent = String(step);
  debugCase.textContent = forcedCase ? String(forcedCase.caseId || forcedCase.caseIndex) : '-';
  debugMode.textContent = autoplayMode ? 'autoplay' : 'manual';
  debugLabel.textContent = item?.label || item?.caption || debugLabel.textContent || '-';
  debugCaption.textContent = captionText;
}

function setSceneStep(sceneIndex, sceneStep) {
  const nextScene = toFiniteNumber(sceneIndex, current);
  current = Math.max(0, Math.min(sceneEls.length - 1, nextScene));
  step = Math.max(0, Math.min(getSceneMax(current), toFiniteNumber(sceneStep, 0)));
  render();
}

function visualKey(sceneIndex, sceneStep, caseState = forcedCase) {
  const sceneId = scenes[sceneIndex]?.id || `scene-${sceneIndex}`;
  const caseId = caseState?.caseId || '';
  return `${sceneId}|${Number(sceneStep) || 0}|${caseId}|${caseState ? 'case' : 'main'}`;
}

function renderAtTime(seconds) {
  const resolvedState = timelineResolver?.resolve(seconds, subtitleOffset);
  const item = resolvedState?.visual || getVisualStateAtTime(seconds);
  const caption = resolvedState?.subtitle || getCaptionAtTime(seconds);
  lastCaption = caption;

  if (item) {
    const nextScene = toFiniteNumber(item.scene, current);
    const nextStep = toFiniteNumber(item.step, step);
    const nextCase = item.caseVisible === true && Number.isFinite(Number(item.caseIndex))
      ? { scene: nextScene, sceneId: item.sceneId, caseIndex: Number(item.caseIndex), caseId: item.caseId || null }
      : null;
    const nextVisualKey = visualKey(nextScene, nextStep, nextCase);
    const previousVisualKey = visualKey(current, step, forcedCase);

    lastTimelineItem = item;
    forcedCase = nextCase;
    lastResolvedVisualKey = nextVisualKey;
    appState = {
      mode: 'auto',
      time: toFiniteNumber(seconds),
      sceneId: item.sceneId || scenes[nextScene]?.id || null,
      step: nextStep,
      caseId: nextCase?.caseId || null,
      caseVisible: Boolean(nextCase),
      subtitleId: caption?.id || null,
      isPlaying: player.isPlaying
    };

    if (nextScene !== current || nextStep !== step || nextVisualKey !== previousVisualKey) {
      setSceneStep(nextScene, nextStep);
    } else {
      updatePlaybackPanel(item, caption);
    }
  } else {
    forcedCase = null;
    lastResolvedVisualKey = '';
    appState = {
      mode: autoplayMode ? 'auto' : 'manual',
      time: toFiniteNumber(seconds),
      sceneId: scenes[current]?.id || null,
      step,
      caseId: null,
      caseVisible: false,
      subtitleId: caption?.id || null,
      isPlaying: player.isPlaying
    };
    updatePlaybackPanel(null, caption);
  }
}

function autoplayTick() {
  if (!autoplayMode || !player.isPlaying) {
    autoplayFrame = 0;
    updatePlaybackPanel(lastTimelineItem, lastCaption);
    return;
  }

  renderAtTime(player.getCurrentTime());
  autoplayFrame = window.requestAnimationFrame(autoplayTick);
}

function startAutoplayLoop() {
  stopAutoplayLoop();
  autoplayFrame = window.requestAnimationFrame(autoplayTick);
}

function stopAutoplayLoop() {
  if (!autoplayFrame) return;
  window.cancelAnimationFrame(autoplayFrame);
  autoplayFrame = 0;
}

async function setAutoplayMode(enabled, options = {}) {
  if (enabled && timelineStatus === 'failed') {
    showTimelineError(timelineErrorMessage || 'timeline failed');
    return;
  }

  const wasAutoplay = autoplayMode;
  autoplayMode = Boolean(enabled);
  stage.dataset.mode = autoplayMode ? 'autoplay' : 'manual';

  if (autoplayMode) {
    if (!wasAutoplay && options.alignToVisual !== false) {
      const alignedTime = findTimeByVisualState(current, step, getCurrentCaseIndex());
      player.seek(alignedTime);
    }

    renderAtTime(player.getCurrentTime());
    await requestAudioPlay();
  } else {
    pendingAutoPlay = false;
    stopAutoplayLoop();
    if (options.pauseAudio !== false) player.pause();
    if (options.clearForcedCase !== false) forcedCase = null;
    render();
  }

  updatePlaybackPanel(lastTimelineItem, lastCaption);
}

async function requestAudioPlay() {
  pendingAutoPlay = true;
  try {
    await player.play();
    pendingAutoPlay = false;
    if (autoplayMode) startAutoplayLoop();
    updatePlaybackPanel(lastTimelineItem, lastCaption);
  } catch (error) {
    pendingAutoPlay = false;
    autoplayMode = false;
    stage.dataset.mode = 'manual';
    stopAutoplayLoop();
    debugLabel.textContent = `音频播放失败：${error.message}`;
    showAudioError(error);
    render();
  }
}

function adjustSubtitleOffset(delta) {
  subtitleOffset = Math.round((subtitleOffset + delta) * 100) / 100;
  subtitleOffset = Math.max(-2, Math.min(2, subtitleOffset));
  lastCaption = getCaptionAtTime(player.getCurrentTime());
  if (autoplayMode) {
    renderAtTime(player.getCurrentTime());
  }
  updatePlaybackPanel(lastTimelineItem, lastCaption);
}

function resetSubtitleOffset() {
  subtitleOffset = -0.08;
  activeCaptionKey = '';
  activeCaptionSince = player.getCurrentTime();
  lastCaption = getCaptionAtTime(player.getCurrentTime());
  if (autoplayMode) {
    renderAtTime(player.getCurrentTime());
  }
  updatePlaybackPanel(lastTimelineItem, lastCaption);
}

function retryPendingPlayback() {
  if (!autoplayMode || !pendingAutoPlay || player.isPlaying) return;
  requestAudioPlay();
}

function toggleAudioPlayback() {
  if (!autoplayMode) {
    setAutoplayMode(true);
    return;
  }

  if (!player.isPlaying) {
    requestAudioPlay();
  } else {
    pendingAutoPlay = false;
    player.pause();
    updatePlaybackPanel(lastTimelineItem, lastCaption);
  }
}

function seekBy(delta) {
  const duration = player.getDuration() || Infinity;
  const nextTime = Math.max(0, Math.min(duration, player.getCurrentTime() + delta));
  player.seek(nextTime);
  renderAtTime(player.getCurrentTime());
  if (autoplayMode && player.isPlaying) startAutoplayLoop();
}

function enterManualMode() {
  if (autoplayMode) setAutoplayMode(false);
  forcedCase = null;
}

function toggleDebugPanel() {
  debugPanel.hidden = !debugPanel.hidden;
  updatePlaybackPanel(lastTimelineItem, lastCaption);
}

function getEnterDelay(item, groupIndex) {
  if (item.closest('.logic')) {
    const logicItems = [...item.closest('.logic').querySelectorAll('.logic-item')];
    const logicIndex = Math.max(0, logicItems.indexOf(item));
    return logicIndex * 170;
  }

  if (item.closest('.title-block') || item.classList.contains('kicker')) {
    return Math.min(groupIndex * 160, 320);
  }

  if (item.closest('.main-visual')) {
    return Math.min(groupIndex * 180, 720);
  }

  return Math.min(groupIndex * 150, 480);
}

function render() {
  stage.dataset.scene = String(current);
  stage.dataset.step = String(step);
  appState = {
    mode: autoplayMode ? 'auto' : 'manual',
    time: player.getCurrentTime(),
    sceneId: scenes[current]?.id || null,
    step,
    caseId: forcedCase?.caseId || null,
    caseVisible: Boolean(forcedCase),
    subtitleId: lastCaption?.id || null,
    isPlaying: player.isPlaying
  };

  sceneEls.forEach((sceneEl, index) => {
    const isActive = index === current;
    sceneEl.classList.toggle('active', isActive);
    sceneEl.dataset.step = isActive ? String(step) : '0';

    const enterCounts = new Map();
    sceneEl.querySelectorAll('[data-enter]').forEach((item) => {
      const enterStep = Number(item.dataset.enter);
      const groupIndex = enterCounts.get(enterStep) || 0;
      enterCounts.set(enterStep, groupIndex + 1);
      const visible = isActive && step >= enterStep;
      item.style.setProperty('--enter-delay', visible ? `${getEnterDelay(item, groupIndex)}ms` : '0ms');
      item.classList.toggle('is-visible', visible);
    });

    sceneEl.querySelectorAll('[data-off-step]').forEach((item) => {
      item.classList.toggle('is-off', isActive && step >= Number(item.dataset.offStep));
      item.classList.toggle('is-blocked', isActive && step >= Number(item.dataset.offStep));
    });

    let hasActiveCase = false;
    sceneEl.querySelectorAll('[data-case-start]').forEach((item) => {
      const start = Number(item.dataset.caseStart);
      const end = Number(item.dataset.caseEnd);
      const forcedVisible = Boolean(forcedCase && isActive && forcedCase.scene === index && forcedCase.caseIndex === Number(item.dataset.caseIndex));
      const stepVisible = !autoplayMode && !forcedCase && isActive && step >= start && step <= end;
      const visible = forcedVisible || stepVisible;
      item.classList.toggle('is-visible', visible);
      hasActiveCase = hasActiveCase || visible;
    });

    sceneEl.classList.toggle('case-active', hasActiveCase);
    sceneEl.dataset.caseMode = hasActiveCase ? 'true' : 'false';
  });

  updatePlaybackPanel(lastTimelineItem, lastCaption);
}

function next() {
  enterManualMode();
  const sceneMax = getSceneMax(current);
  if (step < sceneMax) {
    step += 1;
  } else if (current < sceneEls.length - 1) {
    current += 1;
    step = 1;
  }
  render();
}

function prev() {
  enterManualMode();
  if (step > 0) {
    step -= 1;
  } else if (current > 0) {
    current -= 1;
    step = getSceneMax(current);
  }
  render();
}

function reset() {
  enterManualMode();
  current = 0;
  step = 0;
  player.seek(0);
  render();
}

function withInputLock(action) {
  if (inputLocked) return;
  inputLocked = true;
  action();
  window.setTimeout(() => {
    inputLocked = false;
  }, 260);
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;

  if (event.key.toLowerCase() === 'j') {
    event.preventDefault();
    seekBy(-20);
    return;
  }

  if (event.key.toLowerCase() === 'l') {
    event.preventDefault();
    seekBy(20);
    return;
  }

  if (event.key === '[') {
    event.preventDefault();
    adjustSubtitleOffset(-0.05);
    return;
  }

  if (event.key === ']') {
    event.preventDefault();
    adjustSubtitleOffset(0.05);
    return;
  }

  if (event.key.toLowerCase() === 'k') {
    event.preventDefault();
    toggleAudioPlayback();
    return;
  }

  if (event.key === ' ') {
    event.preventDefault();
    if (autoplayMode) {
      toggleAudioPlayback();
    } else {
      withInputLock(next);
    }
    return;
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault();
    if (autoplayMode) {
      seekBy(5);
    } else {
      withInputLock(next);
    }
    return;
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    if (autoplayMode) {
      seekBy(-5);
    } else {
      withInputLock(prev);
    }
    return;
  }

  if (event.key === 'Enter') {
    event.preventDefault();
    withInputLock(next);
    return;
  }

  if (event.key.toLowerCase() === 'r') {
    event.preventDefault();
    if (autoplayMode) {
      player.seek(0);
      renderAtTime(0);
      requestAudioPlay();
    } else {
      reset();
    }
    return;
  }

  if (event.key.toLowerCase() === 'a') {
    event.preventDefault();
    setAutoplayMode(!autoplayMode);
    return;
  }

  if (event.key.toLowerCase() === 't') {
    event.preventDefault();
    toggleDebugPanel();
  }
});

playbackPanel.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  event.stopPropagation();

  if (button.dataset.action === 'autoplay') {
    setAutoplayMode(!autoplayMode);
  }

  if (button.dataset.action === 'back20') {
    seekBy(-20);
  }

  if (button.dataset.action === 'forward20') {
    seekBy(20);
  }

  if (button.dataset.action === 'subMinus') {
    adjustSubtitleOffset(-0.05);
  }

  if (button.dataset.action === 'subPlus') {
    adjustSubtitleOffset(0.05);
  }

  if (button.dataset.action === 'subReset') {
    resetSubtitleOffset();
  }

  if (button.dataset.action === 'replay') {
    player.seek(0);
    if (autoplayMode) {
      renderAtTime(0);
      requestAudioPlay();
    } else {
      reset();
    }
  }
});

audio.addEventListener('play', () => {
  pendingAutoPlay = false;
  if (autoplayMode) startAutoplayLoop();
  updatePlaybackPanel(lastTimelineItem, lastCaption);
});

audio.addEventListener('pause', () => {
  stopAutoplayLoop();
  updatePlaybackPanel(lastTimelineItem, lastCaption);
});

audio.addEventListener('canplay', retryPendingPlayback);
audio.addEventListener('canplaythrough', retryPendingPlayback);

audio.addEventListener('timeupdate', () => {
  if (autoplayMode) {
    renderAtTime(player.getCurrentTime());
    retryPendingPlayback();
  } else {
    updatePlaybackPanel(lastTimelineItem, getCaptionAtTime(player.getCurrentTime()));
  }
});

audio.addEventListener('seeked', () => {
  if (autoplayMode) {
    renderAtTime(player.getCurrentTime());
  } else {
    updatePlaybackPanel(lastTimelineItem, getCaptionAtTime(player.getCurrentTime()));
  }
});

audio.addEventListener('ended', () => setAutoplayMode(false, { pauseAudio: false }));

stage.addEventListener('click', (event) => {
  if (event.target.closest('.playback-panel, .debug-panel')) return;
  withInputLock(next);
});

const timelineReady = Promise.all([
  loadTimeline().catch((error) => {
    showTimelineError(error);
    debugLabel.textContent = `时间轴加载失败：${error.message}`;
    return { visualTimeline: [], subtitles: [] };
  }),
  prepareAudioSource()
]).then(([timelineResult, audioResult]) => ({ ...timelineResult, audioStatus: audioResult }));

render();

window.LaptopDemo = {
  scenes,
  next,
  prev,
  reset,
  ready: timelineReady,
  renderAtTime,
  getVisualStateAtTime,
  findTimeByVisualState,
  seekBy,
  adjustSubtitleOffset,
  setAutoplayMode,
  set(sceneIndexOrId, sceneStep, options = {}) {
    if (options.source !== 'timeline') setAutoplayMode(false);
    const sceneIndex = typeof sceneIndexOrId === 'string'
      ? getSceneIndexById(sceneIndexOrId)
      : toFiniteNumber(sceneIndexOrId, current);
    const scene = scenes[sceneIndex];
    const caseIndex = options.caseId
      ? getCaseIndexById(scene?.id, options.caseId)
      : Number(options.caseIndex);
    forcedCase = Number.isFinite(caseIndex)
      ? { scene: sceneIndex, sceneId: scene?.id || null, caseIndex, caseId: scene?.cases?.[caseIndex]?.id || null }
      : null;
    setSceneStep(sceneIndex, sceneStep);
  },
  getState() {
    return {
      scene: current,
      sceneId: scenes[current]?.id,
      step,
      maxStep: getSceneMax(current),
      baseStep,
      autoplayMode,
      forcedCase,
      timelineItems: visualTimeline.length,
      subtitles: subtitles.length,
      timelineStatus,
      timelineErrorMessage,
      audioStatus,
      audioErrorMessage,
      audioSrc: player.usingFallback ? (audio.currentSrc || audio.src) : audioSources[0].url,
      audioMode: player.usingFallback ? 'fallback-audio-element' : 'web-audio-buffer',
      audioGain: player.getGainValue(),
      audioTime: player.getCurrentTime(),
      audioDuration: player.getDuration(),
      subtitleOffset,
      volumeMultiplier,
      currentTimelineItem: lastTimelineItem,
      currentCaption: lastCaption,
      state: { ...appState }
    };
  }
};
