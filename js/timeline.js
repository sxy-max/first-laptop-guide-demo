export function toFiniteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function normalizeList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

export async function loadJSON(path, label = 'JSON 加载失败') {
  try {
    const response = await fetch(path, { cache: 'no-store' });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    return response.json();
  } catch (error) {
    console.error(`[${label}] ${path}`, error);
    throw error;
  }
}

export function normalizeVisualTimeline(data, scenes) {
  const sceneIndex = new Map(scenes.map((scene, index) => [scene.id, index]));

  return normalizeList(data)
    .map((item) => {
      let sceneId = item.sceneId;
      if (!sceneId && Number.isFinite(Number(item.scene))) sceneId = scenes[Number(item.scene)]?.id;
      if (!sceneIndex.has(sceneId)) return null;

      const scene = scenes[sceneIndex.get(sceneId)];
      let caseId = item.caseId || null;
      if (!caseId && item.caseVisible && Number.isFinite(Number(item.caseIndex))) {
        caseId = scene?.cases?.[Number(item.caseIndex)]?.id || null;
      }
      const caseIndex = caseId ? (scene.cases || []).findIndex((caseItem) => caseItem.id === caseId) : null;

      return {
        ...item,
        time: toFiniteNumber(item.time),
        sceneId,
        scene: sceneIndex.get(sceneId),
        step: toFiniteNumber(item.step),
        caseId,
        caseIndex: caseIndex !== null && caseIndex >= 0 ? caseIndex : null,
        caseVisible: item.caseVisible === true
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.time - b.time);
}

export function findVisualStateAtTime(visualTimeline, seconds) {
  if (!visualTimeline.length) return null;
  const time = Math.max(0, toFiniteNumber(seconds));
  let left = 0;
  let right = visualTimeline.length - 1;
  let answer = 0;

  while (left <= right) {
    const middle = Math.floor((left + right) / 2);
    if (visualTimeline[middle].time <= time) {
      answer = middle;
      left = middle + 1;
    } else {
      right = middle - 1;
    }
  }

  return visualTimeline[answer];
}

export function findTimeByVisualState(visualTimeline, { sceneId, step, caseId = null, fallbackTime = 0 } = {}) {
  if (!visualTimeline.length) return fallbackTime;

  const numericStep = toFiniteNumber(step);
  let candidates = visualTimeline.filter((item) => item.sceneId === sceneId);
  if (!candidates.length) candidates = visualTimeline;

  if (caseId) {
    const caseMatches = candidates.filter((item) => item.caseVisible === true && item.caseId === caseId);
    if (caseMatches.length) candidates = caseMatches;
  } else {
    const noCaseMatches = candidates.filter((item) => item.caseVisible !== true);
    if (noCaseMatches.length) candidates = noCaseMatches;
  }

  const exactStepMatches = candidates.filter((item) => Number(item.step) === numericStep);
  const pool = exactStepMatches.length ? exactStepMatches : candidates;
  const best = pool.reduce((winner, item) => {
    const score =
      Math.abs(Number(item.step) - numericStep) * 20 +
      (caseId && item.caseId !== caseId ? 12 : 0) +
      (!caseId && item.caseVisible === true ? 6 : 0);
    return score < winner.score ? { item, score } : winner;
  }, { item: pool[0], score: Infinity }).item;

  return toFiniteNumber(best?.time, fallbackTime);
}

function binarySearchByTime(items, time, key = 'time') {
  if (!items.length) return null;
  let left = 0;
  let right = items.length - 1;
  let answer = 0;
  while (left <= right) {
    const middle = Math.floor((left + right) / 2);
    if (items[middle][key] <= time) {
      answer = middle;
      left = middle + 1;
    } else {
      right = middle - 1;
    }
  }
  return items[answer];
}

export class TimelineResolver {
  constructor({ visualTimeline = [], subtitles = [], scenes = [], subtitleOffset = -0.08 } = {}) {
    this.scenes = scenes;
    this.sceneIds = new Set(scenes.map((scene) => scene.id));
    this.caseIdsByScene = new Map(
      scenes.map((scene) => [scene.id, new Set((scene.cases || []).map((item) => item.id))])
    );
    this.visualTimeline = normalizeVisualTimeline(visualTimeline, scenes);
    this.subtitles = normalizeList(subtitles)
      .map((item, index) => ({
        id: item.id || `subtitle-${index + 1}`,
        start: toFiniteNumber(item.start),
        end: toFiniteNumber(item.end),
        text: String(item.text || '').trim()
      }))
      .filter((item) => item.text && item.end > item.start)
      .sort((a, b) => a.start - b.start);
    this.subtitleOffset = subtitleOffset;
    this.timeByVisualKey = new Map();
    this.validation = this.validate();
    this.buildVisualIndex();
  }

  buildVisualIndex() {
    for (const item of this.visualTimeline) {
      const keys = [
        this.visualKey(item.sceneId, item.step, item.caseId),
        this.visualKey(item.sceneId, item.step, null)
      ];
      for (const key of keys) {
        if (!this.timeByVisualKey.has(key)) this.timeByVisualKey.set(key, item.time);
      }
    }
  }

  visualKey(sceneId, step, caseId = null) {
    return `${sceneId || ''}|${Number(step) || 0}|${caseId || ''}`;
  }

  validate() {
    const errors = [];
    const warnings = [];
    let previousTime = -Infinity;
    const seenTimes = new Set();

    for (const item of this.visualTimeline) {
      if (!this.sceneIds.has(item.sceneId)) {
        errors.push({ type: 'unknown_scene', item });
      }
      if (item.caseId && !this.caseIdsByScene.get(item.sceneId)?.has(item.caseId)) {
        errors.push({ type: 'unknown_case', item });
      }
      if (item.time <= previousTime) {
        errors.push({ type: 'non_increasing_visual_time', time: item.time, previousTime });
      }
      const timeKey = item.time.toFixed(3);
      if (seenTimes.has(timeKey)) warnings.push({ type: 'duplicate_visual_time', time: item.time });
      seenTimes.add(timeKey);
      previousTime = item.time;
    }

    let previousSubtitle = null;
    for (const item of this.subtitles) {
      if (!item.text) errors.push({ type: 'empty_subtitle', item });
      if (item.end <= item.start) errors.push({ type: 'invalid_subtitle_time', item });
      if (item.text.length > 34) warnings.push({ type: 'long_subtitle', length: item.text.length, item });
      if (previousSubtitle && item.start < previousSubtitle.end - 0.05) {
        warnings.push({ type: 'subtitle_overlap', previous: previousSubtitle, item });
      }
      previousSubtitle = item;
    }

    return { errors, warnings };
  }

  findVisualStateAtTime(time) {
    return binarySearchByTime(this.visualTimeline, Math.max(0, toFiniteNumber(time)), 'time');
  }

  findSubtitleAtTime(time, offset = this.subtitleOffset) {
    if (!this.subtitles.length) return null;
    const target = Math.max(0, toFiniteNumber(time) - toFiniteNumber(offset));
    let left = 0;
    let right = this.subtitles.length - 1;
    while (left <= right) {
      const middle = Math.floor((left + right) / 2);
      const item = this.subtitles[middle];
      if (target < item.start) {
        right = middle - 1;
      } else if (target >= item.end) {
        left = middle + 1;
      } else {
        return item;
      }
    }
    return null;
  }

  findTimeByVisualState(sceneId, step, caseId = null, fallbackTime = 0) {
    const exact = this.timeByVisualKey.get(this.visualKey(sceneId, step, caseId));
    if (Number.isFinite(exact)) return exact;
    const noCase = this.timeByVisualKey.get(this.visualKey(sceneId, step, null));
    if (Number.isFinite(noCase)) return noCase;
    return findTimeByVisualState(this.visualTimeline, { sceneId, step, caseId, fallbackTime });
  }

  resolve(time, offset = this.subtitleOffset) {
    const visual = this.findVisualStateAtTime(time);
    const subtitle = this.findSubtitleAtTime(time, offset);
    return {
      mode: 'auto',
      time: toFiniteNumber(time),
      sceneId: visual?.sceneId || null,
      scene: visual?.scene ?? null,
      step: visual?.step ?? 0,
      caseId: visual?.caseId || null,
      caseIndex: visual?.caseIndex ?? null,
      caseVisible: visual?.caseVisible === true,
      subtitleId: subtitle?.id || null,
      subtitle,
      visual
    };
  }
}
