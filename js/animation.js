export function getEnterDelay(item, groupIndex) {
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

export function applyAnimationState({ stage, sceneEls, current, step, forcedCase, autoplayMode }) {
  stage.dataset.scene = String(current);
  stage.dataset.step = String(step);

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
      item.classList.toggle('is-visible', visible);
      item.style.setProperty('--enter-delay', visible ? `${getEnterDelay(item, groupIndex)}ms` : '0ms');
    });

    sceneEl.querySelectorAll('[data-off-step]').forEach((item) => {
      const offStep = Number(item.dataset.offStep);
      item.classList.toggle('is-blocked', isActive && step >= offStep);
    });

    let hasActiveCase = false;
    sceneEl.querySelectorAll('[data-case-start]').forEach((item) => {
      const start = Number(item.dataset.caseStart);
      const end = Number(item.dataset.caseEnd);
      const forcedVisible = Boolean(
        forcedCase &&
        isActive &&
        forcedCase.sceneId === sceneEl.dataset.sceneId &&
        (forcedCase.caseId
          ? forcedCase.caseId === item.dataset.caseId
          : forcedCase.caseIndex === Number(item.dataset.caseIndex))
      );
      const stepVisible = !autoplayMode && !forcedCase && isActive && step >= start && step <= end;
      const visible = forcedVisible || stepVisible;
      item.classList.toggle('is-visible', visible);
      if (visible) hasActiveCase = true;
      item.querySelectorAll('.case-line').forEach((line, lineIndex) => {
        line.style.setProperty('--case-line-delay', `${380 + lineIndex * 150}ms`);
      });
    });

    sceneEl.classList.toggle('case-active', hasActiveCase);
  });
}
