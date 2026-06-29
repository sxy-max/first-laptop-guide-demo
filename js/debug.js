export function formatTime(seconds) {
  const safeSeconds = Math.max(0, Number.isFinite(Number(seconds)) ? Number(seconds) : 0);
  const minutes = Math.floor(safeSeconds / 60);
  const rest = safeSeconds - minutes * 60;
  return `${String(minutes).padStart(2, '0')}:${rest.toFixed(1).padStart(4, '0')}`;
}

export function collectDebugElements(root = document) {
  return {
    playbackPanel: root.getElementById('playbackPanel'),
    autoplayButton: root.querySelector('[data-action="autoplay"]'),
    playbackTime: root.getElementById('playbackTime'),
    playbackMode: root.getElementById('playbackMode'),
    playbackVisual: root.getElementById('playbackVisual'),
    playbackData: root.getElementById('playbackData'),
    playbackOffset: root.getElementById('playbackOffset'),
    playbackGain: root.getElementById('playbackGain'),
    captionStrip: root.getElementById('captionStrip'),
    captionTextEl: root.getElementById('captionText'),
    timelineErrorEl: root.getElementById('timelineError'),
    debugPanel: root.getElementById('debugPanel'),
    debugTime: root.getElementById('debugTime'),
    debugSceneId: root.getElementById('debugSceneId'),
    debugScene: root.getElementById('debugScene'),
    debugStep: root.getElementById('debugStep'),
    debugCase: root.getElementById('debugCase'),
    debugMode: root.getElementById('debugMode'),
    debugLabel: root.getElementById('debugLabel'),
    debugCaption: root.getElementById('debugCaption')
  };
}
