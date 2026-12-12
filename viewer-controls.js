
      const freeViewer = (() => {
        const find = id => document.getElementById(id);
        const preferenceKey = 'ONGI_free_workspace_v1';
        let saved;
        try { saved = JSON.parse(localStorage.getItem(preferenceKey)); } catch {}
        if (!saved || typeof saved !== 'object') saved = {};
        if (!saved.positions || typeof saved.positions !== 'object') saved.positions = {};
        const strings = {
          ...manualLabels,

          shortFit:['맞춤','Fit'],

          previous:['이전','Previous'],next:['다음','Next'],detach:['작업 메뉴를 독립 창으로 열기','Open tool menus in separate windows'],
          defaultViewer:['Windows 기본 사진 뷰어','Windows default photo viewer'], browserFolder:['켜면 사진 열기에서 사진이 들어 있는 폴더를 선택합니다.','When enabled, Open photo asks you to choose the folder containing your photos.'],
          zoomIn:['확대','Zoom in'],zoomOut:['축소','Zoom out'],actual:['원본 크기','Actual size'],
          row:['가로','Horizontal'],column:['세로','Vertical'],grid:['여러 줄','Grid'],
           exportName:['목록과 저장에 쓸 이름','Name for list and export'], apply:['적용','Apply'], customize:['도구 선택','Choose tools'],
           view:['보기','View'],  
            
          folder:['폴더 열기','Open folder'], sample:['샘플','Samples'], list:['목록 보기','Photo list'],
          fullscreen:['전체화면','Full screen'], fit:['화면 맞춤','Fit'], checker:['배경 격자','Transparency grid'],
          slides:['▶ 연속 보기','▶ Slideshow'], print:['인쇄','Print'], capture:['PNG 캡처','Capture PNG'],
          copy:['복사','Copy'], exclude:['목록 제외','Remove'], clearList:['목록 초기화','Clear list'], rename:['이름 변경','Rename'],
           theme:['색상 테마','Color theme'], oat:['밝은 기본','Light'],
          ink:['어두운 기본','Dark'], blue:['청색','Blue'], green:['녹색','Green'], ember:['온기색','Warm'],
          panelLocations:['팝업 위치','Panel positions'], resetLocation:['위치 초기화','Reset positions'],
          rotateL:['왼쪽 90°','Rotate left'], rotateR:['오른쪽 90°','Rotate right'],
          flipH:['좌우 반전','Flip horizontal'], flipV:['상하 반전','Flip vertical'],
          undo:['되돌리기','Undo'], redo:['다시 실행','Redo'], 
        };
        const favoriteActions = {
          previous:'btn-prev-img',next:'btn-next-img',settings:'btn-open-settings',view:'free-view-menu',
          zoomIn:'btn-zoom-in',zoomOut:'btn-zoom-out',actual:'btn-zoom-100',open:'btn-open-files',save:'btn-action-save',rename:'btn-action-rename', edit:'viewer-edit', bubble:'free-bubble-menu', filter:'free-filter-menu', folder:'btn-open-folder', sample:'btn-load-samples', list:'viewer-toggle-list', fit:'btn-zoom-fit',
          fullscreen:'viewer-fullscreen', rotateL:'btn-rotate-left', rotateR:'btn-rotate-right',
          flipH:'btn-flip-h', flipV:'btn-flip-v', slides:'btn-slideshow', print:'btn-open-print',
          capture:'viewer-capture', copy:'btn-action-copy', exclude:'btn-action-delete', clearList:'btn-clear-list', undo:'free-undo', redo:'free-redo'
        };
        const languageSelect = find('free-language');
        const themeSelect = find('free-theme');
        const translations = new Map(Object.entries({
          '일반 설정':'General', '탐색기 설정':'File browsing', '보기 설정':'Display', '연속 보기':'Slideshow', '연결 파일':'File associations', '작은이미지':'Thumbnails',
          '사진을 열어보세요':'Open a photo', '사진을 여기에 끌어 놓아도 됩니다.':'You can also drop photos here.',
          '이미지 불러오기':'Open images', '샘플 3장 바로 체험':'Try sample photos', '설정 변경 시 브라우저에 자동 저장':'Save preferences automatically',
          '이미지 열 때 화면에 맞춰 표시':'Fit photo when opened', '목록에서 이미지 제외 전 확인':'Confirm removal from the list',
          '이미지 위 마우스 휠':'Mouse wheel over photo', '확대·축소':'Zoom', '이전·다음 이미지':'Previous or next image',
          '폴더에서 이미지 파일만 불러오기':'Only list supported images', '하단 썸네일 목록 표시':'Show thumbnail strip',
          '파일명과 이미지 크기 정보 표시':'Show filename and dimensions', '전체 초기화':'Reset all', '페이지 초기화':'Reset this section',
          '확인':'OK', '취소':'Cancel', '크롭 영역 켜기':'Start crop', '크롭 영역 끄기':'Cancel crop', '원본 복원':'Restore original',
          '크롭 적용':'Apply crop', '비율 유지':'Keep aspect ratio', '해상도 변경':'Resize', '리사이즈 적용':'Apply resize',
          '보정 초기화':'Reset edits', '세부 색감 조절':'Fine adjustments', '설정 저장':'Save preferences',
          '전체화면 닫기':'Exit full screen'
        }));
        for (const [ko, en] of Object.entries(freeEnglish)) translations.set(ko, en);

        const originalTexts = new WeakMap();
        const localeIndex = new Map(localeData.keys.map((key, index) => [key, index]));
        function localized(english) {
          const table = localeData.tables[saved.language];
          if (!table) return english;
          if (localeIndex.has(english)) return table[localeIndex.get(english)];
          return english.includes(' · ') ? english.split(' · ').map(localized).join(' · ') : english;
        }
        const activeText = (ko, en) => saved.language === 'ko' ? ko : localized(en);
        const label = key => activeText(...strings[key]);
        function message(value) {
          if (saved.language === 'ko') return value;
          if (translations.has(value)) return localized(translations.get(value));
          const patterns = [
            [/^자르기가 적용되었습니다 \(([\d ×]+) px\)\.$/, 'Crop applied ({size} px).', '{size}'],
            [/^해상도가 ([\d ×]+) px로 변경되었습니다\.$/, 'Resized to {size} px.', '{size}'],
            [/^(\d+)장의 이미지를 불러왔습니다\.$/, 'Photos opened: {count}.', '{count}']
          ];
          for (const [pattern, format, token] of patterns) {
            const match = value.match(pattern);
            if (match) return localized(format).replace(token, match[1]);
          }
          return value;
        }
        // 번역된 문자열을 다시 읽지 않고 보관한 저장 시각에서 표시를 계산한다.
        function refreshSavedTime() {
          const value = state.settings.lastSavedAt;
          const stamp = value ? new Date(value) : null;
          els.settingsLastSaved.textContent = stamp && Number.isFinite(stamp.getTime())
            ? stamp.toLocaleString([saved.language, 'en'])
            : message('저장 기록 없음');
        }
        function translate() {
          refreshSavedTime();
          document.documentElement.lang = saved.language;
          // 메뉴의 위치는 고정하고 문장을 이루는 글자의 읽기 방향만 자동 판별한다.
          document.documentElement.dir = 'ltr';
          for (const el of document.querySelectorAll('[data-i18n],.settings-nav-btn,.settings-page p,.settings-field label,.settings-page h4,.settings-footer button')) {
            if (!el.querySelector('input,select,button')) el.dir = 'auto';
          }
          for(const el of document.querySelectorAll('[placeholder],[title],[aria-label]')){
            for(const attr of ['placeholder','title','aria-label']){
              if(!el.hasAttribute(attr))continue;
              const cached='data-source-'+attr;const original=el.getAttribute(cached)||el.getAttribute(attr);
              if(translations.has(original)){el.setAttribute(cached,original);el.setAttribute(attr,message(original));}
            }
          }
          document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = label(element.dataset.i18n); });
          document.querySelectorAll('[data-close-panel]').forEach(element => element.setAttribute('aria-label', label('close')));
          document.querySelectorAll('[data-free-message]').forEach(element => { element.textContent = message(element.dataset.freeMessage); });
          const scope = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let node = scope.nextNode(); node; node = scope.nextNode()) {
            if (node.parentElement.closest('script,style,textarea,#free-language,#bubble-font,#bubble-list-container button,[data-i18n],[data-free-message]')) continue;
            const previous = originalTexts.get(node);
            const input = previous && previous.shown === node.data ? previous.input : node.data.trim();
            const english = translations.get(input);
            if (!english) continue;
            node.data = activeText(input, english);
            originalTexts.set(node, {input,shown:node.data});
          }
          syncViewingTools();
          renderFavorites();
          filters.refresh();
        }
        function persist() { try { localStorage.setItem(preferenceKey, JSON.stringify(saved)); } catch {} }
