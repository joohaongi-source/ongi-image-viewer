const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { setTimeout: wait } = require('node:timers/promises');
const { pathToFileURL } = require('node:url');
const root = __dirname;
const native = process.env.ONGI_ELECTRON;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ongi-free-check-'));
const downloads = path.join(profile, 'downloads');
fs.mkdirSync(downloads);
const flags = ['--remote-debugging-port=0', '--user-data-dir=' + profile];
const binary = native || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser = spawn(binary, native ? [...flags, ...(process.env.ONGI_PORTABLE ? [] : [root]), ...(process.env.ONGI_HEADED ? [] : ['--ongi-smoke'])] :
  [...flags, ...(process.env.ONGI_HEADED ? [] : ['--headless=new']), '--no-first-run', '--disable-sync', 'about:blank'], { stdio:'ignore', windowsHide:true });
async function until(fn, label) {
  for (let attempt = 0; attempt < 130; attempt++) {
    const value = await fn();
    if (value) return value;
    await wait(85);
  }
  throw new Error('기다림 종료: ' + label);
}
async function main() {
  const port = await until(() => {
    const file = path.join(profile, 'DevToolsActivePort');
    try { return fs.readFileSync(file,'utf8').split(/\r?\n/)[0]; } catch (err) { if (['ENOENT','EBUSY','EPERM'].includes(err.code)) return false; throw err; }
  }, 'DevTools port');
  const target = await until(async () => {
    const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    return tabs.find(tab => tab.type === 'page' && (!native || tab.url.endsWith('studio.html')));
  }, 'viewer page');
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await once(socket, 'open');
  let sequence = 0;
  const pending = new Map();
  const errors = [];
  const contexts = new Map();
  socket.addEventListener('message', ({data}) => {
    const msg=JSON.parse(data);
    if(msg.method==='Runtime.executionContextCreated' && msg.params.context.auxData?.isDefault) contexts.set(msg.params.context.auxData.frameId,msg.params.context.id);
    if (msg.method==='Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description);
    const handler=pending.get(msg.id);
    if(!handler)return;
    pending.delete(msg.id);
    msg.error ? handler.reject(new Error(msg.error.message)) : handler.resolve(msg.result);
  });
  const send = (method,params={}) => new Promise((resolve,reject) => {
    const id=++sequence; pending.set(id,{resolve,reject}); socket.send(JSON.stringify({id,method,params}));
  });
  const page = async expr => {
    const value=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});
    if(value.exceptionDetails) throw new Error(value.exceptionDetails.exception?.description);
    return value.result.value;
  };
  const run = async expr => {
    let contextId;
    if(native) {
      const tree = (await send('Page.getFrameTree')).frameTree;
      contextId = contexts.get(tree.childFrames?.[0]?.frame.id);
      if (!contextId) return undefined;
    }
    try {
      const result = await send('Runtime.evaluate', {
        expression:"(() => { const d=document; const el=id=>d.getElementById(id); const click=id=>el(id).click(); return ("+expr+"); })()",
        returnByValue:true,awaitPromise:true,userGesture:true,contextId
      });
      if(result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
      return result.result.value;
    } catch(e) {
      if(e.message.includes('Cannot find context')) return undefined;
      throw e;
    }
  };
  const action = expr => run('(() => {' + expr + '})()');
  function finishedDownload(matches) {
    for (const name of fs.readdirSync(downloads).filter(matches)) {
      const data=fs.readFileSync(path.join(downloads,name));
      if (name.endsWith('.png') && data.subarray(-8,-4).toString()==='IEND') return name;
      if (name.endsWith('.jpg') && data.subarray(-2).toString('hex')==='ffd9') return name;
    }
  }
  try {
    await send('Runtime.enable');
    await send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});
    if (native) await send('Page.reload');
    if (!native) await send('Page.navigate',{url:pathToFileURL(path.join(root,'ONGI-Image-Viewer-0.2.10.html')).href});
    try { await until(() => run("d?.querySelectorAll('[data-favorite]').length"),'toolbar initialized'); } catch (e) { throw new Error(e.message + ': ' + errors.join('\n'), {cause:e}); }
    await send('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
    if(process.env.ONGI_TOOLBAR_CHECK){await require("./tests/toolbar-checks.cjs")({assert,run,action,until,wait,send,root,path,fs,native,once,port,errors});return;}
    assert.equal(await run("Boolean(el('tab-panel-stamp') || !el('tab-panel-bubble'))"),false);
    await action("if(el('free-independent').checked)el('free-independent').click();if(el('free-favorites').hidden)click('free-favorites-menu');");
    assert.ok(await run("!el('free-favorites').hidden && el('free-favorites').getBoundingClientRect().top >= d.querySelector('.viewer-toolbar').getBoundingClientRect().bottom"));
    assert.ok(await run("el('viewport-stage').getBoundingClientRect().height > 590"));
    assert.equal(await run("el('filmstrip-bar').classList.contains('hidden')"),true);
    await action("click('btn-empty-sample'); click('viewer-edit');");
    await until(() => run("!el('viewer-canvas').classList.contains('hidden')"),'sample photo');
    assert.equal(await run("el('free-edit').hidden"),false);
    if (process.env.ONGI_UI_PREVIEWS) {
      const directory=process.env.ONGI_UI_PREVIEWS;
      fs.mkdirSync(directory,{recursive:true});
      const screenshot=async name=>{
        const {data}=await send('Page.captureScreenshot',{format:'png'});
        fs.writeFileSync(path.join(directory,name),Buffer.from(data,'base64'));
      };
      await action("el('free-language').value='ko';el('free-language').dispatchEvent(new Event('change'));click('free-bubble-menu');");
      await wait(350);
      await screenshot('툴바와 말풍선.png');
      await action("click('btn-open-print');d.querySelector('[data-ptab=header]').click();");
      await screenshot('인쇄 미리보기.png');
      await action("click('btn-close-print');click('btn-delete-bubble');click('viewer-edit');");
    }
    async function movePanel(id) {
      const initial = await run("el('" + id + "').getBoundingClientRect().left");
      const p=await run("(() => { const b=el('"+id+"').firstElementChild.getBoundingClientRect(); return {x:b.left+24,y:b.top+12}; })()");
      const end={x:p.x-110,y:p.y+30};
      const hit = await run("d.elementFromPoint("+p.x+","+p.y+")?.outerHTML.slice(0,180)");
      await action("d.freeTrace=[]; for (const t of ['pointerdown','pointermove','lostpointercapture']) d.addEventListener(t,e=>d.freeTrace.push([t,e.target.id,e.target.className,e.clientX,e.clientY,e.pointerId,e.button,e.buttons]),{capture:true});");
      await send('Input.dispatchMouseEvent',{...p,type:'mouseMoved'});
      await send('Input.dispatchMouseEvent',{...p,type:'mousePressed',button:'left',clickCount:1});
      await send('Input.dispatchMouseEvent',{...end,type:'mouseMoved',buttons:1});
      await send('Input.dispatchMouseEvent',{...end,type:'mouseReleased',button:'left',clickCount:1});
      await wait(80);
      const moved = await run("el('"+id+"').getBoundingClientRect().left");
      assert.ok(moved < initial-70,id+' can be dragged: '+initial+' -> '+moved+' '+JSON.stringify({p,hit,trace:await run('d.freeTrace')}));
      return moved;
    }
    async function dragGrip(id,dx,dy) {
      const box = () => run("el('"+id+"').getBoundingClientRect().toJSON()");
      const a=await box();
      const h=await run("el('"+id+"').querySelector('.panel-grip').getBoundingClientRect().toJSON()");
      const x=h.x+h.width/2,y=h.y+h.height/2;
      const hit=await run("d.elementFromPoint("+x+","+y+")?.outerHTML.slice(0,240)");
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});
      await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:x+dx,y:y+dy,buttons:1});
      await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:x+dx,y:y+dy,button:'left',clickCount:1});
      const b=await box();assert.ok(Math.abs(b.width-a.width-dx)<3,id+' resize '+JSON.stringify({a,b,h,hit,trace:await run('d.freeTrace?.slice(-4)')}));
      assert.ok(Math.abs(b.height-a.height-dy)<3,id+' height');
      return b.width;
    }
    const position=await movePanel('free-edit');
    await action("click('viewer-edit'); click('viewer-edit');");
    assert.equal(await run("el('free-edit').getBoundingClientRect().left"),position);
    const size = () => run("[el('viewer-canvas').width,el('viewer-canvas').height]");
    const original = await size();
    await action("click('btn-rotate-right');");
    assert.deepEqual(await size(),[original[1],original[0]]);
    await action("click('free-undo');");
    assert.deepEqual(await size(),original);
    await action("click('free-redo'); click('free-undo'); click('btn-toggle-crop'); click('btn-apply-crop');");
    assert.ok((await size())[0]<original[0]);
    await action("click('free-undo'); click('free-filter-menu');");
    await movePanel('free-filter');
    await dragGrip('free-filter',-105,-90);
    assert.equal(await run("d.querySelectorAll('#free-filter [data-filter-preset]').length"),16);
    const before = await run("el('viewer-canvas').toDataURL()");
    assert.equal(await run("(() => {const signatures=new Set(); for(const button of d.querySelectorAll('[data-filter-preset]')){button.click(); signatures.add(el('viewer-canvas').toDataURL());} return signatures.size;})()"),16);
    await action("d.querySelector('[data-filter-preset=mono]').click();");
    assert.notEqual(await run("el('viewer-canvas').toDataURL()"),before);
    await action("click('btn-next-img');");
    assert.equal(await run("el('slider-saturate').value"),'100');
    await action("click('btn-prev-img');");
    assert.equal(await run("el('slider-saturate').value"),'0');
    await action("el('toolbar-customize').open=true; d.querySelector('[data-favorite-option=print]').click();");
    assert.equal(await run("Boolean(d.querySelector('[data-favorite=print]'))"),true);
    await action("el('toolbar-customize').open=false;");
    assert.equal(await run("d.querySelectorAll('[data-tool-layout]').length"),0);
    const toolbarWidth = await dragGrip('free-favorites',-130,120);
    await action("click('free-favorites-menu');click('free-favorites-menu');");
    assert.equal(await run("el('free-favorites').getBoundingClientRect().width"),toolbarWidth);
    const plain=await run("el('viewer-canvas').toDataURL()");
    await action("click('free-favorites-menu');click('free-bubble-menu');");
    assert.ok(await run("el('bubble-list-container').querySelectorAll('button').length===1 && !el('bubble-editor-panel').classList.contains('hidden') && el('slider-bubble-fontsize').value==='34' && el('slider-bubble-w').value==='34' && el('slider-bubble-h').value==='16'"));
    await action("click('free-bubble-menu');click('free-bubble-menu');");
    assert.equal(await run("el('bubble-list-container').querySelectorAll('button').length"),1);

    await action("click('btn-add-bubble');const c=el('viewer-canvas'),r=c.getBoundingClientRect();c.dispatchEvent(new MouseEvent('contextmenu',{clientX:r.left+r.width*.47,clientY:r.top+r.height*.34,bubbles:true,cancelable:true}));d.querySelector('[data-quick=delete-bubble]').click()");
    assert.equal(await run("el('bubble-list-container').childElementCount"),1);
    await action("click('btn-add-bubble');el('viewer-canvas').focus();el('viewer-canvas').dispatchEvent(new KeyboardEvent('keydown',{key:'Delete',bubbles:true,cancelable:true}))");
    assert.equal(await run("el('bubble-list-container').querySelectorAll('button').length"),1);
    assert.ok(await run("!el('viewer-canvas').classList.contains('hidden')"));
    console.log('PASS canvas context menu and keyboard delete preserve the photo');
    await action("el('bubble-text').value='ONGI TEST';el('bubble-text').dispatchEvent(new Event('input'));");
    assert.notEqual(await run("el('viewer-canvas').toDataURL()"),plain);
    await action("click('btn-open-print');");
    const bubbleShapes = await run("(() => {const signatures=new Set();const style=el('bubble-style');for(const option of style.options){style.value=option.value;style.dispatchEvent(new Event('change'));signatures.add(el('viewer-canvas').toDataURL())}return signatures.size})()");
    assert.equal(bubbleShapes,5);
    await action("el('bubble-style').value='round';el('bubble-style').dispatchEvent(new Event('change'));");
    // 같은 편집 결과가 저장 시 선택 표시 없이 출력되는지 PNG 픽셀을 비교한다.
    await action("click('viewer-capture');");
    const bubblePng=await until(()=>finishedDownload(file=>file.endsWith('.png')),'bubble PNG');
    const bubbleBytes=fs.readFileSync(path.join(downloads,bubblePng));
    fs.renameSync(path.join(downloads,bubblePng),path.join(profile,'bubble-export.png'));
    const withBubble=await run("el('print-preview-canvas').toDataURL()");
    assert.ok(await run("el('print-preview-canvas').width>100"));
    for (const tab of ['margin','header','extra','size']) {
      await action("d.querySelector('[data-ptab="+tab+"]').click();");
      assert.equal(await run("el('ptab-panel-"+tab+"').classList.contains('hidden')"),false);
    }
    await action("click('btn-close-print');click('btn-next-img');");
    assert.equal(await run("el('bubble-list-container').querySelectorAll('button').length"),0);
    await action("click('btn-prev-img');el('bubble-list-container').querySelector('button').click();click('btn-delete-bubble');click('btn-open-print');");
    assert.notEqual(await run("el('print-preview-canvas').toDataURL()"),withBubble);
    await action("click('btn-close-print');click('btn-action-rename');el('rename-input').value='Custom.png';el('rename-form').requestSubmit();click('btn-action-save');");
    assert.equal(await run("el('save-filename-input').value"),'Custom_ongi');
    await action("click('btn-close-save');click('btn-action-rename');el('rename-input').value='ONGI_Sunset_Album_Cover.png';el('rename-form').requestSubmit();click('btn-open-settings');");
    for (const theme of ['oat','ink','blue','green','ember']) {
      await action("el('free-theme').value='"+theme+"';el('free-theme').dispatchEvent(new Event('change'));");
      assert.ok(await run("(() => {const bg=e=>getComputedStyle(e).backgroundColor;const shell=bg(el('free-bubble'));return shell===bg(el('print-modal').firstElementChild) && shell===bg(el('save-modal').firstElementChild) && shell===bg(el('free-favorites')) && bg(el('btn-add-bubble'))===bg(el('btn-execute-print')) && bg(el('btn-execute-print'))===bg(el('btn-save-single'));})()"),'shared surfaces and action colors '+theme);
      const ratio=await run("(() => {const lum=c=>{const [r,g,b]=c.match(/[0-9.]+/g).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};return Math.min(...Array.from(d.querySelectorAll('#free-settings-panel select,#free-settings-panel .settings-footer button,#btn-execute-print,#btn-save-single,#btn-add-bubble'),e=>{const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}));})()");
      assert.ok(ratio>=4.5,'theme '+theme+' contrast '+ratio);
    }
    assert.equal(await run("d.querySelectorAll('#open-default-apps').length"),native?1:0);
    await action("el('free-theme').value='blue'; el('free-theme').dispatchEvent(new Event('change')); el('free-language').value='en'; el('free-language').dispatchEvent(new Event('change'));");
    assert.equal(await run("d.documentElement.dataset.freeTheme"),'blue');
    assert.equal(await run("el('btn-open-files').textContent"),'Open photo');
    await movePanel('free-settings-panel');
    await action("click('btn-close-settings'); click('viewer-capture');");
    const png=await until(()=>finishedDownload(file=>file.endsWith('.png')),'PNG download');
    assert.equal(fs.readFileSync(path.join(downloads,png)).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(bubbleBytes.equals(fs.readFileSync(path.join(downloads,png))),false,'saved PNG contains speech bubble');
    console.log('PNG SHA-256 ' + require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(downloads,png))).digest('hex'));
    await action("click('btn-action-save'); el('export-format').value='image/jpeg'; click('btn-save-single');");
    const jpg=await until(()=>finishedDownload(file=>file.endsWith('.jpg')),'JPEG download');
    assert.equal(fs.readFileSync(path.join(downloads,jpg)).subarray(0,3).toString('hex'),'ffd8ff');
    await action("click('btn-close-save');");
    await action("click('btn-next-img'); click('btn-action-save'); el('export-format').value='image/png'; click('btn-save-batch');");
    const batch=await until(()=>finishedDownload(file=>/Sunset_Album_Cover_ongi\.png$/.test(file)),'first photo from batch');
    assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(downloads,batch))).digest('hex'),
      require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(downloads,png))).digest('hex'), 'batch keeps the first photo filter while another photo is selected');
    await action("click('btn-close-save');");
    const nextPhoto = await run("el('viewer-canvas').toDataURL()");
    await action("click('btn-prev-img'); d.defaultView.confirm=()=>true; click('btn-action-delete');");
    assert.ok((await run("el('viewer-canvas').toDataURL()"))===nextPhoto, 'removing the filtered photo preserves the next photo');
    if (process.env.ONGI_VIEWER_SCREENSHOT) {
      const {data}=await send('Page.captureScreenshot',{format:'png'});
      fs.writeFileSync(process.env.ONGI_VIEWER_SCREENSHOT,Buffer.from(data,'base64'));
    }
    await send('Page.reload');
    await until(() => run("d?.querySelector('[data-favorite=print]')?.textContent.endsWith('Print')"),'restored favorite and language');
    assert.equal(await run("d.documentElement.dataset.freeTheme"),'blue');
    assert.equal(await run("d.querySelectorAll('[data-settings-page]').length"),6);
    const folder = path.join(profile,'photos');
    fs.mkdirSync(folder);
    const first = path.join(folder,'ONGI 10.png');
    const second = path.join(folder,'ONGI 2.png');
    const photo = fs.readFileSync(path.join(downloads,png));
    fs.writeFileSync(first, photo);
    fs.writeFileSync(second, photo);
    if(native) {
      await action("click('btn-open-settings'); el('pref-open-image-folder').click(); click('btn-close-settings');");
      const opener = spawn(binary,[...flags,...(process.env.ONGI_PORTABLE ? [] : [root]),first,'--ongi-smoke'],{stdio:'ignore',windowsHide:true});
      await once(opener,'exit');
      await until(() => run("el('meta-filename').textContent==='ONGI 10.png' && el('meta-index').textContent==='2 / 2'"),'native image opening and same-folder sorting');
    } else {
      const {root:doc}=await send('DOM.getDocument');
      const {nodeId}=await send('DOM.querySelector',{nodeId:doc.nodeId,selector:'#file-input-multi'});
      await send('DOM.setFileInputFiles',{nodeId,files:[first,second]});
      await until(()=>run("el('meta-filename').textContent === 'ONGI 2.png' && el('meta-index').textContent === '1 / 2'"),'HTML opens and sorts both real image files');
      await action("click('btn-next-img');");
      assert.equal(await run("el('meta-filename').textContent"),'ONGI 10.png');
    }
    if (native) assert.equal(await run("el('filmstrip-bar').classList.contains('hidden')"),false);
    else {
      await action("click('btn-open-settings');d.querySelector('[data-settings-page=explorer]').click();el('pref-open-image-folder').click();click('btn-close-settings');");
      const folderNode=(await send('DOM.querySelector',{nodeId:(await send('DOM.getDocument')).root.nodeId,selector:'#file-input-folder'})).nodeId;
      await send('DOM.setFileInputFiles',{nodeId:folderNode,files:[folder]});
      await until(()=>run("!el('filmstrip-bar').classList.contains('hidden')"),'HTML folder thumbnails');
    }
    assert.deepEqual(fs.readFileSync(first),photo);
    assert.deepEqual(fs.readFileSync(second),photo);
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
    assert.ok(await run("d.documentElement.scrollWidth <= innerWidth"));
    await action("click('viewer-edit');");
    assert.ok(await run("el('free-edit').getBoundingClientRect().right <= innerWidth"));
    assert.deepEqual(errors,[]);
    console.log('PASS 0.2.2: initial toolbar, fixed toolbar, one default bubble, shared theme surfaces and accents, palette resizing and restored width, 5 speech shapes, bubble in PNG and print preview, 4 print tabs, rename/export name, 5 themes control contrast >= 4.5, Explorer folder thumbnails.');
    console.log('PASS ' + (native ? 'Windows Electron' : 'Edge HTML') + ': photo layout, draggable editing/filter/settings, crop, history, 16 effects, per-photo filters, custom toolbar, English/theme persistence and PNG.');
  } finally { socket.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{browser.kill();});

