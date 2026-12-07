const viewerFrame = document.querySelector('#viewer-panel iframe');
let settingsRequested = false;

function deliverSettingsRequest() {
  if (settingsRequested) {
    viewerFrame.contentWindow.postMessage('ongi:open-viewer-settings', '*');
  }
}

viewerFrame.addEventListener('load', () => {
  deliverSettingsRequest();
  window.ongiDesktop?.viewerReady();
});
window.addEventListener('message', (event) => {
  if (event.source !== viewerFrame.contentWindow) return;

  if (event.data?.type === 'ongi:font-families' && event.ports[0]) {
    const port=event.ports[0];
    window.ongiDesktop.fontFamilies().then(names=>port.postMessage(names),()=>port.postMessage([])).finally(()=>port.close());
  }
  if (event.data === 'ongi:viewer-settings-opened') {
    settingsRequested = false;
  }
  if (event.data === 'ongi:viewer-ready') {
    deliverSettingsRequest();
    window.ongiDesktop?.viewerReady();
  }
  if (event.data === 'ongi:open-default-apps') window.ongiDesktop?.openDefaultApps();
  if (event.data?.type === 'ongi:always-on-top' && typeof event.data.enabled === 'boolean') {
    window.ongiDesktop?.setAlwaysOnTop(event.data.enabled);
  }
  if (event.data?.type === 'ongi:local-images') {
    const { requestId, action, id, extensions } = event.data;
    const reply = (result) => viewerFrame.contentWindow.postMessage({
      type: 'ongi:local-images-result', requestId, result,
    }, '*');
    if (!window.ongiDesktop) {
      reply(null);
      return;
    }
    window.ongiDesktop.localImages({ action, id, extensions }).then(reply, () => reply(null));
  }
});

window.ongiDesktop?.onImage((image) => {

  viewerFrame.contentWindow.postMessage({ type: 'ongi:associated-image', image }, '*');
});


window.openOngiPreferences = () => { settingsRequested = true; deliverSettingsRequest(); };