// 이름 없는 하위 메뉴도 의미가 고정된 속성으로 식별한다. 표시 순서나 번역 문구를 저장 키로 쓰지 않는다.
// 툴바 설정(도구 선택)에는 보기·편집·크롭·감성필터의 실사용 도구만 노출한다.
const mappedIds=new Set(Object.values(favoriteActions));
const actionAttributes=['crop-ratio'];
for(const node of document.querySelectorAll('#free-view button, #free-edit button, #free-filter button')){
  if(node.hasAttribute('data-close-panel') || node.matches('[data-command],[data-filter-preset]'))continue;
  const container=node.closest('[data-floating]');
  const attr=actionAttributes.find(name=>node.hasAttribute('data-'+name));
  const token=node.id || (attr ? attr+'-'+(node.getAttribute('data-'+attr)||container?.id) :
    node.dataset.i18n && (container?.id || 'root')+'-'+node.dataset.i18n);
  if(!token || mappedIds.has(node.id))continue;
  if(!node.id)node.id='command-'+token;
  const key='menu-'+token;favoriteActions[key]=node.id;
  const caption=node.getAttribute('aria-label') || node.textContent.trim();
  const section=container?.dataset.floating || null;
  const langPair=strings[node.dataset.i18n] || [caption,translations.get(caption)||caption];
  strings[key]=section && strings[section] ? langPair.map((name,i)=>strings[section][i]+' · '+name) : langPair;
}
function runFavorite(key){
  const node=find(favoriteActions[key]);if(!node)return;
  if(key.startsWith('menu-')){
    const owner=node.closest('[data-floating]');
    const modal=node.closest('#print-modal,#save-modal');
    if(modal?.classList.contains('hidden'))find(modal.id==='print-modal'?'btn-open-print':'btn-action-save').click();
    const printTab=node.closest('[id^="ptab-panel-"]');
    if(printTab)document.querySelector('[data-ptab="'+printTab.id.slice(11)+'"]')?.click();
    if(owner){
      const id=owner.dataset.floating;
      if(id==='favorites' && owner.hidden && !detached.has(id))buttons.get(id).click();
      else if(id!=='favorites' && active!==id && !detached.has(id))buttons.get(id)?.click();
      const section=node.closest('[data-settings-panel]');
      if(section)document.querySelector('[data-settings-page="'+section.dataset.settingsPanel+'"]')?.click();
    }
    if(node.closest('#free-help')&&!find('free-help').open)find('free-help-button').click();
  }
  node.click();
}
        // 이전 버전에서 별도 창 명령을 고정한 경우 같은 작업 메뉴를 연결한다.
        const legacyTools = {edit:'edit',filter:'filter',view:'view',bubble:'bubble',rename:'rename',
          settings:'settings',print:'print',save:'save',favorites:'menu-free-favorites-menu',help:'menu-free-help-button'};
        const legacyKeys = { 'menu-btn-action-delete': 'exclude', 'menu-btn-clear-list': 'clearList' };
        if(Array.isArray(saved.favorites))saved.favorites=saved.favorites.map(key=>
          typeof key==='string' && key.startsWith('detach-') ? legacyTools[key.slice(7)] : (legacyKeys[key] || key));
        languageSelect.replaceChildren(...Object.entries(localeData.names).map(([code, name]) => {
          const option = new Option(name,code);option.lang=code;option.dir='auto';return option;
        }));
        const systemLanguages = (navigator.languages || [navigator.language]).map(tag => tag.split('-')[0]).map(code=>code==='no'?'nb':code);
        if (saved.language === 'ar') { saved.language='ko'; persist(); }
        if (!Object.hasOwn(localeData.names,saved.language)) saved.language = systemLanguages.find(code=>Object.hasOwn(localeData.names,code)) || 'en';
        saved.theme = [...themeSelect.options].some(item => item.value === saved.theme) ? saved.theme : 'oat';
        const sampleFavorites=['list','fit','rotateL','rotateR'];
        const oldDefaults=['folder','list','zoomOut','fit','zoomIn','actual','rotateL','rotateR'];
        // 0.2.3은 최초 실행에도 기본 목록을 저장했다. 기존 기본 순서만 한 번 교체한다.
        if (!saved.favoriteDefaultsRevision && JSON.stringify(saved.favorites)===JSON.stringify(oldDefaults))saved.favorites=sampleFavorites;
        saved.favoriteDefaultsRevision=1;
        saved.favorites = [...new Set(Array.isArray(saved.favorites) ? saved.favorites.filter(key => (Object.hasOwn(favoriteActions,key) || String(key).startsWith('effect-'))) : sampleFavorites)];
        languageSelect.value = saved.language;
        themeSelect.value = saved.theme;
        document.documentElement.dataset.freeTheme = saved.theme;

        function renderFavorites() {
          const strip = find('favorite-toolbar');
          const top=find('top-favorites');top.replaceChildren();
          strip.replaceChildren();
          const symbols = {open:'▱',save:'↓',zoomIn:'+',zoomOut:'−',actual:'1:1',list:'▤',fit:'⛶',rotateL:'↶',rotateR:'↷',folder:'▱',sample:'✧',fullscreen:'⛶',
            flipH:'↔',flipV:'↕',slides:'▷',print:'▤',capture:'▣',copy:'▧',exclude:'✕',clearList:'↺',undo:'↶',redo:'↷',rename:'✎',edit:'✂',bubble:'◯',filter:'◐'};
          for (const key of saved.favorites) {
            const shortcut = document.createElement('button');
            shortcut.type = 'button';
            shortcut.dataset.favorite = key;
            if (symbols[key]) {
              const icon=document.createElement('span');
              icon.setAttribute('aria-hidden','true'); icon.className='favorite-symbol'; icon.textContent=symbols[key];
              shortcut.append(icon);
            }
            shortcut.append(document.createTextNode(label(key)));
            shortcut.addEventListener('click', () => runFavorite(key));
            strip.append(shortcut);
            const chip=shortcut.cloneNode(true);
            delete chip.dataset.favorite;chip.dataset.pin=key;
            chip.onclick=()=>runFavorite(key);top.append(chip);
          }
          const pick = find('favorite-options');
          pick.replaceChildren();
          for (const key of Object.keys(favoriteActions)) {
            const text = document.createElement('label');
            const option = document.createElement('input');
            option.type = 'checkbox';
            option.checked = saved.favorites.includes(key);
            option.dataset.favoriteOption = key;
            option.addEventListener('change', () => {
              saved.favorites = option.checked ? [...saved.favorites, key] : saved.favorites.filter(item => item !== key);
              persist();
              renderFavorites();
              pick.querySelector('[data-favorite-option="' + key + '"]').focus();
            });
            text.append(option, label(key));
            pick.append(text);
          }
        }

        // 메뉴와 상단 즐겨찾기는 같은 명령과 저장 목록을 사용한다.

