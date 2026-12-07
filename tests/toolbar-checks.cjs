module.exports=async function({assert,run,action,until,wait,send,root,path,fs,native,once,port,errors}){
await action("el('free-language').value='ko';el('free-language').dispatchEvent(new Event('change'));click('btn-empty-sample')");await until(()=>run("!el('viewer-canvas').classList.contains('hidden')"),'sample');await wait(350);const dir=path.join(root,'out','비교');fs.mkdirSync(dir,{recursive:true});if(native && process.env.ONGI_CAPTURE_COMPARE)fs.writeFileSync(path.join(dir,'수정 후'+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
    assert.equal(await run("!!d.querySelector('#stamp-tab,#tab-panel-stamp')"),false);
    const defaults=await run("[...el('top-favorites').children].map(b=>b.dataset.pin)");
    console.log('toolbar measurements',await run("[...el('top-favorites').children,d.querySelector('.command-strip button'),d.querySelector('.strip-slides')].map(b=>[b.textContent,b.offsetWidth,b.offsetHeight])"));
    assert.ok(await run("[...el('top-favorites').children].every(b=>b.offsetWidth<=90 && b.offsetHeight===d.querySelector('.command-strip button').offsetHeight)&&getComputedStyle(el('viewer-edit'),'::before').content==='none'"));
    assert.deepEqual(defaults,['list','fit','rotateL','rotateR']);
    assert.ok(await run("[...el('top-favorites').children].every(b=>!!b.querySelector('.favorite-symbol'))"));
    assert.ok(await run("!d.querySelector('.viewer-toolbar [data-command=previous],.viewer-toolbar [data-command=next]')"));
    async function clickArrow(id){
      const rect=await run("(()=>{const r=el('"+id+"').getBoundingClientRect(),s=el('viewport-stage').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,offset:r.x+r.width/2-s.x,stage:s.width,hit:d.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.id}})()");
      assert.ok(rect.width>0 && rect.hit===id,JSON.stringify(rect));
      assert.ok(id==='btn-prev-img'?rect.offset<rect.stage/3:rect.offset>2*rect.stage/3);
      const frame=native?await (async()=>{const r=await send('Runtime.evaluate',{expression:"JSON.stringify(document.querySelector('iframe').getBoundingClientRect())"});return JSON.parse(r.result.value)})():{x:0,y:0};
      for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,button:'left',clickCount:1,x:frame.x+rect.x,y:frame.y+rect.y});
    }
    const context=id=>action("const e=el('"+id+"');e.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:25,clientY:25}));");
    await context('btn-open-print');await action("d.querySelector('[data-quick=pin]').click()");
    assert.ok(await run("!!d.querySelector('#top-favorites [data-pin=print]')"));
    await context('viewport-stage');await action("d.querySelector('[data-quick=print]').click()");
    assert.ok(await run("!el('print-modal').classList.contains('hidden')"));await action("click('btn-close-print')");
    const coverage=await run(`(()=>{const buttons=[...d.querySelectorAll('.viewer-toolbar button,[data-floating] button,[data-floating] summary,#print-modal button,#save-modal button')].filter(b=>!b.closest('#top-favorites,#favorite-toolbar,#favorite-options')&&!b.matches('.panel-grip'));const missing=[];for(const b of buttons){b.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));const pin=d.querySelector('.quick-menu [data-quick=pin]');if(!pin){missing.push(b.id||b.textContent);continue;}const before=el('top-favorites').childElementCount;pin.click();if(Math.abs(el('top-favorites').childElementCount-before)!==1)missing.push('toggle '+b.id);b.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));d.querySelector('.quick-menu [data-quick=pin]').click();if(el('top-favorites').childElementCount!==before)missing.push('restore '+b.id);}return {count:buttons.length,missing}})()`);assert.deepEqual(coverage.missing,[]);console.log('ALL menu registration paths',coverage.count);
    async function pinSelector(selector){await action("const b=d.querySelector("+JSON.stringify(selector)+");b.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));d.querySelector('[data-quick=pin]').click()")}
    await pinSelector('[data-ptab=margin]');const tabKey=await run("el('top-favorites').lastElementChild.dataset.pin");await action("el('top-favorites').lastElementChild.click()");assert.ok(await run("!el('print-modal').classList.contains('hidden')&&!el('ptab-panel-margin').classList.contains('hidden')"));await action("click('btn-close-print')");
    await action("el('top-favorites').lastElementChild.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));d.querySelector('[data-quick=earlier]').click()");assert.equal(await run("el('top-favorites').lastElementChild.previousElementSibling.dataset.pin"),tabKey);
    await pinSelector('[data-settings-page=explorer]');await action("el('top-favorites').lastElementChild.click()");assert.ok(await run("d.querySelector('[data-settings-panel=explorer]').classList.contains('active')"));await action("click('btn-close-settings')");
    await pinSelector('[data-settings-page=explorer]');assert.ok(!await run("!!el('top-favorites').querySelector('[data-pin=menu-settings-page-explorer]')"));
    // 도움말 독립 창은 아래 공통 메뉴 실행 검사에서 확인한다.
    const image=()=>run("el('viewer-canvas').toDataURL()");
    const first=await image();await clickArrow('btn-next-img');await until(async()=>await image()!==first,'next');await clickArrow('btn-prev-img');await until(async()=>await image()===first,'previous');
    await action("click('btn-zoom-fit')");const width=()=>run("el('viewer-canvas').getBoundingClientRect().width");const old=await width();await action("d.querySelector('[data-command=zoomIn]').click()");assert.ok(await width()>old);await until(()=>run("el('toolbar-zoom-value').textContent===el('zoom-display').textContent && /%/.test(el('toolbar-zoom-value').textContent)"),'live zoom label');await action("d.querySelector('[data-command=fit]').click()");
    await action("click('btn-zoom-100')");
    const percent=()=>run("el('zoom-display').textContent");
    for(const [id,value] of [['btn-zoom-in','105%'],['btn-zoom-in','110%'],['btn-zoom-out','105%'],['btn-zoom-out','100%'],['btn-zoom-out','95%']]){
      await action("click('"+id+"')");assert.equal(await percent(),value);
    }
    await action("el('viewport-stage').dispatchEvent(new WheelEvent('wheel',{deltaY:-100,ctrlKey:true,bubbles:true,cancelable:true}))");assert.equal(await percent(),'100%');
    await action("el('viewport-stage').dispatchEvent(new WheelEvent('wheel',{deltaY:100,ctrlKey:true,bubbles:true,cancelable:true}))");assert.equal(await percent(),'95%');
    await action("window.dispatchEvent(new KeyboardEvent('keydown',{key:'+',bubbles:true,cancelable:true}))");assert.equal(await percent(),'100%');
    await action("window.dispatchEvent(new KeyboardEvent('keydown',{key:'-',bubbles:true,cancelable:true}))");assert.equal(await percent(),'95%');
    console.log('PASS exact 5 percentage point steps for buttons, wheel, keyboard');
    await action("click('free-filter-menu')");
    {
      const list=async()=>await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
      async function connect(title){
        const tab=await until(async()=>(await list()).find(t=>t.title.startsWith(title+' · ONGI')),title);const ws=new WebSocket(tab.webSocketDebuggerUrl);await once(ws,'open');
        let count=0;const calls=new Map();ws.addEventListener('message',({data})=>{const m=JSON.parse(data),done=calls.get(m.id);if(done){calls.delete(m.id);done(m)}});
        const call=async(method,params={})=>{const id=++count;const result=new Promise(resolve=>calls.set(id,resolve));ws.send(JSON.stringify({id,method,params}));const m=await result;if(m.error)throw Error(JSON.stringify(m.error));return m.result;};
        const exec=async expression=>{const r=await call('Runtime.evaluate',{expression,userGesture:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};return {ws,exec,call};
      }
      const filter=await connect('감성필터');if(!native&&process.env.ONGI_HEADED){
        const host=(await send('Browser.getWindowForTarget')).windowId;
        const remote=(await filter.call('Browser.getWindowForTarget')).windowId;
        assert.notEqual(host,remote);
        await send('Browser.setWindowBounds',{windowId:host,bounds:{windowState:'normal'}});
        await send('Browser.setWindowBounds',{windowId:host,bounds:{left:10,top:20,width:610,height:560}});
        await filter.exec("window.moveTo(645,30)");
        await until(async()=>{const a=(await send('Browser.getWindowBounds',{windowId:host})).bounds,b=(await filter.call('Browser.getWindowBounds',{windowId:remote})).bounds;return b.left>=a.left+a.width;},'HTML popup entirely outside main window');
        console.log('PASS Edge tool window outside browser, independent resize');
      }
      assert.deepEqual(await filter.exec("[...document.querySelectorAll('.filter-group-title')].map(h=>h.textContent)"),['필름·빈티지','인물','풍경','흑백']);
      assert.equal(await filter.exec("document.querySelectorAll('.filter-card').length"),16);
      assert.equal(await filter.exec("document.querySelectorAll('#free-filter img,[data-filter-preset=none]').length"),0);
      const fit=await filter.exec("(()=>{const b=document.querySelector('#free-filter .popup-body');return {sw:b.scrollWidth,cw:b.clientWidth,sh:b.scrollHeight,ch:b.clientHeight,width:innerWidth,height:innerHeight}})()");console.log('FILTER initial size',fit);assert.ok(fit.sw<=fit.cw+1&&fit.sh<=fit.ch+1,JSON.stringify(fit));
      await filter.exec("document.querySelector('[data-filter-preset=mono]').click()");await until(async()=>await image()!==first,'mono');
      if(process.env.ONGI_CAPTURE_COMPARE){const pic=await filter.call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(dir,'감성필터.png'),Buffer.from(pic.data,'base64'));}
      await filter.exec("document.querySelector('#btn-reset-filters').click()");await until(async()=>await image()===first,'original');
      await action("click('viewer-edit')");const edit=await connect('편집·크롭');assert.ok(await edit.exec("!!document.querySelector('#free-edit:not([hidden])')"));
      await filter.exec("window.moveBy(150,30);window.resizeTo(315,550)");
      await until(()=>filter.exec("innerWidth<=340"),'resize');
      assert.ok(await filter.exec("document.querySelector('.popup-body').scrollWidth<=innerWidth && new Set([...document.querySelectorAll('.filter-group-title')].map(h=>h.offsetLeft)).size===1"));
      await filter.exec("window.focus();window.resizeTo(845,320)");
      await wait(300);

      await until(()=>filter.exec("innerWidth>=750 && innerHeight<=320"),'wide short window');
      assert.ok(await filter.exec("(()=>{const b=document.querySelector('.popup-body'),e=document.querySelector('#slider-blur');e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return b.scrollWidth<=b.clientWidth+1 && r.bottom<=innerHeight+1 && r.top>=0})()"));
      await edit.exec("document.querySelector('#free-edit [data-close-panel]').click()");{
        await filter.exec("setTimeout(()=>window.close(),0);true");
        for(const [kind,open,title] of [['view','free-view-menu','보기'],['settings','btn-open-settings','환경설정'],['bubble','free-bubble-menu','말풍선'],['rename','btn-action-rename','이름 변경'],['favorites','free-favorites-menu','툴바'],['print','btn-open-print','인쇄'],['save','btn-action-save','저장'],['help','free-help-button','도움말']]){
          await action("click('"+open+"')");
          const tool=await connect(title);
          assert.ok(await tool.exec("!!document.querySelector('main').firstElementChild.getBoundingClientRect().width"),title);
          if(kind==='print')assert.ok(await tool.exec("document.querySelector('#print-preview-canvas').width>0"));

          if(kind==='settings'){
            const names=JSON.parse(fs.readFileSync(path.join(root,'locales/languages.json')));
            assert.deepEqual(await tool.exec("Object.fromEntries([...document.getElementById('free-language').options].map(o=>[o.value,o.text]))"),names);
            assert.equal(Object.keys(names).length,18);
            const keys=JSON.parse(fs.readFileSync(path.join(root,'locales/en.json')));
            await action("click('free-help-button')");
            const guide=await connect('도움말');
            for(const code of [...Object.keys(names).filter(c=>c!=='ko'),'ko']){
              await tool.exec("(()=>{const s=document.getElementById('free-language');s.value="+JSON.stringify(code)+";s.dispatchEvent(new Event('change',{bubbles:true}));})()");
              await until(()=>guide.exec("document.documentElement.lang==="+JSON.stringify(code)),'help language '+code);
              const table=code==='ko'?null:JSON.parse(fs.readFileSync(path.join(root,'locales/'+code+'.json')));
              const want=table?table[keys.indexOf('Open photo')]:'사진 열기';
              assert.equal(await guide.exec("document.querySelector('h3[data-i18n=open]').textContent"),want);
              assert.equal(await guide.exec("document.documentElement.dir"),'ltr');
              assert.equal(await tool.exec("document.querySelectorAll('[data-return-korean],#free-language option[value=ar]').length"),0);
              assert.equal(await guide.exec("document.querySelector('[data-i18n=usageTerms]').textContent"),table?table[keys.indexOf(JSON.parse(fs.readFileSync(path.join(root,"locales/manual.json"))).usageTerms[1])]:JSON.parse(fs.readFileSync(path.join(root,'locales/manual.json'))).usageTerms[0]);
              const guideText=await guide.exec("document.querySelector('[data-i18n=helpBubble]').textContent");
              assert.equal(guideText,table?table[keys.findIndex(k=>k.startsWith('Open a photo and choose Speech bubbles.'))]:'사진을 열고 말풍선을 누르세요. 위에서 말풍선을 고르고 아래에서 대사, 모양, 색, 크기를 바꾸세요. 새 말풍선 추가로 대사를 하나 더 넣을 수 있습니다.');
              assert.equal(await run("el('btn-open-files').textContent.trim()"),want);
            }
            await guide.exec("setTimeout(()=>window.close(),0);true");guide.ws.close();
            console.log('PASS 18 languages, original language menu and localized help');
          }
          if(kind==='bubble'){
            const count=()=>tool.exec("document.querySelectorAll('#bubble-list-container button').length");
            await until(async()=>await count()===1,'one starting bubble');
            await tool.exec("document.getElementById('btn-add-bubble').click()");
            await until(async()=>await count()===2,'two layers');
            assert.equal(await tool.exec("document.querySelector('#bubble-list-container button:last-child').getAttribute('aria-pressed')"),'true');
            if(native&&process.env.ONGI_CAPTURE_COMPARE){
              const shot=await tool.call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(dir,'말풍선.png'),Buffer.from(shot.data,'base64'));
            }
            const prior=await image();
            await tool.exec("(()=>{const e=document.getElementById('bubble-text');e.value='ONGI!';e.dispatchEvent(new Event('input',{bubbles:true}));})()");
            await until(async()=>await image()!==prior,'bubble edits change photo');
            await action("click('free-bubble-menu')");assert.equal(await count(),2);

            if(!native){
              await send('Browser.grantPermissions',{permissions:['localFonts']});
              await tool.exec("document.getElementById('local-fonts-button').click()");
            }
            await until(()=>tool.exec("Array.from(document.getElementById('bubble-font').options).some(o=>o.value==='Courier New')"),'installed font Courier New');
            const fonts=await tool.exec("Array.from(document.getElementById('bubble-font').options,o=>o.value)");
            assert.ok(fonts.length>7 && new Set(fonts).size===fonts.length);
            const pickFont=font=>tool.exec("(()=>{const s=document.getElementById('bubble-font');s.value="+JSON.stringify(font)+";s.dispatchEvent(new Event('change',{bubbles:true}))})()");
            await pickFont('Arial');await until(()=>run("el('bubble-font').value==='Arial'"),'select Arial');
            const arial=await image();await pickFont('Courier New');await until(async()=>await image()!==arial,'installed fonts change canvas');
            const dom=await tool.call('DOM.getDocument');const fileInput=await tool.call('DOM.querySelector',{nodeId:dom.root.nodeId,selector:'#bubble-font-file'});
            await tool.call('DOM.setFileInputFiles',{nodeId:fileInput.nodeId,files:[path.join(process.env.SystemRoot,'Fonts','arial.ttf')]});
            await until(()=>run("el('bubble-font').selectedOptions[0]?.text==='arial.ttf'"),'font file fallback');
            await tool.exec("const editBox=document.getElementById('bubble-text');editBox.focus();editBox.setSelectionRange(0,0)");
            await tool.call('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Delete',code:'Delete',windowsVirtualKeyCode:46});
            await tool.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Delete',code:'Delete',windowsVirtualKeyCode:46});
            assert.equal(await count(),2);
            const firstId=await tool.exec("document.querySelector('#bubble-list-container button').dataset.bubbleId");
            await tool.exec("document.querySelector('#bubble-list-container button').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:24,clientY:60}))");
            await tool.exec("document.querySelector('[data-quick=delete-bubble]').click()");
            await until(async()=>await count()===1,'right-click deletes one layer');
            assert.notEqual(await tool.exec("document.querySelector('#bubble-list-container button').dataset.bubbleId"),firstId);
            await tool.exec("document.querySelector('#bubble-list-container button').click()");
            await tool.call('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Delete',code:'Delete',windowsVirtualKeyCode:46});
            await tool.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Delete',code:'Delete',windowsVirtualKeyCode:46});
            await until(async()=>await count()===0,'Delete selected layer in separate window');
            console.log('PASS',fonts.length,'font options, installed fonts and font file rendering, text editing, layer context menu and Delete key');
            console.log('PASS bubble layers, selection, live photo editing and repeat open');
          }
          if(kind==='favorites'){
            await until(()=>tool.exec("document.querySelector('#toolbar-customize').open"),'toolbar choices visible on first click');
            const old=await tool.exec("document.querySelector('[data-favorite-option=folder]').checked");
            await tool.exec("document.querySelector('[data-favorite-option=folder]').click()");
            await until(async()=>await run("!!d.querySelector('#top-favorites [data-pin=folder]')")!==old,'checkbox to top strip');
            await pinSelector('#btn-open-folder');
            await until(async()=>await tool.exec("document.querySelector('[data-favorite-option=folder]').checked")===old,'right click to checkbox');
            assert.equal(await tool.exec("document.querySelectorAll('[data-tool-layout]').length"),0);
            if(process.env.ONGI_CAPTURE_COMPARE){const shot=await tool.call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(dir,'툴바.png'),Buffer.from(shot.data,'base64'));}
          }
          await tool.exec("window.resizeTo(375,355)");
          await until(()=>tool.exec("innerWidth<=380 && innerHeight<=355"),'small '+title);
          const reach=await tool.exec("(()=>{const root=document.querySelector('main').firstElementChild;const controls=[...root.querySelectorAll('button,input,select,summary')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden');const last=controls[controls.length-1];if(!last)return false;last.scrollIntoView({block:'nearest',inline:'nearest'});const r=last.getBoundingClientRect();return {tag:last.outerHTML.slice(0,110),rect:r.toJSON(),height:innerHeight,width:innerWidth}})()");assert.ok(reach&&reach.rect.top>=-1&&reach.rect.bottom<=reach.height+1&&reach.rect.right<=reach.width+1,'last control '+title+': '+JSON.stringify(reach));
          if(kind==='settings'){
            await tool.exec("document.querySelector('[data-settings-page=explorer]').click()");
            const read=()=>tool.exec("['pref-images-only','pref-open-image-folder'].map(id=>{const nodes=document.querySelectorAll('#'+id);if(nodes.length!==1)throw Error('duplicate '+id);return nodes[0].checked})");
            const original=await read();
            await tool.exec("document.getElementById('pref-images-only').click()");
            await until(async()=>JSON.stringify(await read())===JSON.stringify([!original[0],original[1]]),'independent images-only');
            await tool.exec("document.getElementById('pref-open-image-folder').click()");
            await until(async()=>JSON.stringify(await read())===JSON.stringify([!original[0],!original[1]]),'independent same-folder');
            assert.deepEqual(await run("[el('pref-images-only').checked,el('pref-open-image-folder').checked]"),[!original[0],!original[1]]);
            const duplicates=await tool.exec("(()=>{const ids=[...document.querySelectorAll('#free-settings-panel [id]')].map(n=>n.id);return ids.filter((id,i)=>ids.indexOf(id)!==i)})()");
            assert.deepEqual(duplicates,[]);console.log('PASS unique settings IDs and independent Explorer options');
          }
          await tool.exec("setTimeout(()=>window.close(),0);true");tool.ws.close();await wait(120);
        }
      }filter.ws.close();edit.ws.close();
    }
    await send('Page.reload');await until(()=>run("!!d.querySelector('[data-pin=print]')"),'persistent toolbar');assert.ok(await run("el('top-favorites').lastElementChild.previousElementSibling.dataset.pin")===tabKey);assert.deepEqual(errors,[]);console.log('PASS Free single viewer, pin, photo print, navigation, zoom/fit, 16 text-only presets and per-photo effects, editing panels '+(native?'Windows':'HTML'));
};
