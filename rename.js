      els.btnActionRename.addEventListener('click', () => {
        const item = state.images[state.currentIndex];
        if (!item) { showToast('먼저 이미지를 불러와 주세요.'); return; }
        const input = document.getElementById('rename-input');
        input.value = item.name;
        freeViewer.open('rename');
        if(input.getClientRects().length)input.focus();
        const dot = item.name.lastIndexOf('.');
        input.setSelectionRange(0, dot > 0 ? dot : item.name.length);
      });
      document.getElementById('rename-form').addEventListener('submit', event => {
        event.preventDefault();
        const item = state.images[state.currentIndex];
        const name = document.getElementById('rename-input').value.trim();
        if (!item || !name) return;
        item.name = name;
        els.metaFilename.textContent = name;
        syncViewerMetadata();
        renderFilmstrip();
        freeViewer.closeRename();
      });