function deleteChosenBubble(id) {
  if(!state.bubbles.some(b=>b.id===id))return;
  state.selectedBubbleId=id;
  els.btnDeleteBubble.click();
}
function bubbleDeleteKey(event, inBubbleWindow=false){
  if(event.key!=='Delete'||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||event.repeat)return;
  const target=event.target;
  if (target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=menu]')) return;
  if (!inBubbleWindow && !target.closest?.('#free-bubble,#viewer-canvas'))return;
  if(!state.selectedBubbleId)return;
  event.preventDefault();event.stopImmediatePropagation();
  deleteChosenBubble(state.selectedBubbleId);
}
document.addEventListener('keydown',event=>bubbleDeleteKey(event),true);

function commandMenu(event, source = event.target) {
  const doc = event.target.ownerDocument;
  const textInput = source.closest('input, textarea, select, [contenteditable=true]');
  const button = source.closest('button,summary');
  if (textInput || (!button && !source.closest('#viewport-stage'))) return;
  event.preventDefault();
  doc.querySelector('.quick-menu')?.dismiss();
  const key = button?.dataset.favorite || button?.dataset.pin || button?.dataset.command || (Object.hasOwn(favoriteActions,button?.dataset.quick) ? button.dataset.quick : null) || (button?.dataset.filterPreset && 'effect-'+button.dataset.filterPreset) ||
    Object.keys(favoriteActions).find(key => favoriteActions[key] === button?.id);
  const menu = doc.createElement('div');
  menu.className = 'quick-menu'; menu.setAttribute('role','menu');
  const dismiss = () => { menu.remove(); doc.removeEventListener('pointerdown',outside,true); doc.removeEventListener('keydown',keyboard,true); };
  menu.dismiss=dismiss;
  const outside = e => { if (!menu.contains(e.target)) dismiss(); };
  const keyboard = e => {
    if (e.key === 'Escape') { e.preventDefault(); dismiss(); button?.focus(); }
    if (['ArrowDown','ArrowUp'].includes(e.key)) {
      e.preventDefault(); const entries = [...menu.children]; const i = entries.indexOf(doc.activeElement);
      entries[(i + (e.key === 'ArrowDown' ? 1 : -1) + entries.length) % entries.length].focus();
    }
  };
  function add(text, action, id) {
    const item=doc.createElement('button'); item.type='button'; item.textContent=text; item.dataset.quick=id; item.setAttribute('role','menuitem');
    item.onclick=()=>{dismiss();action()}; menu.append(item);
  }

  const chip=source.closest('[data-bubble-id]');
  const bubble=chip ? state.bubbles.find(b=>String(b.id)===chip.dataset.bubbleId) :
    source===els.viewerCanvas && !state.cropActive ? bubbleAtPoint(event) : null;
  if(bubble){
    state.selectedBubbleId=bubble.id;syncBubbleEditorUI();renderMainViewport();
    add(message('🗑️ 현재 말풍선 삭제'),()=>deleteChosenBubble(bubble.id),'delete-bubble');
  }
  if (key) add(saved.favorites.includes(key) ? activeText('툴바에서 해제','Remove from toolbar') : activeText('툴바에 등록','Pin to toolbar'),()=>{
    saved.favorites = saved.favorites.includes(key) ? saved.favorites.filter(value=>value!==key) : [...saved.favorites,key];
    persist();renderFavorites();
  },'pin');
  if(saved.favorites.includes(key)){
    const index=saved.favorites.indexOf(key);
    function move(delta){[saved.favorites[index],saved.favorites[index+delta]]=[saved.favorites[index+delta],saved.favorites[index]];persist();renderFavorites();}
    if(index>0)add(activeText('앞으로 이동','Move earlier'),()=>move(-1),'earlier');
    if(index<saved.favorites.length-1)add(activeText('뒤로 이동','Move later'),()=>move(1),'later');
  }
  for (const name of ['print','edit','filter','save']) add(label(name),()=>find(favoriteActions[name]).click(),name);
  (doc.querySelector('dialog[open]') || doc.body).append(menu);
  const box=menu.getBoundingClientRect(), view=doc.defaultView;
  menu.style.left=Math.max(0,Math.min(event.clientX,view.innerWidth-box.width-4))+'px';
  menu.style.top=Math.max(0,Math.min(event.clientY,view.innerHeight-box.height-4))+'px';
  doc.addEventListener('pointerdown',outside,true);doc.addEventListener('keydown',keyboard,true);menu.firstElementChild.focus();
}
document.addEventListener('contextmenu',event=>commandMenu(event));
function syncViewingTools(){
  find('toolbar-zoom-value').textContent=find('zoom-display').textContent;
  for (const button of document.querySelectorAll('.photo-commands [data-command]')){
    const key=button.dataset.command;
    const caption=key==='menu-btn-toggle-checker'?label('checker'):label(key);
    button.title=caption;button.setAttribute('aria-label',caption);
    if(key==='slides'){
      button.textContent=state.slideshowTimer?activeText('⏸ 슬라이드 중지','⏸ Stop slideshow'):activeText('▶ 슬라이드쇼','▶ Slideshow');
      button.setAttribute('aria-label',button.textContent);
    }
  }
}
const viewingObserver=new MutationObserver(syncViewingTools);
for(const id of ['zoom-display','slideshow-label'])viewingObserver.observe(find(id),{childList:true,characterData:true,subtree:true});
document.querySelector('.photo-commands').addEventListener('click',event=>{
  const key=event.target.closest('[data-command]')?.dataset.command;
  if(key)find(favoriteActions[key]).click();
});
        const panels = new Map([...document.querySelectorAll('[data-floating]')].map(panel => [panel.dataset.floating, panel]));
        const buttons = new Map([...document.querySelectorAll('[data-pop]')].map(button => [button.dataset.pop, button]));
        buttons.set('settings', els.btnOpenSettings);
        buttons.set('rename', els.btnActionRename);
        let active;
        saved.sizes ||= {};
        const toolbarPanel = panels.get('favorites');
        function position(panel, x, y) {
          const box = panel.getBoundingClientRect();
          const top = Math.min(els.viewportStage.getBoundingClientRect().top + 6, Math.max(6, innerHeight - box.height - 6));
          const clamp = (value, low, high) => Math.round(Math.max(low, Math.min(value, Math.max(low, high))));
          const left = clamp(x, 6, innerWidth - box.width - 6);
          const offset = clamp(y, top, innerHeight - box.height - 6);
          panel.style.right = 'auto';
          panel.style.left = left + 'px';
          panel.style.top = offset + 'px';
          return { x:left, y:offset };
        }
        function positionDefault(panel) {
          if(panel===toolbarPanel)panel.style.maxHeight=Math.max(100,innerHeight-els.viewportStage.getBoundingClientRect().top-16)+'px';
          const data = saved.positions[panel.dataset.floating];
          const size = saved.sizes[panel.dataset.floating];
          if (size && Number.isFinite(size.w) && Number.isFinite(size.h)) {
            panel.style.width = size.w + 'px';
            panel.style.height = size.h + 'px';
          }
          const width = panel.getBoundingClientRect().width;
          const x = Number.isFinite(data?.x) ? data.x : panel === toolbarPanel ? 10 : innerWidth - width - 12;
          const y = Number.isFinite(data?.y) ? data.y : els.viewportStage.getBoundingClientRect().top + 8;
          return position(panel, x, y);
        }
        function close(restore = true) {
          if (!active) return;
          const id = active;
          active = undefined;
          if (id === 'settings') els.btnCloseSettings.click();
          else panels.get(id).hidden = true;
          buttons.get(id)?.setAttribute('aria-expanded', 'false');
          if (restore) buttons.get(id)?.focus({ preventScroll:true });
        }
        function bringForward(panel) {
          for (const candidate of panels.values()) candidate.classList.toggle('front-panel', candidate === panel);
        }
        for (const panel of panels.values()) panel.addEventListener('pointerdown', () => bringForward(panel), true);
        function toggleToolbar(show) {
          toolbarPanel.hidden = !show;
          saved.toolbarOpen = show;
          buttons.get('favorites').setAttribute('aria-expanded', String(show));
          if (show) { positionDefault(toolbarPanel); bringForward(toolbarPanel); }
          persist();
        }
        // 편집기를 열 때만 초기 말풍선을 만든다. 단순 사진 탐색 중에는 사진을 편집하지 않는다.

        let nativeFontsReady=false;
        let loadingFonts=false;
        const importedFonts=new Map();
        const fontStatus=find('bubble-font-status');
        function fontNotice(key){
          fontStatus.dataset.i18n=key;
          fontStatus.textContent=label(key);
        }
        function clearFontNotice(){ delete fontStatus.dataset.i18n; fontStatus.textContent=''; }
        function requestWindowsFonts(){
          return new Promise(resolve=>{
            const channel=new MessageChannel();
            const finish=names=>{clearTimeout(timeout);channel.port1.close();resolve(names)};
            const timeout=setTimeout(()=>finish([]),17000);
            channel.port1.onmessage=event=>finish(event.data);
            parent.postMessage({type:'ongi:font-families'},'*',[channel.port2]);
          });
        }
        async function loadLocalFonts(host=window){
          if(loadingFonts)return;
          loadingFonts=true;
          try{
            const families=freeDesktop ? await requestWindowsFonts() : (await host.queryLocalFonts()).map(font=>font.family);
            const sorted=[...new Set(families.filter(s=>typeof s==='string' && s.trim()))].sort((a,b)=>a.localeCompare(b,saved.language));
            if(!sorted.length)throw Error('empty');
            const select=els.bubbleFont, current=select.value;
            const existing=new Set([...select.options].map(o=>o.value));
            const list=document.createDocumentFragment();
            for(const name of sorted)if(!existing.has(name))list.append(new Option(name,name));
            select.append(list);select.value=current;
            nativeFontsReady=true;clearFontNotice();
          }catch{fontNotice('fontListFallback')}
          finally{loadingFonts=false}
        }
        find('local-fonts-button').onclick=()=>loadLocalFonts(window);
        find('bubble-font-file').onchange=async event=>{
          const input=event.target,file=input.files[0];
          if(!file)return;
          const layer=state.bubbles.find(b=>b.id===state.selectedBubbleId);
          input.value='';
          try{
            const identity=JSON.stringify([file.name,file.size,file.lastModified]);
            let family=importedFonts.get(identity);
            if(!family){
              family='ONGI_File_'+crypto.randomUUID();
              const face=await new FontFace(family,await file.arrayBuffer()).load();
              document.fonts.add(face);
              els.bubbleFont.add(new Option(file.name,family));importedFonts.set(identity,family);
            }
            if(layer && state.bubbles.find(b=>b.id===state.selectedBubbleId)===layer){
              els.bubbleFont.value=family;
              els.bubbleFont.dispatchEvent(new Event('change',{bubbles:true}));
            }
            clearFontNotice();
          }catch{fontNotice('fontFileError')}
        };

        let awaitingBubblePhoto = false;
        function prepareBubble() {
          if(freeDesktop && !nativeFontsReady)void loadLocalFonts();
          if (state.currentIndex < 0) { awaitingBubblePhoto = true; syncBubbleEditorUI(); return; }
          awaitingBubblePhoto = false;
          if (!state.bubbles.length) { els.btnAddBubble.click(); return; }
          const current = state.bubbles.find(b => b.id === state.selectedBubbleId) || state.bubbles[0];
          state.selectedBubbleId = current.id;
          syncBubbleEditorUI();
          renderMainViewport();
        }
        function photoSelected() {
          if ((active === 'bubble' || detached.has('bubble')) && (awaitingBubblePhoto || state.bubbles.length)) prepareBubble();
        }
