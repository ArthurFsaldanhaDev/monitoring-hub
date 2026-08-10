const INTERFACE_ZOOM_FACTORS = Object.freeze([
  0.75,
  0.85,
  0.95,
  1,
  1.1,
  1.2,
  1.3,
  1.4,
  1.5,
  1.6,
  1.7,
  1.75,
]);

const DEFAULT_INTERFACE_ZOOM_FACTOR = 1;

function getNextInterfaceZoomFactor(currentFactor, direction) {
  const normalizedCurrent = Number(currentFactor);
  const currentIndex = INTERFACE_ZOOM_FACTORS.indexOf(normalizedCurrent);
  const safeIndex = currentIndex >= 0
    ? currentIndex
    : INTERFACE_ZOOM_FACTORS.indexOf(DEFAULT_INTERFACE_ZOOM_FACTOR);
  const offset = direction === "in" ? 1 : -1;
  const nextIndex = Math.min(
    INTERFACE_ZOOM_FACTORS.length - 1,
    Math.max(0, safeIndex + offset),
  );

  return INTERFACE_ZOOM_FACTORS[nextIndex];
}

module.exports = {
  INTERFACE_ZOOM_FACTORS,
  DEFAULT_INTERFACE_ZOOM_FACTOR,
  getNextInterfaceZoomFactor,
};
