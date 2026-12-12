const fs = require('node:fs');
const path = require('node:path');

const output = __dirname;
const {designPage, foundation} = require('./astryx-design.cjs');
const baseline = path.join(output, 'baseline');
const text = name => fs.readFileSync(path.join(baseline, name), 'utf8').replace(/\r\n/g, '\n');
const source = name => fs.readFileSync(path.join(output, name), 'utf8');
const save = (name, value) => fs.writeFileSync(path.join(output, name), value);
function range(s, start, end) {
  const a = s.indexOf(start);
  const b = s.indexOf(end, a + start.length);
  if (a < 0 || b < 0) throw new Error('기존 뷰어 경계 없음: ' + start + ' / ' + end);
  return [a, b];
}
function slice(s, start, end) { const [a, b] = range(s, start, end); return s.slice(a, b); }
function cut(s, start, end, insert = '') {
  const [a, b] = range(s, start, end);
  return s.slice(0, a) + insert + s.slice(b);
}
function replace(s, from, to) {
  if (!s.includes(from)) throw new Error('기존 뷰어 항목 없음: ' + from);
  return s.replace(from, to);
}


const names = JSON.parse(source('locales/languages.json'));
const keys = JSON.parse(source('locales/en.json'));
const tables = {};
for (const code of Object.keys(names).filter(code => !['ko','en'].includes(code))) {
  const table = JSON.parse(source('locales/' + code + '.json'));
  const tokens = value => (value.match(/\{\w+\}/g) || []).sort().join(',');
  if (table.length !== keys.length) throw Error('번역 항목 수 불일치: ' + code);
  keys.forEach((key,i) => {
    if (typeof table[i] !== 'string' || !table[i].trim() || tokens(key) !== tokens(table[i])) throw Error('번역 확인: '+code+' '+i+' '+key);
  });
  tables[code] = table;
}
const manualLabels = JSON.parse(source('locales/manual.json'));
const localeSource = '      const manualLabels = '+JSON.stringify(manualLabels)+';\n' + '      const localeData = ' + JSON.stringify({names, keys, tables}).replace(/</g, '\\u003c') + ';\n';