// 원본 편집기에 모든 상태를 두고 독립 창의 입력만 원래 컨트롤로 전달한다.
const detached = new Map();
function openToolWindow(kind) {
  const existing = detached.get(kind);
  if (existing && !existing.window.closed) { existing.window.focus(); return true; }
  const root=panels.get(kind) || find(kind==='help'?'free-help':kind+'-modal');
  const modal=['print','save'].includes(kind);
  // 처음 열 때만 현재 모니터의 작업 영역에 맞춘다. 이후에는 사용자가 옮기고 크기를 바꿀 수 있다.
  const sizes={filter:[596,538],edit:[560,565],settings:[820,680],print:[970,720],save:[540,395],bubble:[510,621],favorites:[640,500],view:[448,390],rename:[390,235],help:[520,520]};
  const [desiredWidth,desiredHeight]=sizes[kind];
  const width=Math.min(desiredWidth,Math.max(200,screen.availWidth-32));
  const height=Math.min(desiredHeight,Math.max(180,screen.availHeight-96));
  const host = (() => { try { return window.top && window.top.outerWidth ? window.top : window; } catch { return window; } })();
  const sx=screen.availLeft||0, sy=screen.availTop||0;
  const rightSpace = (sx + screen.availWidth) - (host.screenX + host.outerWidth);
  const leftSpace = host.screenX - sx;
  const rawLeft = rightSpace >= width + 12 ? host.screenX + host.outerWidth + 12
    : leftSpace >= width + 12 ? host.screenX - width - 12
    : sx + screen.availWidth - width - 20;
  const left=Math.max(sx, Math.min(sx+screen.availWidth-width-12, rawLeft));
  const top=Math.max(sy, Math.min(sy+screen.availHeight-height-48, host.screenY + 48));
  const child=window.open('about:blank',freeDesktop?'ongi-tool-'+kind:'_blank',
    'popup=yes,resizable=yes,width='+width+',height='+height+',left='+Math.round(left)+',top='+Math.round(top));
  if(!child)return false;
  const doc=child.document;
  root.classList.add('external-source');
  if(active===kind)active=undefined;
  if(kind==='help'&&root.open)root.close();
  for(const style of document.querySelectorAll('head style'))doc.head.append(style.cloneNode(true));
  doc.body.className='detached-tools';
  const main=doc.createElement('main');doc.body.append(main);
  const clones=new WeakMap(), originals=new WeakMap();
  function mirror(source){
    let copy=clones.get(source);
    if(!copy){copy=doc.importNode(source,false);clones.set(source,copy);originals.set(copy,source);}
    if(source.nodeType!==1){if(copy.nodeValue!==source.nodeValue)copy.nodeValue=source.nodeValue;return copy;}
    for(const attr of copy.getAttributeNames())if(!source.hasAttribute(attr))copy.removeAttribute(attr);
    for(const attr of source.attributes)if(copy.getAttribute(attr.name)!==attr.value)copy.setAttribute(attr.name,attr.value);
    Array.from(source.childNodes).forEach((node,i)=>{const item=mirror(node);if(copy.childNodes[i]!==item)copy.insertBefore(item,copy.childNodes[i]||null);});
    while(copy.childNodes.length>source.childNodes.length)copy.lastChild.remove();
    if(source===root){copy.hidden=false;copy.classList.remove('external-source');if(kind==='help')copy.open=true;}
    if(source.tagName==='CANVAS'&&source.width&&source.height)copy.getContext('2d').drawImage(source,0,0);
    if('checked' in source)copy.checked=source.checked;
    if('value' in source && source.type!=='file' && copy.value!==source.value)copy.value=source.value;
    return copy;
  }
  function sync(){
    if(child.closed)return;
    if((modal && root.classList.contains('hidden')) || (kind==='settings' && els.settingsModal.classList.contains('hidden'))){child.close();return;}
    doc.title=label(kind)+' · ONGI';doc.documentElement.lang=saved.language;doc.documentElement.dir=document.documentElement.dir;doc.documentElement.dataset.astryxTheme='butter';doc.documentElement.dataset.freeTheme=saved.theme;
    const node=mirror(root);if(main.firstChild!==node)main.replaceChildren(node);
  }
  let pending=false;
  function schedule(){if(!pending){pending=true;setTimeout(()=>{pending=false;sync()},16)}}
  const observer=new MutationObserver(schedule);
  if(kind==='settings')observer.observe(els.settingsModal,{attributes:true,attributeFilter:['class']});
  observer.observe(root,{attributes:true,characterData:true,subtree:true,childList:true});
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-free-theme']});
  detached.set(kind,{window:child,schedule});
  main.addEventListener('click',e=>{
    const button=e.target.closest('button,summary'); if(!button)return;
    e.preventDefault();
    if(button.hasAttribute('data-close-panel') || kind==='help' && button.closest('form') || kind==='settings'&&button.id==='btn-close-settings'){child.close();return;}
    if(button.id==='local-fonts-button'){void loadLocalFonts(child);return;}
    const source=originals.get(button);
    source?.click();
    if(source?.dataset.bubbleId){sync();doc.querySelector('#bubble-list-container [aria-pressed=true]')?.focus();}
    schedule();
  });
  for(const type of ['input','change'])main.addEventListener(type,e=>{
    const source=originals.get(e.target);if(!source)return;
    if('checked' in source)source.checked=e.target.checked;
    if(source.type==='file')source.files=e.target.files;
    else source.value=e.target.value;
    source.dispatchEvent(new Event(type,{bubbles:true}));schedule();
  });
  main.addEventListener('submit',e=>{e.preventDefault();originals.get(e.target)?.requestSubmit()});
  main.addEventListener('contextmenu',e=>{const target=originals.get(e.target);if(target)commandMenu(e,target)});
  child.addEventListener('pagehide',()=>{
    observer.disconnect();if(detached.get(kind)?.window!==child)return;
    detached.delete(kind);
    root.classList.remove('external-source');
      if(modal && !root.classList.contains('hidden'))find('btn-close-'+kind).click();
      if(kind==='settings')els.btnCloseSettings.click();
      if(panels.has(kind))root.hidden=true;
    if(kind==='favorites')toggleToolbar(false);
    buttons.get(kind)?.setAttribute('aria-expanded','false');
  },{once:true});
  if(kind==='bubble')child.addEventListener('keydown',event=>bubbleDeleteKey(event,true),true);
  child.addEventListener('keydown',e=>{if(e.key==='Escape'&&!doc.querySelector('.quick-menu'))child.close()});
  buttons.get(kind)?.setAttribute('aria-expanded','true');sync();return true;
}
window.addEventListener('pagehide',()=>{for(const tool of detached.values())tool.window.close()},{once:true});
        const btnClearList = find('btn-clear-list');
        if (btnClearList) {
          btnClearList.addEventListener('click', () => {
            if (!state.images.length) return;
            if (state.settings.preferences.confirmDelete && !confirm(activeText('불러온 이미지 목록을 모두 비울까요?', 'Clear all photos from the list?'))) return;
            for (const item of state.images) {
              if (item.animatedUrl) URL.revokeObjectURL(item.animatedUrl);
            }
            thumbnailCache.clear();
            thumbnailCacheBytes = 0;
            state.images.length = 0;
            selectImage(-1);
            showToast(activeText('목록이 초기화되었습니다.', 'Photo list cleared.'));
          });
        }
        const standalone=find('free-independent');
        if (freeDesktop && !saved.independentToolsRevision) {
          saved.independentTools = true;
          saved.independentToolsRevision = 1;
          persist();
        }
        standalone.checked=saved.independentTools!==false;
        standalone.onchange=()=>{
          saved.independentTools=standalone.checked;persist();
          if(!standalone.checked)for(const tool of detached.values())tool.window.close();
        };
        function focusTool(id){
          const child=detached.get(id)?.window;
          if(!child || child.closed)return false;
          child.focus();return true;
        }
        function present(id){
          if(!standalone.checked)return false;
          if(openToolWindow(id))return true;
          if(!freeDesktop)showToast(activeText('독립 창을 열려면 브라우저에서 팝업을 허용하세요.','Allow pop-ups in your browser to open tool windows.'));
          return false;
        }
        function open(id) {
          if(id==='favorites')find('toolbar-customize').open=true;
          if(id==='bubble' && (active!==id || detached.has(id)))prepareBubble();
          if(detached.has(id)&&!detached.get(id).window.closed){detached.get(id).window.focus();return;}
          if(id==='filter')filters.refresh();
          if(present(id))return;
          if (id === 'favorites') { toggleToolbar(toolbarPanel.hidden); return; }
          if (active === id) { close(); return; }
          if (active && id === 'settings') {
            if (active !== 'settings') close(false);
          } else if (active) close(false);
          active = id;
          const panel = panels.get(id);
          panel.hidden = false;
          bringForward(panel);
          buttons.get(id)?.setAttribute('aria-expanded', 'true');
          positionDefault(panel);
          (panel.querySelector('[data-close-panel],#btn-close-settings') || panel).focus({ preventScroll:true });
          if (id === 'filter') filters.refresh();

        }
        buttons.forEach((button,id) => {
          button.setAttribute('aria-haspopup', 'dialog');
          button.setAttribute('aria-expanded','false');
          if (id !== 'edit' && id !== 'rename') button.addEventListener('click', () => open(id));
        });
        els.btnCloseSettings.addEventListener('click', () => { if (active === 'settings') { active = undefined; els.btnOpenSettings.setAttribute('aria-expanded','false'); els.btnOpenSettings.focus({ preventScroll:true }); } });
        let panelDrag;
        for (const [id,panel] of panels) {
          if (id !== 'settings') panel.querySelector('[data-close-panel]').addEventListener('click', () => {
            if (id === 'favorites') { toggleToolbar(false); buttons.get(id).focus(); }
            else close();
          });
          const handle = panel.firstElementChild;
          handle.tabIndex = 0;
          handle.addEventListener('pointerdown', event => {
            if (event.button !== 0 || event.target.closest('button')) return;
            const rect = panel.getBoundingClientRect();
            handle.setPointerCapture(event.pointerId);
            panelDrag = { panel, key:id, pointer:event.pointerId, x:event.clientX-rect.left, y:event.clientY-rect.top };
            event.preventDefault();
          });
          handle.addEventListener('keydown', event => {
            if (event.target !== handle || !event.altKey) return;
            const move = { ArrowLeft:[-12,0], ArrowRight:[12,0], ArrowUp:[0,-12], ArrowDown:[0,12] }[event.key];
            if (!move) return;
            event.preventDefault();
            const rect = panel.getBoundingClientRect();
            saved.positions[id] = position(panel, rect.left + move[0], rect.top + move[1]);
            persist();
          });
        }
        window.addEventListener('pointermove', event => {
          if (panelDrag?.pointer !== event.pointerId) return;
          saved.positions[panelDrag.key] = position(panelDrag.panel, event.clientX-panelDrag.x, event.clientY-panelDrag.y);
        });
        for (const eventType of ['pointerup','pointercancel','blur']) {
          window.addEventListener(eventType, () => {
            if (!panelDrag) return;
            panelDrag = undefined;
            persist();
          });
        }
        // 패널 너비에 따라 도구와 필터가 한 줄 또는 여러 줄로 재배치된다.
        for (const id of ['favorites','filter','bubble','edit']) {
          const panel = panels.get(id);
          const grip = document.createElement('button');
          grip.className = 'panel-grip';
          grip.type = 'button';
          grip.textContent = '◢';
          const gripLabel = () => activeText('크기 조절 · 화살표 키', 'Resize · arrow keys');
          grip.onfocus = grip.onpointerenter = () => grip.setAttribute('aria-label', grip.title = gripLabel());
          grip.setAttribute('aria-label', grip.title = gripLabel());
          panel.append(grip);
          function resize(w,h) {
            const box = panel.getBoundingClientRect();
            const width = Math.min(innerWidth-box.left-5, Math.max(142,w));
            const height = Math.min(innerHeight-box.top-5, Math.max(130,h));
            panel.style.width = width+'px';
            panel.style.height = height+'px';
            saved.sizes[id] = {w:width,h:height};
          }
          let start;
          grip.addEventListener('pointerdown', e => {
            if (e.button !== 0) return;
            const box=panel.getBoundingClientRect();
            start={x:e.clientX,y:e.clientY,w:box.width,h:box.height};
            start.pointer = e.pointerId;
            e.preventDefault();
          });
          window.addEventListener('pointermove', e => { if(start?.pointer === e.pointerId) resize(start.w+e.clientX-start.x,start.h+e.clientY-start.y); });
          for (const type of ['pointerup','pointercancel','blur']) window.addEventListener(type, () => { if(start) persist(); start=null; });
          grip.onkeydown = e => {
            const delta={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key];
            if(!delta)return;
            e.preventDefault(); e.stopPropagation();
            const box=panel.getBoundingClientRect();
            resize(box.width+delta[0],box.height+delta[1]); persist();
          };
        }
        if (!saved.toolbarRevision) {
          saved.toolbarOpen = saved.toolbarOpen ?? false;
          saved.toolbarRevision = 2;
        }
        toggleToolbar(!standalone.checked && Boolean(saved.toolbarOpen));
        window.addEventListener('resize', () => {
          if (!toolbarPanel.hidden) positionDefault(toolbarPanel);
          if (active) positionDefault(panels.get(active));
        });
        window.addEventListener('keydown', event => {
          if (event.key !== 'Escape' || !active || !els.printModal.classList.contains('hidden') || !els.saveModal.classList.contains('hidden')) return;
          event.preventDefault(); event.stopImmediatePropagation(); close();
        }, true);

        themeSelect.addEventListener('change', () => { saved.theme = themeSelect.value; document.documentElement.dataset.freeTheme = saved.theme; persist(); });
        function selectLanguage(code) {
          saved.language = code;
          languageSelect.value = code;
          persist();
          translate();
          if (!els.printModal.classList.contains('hidden') && state.print.showDate) updatePrintPreview();
        }
        languageSelect.addEventListener('change', () => selectLanguage(languageSelect.value));
        find('free-reset-positions').addEventListener('click', () => {
          saved.positions = {}; saved.sizes = {};
          for (const panel of panels.values()) { panel.style.width=''; panel.style.height=''; }
          if (!toolbarPanel.hidden) positionDefault(toolbarPanel);
          if (active) positionDefault(panels.get(active));
          persist();
        });

        const filters = (() => {
          const neutral = { brightness:100, contrast:100, saturate:100, sharpen:0, blur:0, sepia:0, hue:0 };
          const recipes = [
            ['film','필름·빈티지','Film & vintage','필름 감성','Classic film',{contrast:109,saturate:84,sepia:16}],
            ['gold','필름·빈티지','Film & vintage','황금빛 필름','Golden film',{brightness:108,saturate:118,sepia:25}],
            ['fade','필름·빈티지','Film & vintage','바랜 엽서','Faded postcard',{brightness:112,contrast:85,saturate:77,sepia:32}],
            ['retro','필름·빈티지','Film & vintage','레트로','Retro',{contrast:113,saturate:89,sepia:34,hue:-13}],
            ['soft','인물','Portrait','부드러운 인물','Soft portrait',{brightness:107,contrast:91,saturate:91}],
            ['warm','인물','Portrait','따뜻한 온기','Warm tone',{brightness:105,saturate:108,sepia:13}],
            ['rose','인물','Portrait','장밋빛','Rosy',{brightness:105,contrast:96,saturate:111,hue:-12}],
            ['matte','인물','Portrait','매트 인물','Matte portrait',{brightness:110,contrast:83,saturate:89}],
            ['vivid','풍경','Landscape','선명한 풍경','Vivid landscape',{contrast:115,saturate:133}],
            ['cool','풍경','Landscape','차가운 새벽','Cool dawn',{brightness:97,contrast:107,saturate:93,hue:14}],
            ['forest','풍경','Landscape','깊은 숲','Deep forest',{brightness:90,contrast:112,saturate:121,hue:10}],
            ['coast','풍경','Landscape','푸른 해안','Blue coast',{brightness:108,contrast:110,saturate:112,hue:20}],
            ['mono','흑백','Monochrome','클래식 흑백','Classic mono',{contrast:124,saturate:0}],
            ['noir','흑백','Monochrome','누아르','Noir',{brightness:88,contrast:145,saturate:0}],
            ['silver','흑백','Monochrome','은빛 흑백','Silver mono',{brightness:116,contrast:90,saturate:0}],
            ['sepia','흑백','Monochrome','세피아','Sepia',{saturate:0,sepia:62}],
          ];
          for(const [id,,,ko,en] of recipes){favoriteActions['effect-'+id]='preset-'+id;strings['effect-'+id]=[ko,en]}
          saved.favorites=[...new Set(saved.favorites.map(key=>key==='effect-none'?'menu-btn-reset-filters':key).filter(key=>Object.hasOwn(favoriteActions,key)))];
          let current = 'none', currentItem;
          const old = document.querySelector('#tab-panel-filter .filter-preset-btn');
          const list = old.parentElement;
          function css(f) {
            return 'brightness(' + f.brightness + '%) contrast(' + f.contrast + '%) saturate(' + f.saturate +
              '%) sepia(' + (f.sepia || 0) + '%) hue-rotate(' + (f.hue || 0) + 'deg) blur(' + f.blur + 'px)';
          }
          function select(id) {
            const record = recipes.find(row => row[0] === id);
            if (id !== 'none' && !record) return;
            current = id;
            state.filters = { ...neutral, ...record?.[5] };
            updateSelection();
            syncFilterSliders();
          }
          function updateSelection() {
            list.querySelectorAll('[data-filter-preset]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filterPreset === current)));
          }
          function refresh() {
            if (list.dataset.language === saved.language) { updateSelection(); return; }
            list.dataset.language = saved.language;
            list.replaceChildren();
            list.className = 'filter-library';
            let group, category;
            for (const [id, koGroup, enGroup, ko, en] of recipes) {
              if (category !== koGroup) {
                category = koGroup;
                const section = document.createElement('section');
                const heading = document.createElement('h3');
                heading.className = 'filter-group-title'; heading.id = 'filter-category-' + id;
                heading.textContent = activeText(koGroup, enGroup);
                section.setAttribute('aria-labelledby', heading.id);
                group = document.createElement('div'); group.className = 'filter-cards';
                section.append(heading, group); list.append(section);
              }
              const button = document.createElement('button');
              button.type = 'button'; button.className = 'filter-card'; button.dataset.filterPreset = id;
              button.id = 'preset-' + id; button.textContent = activeText(ko, en);
              button.addEventListener('click', () => select(id)); group.append(button);
            }
            updateSelection();
          }
          function valuesFor(item) {
            return item === currentItem ? state.filters : { ...neutral, ...item?.freeFilter?.values };
          }
          function changeItem(item) {
            if (item === currentItem) return;
            if (currentItem) currentItem.freeFilter = { current, values:{ ...state.filters } };
            currentItem = item;
            current = item?.freeFilter?.current ?? 'none';
            state.filters = { ...neutral, ...item?.freeFilter?.values };
            updateSelection();
          }
          return { css, select, refresh, changeItem, valuesFor, refreshIfOpen() {  detached.get('edit')?.schedule(); }, custom() { current = ''; updateSelection(); } };
        })();

        const undo = (redo = false) => {
          const item = state.images[state.currentIndex];
          const from = redo ? item?.redo : item?.undo;
          if (!from?.length) return;
          const to = redo ? (item.undo ||= []) : (item.redo ||= []);
          to.push(item.currentCanvas);
          item.currentCanvas = from.pop();
          state.cropActive = false;
          els.cropOverlay.classList.add('hidden');
          els.resizeW.value = item.currentCanvas.width;
          els.resizeH.value = item.currentCanvas.height;
          renderMainViewport(); renderFilmstrip();
        };
        function addUndo(item) {
          (item.undo ||= []).push(item.currentCanvas);
          if (item.undo.length > 4) item.undo.shift();
          item.redo = [];
        }
        find('free-undo').addEventListener('click', () => undo());
        find('free-redo').addEventListener('click', () => undo(true));
        find('help-browser').hidden=freeDesktop;
        find('free-help-button').onclick=()=>{if(!present('help'))find('free-help').showModal()};
        translate();
        return { open, close, present, focusTool, closeRename(){const tool=detached.get('rename');if(tool)tool.window.close();else close();}, filters, addUndo, message, photoSelected, refreshSavedTime };
      })();
