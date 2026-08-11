(function () {
  'use strict';

  var editor = document.getElementById('section-editor');
  var preview = document.getElementById('section-preview');
  var btnProcess = document.getElementById('btn-process');
  var btnLoadExample = document.getElementById('btn-load-example');
  var btnClear = document.getElementById('btn-clear');
  var btnToggle = document.getElementById('btn-toggle-editor');
  var editorPanel = document.getElementById('editor-panel');
  var statusEl = document.getElementById('sim-status');

  function setStatus(msg, type) {
    statusEl.textContent = msg || '';
    statusEl.className = 'sim-status' + (type ? ' is-' + type : '');
  }

  function extractNodesAndScripts(html) {
    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    var scripts = [];
    wrap.querySelectorAll('script').forEach(function (node) {
      scripts.push({
        src: node.getAttribute('src') || '',
        code: node.textContent || ''
      });
      node.parentNode.removeChild(node);
    });
    return { fragment: wrap, scripts: scripts };
  }

  function loadScript(item) {
    return new Promise(function (resolve) {
      var el = document.createElement('script');
      if (item.src) {
        el.src = item.src;
        el.async = false;
        el.onload = function () { resolve(); };
        el.onerror = function () { resolve(); };
        preview.appendChild(el);
      } else {
        el.text = item.code;
        preview.appendChild(el);
        resolve();
      }
    });
  }

  async function processSection() {
    var html = (editor.value || '').trim();
    if (!html) {
      setStatus('Pegá el HTML de la section antes de procesar.', 'error');
      return;
    }

    setStatus('Procesando…', 'info');
    preview.innerHTML = '';

    try {
      var parsed = extractNodesAndScripts(html);
      while (parsed.fragment.firstChild) {
        preview.appendChild(parsed.fragment.firstChild);
      }

      for (var i = 0; i < parsed.scripts.length; i++) {
        await loadScript(parsed.scripts[i]);
      }

      setStatus('Section renderizada. Scrolleá para ver el resultado en el cuerpo.', 'ok');
      preview.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      console.error(err);
      setStatus('Error al procesar la section: ' + (err.message || err), 'error');
    }
  }

  function loadExample(andProcess) {
    setStatus('Cargando ejemplo…', 'info');
    fetch('section-para-drupal.html', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then(function (text) {
        editor.value = text.trim();
        setStatus('Ejemplo cargado. Tocá Procesar para verlo en la página.', 'ok');
        if (andProcess) processSection();
      })
      .catch(function () {
        editor.value = (document.getElementById('default-section-template').value || '').trim();
        setStatus('Ejemplo embebido cargado (fallback). Tocá Procesar.', 'ok');
        if (andProcess) processSection();
      });
  }

  btnProcess.addEventListener('click', processSection);
  btnLoadExample.addEventListener('click', function () { loadExample(false); });
  btnClear.addEventListener('click', function () {
    editor.value = '';
    preview.innerHTML =
      '<div class="container"><div class="alert alert-info">Acá se va a mostrar la section después de Procesar.</div></div>';
    setStatus('Editor limpio.', 'info');
  });
  btnToggle.addEventListener('click', function () {
    var hidden = editorPanel.classList.toggle('is-collapsed');
    btnToggle.textContent = hidden ? 'Mostrar editor' : 'Ocultar editor';
  });

  // Atajo Ctrl/Cmd + Enter
  editor.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      processSection();
    }
  });

  // Primera visita: carga ejemplo y lo muestra
  loadExample(true);
})();
