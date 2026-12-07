(function () {
  function viewScale(mode, bounds, image, previous) {
    const horizontal = bounds.width / image.width;
    const vertical = bounds.height / image.height;
    switch (mode) {
      case 'fit': return Math.min(horizontal, vertical);
      case 'width': return horizontal;
      case 'height': return vertical;
      case 'original': return 1;
      case 'keep':
      case 'custom': return previous;
      default: return Math.min(1, horizontal, vertical);
    }
  }

  function imageIndex(index, count, wrap) {
    if (!count) return -1;
    if (wrap) return ((index % count) + count) % count;
    return Math.max(0, Math.min(count - 1, index));
  }

  const view = { viewScale, imageIndex };
  if (typeof module === 'object') module.exports = view;
  else window.ongiViewerView = view;
})();
