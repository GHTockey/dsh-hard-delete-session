window.__ModuleLoader__.load({
  id: 'dsh-hard-delete-session',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'hardDeleteSession';
    const ENDPOINT = '/api/plugins/hard-delete-session/delete';
    const OUTPUTS_ENDPOINT = '/api/plugins/hard-delete-session/outputs';

    const en = {
      menu: 'Delete permanently…',
      title: 'Permanently delete this session?',
      description: '“{title}” and all of its conversation history will be permanently removed from this computer. This action cannot be undone.',
      scope: 'This removes the session record, its workspace associations, pin and archive state, and local cache. Running or loaded sessions are stopped and safely unloaded first. Only existing files recorded by the session’s present tool are listed; other workspace files are not affected, and listed files are deleted only when checked.',
      forceNote: 'This session is running or still loaded by DSH. Continuing will immediately stop and unload it, then permanently delete it.',
      'outputs.heading': 'Output files — {selected} of {total} selected for deletion',
      'outputs.selectAll': 'Select all',
      'outputs.clearAll': 'Clear all',
      'outputs.loading': 'Loading output files…',
      'outputs.empty': 'No existing delivered output files to delete.',
      'outputs.unavailable': 'Could not read the session output files. Continuing deletes only the session data; no output files will be removed.',
      'outputs.ariaLabel': 'Output files to delete',
      'outputs.statusReady': '{selected} of {total} output files selected for deletion.',
      'result.title': 'Session deleted, but some output files remain',
      'result.description': '{count} checked output file(s) could not be removed. The session itself has been permanently deleted.',
      'result.close': 'Close',
      cancel: 'Cancel',
      confirm: 'Delete permanently',
      confirmSessionOnly: 'Delete session only',
      confirmWithFiles: 'Delete session + {count} file(s)',
      deleting: 'Deleting…',
      untitled: 'Untitled session',
      'error.invalid': 'The session ID is invalid.',
      'error.active': 'The session is still in use and was not deleted. Stop its active task and try again.',
      'error.notFound': 'This session no longer exists or has already been deleted.',
      'error.unsupported': 'This session is stored in a format that cannot be permanently deleted by this plugin.',
      'error.deleteFailed': 'The session could not be permanently deleted. Check the DSH log and try again.',
      'error.forbidden': 'Only an authenticated local owner may delete sessions.',
      'error.failed': 'The session could not be permanently deleted.',
      'error.network': 'Could not reach the DSH host to delete this session.',
      'error.timeout': 'The host did not respond in time. Refresh the page to verify whether the session was deleted before retrying.',
      'error.outputsUnavailable': 'Could not load the output file list. You can still continue and delete only the session data.',
      'error.outputsTimeout': 'Loading the output file list timed out. You can still continue and delete only the session data.',
      'error.tooLarge': 'The selected file list is too large to submit. Clear some selections and try again.',
    };

    const zh = {
      menu: '永久删除会话…',
      title: '永久删除此会话？',
      description: '“{title}”及其全部对话记录将从本机永久删除，且无法恢复。',
      scope: '将删除会话记录、工作区关联、置顶与归档状态及本地缓存；运行中或已加载的会话会先被停止并安全卸载。仅列出本会话通过 present 工具登记的现有文件，工作区中的其他文件不受影响；列出的文件仅在勾选时删除。',
      forceNote: '该会话正在运行或仍被 DSH 加载。继续操作将立即停止并卸载此会话，然后永久删除。',
      'outputs.heading': '产出文件（将删除 {selected}/{total}）',
      'outputs.selectAll': '全选',
      'outputs.clearAll': '全不选',
      'outputs.loading': '正在读取产出文件…',
      'outputs.empty': '没有可删除的现存产出文件。',
      'outputs.unavailable': '无法读取该会话的产出文件列表。继续操作将只删除会话数据，不会删除任何产出文件。',
      'outputs.ariaLabel': '待删除的产出文件',
      'outputs.statusReady': '已选择删除 {selected}/{total} 个产出文件。',
      'result.title': '会话已删除，但部分产出文件未能删除',
      'result.description': '有 {count} 个已勾选的产出文件未能移除；会话本身已永久删除。',
      'result.close': '关闭',
      cancel: '取消',
      confirm: '永久删除',
      confirmSessionOnly: '仅删除会话',
      confirmWithFiles: '删除会话及 {count} 个文件',
      deleting: '正在删除…',
      untitled: '未命名会话',
      'error.invalid': '会话 ID 无效。',
      'error.active': '该会话仍在使用中，未执行删除。请先停止其正在运行的任务后重试。',
      'error.notFound': '该会话已不存在，或已被删除。',
      'error.unsupported': '该会话的存储格式不受支持，无法由此插件永久删除。',
      'error.deleteFailed': '无法永久删除该会话。请查看 DSH 日志后重试。',
      'error.forbidden': '仅已认证的本机所有者可执行删除操作。',
      'error.failed': '无法永久删除该会话。',
      'error.network': '无法连接到 DSH 主机以删除该会话。',
      'error.timeout': 'DSH 主机未在预期时间内响应。请先刷新页面确认会话是否已删除，再决定是否重试。',
      'error.outputsUnavailable': '无法加载产出文件列表。仍可继续，但只会删除会话数据。',
      'error.outputsTimeout': '读取产出文件列表超时。仍可继续，但只会删除会话数据。',
      'error.tooLarge': '所选文件列表过大，无法提交。请减少勾选后重试。',
    };

    const ERROR_KEYS = {
      invalid_session_id: 'error.invalid',
      session_active: 'error.active',
      session_not_found: 'error.notFound',
      unsupported_storage: 'error.unsupported',
      delete_failed: 'error.deleteFailed',
      forbidden: 'error.forbidden',
      internal_error: 'error.failed',
      invalid_json: 'error.failed',
      payload_too_large: 'error.tooLarge',
      method_not_allowed: 'error.failed',
    };

    const CSS = `
.dshhds-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: 24px;
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 58%, transparent);
  backdrop-filter: blur(2px);
}
.dshhds-dialog {
  box-sizing: border-box;
  width: min(440px, 100%);
  max-height: calc(100dvh - 48px);
  overflow: auto;
  padding: 24px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 16px;
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 18px 48px color-mix(in srgb, var(--dsw-alias-bg-base) 24%, transparent);
  font-family: inherit;
}
.dshhds-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  margin-bottom: 14px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 13%, transparent);
  color: var(--dsw-alias-state-error-primary);
}
.dshhds-title {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 17px;
  font-weight: 600;
  line-height: 1.4;
}
.dshhds-description {
  margin: 10px 0 0;
  color: var(--dsw-alias-label-primary);
  font-size: 13.5px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.dshhds-scope {
  margin: 14px 0 0;
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 12.5px;
  line-height: 1.55;
}
.dshhds-section {
  margin-top: 14px;
}
.dshhds-files-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.dshhds-files-title {
  color: var(--dsw-alias-label-primary);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.45;
}
.dshhds-link-button {
  flex: none;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-brand-primary);
  font: inherit;
  font-size: 12.5px;
  line-height: 1.45;
  cursor: pointer;
}
.dshhds-link-button:hover:not(:disabled) {
  text-decoration: underline;
}
.dshhds-link-button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
  border-radius: 3px;
}
.dshhds-link-button:disabled {
  opacity: 0.55;
  cursor: default;
}
.dshhds-file-list {
  margin-top: 8px;
  max-height: min(320px, 38dvh);
  overflow: auto;
  padding: 4px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2);
}
.dshhds-file {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 8px;
  border-radius: 7px;
  color: var(--dsw-alias-label-primary);
  font-size: 12.5px;
  line-height: 1.45;
  cursor: pointer;
}
.dshhds-file:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);
}
.dshhds-file input[type='checkbox'] {
  flex: none;
  width: 14px;
  height: 14px;
  margin: 2px 0 0;
  accent-color: var(--dsw-alias-state-error-primary);
  cursor: pointer;
}
.dshhds-file input[type='checkbox']:disabled {
  cursor: default;
}
.dshhds-file-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.dshhds-file-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.dshhds-file-name {
  font-weight: 600;
  overflow-wrap: anywhere;
}
.dshhds-file-desc {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  overflow-wrap: anywhere;
}
.dshhds-file-path {
  color: var(--dsw-alias-label-secondary);
  font-family: ui-monospace, SFMono-Regular, Consolas, 'Liberation Mono', monospace;
  font-size: 11.5px;
  line-height: 1.45;
  overflow-wrap: anywhere;
  word-break: break-all;
}
.dshhds-empty,
.dshhds-loading {
  margin: 8px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12.5px;
  line-height: 1.5;
}
.dshhds-failed-item {
  padding: 8px;
  border-radius: 7px;
}
.dshhds-failed-item + .dshhds-failed-item {
  margin-top: 2px;
}
.dshhds-failed-message {
  margin-top: 3px;
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.dshhds-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.dshhds-error {
  margin-top: 12px;
  padding: 9px 11px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent);
  border-radius: 10px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
  color: var(--dsw-alias-state-error-primary);
  font-size: 12.5px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.dshhds-force {
  margin: 12px 0 0;
  padding: 9px 11px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, transparent);
  border-radius: 10px;
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent);
  color: var(--dsw-alias-state-warn-primary);
  font-size: 12.5px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.dshhds-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 20px;
}
.dshhds-button {
  min-width: 72px;
  height: 32px;
  padding: 0 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.dshhds-button:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, var(--dsw-alias-bg-layer-2));
}
.dshhds-button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.dshhds-button:disabled {
  opacity: 0.6;
  cursor: default;
}
.dshhds-button-danger {
  border-color: transparent;
  background: var(--dsw-alias-state-error-primary);
  color: var(--dsw-alias-bg-base);
}
.dshhds-button-danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 88%, var(--dsw-alias-label-primary));
}
`;

    function TrashGlyph({ size = 14 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M4 7h16' }),
        h('path', { d: 'M9.5 7V4.8c0-.45.35-.8.8-.8h3.4c.45 0 .8.35.8.8V7' }),
        h('path', { d: 'M6.5 7l.85 12.1c.04.5.45.9.95.9h7.4c.5 0 .91-.4.95-.9L17.5 7' }),
        h('path', { d: 'M10 11v5.5M14 11v5.5' }),
      );
    }

    function createDialogStore() {
      let state = {
        open: false,
        sessionId: '',
        title: '',
        busy: false,
        phase: 'idle',
        files: [],
        selected: {},
        outputsWarning: '',
        error: '',
        result: null,
        generation: 0,
      };
      const listeners = new Set();
      let loadController = null;
      let loadTimer = null;
      const publish = () => {
        for (const listener of [...listeners]) listener();
      };
      const cancelLoad = () => {
        if (loadTimer !== null) {
          window.clearTimeout(loadTimer);
          loadTimer = null;
        }
        if (loadController !== null) {
          loadController.abort();
          loadController = null;
        }
      };
      const reset = () => {
        cancelLoad();
        state = {
          ...state,
          open: false,
          phase: 'idle',
          busy: false,
          files: [],
          selected: {},
          outputsWarning: '',
          error: '',
          result: null,
          generation: state.generation + 1,
        };
        publish();
      };
      return {
        subscribe(listener) {
          listeners.add(listener);
          return () => { listeners.delete(listener); };
        },
        getState() {
          return state;
        },
        open(sessionId, title, busy) {
          cancelLoad();
          const generation = state.generation + 1;
          state = {
            open: true,
            sessionId,
            title: title || '',
            busy: busy === true,
            phase: 'loading',
            files: [],
            selected: {},
            outputsWarning: '',
            error: '',
            result: null,
            generation,
          };
          publish();
          const controller = new AbortController();
          loadController = controller;
          loadTimer = window.setTimeout(() => controller.abort(), 15000);
          fetch(OUTPUTS_ENDPOINT, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId }),
            signal: controller.signal,
          })
            .then(async (response) => {
              let payload = null;
              try {
                payload = await response.json();
              } catch {
                payload = null;
              }
              if (!state.open || state.generation !== generation || state.phase !== 'loading') return;
              if (response.ok && payload?.ok === true && Array.isArray(payload.files)) {
                const files = payload.files.filter((file) => file && typeof file.path === 'string' && file.path.length > 0);
                const selected = {};
                for (const file of files) selected[file.path] = true;
                state = {
                  ...state,
                  phase: 'ready',
                  files,
                  selected,
                  outputsWarning: typeof payload.warning === 'string' ? payload.warning : '',
                };
              } else {
                state = {
                  ...state,
                  phase: 'ready',
                  files: [],
                  selected: {},
                  outputsWarning: 'error.outputsUnavailable',
                };
              }
              publish();
            })
            .catch((error) => {
              if (!state.open || state.generation !== generation || state.phase !== 'loading') return;
              state = {
                ...state,
                phase: 'ready',
                files: [],
                selected: {},
                outputsWarning: error?.name === 'AbortError' ? 'error.outputsTimeout' : 'error.outputsUnavailable',
              };
              publish();
            })
            .finally(() => {
              if (loadController === controller) {
                window.clearTimeout(loadTimer);
                loadTimer = null;
                loadController = null;
              }
            });
        },
        update(patch) {
          state = { ...state, ...patch };
          publish();
        },
        toggle(filePath) {
          if (state.phase !== 'ready' || !Object.prototype.hasOwnProperty.call(state.selected, filePath)) return;
          state = {
            ...state,
            selected: { ...state.selected, [filePath]: state.selected[filePath] !== true },
          };
          publish();
        },
        setAll(value) {
          if (state.phase !== 'ready' || state.files.length === 0) return;
          const selected = {};
          for (const file of state.files) selected[file.path] = value === true;
          state = { ...state, selected };
          publish();
        },
        finish() {
          reset();
        },
        close() {
          if (state.phase === 'deleting') return;
          reset();
        },
      };
    }

    function outputWarningMessage(code, t) {
      if (code === 'unavailable') return t('outputs.unavailable');
      if (code === 'error.outputsTimeout') return t('error.outputsTimeout');
      if (code === 'error.outputsUnavailable') return t('error.outputsUnavailable');
      return '';
    }

    function HardDeleteDialog({ store, t }) {
      const state = React.useSyncExternalStore(store.subscribe, store.getState, store.getState);
      const dialogRef = React.useRef(null);
      const cancelRef = React.useRef(null);

      React.useEffect(() => {
        if (!state.open) return undefined;
        const previousFocus = document.activeElement;
        const focusTimer = window.setTimeout(() => {
          cancelRef.current?.focus();
        }, 0);
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            store.close();
            return;
          }
          if (event.key !== 'Tab' || event.ctrlKey || event.altKey || event.metaKey) return;
          const root = dialogRef.current;
          if (!root) return;
          const focusable = [...root.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          )];
          if (focusable.length === 0) {
            event.preventDefault();
            return;
          }
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          const active = document.activeElement;
          const index = focusable.indexOf(active);
          if (!(active instanceof HTMLElement) || !root.contains(active) || index === -1) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
          } else if (event.shiftKey && index === 0) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && index === focusable.length - 1) {
            event.preventDefault();
            first.focus();
          }
        };
        document.addEventListener('keydown', onKeyDown, true);
        return () => {
          window.clearTimeout(focusTimer);
          document.removeEventListener('keydown', onKeyDown, true);
          if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
            previousFocus.focus();
          }
        };
      }, [state.open, store]);

      if (!state.open) return null;

      const confirm = async () => {
        const current = store.getState();
        if (current.phase !== 'ready') return;
        store.update({ phase: 'deleting', error: '' });
        const selectedFiles = Object.entries(current.selected)
          .filter(([, checked]) => checked === true)
          .map(([filePath]) => filePath);
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 30000);
        let response;
        let payload = null;
        try {
          response = await fetch(ENDPOINT, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              sessionId: current.sessionId,
              force: true,
              deleteFiles: selectedFiles,
            }),
            signal: controller.signal,
          });
          try {
            payload = await response.json();
          } catch {
            payload = null;
          }
        } catch (error) {
          store.update({
            phase: 'ready',
            error: t(error?.name === 'AbortError' ? 'error.timeout' : 'error.network'),
          });
          return;
        } finally {
          window.clearTimeout(timeout);
        }
        if (response.ok && payload?.ok === true) {
          const failedFiles = Array.isArray(payload.failedFiles)
            ? payload.failedFiles.filter((file) => file && typeof file.path === 'string')
            : [];
          if (failedFiles.length > 0) {
            store.update({
              phase: 'result',
              error: '',
              result: {
                sessionId: current.sessionId,
                deletedFiles: Array.isArray(payload.deletedFiles) ? payload.deletedFiles : [],
                failedFiles,
              },
            });
          } else {
            store.finish();
          }
          return;
        }
        const code = typeof payload?.error?.code === 'string' ? payload.error.code : '';
        const key = ERROR_KEYS[code] ?? 'error.failed';
        store.update({ phase: 'ready', error: t(key) });
      };

      if (state.phase === 'result' && state.result) {
        const failedFiles = Array.isArray(state.result.failedFiles) ? state.result.failedFiles : [];
        return h(
          'div',
          { className: 'dshhds-overlay' },
          h(
            'div',
            {
              ref: dialogRef,
              className: 'dshhds-dialog',
              role: 'dialog',
              'aria-modal': 'true',
              tabIndex: -1,
              'aria-labelledby': 'dshhds-result-title',
              'aria-describedby': 'dshhds-result-description',
            },
            h('div', { className: 'dshhds-badge' }, h(TrashGlyph, { size: 20 })),
            h('h2', { id: 'dshhds-result-title', className: 'dshhds-title' }, t('result.title')),
            h(
              'p',
              { id: 'dshhds-result-description', className: 'dshhds-description' },
              t('result.description', { count: failedFiles.length }),
            ),
            h(
              'div',
              { className: 'dshhds-file-list', role: 'list' },
              failedFiles.map((file, index) => h(
                'div',
                {
                  key: (typeof file.path === 'string' ? file.path : 'failed') + '#' + index,
                  className: 'dshhds-failed-item',
                  role: 'listitem',
                },
                h('div', { className: 'dshhds-file-path' }, typeof file.path === 'string' ? file.path : ''),
                file.message
                  ? h('div', { className: 'dshhds-failed-message' }, String(file.message))
                  : null,
              )),
            ),
            h(
              'div',
              { className: 'dshhds-actions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'dshhds-button',
                  autoFocus: true,
                  onClick: () => store.finish(),
                },
                t('result.close'),
              ),
            ),
          ),
        );
      }

      const deleting = state.phase === 'deleting';
      const loading = state.phase === 'loading';
      const ready = state.phase === 'ready';
      const selectedCount = state.files.filter((file) => state.selected[file.path] === true).length;
      const allSelected = state.files.length > 0 && selectedCount === state.files.length;
      const warningText = outputWarningMessage(state.outputsWarning, t);
      const describedBy = 'dshhds-description dshhds-scope' + (state.busy ? ' dshhds-force' : '');
      const statusText = loading
        ? t('outputs.loading')
        : (state.files.length > 0
            ? t('outputs.statusReady', { selected: selectedCount, total: state.files.length })
            : (warningText || t('outputs.empty')));
      const confirmLabel = deleting
        ? t('deleting')
        : (ready
            ? (selectedCount > 0
                ? t('confirmWithFiles', { count: selectedCount })
                : t('confirmSessionOnly'))
            : t('confirm'));
      return h(
        'div',
        {
          className: 'dshhds-overlay',
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) store.close();
          },
        },
        h(
          'div',
          {
            ref: dialogRef,
            className: 'dshhds-dialog',
            role: 'dialog',
            'aria-modal': 'true',
            tabIndex: -1,
            'aria-labelledby': 'dshhds-title',
            'aria-describedby': describedBy,
          },
          h('div', { className: 'dshhds-badge' }, h(TrashGlyph, { size: 20 })),
          h('h2', { id: 'dshhds-title', className: 'dshhds-title' }, t('title')),
          h('p', { className: 'dshhds-sr', role: 'status', 'aria-live': 'polite' }, statusText),
          h(
            'p',
            { id: 'dshhds-description', className: 'dshhds-description' },
            t('description', { title: state.title || t('untitled') }),
          ),
          h('p', { id: 'dshhds-scope', className: 'dshhds-scope' }, t('scope')),
          state.busy
            ? h('p', { id: 'dshhds-force', className: 'dshhds-force' }, t('forceNote'))
            : null,
          h(
            'div',
            { className: 'dshhds-section' },
            loading
              ? h('p', { className: 'dshhds-loading' }, t('outputs.loading'))
              : [
                  warningText
                    ? h('p', { key: 'warning', className: 'dshhds-force' }, warningText)
                    : null,
                  state.files.length > 0
                    ? h(
                        React.Fragment,
                        { key: 'files' },
                        h(
                          'div',
                          { className: 'dshhds-files-head' },
                          h(
                            'span',
                            { className: 'dshhds-files-title' },
                            t('outputs.heading', { selected: selectedCount, total: state.files.length }),
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'dshhds-link-button',
                              disabled: deleting,
                              onClick: () => store.setAll(!allSelected),
                            },
                            allSelected ? t('outputs.clearAll') : t('outputs.selectAll'),
                          ),
                        ),
                        h(
                          'div',
                          {
                            className: 'dshhds-file-list',
                            role: 'group',
                            'aria-label': t('outputs.ariaLabel'),
                          },
                          state.files.map((file, index) => {
                            const displayName = typeof file.name === 'string' && file.name.length > 0
                              ? file.name
                              : file.path;
                            return h(
                              'label',
                              {
                                key: file.path,
                                className: 'dshhds-file',
                                title: file.path,
                              },
                              h('input', {
                                type: 'checkbox',
                                'aria-label': displayName,
                                'aria-describedby': `dshhds-file-meta-${index}`,
                                checked: state.selected[file.path] === true,
                                disabled: deleting,
                                onChange: () => store.toggle(file.path),
                              }),
                              h(
                                'span',
                                { className: 'dshhds-file-text' },
                                h('span', { className: 'dshhds-file-name' }, displayName),
                                h(
                                  'span',
                                  { id: `dshhds-file-meta-${index}`, className: 'dshhds-file-meta' },
                                  file.description
                                    ? h('span', { className: 'dshhds-file-desc' }, String(file.description))
                                    : null,
                                  h('span', { className: 'dshhds-file-path' }, file.path),
                                ),
                              ),
                            );
                          }),
                        ),
                      )
                    : (warningText
                        ? null
                        : h('p', { key: 'empty', className: 'dshhds-empty' }, t('outputs.empty'))),
                ],
          ),
          state.error
            ? h('div', { className: 'dshhds-error', role: 'alert' }, state.error)
            : null,
          h(
            'div',
            { className: 'dshhds-actions' },
            h(
              'button',
              {
                ref: cancelRef,
                type: 'button',
                className: 'dshhds-button',
                disabled: deleting,
                onClick: () => store.close(),
              },
              t('cancel'),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dshhds-button dshhds-button-danger',
                disabled: deleting || !ready,
                onClick: confirm,
              },
              confirmLabel,
            ),
          ),
        ),
      );
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'contextMenus'],
      apply(ctx) {
        const store = createDialogStore();
        const t = ctx.locale.bind(NS);
        const sessionList = ctx.sessions.list;

        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'hard-delete-session: locale');
        ctx.effect(() => {
          const style = document.createElement('style');
          style.setAttribute('data-dsh-hard-delete-session', '1');
          style.textContent = CSS;
          document.head.append(style);
          return () => style.remove();
        }, 'hard-delete-session: styles');

        ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({
          name: 'contextMenu.icon',
          key: 'hard-delete-session.trash',
        }, TrashGlyph));

        ctx.effect(() => ctx.contextMenus.register({
          id: 'hard-delete-session.delete',
          target: 'session',
          order: 700,
          observe: (target) => [
            ctx.locale,
            ...(sessionList === undefined ? [] : [sessionList]),
            ctx.sessions.retainInfo(target.sessionId),
          ],
          resolve: (target) => {
            const summary = sessionList?.getSnapshot?.().byId?.[target.sessionId];
            const retained = ctx.sessions.retainInfo(target.sessionId).getSnapshot();
            const busy = summary?.running === true || (retained?.referenceCount ?? 0) > 0;
            return [{
              id: 'delete',
              label: t('menu'),
              icon: { key: 'hard-delete-session.trash' },
              danger: true,
              separatorBefore: true,
              afterContent: true,
              run: () => { store.open(target.sessionId, target.displayTitle, busy); },
            }];
          },
        }), 'hard-delete-session: menu');

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'hard-delete-session.dialog',
          order: 80,
          locale: NS,
          inject: () => ({ store }),
        }, HardDeleteDialog));
      },
    };
  },
});
