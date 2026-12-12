      function bubbleAtPoint(event){
        const rect=els.viewerCanvas.getBoundingClientRect();
        const x=(event.clientX-rect.left)/rect.width,y=(event.clientY-rect.top)/rect.height;
        return state.bubbles.slice().reverse().find(b=>x>=b.x && x<=b.x+b.w && y>=b.y && y<=b.y+b.h);
      }
      els.viewerCanvas.tabIndex=0;
      let panPointer;
      els.viewerCanvas.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0 || state.cropActive || state.currentIndex < 0) return;
        const rect = els.viewerCanvas.getBoundingClientRect();
        const x=(event.clientX-rect.left)/rect.width, y=(event.clientY-rect.top)/rect.height;
        const selected = state.bubbles.find(b=>b.id===state.selectedBubbleId);
        const resize = selected && Math.abs(x-selected.x-selected.w)*rect.width<12 && Math.abs(y-selected.y-selected.h)*rect.height<12;
        const bubble = resize ? selected : bubbleAtPoint(event);
        if (bubble) {
          els.viewerCanvas.focus({preventScroll:true});
          state.selectedBubbleId=bubble.id;
          panPointer={id:event.pointerId,bubble,resize,x,y,base:{...bubble},item:state.images[state.currentIndex]};
          syncBubbleEditorUI(); renderMainViewport();
          els.viewerCanvas.setPointerCapture(event.pointerId);
          return;
        }
        if (selected) { state.selectedBubbleId=null; syncBubbleEditorUI(); renderMainViewport(); }
        panPointer = { id: event.pointerId, x: event.clientX - state.panX, y: event.clientY - state.panY };
        els.viewerCanvas.setPointerCapture(event.pointerId);
      });
      els.viewerCanvas.addEventListener('pointermove', event => {
        if (panPointer?.id !== event.pointerId) return;
        if (panPointer.bubble) {
          if (state.images[state.currentIndex] !== panPointer.item) return;
          const rect=els.viewerCanvas.getBoundingClientRect();
          const dx=(event.clientX-rect.left)/rect.width-panPointer.x, dy=(event.clientY-rect.top)/rect.height-panPointer.y;
          const {bubble,base}=panPointer;
          if (panPointer.resize) {
            bubble.w=Math.min(1-base.x,Math.max(.08,base.w+dx));
            bubble.h=Math.min(1-base.y,Math.max(.06,base.h+dy));
            syncBubbleEditorUI();
          } else {
            bubble.x=Math.max(0,Math.min(1-base.w,base.x+dx));
            bubble.y=Math.max(0,Math.min(1-base.h,base.y+dy));
          }
          renderMainViewport(); return;
        }
        state.panX = event.clientX - panPointer.x;
        state.panY = event.clientY - panPointer.y;
        els.viewerCanvas.style.transform = 'translate(' + state.panX + 'px, ' + state.panY + 'px)';
        const gifLayer = document.getElementById('viewer-gif');
        if (gifLayer && !gifLayer.classList.contains('hidden')) {
          gifLayer.style.transform = 'translate(-50%, -50%) translate(' + state.panX + 'px, ' + state.panY + 'px)';
        }
      });
      els.viewerCanvas.addEventListener('lostpointercapture', () => { panPointer = null; });
