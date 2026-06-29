import { normalizeList, toFiniteNumber } from './timeline.js';

function captionKey(caption) {
  if (!caption) return '';
  return `${caption.start}:${caption.end}:${caption.text}`;
}

export function normalizeSubtitles(data) {
  return normalizeList(data)
    .map((item) => ({
      start: toFiniteNumber(item.start),
      end: toFiniteNumber(item.end),
      text: String(item.text || '').trim()
    }))
    .filter((item) => item.text && item.end > item.start)
    .sort((a, b) => a.start - b.start);
}

export function createSubtitleController({ defaultOffset = -0.08, minHoldSeconds = 0.6 } = {}) {
  let subtitles = [];
  let offset = defaultOffset;
  let lastCaption = null;
  let activeCaptionKey = '';
  let activeCaptionSince = 0;

  function findRaw(seconds) {
    if (!subtitles.length) return null;
    const time = Math.max(0, toFiniteNumber(seconds) - toFiniteNumber(offset));

    if (lastCaption && time >= lastCaption.start && time < lastCaption.end) {
      return lastCaption;
    }

    let left = 0;
    let right = subtitles.length - 1;
    while (left <= right) {
      const middle = Math.floor((left + right) / 2);
      const item = subtitles[middle];
      if (time < item.start) {
        right = middle - 1;
      } else if (time >= item.end) {
        left = middle + 1;
      } else {
        return item;
      }
    }
    return null;
  }

  return {
    get offset() {
      return offset;
    },

    load(data) {
      subtitles = normalizeSubtitles(data);
      lastCaption = null;
      activeCaptionKey = '';
      activeCaptionSince = 0;
      return subtitles;
    },

    count() {
      return subtitles.length;
    },

    getAtTime(seconds, commit = true) {
      const mediaTime = Math.max(0, toFiniteNumber(seconds));
      const candidate = findRaw(mediaTime);
      if (!commit) return candidate;

      const key = captionKey(candidate);
      if (key !== activeCaptionKey) {
        const visibleFor = mediaTime - activeCaptionSince;
        const shouldHoldCurrent = lastCaption && visibleFor >= 0 && visibleFor < minHoldSeconds;
        if (shouldHoldCurrent) return lastCaption;
        activeCaptionKey = key;
        activeCaptionSince = mediaTime;
      }
      lastCaption = candidate;
      return candidate;
    },

    adjustOffset(delta) {
      offset = Math.round((offset + delta) * 100) / 100;
      offset = Math.max(-2, Math.min(2, offset));
      return offset;
    },

    resetOffset() {
      offset = defaultOffset;
      return offset;
    },

    resetHold(seconds = 0) {
      activeCaptionKey = '';
      activeCaptionSince = Math.max(0, toFiniteNumber(seconds));
      lastCaption = null;
    }
  };
}
