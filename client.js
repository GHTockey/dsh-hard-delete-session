window.__ModuleLoader__.load({
  id: 'dsh-hard-delete-session',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'hardDeleteSession';
    const ENDPOINT = '/api/plugins/hard-delete-session/delete';

    const en = {
      menu: 'Delete permanently…',
      title: 'Permanently delete this session?',
      description: '“{title}” and all of its conversation history will be permanently removed from this computer. This action cannot be undone.',
      scope: 'This removes the session record, its workspace associations, pin and archive state, and local cache. Running or loaded sessions are stopped and safely unloaded first.',
      forceNote: 'This session is running or still loaded by DSH. Continuing will immediately stop and unload it, then permanently delete it.',
      cancel: 'Cancel',
      confirm: 'Delete permanently',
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
    };

    const zh = {
      menu: '永久删除会话…',
      title: '永久删除此会话？',
      description: '“{title}”及其全部对话记录将从本机永久删除，且无法恢复。',
      scope: '将删除会话记录、工作区关联、置顶与归档状态及本地缓存；运行中或已加载的会话会先被停止并安全卸载。',
      forceNote: '该会话正在运行或仍被 DSH 加载。继续操作将立即停止并卸载此会话，然后永久删除。',
      cancel: '取消',
      confirm: '永久删除',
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
      payload_too_large: 'error.failed',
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
        error: '',
      };
      const listeners = new Set();
      const publish = () => {
        for (const listener of [...listeners]) listener();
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
          state = { open: true, sessionId, title: title || '', busy: busy === true, phase: 'idle', error: '' };
          publish();
        },
        update(patch) {
          state = { ...state, ...patch };
          publish();
        },
        close() {
          if (state.phase === 'deleting') return;
          state = { ...state, open: false, busy: false, phase: 'idle', error: '' };
          publish();
        },
      };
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
          const focusable = [...root.querySelectorAll('button:not([disabled])')];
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
        if (store.getState().phase === 'deleting') return;
        store.update({ phase: 'deleting', error: '' });
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 15000);
        let response;
        let payload = null;
        try {
          response = await fetch(ENDPOINT, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId: store.getState().sessionId, force: true }),
            signal: controller.signal,
          });
          try {
            payload = await response.json();
          } catch {
            payload = null;
          }
        } catch (error) {
          store.update({
            phase: 'idle',
            error: t(error?.name === 'AbortError' ? 'error.timeout' : 'error.network'),
          });
          return;
        } finally {
          window.clearTimeout(timeout);
        }
        if (response.ok && payload?.ok === true) {
          store.update({ open: false, busy: false, phase: 'idle', error: '' });
          return;
        }
        const code = typeof payload?.error?.code === 'string' ? payload.error.code : '';
        const key = ERROR_KEYS[code] ?? 'error.failed';
        store.update({ phase: 'idle', error: t(key) });
      };

      const deleting = state.phase === 'deleting';
      const describedBy = 'dshhds-description dshhds-scope' + (state.busy ? ' dshhds-force' : '');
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
          h(
            'p',
            { id: 'dshhds-description', className: 'dshhds-description' },
            t('description', { title: state.title || t('untitled') }),
          ),
          h('p', { id: 'dshhds-scope', className: 'dshhds-scope' }, t('scope')),
          state.busy
            ? h('p', { id: 'dshhds-force', className: 'dshhds-force' }, t('forceNote'))
            : null,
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
                disabled: deleting,
                onClick: confirm,
              },
              deleting ? t('deleting') : t('confirm'),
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