function buildViewer(native) {
  let page = text(native ? 'desktop-viewer.html' : 'browser-viewer.html');
  page = page.replace(/<title>[^<]+<\/title>/, '<title>ONGI Image Viewer</title>');
  page = page.replace(/^\s*<link[^>]*https:[^\n]*\n/gm, '\n');
  page = page.replace(/^\s*<style>\s*@font-face\s*\{[\s\S]*?<\/style>\s*/m, '\n');
  page = page.replace(/^\s*<script src="font-(?:coverage|picker)\.js"><\/script>\s*/gm, '\n');
  const css = ['base.css', 'settings-theme.css'].map(text).concat(source('viewer.css'), source('astryx-viewer.css')).join('\n');
  page = page.replace(/<link[^>]*href="(?:ONGI_Image_Viewer_Studio|settings-theme)\.css"[^>]*>/g, '');
  page = replace(page, '</head>', '<style>' + foundation + '\n' + css + '</style></head>');
  page = replace(page, '<script src="viewer-view.js"></script>', '<script>' + text('viewer-view.js') + '</script>');
  const edit = slice(page, '          <div id="tab-panel-edit"', '<!-- [TAB 2]');
  const editButtons = source('edit-tools.html');
  const original = page;
  let bubblePanel = slice(page, '<div id="tab-panel-bubble"', '<!-- [TAB 4]');
  bubblePanel = bubblePanel.replace('class="hidden space-y-4"', 'class="space-y-4"')
    .replace('통합 글씨체 (말풍선 · 낙인 공유)', '글씨체')
    .replace(/(<select id="bubble-font"[^>]*>)/, '$1<option value="sans-serif">Sans serif</option><option value="serif">Serif</option><option value="monospace">Monospace</option><option value="cursive">Cursive</option><option value="Malgun Gothic">맑은 고딕</option><option value="Gulim">굴림</option><option value="Batang">바탕</option>');
  bubblePanel = bubblePanel.replace(/(<select id="bubble-font"[^>]*>[\s\S]*?<\/select>)/, '$1<div class="bubble-font-actions"><button id="local-fonts-button" type="button" data-i18n="localFonts"></button><label><span data-i18n="openFontFile"></span><input id="bubble-font-file" type="file" accept=".ttf,.otf,.woff,.woff2"></label></div><span id="bubble-font-status" role="status"></span>');
  const filter = slice(page, '          <div id="tab-panel-filter"', '<!-- [TAB 3]');
  const cleanPanel = panel => panel.replace(/\s*<!--[\s\S]*?(?:-->|$)/g, '');
  const header = source('toolbar.html');
  page = cut(page, '    <header class=', '    </header>', header.slice(0, header.lastIndexOf('</header>')));
  const sidebar = / *<aside class="w-full lg:w-\[420px\][\s\S]*?<\/aside>/;
  if (!sidebar.test(page)) throw new Error('기존 편집 사이드바 없음');
  page = page.replace(sidebar, '');
  page = replace(page, '<!-- 환경설정: ONGI', popup('edit', '편집·크롭', editButtons + cleanPanel(edit)) +
    popup('filter', '감성필터', cleanPanel(filter).replace('id="tab-panel-filter" class="hidden ', 'id="tab-panel-filter" class="')) +
    popup('view', '보기', source('view-menu.html')) +
    popup('bubble', '말풍선', cleanPanel(bubblePanel)) +
    popup('rename', '이름 변경', '<form id="rename-form"><label for="rename-input" data-i18n="exportName">목록과 저장에 쓸 이름</label><input id="rename-input" required autocomplete="off"><button type="submit" data-i18n="apply">적용</button></form>') +
    popup('favorites', '즐겨찾기 툴바', '<div id="favorite-toolbar" class="favorite-toolbar"></div><details id="toolbar-customize"><summary data-i18n="customize">도구 선택</summary><div id="favorite-options"></div></details>') + '\n  <!-- 환경설정: ONGI');
  page = replace(page, '<div class="settings-window ', '<div id="free-settings-panel" data-floating="settings" role="dialog" aria-labelledby="settings-title" class="free-popup settings-window ');
  page = replace(page, '<h3 class="text-sm font-bold text-white">환경설정</h3>', '<h3 id="settings-title" class="text-sm font-bold text-white">환경설정</h3>');
  page = cut(page, '<div id="settings-modal"', '<div id="free-settings-panel" data-floating="settings"', '<div id="settings-modal" class="hidden">');
  page = replace(page, 'id="settings-title"', 'id="settings-title" data-i18n="settings"');
  page = replace(page, '<section class="settings-page active" data-settings-panel="general">', '<section class="settings-page active" data-settings-panel="general">' + source('appearance.html'));
  page = page.replace(/광고 없는 이미지 뷰어 · 말풍선 · 낙인 · 인쇄 스튜디오/g, '사진을 열어보세요');
  page = page.replace(/이미지나 폴더를 끌어다 놓거나, <strong>[\s\S]*?합성을 바로 시작하세요\./, '사진을 여기에 끌어 놓아도 됩니다.');
  page = page.replace(/<span id="meta-hint"[^>]*>[^<]*<\/span>/, '');
  page = page.replace('els.viewportStage.style.backgroundColor = p.viewerBackground;', "els.viewportStage.style.backgroundColor = p.viewerBackground === viewDefaults.viewerBackground ? '' : p.viewerBackground;");
  page = page.replace(/showChecker: true/g, 'showChecker: false').replace(/checker: true/g, 'checker: false');
  page = page.replace(/showFilmstrip: true/g, 'showFilmstrip: false').replace(/showMetadata: true/g, 'showMetadata: false');
  page = page.replace("'pref-show-filmstrip': true, 'pref-show-metadata': true", "'pref-show-filmstrip': false, 'pref-show-metadata': false");
  page = page.replace(/ONGI_IMAGE_STUDIO_SETTINGS_V1/g, 'ONGI_IMAGE_VIEWER_FREE_SETTINGS_V1');
  page = cut(page, '        // (요청 3번) 말풍선 레이어 리스트', '        settings: {');
  page = cut(page, '        // 말풍선\n', '        // 저장 모달');
  page = cut(page, '          bubbles: state.bubbles.map', '          exportFormat:');
  page = cut(page, '        if (Array.isArray(data.bubbles))', '        if (data.exportFormat)');
  page = cut(page, '      function mulberry32(', '      async function decodeImageFile');
  page = cut(page, '        // 1. 말풍선 레이어들 그리기', '        return out;');
  page = cut(page, '        const builder = state.stampBuilder;', '        if (state.currentIndex < 0 || !state.images[state.currentIndex]) return;');
  page = cut(page, '      let canvasDragInfo', "      els.btnActionCopy.addEventListener", source('pan.js') + '\n');
  page = cut(page, '      function syncStampBuilderUI', "      els.btnOpenSettings.addEventListener");
  page = cut(page, '        state.bubbles = [];', '        state.settings.lastSavedAt = null;');
  page = page.replace(/^\s*(?:syncBubbleEditorUI\(\)|syncStampBuilderUI\(\)|applyStampPreset\('classic_seal'\));\n/gm, '\n');
  page = page.replace(/^\s*(?:studioTabs|tabPanelEdit|tabPanelFilter|tabPanelBubble|tabPanelStamp):[^\n]+\n/gm, '\n');
  page = cut(page, '      els.studioTabs.forEach', '      function transformCurrentImage');
  page = cut(page, "      document.getElementById('viewer-edit').addEventListener", "      document.getElementById('viewer-capture').addEventListener", "      document.getElementById('viewer-edit').addEventListener('click', () => freeViewer.open('edit'));\n");
  page = page.replace('저장된 설정과 말풍선·낙인·필터 옵션을 기본값으로 초기화할까요?', '저장된 설정과 필터를 초기화할까요?');
  page = page.replace(/^\s*window.addEventListener\('ongi:font-styles-loaded'.*\n/gm, '\n');
  page = page.replace(/^\s*document.fonts\?\.addEventListener\('loadingdone'.*\n/gm, '\n');
  page = page.replace(/\s*<span class="text-white\/25 hidden sm:inline">\|<\/span>/g, '');
  page = page.replace(/function buildProcessedCanvas\(item, isExport = false\)/, 'function buildProcessedCanvas(item)');
  page = replace(page, '        const f = state.filters;', '        const f = freeViewer.filters.valuesFor(item);');
  page = page.replace(/ctx\.filter = \x60brightness\([^\n]+\n/, 'ctx.filter = freeViewer.filters.css(f);\n');
  page = cut(page, '      els.filterPresetBtns.forEach', "      els.sliderBrightness.addEventListener", "      els.btnResetFilters.addEventListener('click', () => freeViewer.filters.select('none'));\n");
  page = page.replace(/(\bstate\.filters\.(?:brightness|contrast|saturate|sharpen|blur) = Number\(e\.target\.value\);) /g, '$1 freeViewer.filters.custom(); ');
  page = replace(page, '        state.currentIndex = ongiViewerView.imageIndex(idx, state.images.length, p.wrapNavigation);', `        const index = ongiViewerView.imageIndex(idx, state.images.length, p.wrapNavigation);
        freeViewer.filters.changeItem(state.images[index]);
        state.currentIndex = index;`);
  page = replace(page, "        els.viewerCanvas.classList.remove('hidden');", "        els.viewerCanvas.classList.remove('hidden');\n        syncFilterSliders();\n        freeViewer.filters.refreshIfOpen();");
  page = page.replace(/^(        )item\.currentCanvas = (dst|cropped|cloneCanvas\(item\.originalCanvas\)|resized);$/gm, '$1freeViewer.addUndo(item);\n$1item.currentCanvas = $2;');
  page = replace(page, 'Math.max(10, Math.round(src.width * state.cropRect.w)), sh = Math.max(10, Math.round(src.height * state.cropRect.h))', 'Math.max(1, Math.min(src.width - sx, Math.round(src.width * state.cropRect.w))), sh = Math.max(1, Math.min(src.height - sy, Math.round(src.height * state.cropRect.h)))');
  page = page.replace(/const sx = Math.round\(src.width \* state.cropRect.x\), sy = Math.round\(src.height \* state.cropRect.y\);/, 'const sx = Math.min(src.width - 1, Math.round(src.width * state.cropRect.x)), sy = Math.min(src.height - 1, Math.round(src.height * state.cropRect.y));');
  page = page.replace(/toast\.innerHTML = [^\n]+;/, "const indicator = document.createElement('span');\n        indicator.className = 'w-2 h-2 rounded-full bg-studio-accent';\n        const message = document.createElement('span');\n        message.dataset.freeMessage = msg;\n        message.textContent = freeViewer.message(msg);\n        toast.append(indicator, message);");
  page = replace(page, "      // 초기 UI 동기화 & 저장된 설정 로드", (localeSource + '      const freeDesktop = ' + native + ';\n      const freeEnglish = ' + JSON.stringify(Object.fromEntries(source('viewer-english.txt').trim().split(/\r?\n/).map(line => line.split('|')))) + ';\n' + source('viewer-controls.js')) + '\n      // 초기 UI 동기화 & 저장된 설정 로드');
  // 도장 도구와 분리한 원본 말풍선 렌더러·입력기를 두 배포판에서 공유한다.
  let handlers = slice(original, '      function renderBubbleListChips', '      els.btnActionCopy.addEventListener');
  handlers = cut(handlers, '        const chosenFont = e.target.value;', '        updateSelectedBubble(b => b.font = chosenFont);', '        const chosenFont = e.target.value;\n');
  handlers = handlers.replace(/font: state\.stampBuilder\.mainFont[^\n]+/, "font: 'sans-serif',");

  handlers = replace(handlers, "text: '여기에 대사를 입력하세요!'", "text: freeViewer.message('여기에 대사를 입력하세요!')");
  handlers = replace(handlers, "chip.type = 'button';","chip.type = 'button';\n          chip.dataset.bubbleId = String(b.id);\n          chip.setAttribute('aria-pressed', String(active));");
  // 사진을 열기 전에도 편집기의 구조를 보여 주고 사진 선택 시 같은 컨트롤을 활성화한다.
  handlers = replace(handlers, '            syncBubbleEditorUI();\n            renderMainViewport();', "            syncBubbleEditorUI();\n            els.bubbleListContainer.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});\n            renderMainViewport();");
  handlers = cut(handlers, '          container.innerHTML =', '          return;', `          const hint = document.createElement('span');
          hint.dataset.freeMessage = state.currentIndex < 0 ? '먼저 사진을 열면 말풍선을 편집할 수 있습니다.' : '말풍선을 선택하거나 새로 추가하세요.';
          hint.textContent = freeViewer.message(hint.dataset.freeMessage);
          container.append(hint);
`);
  handlers = replace(handlers, "        if (!b) {\n          els.bubbleEditorPanel.classList.add('hidden');", `        els.btnAddBubble.disabled = state.currentIndex < 0;
        els.bubbleEditorPanel.classList.remove('hidden');
        els.bubbleEditorPanel.querySelectorAll('button,input,select,textarea').forEach(control=>{control.disabled=!b});
        if (!b) {
          els.bubbleText.value = '';
          els.bubbleEditorPanel.querySelectorAll('[id^="val-bubble-"]').forEach(el=>{el.textContent='—'});`);

  page = replace(page, '        settings: {', `        get bubbles() { return this.images[this.currentIndex]?.bubbles || []; },
        set bubbles(value) { if (this.images[this.currentIndex]) this.images[this.currentIndex].bubbles = value; },
        selectedBubbleId: null,
        settings: {`);
  page = replace(page, '        // 저장 모달', slice(original, '        // 말풍선\n', '        // 낙인·캘리 스튜디오') + '        // 저장 모달');
  page = replace(page, '      async function decodeImageFile', slice(original, '      function drawSpeechBubble', '      async function decodeImageFile') + '      async function decodeImageFile');
  page = replace(page, 'function buildProcessedCanvas(item)', 'function buildProcessedCanvas(item, isExport = true)');
  page = replace(page, '        return out;\n      }\n\n      function applySharpen', `        for (const bubble of item.bubbles || []) {
          drawSpeechBubble(ctx, bubble, out.width, out.height, !isExport && state.selectedBubbleId === bubble.id);
        }
        return out;
      }

      function applySharpen`);
  page = replace(page, '        state.currentIndex = index;', '        state.currentIndex = index;\n        state.images[index].bubbles ||= [];\n        state.selectedBubbleId = null;\n        syncBubbleEditorUI();');
  page = replace(page, '          state.currentIndex = -1;', '          state.currentIndex = -1;\n          state.selectedBubbleId = null;\n          syncBubbleEditorUI();');
  page = replace(page, '      els.btnActionCopy.addEventListener', handlers + '      els.btnActionCopy.addEventListener');
  page = cut(page, "      els.btnActionRename.addEventListener", "      els.btnActionSave.addEventListener", source('rename.js') + '\n');
  const showFolderStrip = "state.settings.preferences.showFilmstrip = true; syncViewerPreferences();";
  if (native) {
    page = replace(page, "        const groupId = files[0].id;", "        " + showFolderStrip + "\n        const groupId = files[0].id;");
    const formats = Object.keys(require('./file-associations.cjs').mimeTypes).map(ext => ext.slice(1).toUpperCase()).join(' · ');
    page = replace(page, '<h4>연결 파일</h4>', '<h4>연결 파일</h4><div class="association-action"><strong data-i18n="defaultViewer">Windows 기본 사진 뷰어</strong><p>'+formats+'</p><button type="button" class="windows-settings-link" id="open-default-apps">Windows 기본 앱 설정 열기 ↗</button></div>');
    page = replace(page, '<div class="settings-note">체크한 항목은 ONGI 파일 열기 필터입니다. 탐색기에서 더블클릭할 때 ONGI를 사용하려면 Windows 기본 앱 설정에서 JPG, PNG 등 지원되는 확장자에 ONGI를 선택하세요.</div>\n            <button type="button" class="windows-settings-link" id="open-default-apps">Windows 기본 앱 설정 열기 ↗</button>', '');
  } else {
    const nativeSettings = text('desktop-viewer.html');
    const folderOption = slice(nativeSettings,'            <label class="settings-option"><span>이미지를 열 때 같은 폴더', '</label>') + '</label>\n';
    const folderFilter = '            <label class="settings-option"><span>폴더에서 이미지 파일만';
    page = replace(page, folderFilter, folderOption + '<p class="settings-help" data-i18n="browserFolder">켜면 사진 열기에서 사진이 들어 있는 폴더를 선택합니다.</p>\n' + folderFilter);
    page = replace(page, "        setChecked('pref-images-only', p.imagesOnly);", "        setChecked('pref-open-image-folder', p.openImageFolder);\n        setChecked('pref-images-only', p.imagesOnly);");
    page = replace(page, "        p.imagesOnly = checked('pref-images-only');", "        p.openImageFolder = checked('pref-open-image-folder');\n        p.imagesOnly = checked('pref-images-only');");
    page = replace(page, "'pref-images-only','pref-show-filmstrip'", "'pref-images-only','pref-open-image-folder','pref-show-filmstrip'");
    page = page.replace(/imagesOnly: true,/g, 'imagesOnly: true, openImageFolder: false,');
    page = page.replace(/\(\) => els.fileInputMulti.click\(\)/g, '() => (state.settings.preferences.openImageFolder ? els.fileInputFolder : els.fileInputMulti).click()');
    page = replace(page, '        selectImage(state.images.indexOf(first));', '        if (fromFolder && preferences.openImageFolder) { '+showFolderStrip+' }\n        selectImage(state.images.indexOf(first));');
    page = replace(page, '          if (fromFolder && !preferences.imagesOnly)', "          if (fromFolder && preferences.openImageFolder && file.webkitRelativePath.split('/').length > 2) return false;\n          if (fromFolder && !preferences.imagesOnly)");
  }
  page = replace(page, '        els.resizeW.value = item.currentCanvas.width;', '        freeViewer.photoSelected();\n        els.resizeW.value = item.currentCanvas.width;');
  page = page.replaceAll('주황색 핸들','크기 조절점').replaceAll("ctx.strokeStyle = '#ff6b2b';","ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();").replaceAll("ctx.fillStyle = '#ff6b2b';","ctx.fillStyle = ctx.strokeStyle;");
  page = cut(page, "      els.btnZoomIn.addEventListener", "      els.btnZoomFit.addEventListener", "      function stepPhotoZoom(direction, limit = 500) {\n        if (!direction || state.currentIndex < 0) return;\n        const current = Math.round(state.zoomScale * 100);\n        const next = direction > 0 ? Math.min(limit, current + 5) : Math.max(10, current - 5);\n        if ((next - current) * direction <= 0) return;\n        state.zoomMode = 'custom';\n        state.zoomScale = next / 100;\n        renderMainViewport();\n      }\n      els.btnZoomIn.addEventListener('click', () => stepPhotoZoom(1));\n      els.btnZoomOut.addEventListener('click', () => stepPhotoZoom(-1));\n");
  page = replace(page, "        state.zoomMode = 'custom';\n        state.zoomScale = Math.max(0.1, Math.min(6, state.zoomScale * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));\n        renderMainViewport();", "        stepPhotoZoom(-Math.sign(e.deltaY), 600);");
  page = replace(page, "        if (e.key === 'ArrowLeft') {", "        if (!e.ctrlKey && !e.metaKey && !e.altKey && ['+', '=', '-'].includes(e.key)) {\n          e.preventDefault();stepPhotoZoom(e.key === '-' ? -1 : 1);return;\n        }\n        if (e.key === 'ArrowLeft') {");
  // 이미 열린 창은 작업 중인 값과 선택을 보존한 채 앞으로 가져온다.
  page = replace(page,"function openPrintModal() {","function openPrintModal() {\n        if(freeViewer.focusTool('print'))return;");
  page = replace(page,"els.btnActionSave.addEventListener('click', () => {","els.btnActionSave.addEventListener('click', () => {\n        if(freeViewer.focusTool('save'))return;");
  page = replace(page,"els.btnOpenSettings.addEventListener('click', () => {","els.btnOpenSettings.addEventListener('click', () => {\n        if(freeViewer.focusTool('settings'))return;");
  // Ctrl+P와 즐겨찾기도 정상 진입점에서 파일·인쇄 상태를 준비한 후 창을 연다.
  page = replace(page, "els.saveModal.classList.add('flex');", "els.saveModal.classList.add('flex');\n        freeViewer.present('save');");
  page = replace(page, "els.printModal.classList.add('flex');\n        updatePrintPreview();", "els.printModal.classList.add('flex');\n        updatePrintPreview();\n        freeViewer.present('print');");
  page = page.replace(/캔버스 위의 말풍선을 <strong>마우스로 드래그<\/strong>[^\n]+/, '사진 위의 말풍선을 끌어 옮기세요. 오른쪽 아래 조절점을 끌면 크기가 바뀝니다.');
  // 원본 두 판의 저장·불러오기·초기화 경로를 같은 표시 함수에 연결한다.
  page = page.replace(/els\.settingsLastSaved\.textContent = (?:new Date\([^)]+\)\.toLocaleString\('ko-KR'\)|state\.settings\.lastSavedAt\s*\?[^;]+|'저장 기록 없음');/g, 'freeViewer.refreshSavedTime();');
  page = replace(page, "<span id=\"settings-last-saved\">저장 기록 없음</span>", "<bdi id=\"settings-last-saved\">저장 기록 없음</bdi>");
  page = replace(page, "new Date().toLocaleDateString('ko-KR')", "new Date().toLocaleDateString([document.documentElement.lang, 'en'])");
  page = replace(page, 'px ${b.font}', 'px ${CSS.escape(b.font)}');
  // 움직이는 GIF 재생 지원: 원본 기하·무말풍선·무샤픈 상태일 때 네이티브 GIF 애니메이션을 뷰포트에 동기화한다.
  page = replace(
    page,
    '<canvas id="viewer-canvas" class="hidden shadow-2xl transition-transform duration-75"></canvas>',
    '<canvas id="viewer-canvas" class="hidden shadow-2xl transition-transform duration-75"></canvas>\n          <img id="viewer-gif" alt="" class="hidden shadow-2xl pointer-events-none select-none" style="position:absolute;left:50%;top:50%;max-width:none;max-height:none;">'
  );
  page = replace(
    page,
    `        const url = URL.createObjectURL(file);
        try {
          const image = new Image();
          image.src = url;
          await image.decode();

          const originalCanvas = document.createElement('canvas');
          originalCanvas.width = image.naturalWidth;
          originalCanvas.height = image.naturalHeight;
          originalCanvas.getContext('2d').drawImage(image, 0, 0);

          return {
            id: Date.now() + Math.random(), sourceId, name: file.name, sizeStr: formatBytes(file.size),
            originalCanvas, currentCanvas: originalCanvas
          };
        } catch {
          return null;
        } finally {
          URL.revokeObjectURL(url);
        }`,
    `        const url = URL.createObjectURL(file);
        const isGif = file.type === 'image/gif' || /\.gif$/i.test(file.name);
        let keepUrl = false;
        try {
          const image = new Image();
          image.src = url;
          await image.decode();

          const originalCanvas = document.createElement('canvas');
          originalCanvas.width = image.naturalWidth;
          originalCanvas.height = image.naturalHeight;
          originalCanvas.getContext('2d').drawImage(image, 0, 0);
          originalCanvas._isOriginal = true;
          keepUrl = isGif;

          return {
            id: Date.now() + Math.random(), sourceId, name: file.name, sizeStr: formatBytes(file.size),
            originalCanvas, currentCanvas: originalCanvas, animatedUrl: isGif ? url : null
          };
        } catch {
          return null;
        } finally {
          if (!keepUrl) URL.revokeObjectURL(url);
        }`
  );
  page = replace(
    page,
    "        item.currentCanvas = cloneCanvas(item.originalCanvas);",
    "        item.currentCanvas = cloneCanvas(item.originalCanvas);\n        item.currentCanvas._isOriginal = true;"
  );
  page = replace(
    page,
    "          els.viewerCanvas.classList.add('hidden');",
    "          els.viewerCanvas.classList.add('hidden');\n          els.viewerCanvas.style.opacity = '';\n          const gifEmpty = document.getElementById('viewer-gif');\n          if (gifEmpty) { gifEmpty.classList.add('hidden'); gifEmpty.removeAttribute('src'); delete gifEmpty.dataset.gifUrl; }"
  );
  page = replace(
    page,
    "        canvas.style.transform = `translate(${state.panX}px, ${state.panY}px)`;",
    `        canvas.style.transform = \`translate(\${state.panX}px, \${state.panY}px)\`;
        const gifLayer = document.getElementById('viewer-gif');
        if (gifLayer) {
          const gifFilter = freeViewer.filters.valuesFor(item);
          const showGif = Boolean(item.animatedUrl && item.currentCanvas._isOriginal && !state.cropActive && !(item.bubbles && item.bubbles.length) && !gifFilter.sharpen);
          if (showGif) {
            if (gifLayer.dataset.gifUrl !== item.animatedUrl) {
              gifLayer.src = item.animatedUrl;
              gifLayer.dataset.gifUrl = item.animatedUrl;
            }
            gifLayer.style.width = \`\${dispW}px\`;
            gifLayer.style.height = \`\${dispH}px\`;
            gifLayer.style.transform = \`translate(-50%, -50%) translate(\${state.panX}px, \${state.panY}px)\`;
            gifLayer.style.filter = freeViewer.filters.css(gifFilter);
            gifLayer.classList.remove('hidden');
            canvas.style.opacity = '0';
          } else {
            gifLayer.classList.add('hidden');
            canvas.style.opacity = '';
          }
        }`
  );
  page = replace(
    page,
    "        state.images.splice(state.currentIndex, 1);",
    "        if (removed.animatedUrl) URL.revokeObjectURL(removed.animatedUrl);\n        state.images.splice(state.currentIndex, 1);"
  );
  return designPage(page);
}
function popup(id, title, content) {
  return '<section id="free-' + id + '" class="free-popup" data-floating="' + id + '" role="dialog" aria-labelledby="title-' + id + '" hidden><header class="popup-heading"><h2 id="title-' + id + '" data-i18n="' + id + '">' + title + '</h2><button type="button" data-close-panel aria-label="닫기">×</button></header><div class="popup-body">' + content + '</div></section>\n';
}
fs.mkdirSync(path.join(output, 'app-pages'), { recursive: true });
save('app-pages/ONGI_Image_Viewer_Studio.html', buildViewer(true));
save('ONGI-Image-Viewer-0.2.11.html', buildViewer(false));

function buildManual() {
  const fragment = slice(source('toolbar.html'), '<div class="manual-sections">', '</dialog>').trim();
  const content = {};
  for (const code of Object.keys(names)) {
    content[code] = Object.fromEntries(Object.entries(manualLabels).map(([id,[ko,en]]) =>
      [id,code === 'ko' ? ko : code === 'en' ? en : tables[code][keys.indexOf(en)]]));
  }
  const guide = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ONGI Image Viewer · 도움말</title>
<style>*{box-sizing:border-box}body{margin:auto;max-width:48rem;padding:1rem;color:#24353b;background:#fff;font:1rem/1.65 system-ui,sans-serif}header{display:flex;flex-wrap:wrap;gap:1rem;align-items:center;justify-content:space-between;border-bottom:2px solid #006763}h1{font-size:1.4rem}h3{margin:0;color:#006763}p{margin:.4rem 0}section{padding:1rem 0;border-bottom:1px solid #c8d3d7}select{font:inherit;padding:.3rem}label{display:flex;gap:.5rem;align-items:center}</style>
<header><h1>ONGI Image Viewer · <span data-i18n="help"></span></h1><label><span data-i18n="language"></span><select id="languages"></select></label></header>
<main>${fragment}</main><script>
const names=${JSON.stringify(names)},content=${JSON.stringify(content).replace(/</g,'\\u003c')};
const picker=document.getElementById('languages');
for(const [code,name] of Object.entries(names)){const option=new Option(name,code);option.lang=code;option.dir='auto';picker.add(option)}
function show(code){document.documentElement.lang=code;document.documentElement.dir='ltr';document.title='ONGI Image Viewer · '+content[code].help;picker.value=code;for(const el of document.querySelectorAll('[data-i18n]')){el.textContent=content[code][el.dataset.i18n];el.dir='auto'}}
picker.onchange=()=>show(picker.value);show('ko');
</script></html>`;
  save('ONGI_Image_Viewer_Guide.html', guide);
}
buildManual();

// 배포용 이용 조건은 도움말과 같은 원문에서 생성한다.
save('ONGI-LICENSE.txt', 'ONGI Image Viewer · © 2026 ONGI\n\n' + manualLabels.usageTerms.join('\n\n') + '\n\n제3자 구성 요소에는 각각의 라이선스가 적용됩니다.\nThird-party components are governed by their respective licenses.\n');
