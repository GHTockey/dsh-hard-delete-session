# DSH Session Hard Delete

[English](#english) | [简体中文](#简体中文)

<a id="english"></a>
## English

**Permanently delete DeepSeek Harness Web sessions from the sidebar, including sessions that are still loaded.**

`dsh-hard-delete-session` adds a **Delete permanently…** action to every session row's `…` menu and right-click menu. Unlike **Archive session**, this action removes the session and its stored history.

### Highlights

- **Truly permanent** — removes the session's JSONL storage directory instead of hiding it.
- **Works on loaded sessions** — stops and safely unloads a running or resident session through the Agent Loop lifecycle before deleting it.
- **Complete cleanup** — removes workspace membership, pin/archive records, and projection-cache entries, then notifies open pages to drop the row.
- **Selectable output files** — lists every existing file the session explicitly delivered through DSH's `present` tool. All files are checked by default; each can be kept or deleted independently, with select-all / clear-all controls.
- **Safe by default** — the action is visually marked as destructive, requires explicit confirmation, moves focus to **Cancel** first, traps keyboard focus in the dialog, and has a request timeout with visible error feedback.
- **Local and self-contained** — no runtime dependencies, no telemetry, no external network requests. The only Host endpoint is an authenticated owner-only `POST` route.
- **Bilingual UI** — Simplified Chinese and English.

### Requirements

- DeepSeek Harness (DSH) Web with the shipped local JSONL session persistence backend.
- Session output selection reads DSH's recorded `deliverables/presented` events (the `present` tool). Files that were only edited or created in the workspace without being delivered are not treated as output files.
- Tested with DSH `0.3.0-rc.2`. The package declares `engines.dsh: "^0.3.0-rc.2"`.
- Loaded-session teardown integrates with the Agent Loop lifecycle in DSH 0.3.x. Major DSH upgrades may require an update to this plugin.

### Installation

#### From GitHub

Use **Plugins → Add plugin** in the DSH Web UI and provide the HTTPS Git spec:

```text
git+https://github.com/GHTockey/dsh-hard-delete-session.git
```

Or install from the DSH CLI:

```sh
dsh plugin --profile web add git+https://github.com/GHTockey/dsh-hard-delete-session.git
```

The explicit `git+https` form is recommended because it works without an SSH key configured for GitHub. The `github:` shorthand may use SSH depending on your pnpm configuration.

After installation, open **Plugins** and confirm that **Session hard delete** is listed and enabled. If the running DSH process does not hot-reload the bundle, restart DSH.

#### From a local checkout

```sh
git clone https://github.com/GHTockey/dsh-hard-delete-session.git
```

Then choose **Plugins → Add plugin** and select the cloned directory. The plugin is plain JavaScript and requires no build step.

### Usage

1. Open the `…` menu on a session row in the sidebar, or right-click the row.
2. Choose **Delete permanently…**.
3. Review the session name and warning. If the session delivered files, the dialog lists every existing deliverable with its name, description, and full path. All are checked by default; uncheck any file you want to keep, or use **Select all / Clear all**.
4. Confirm with **Delete permanently**.

While loading or running, the dialog shows an additional notice that active work will be interrupted. Confirming stops and unloads the session, deletes the checked output files, removes the stored log and metadata, and removes the row immediately.

### What gets removed

| Item | Handling |
| --- | --- |
| Session log directory (`session*.jsonl[.zstd]`, retained generations) | Deleted recursively |
| Workspace membership | Detached from every workspace |
| Pin and archive records | Removed |
| Projection cache (`session_projcache`) | Deleted |
| Output files recorded by `deliverables/presented` | Deleted when checked in the dialog; unchecked files are kept |
| Live Agent and Session handles | Stopped, drained, and detached before storage removal |
| Open Web UI row | Removed through DSH's `api-session/removed` event |

### Scope and limitations

- **Irreversible.** There is no trash or undo.
- **Deleting the currently open session interrupts its active task.** This is intentional; the plugin does not wait for a running turn to finish.
- **Local JSONL sessions only.** Other persistence backends are rejected without deleting data.
- **Only explicitly delivered files are offered.** Output files are the existing regular files recorded by DSH's `present` tool in this session's own history. Other files changed or created in the workspace are never listed or deleted.
- **Delivered files may be shared.** A delivered path is not proven to be exclusive to one session. The dialog shows full paths and descriptions; uncheck anything that other sessions or projects still need.
- **Missing or non-regular paths are skipped.** Only currently existing regular files are listed. Directories, symlinks, and already-missing paths are not offered for deletion.
- **Partial output failures are reported.** If a checked output file cannot be removed (for example, it is locked), the session is still deleted and the dialog lists the files that remain.
- **Content-addressed attachments are not purged.** Attachments may be shared across sessions, so their blobs remain in DSH storage.
- **Project files are untouched.** Only DSH session data is deleted; the workspace directory and its files remain.
- **Fail-closed teardown.** If the live lifecycle cannot be located or the session remains loaded after teardown, the plugin returns an error and does not delete the session log.

### Development

```text
.
├── index.js            # Host half: authenticated output discovery and delete routes, teardown, cleanup
├── client.js           # Web UI: session menu contribution, confirmation dialog, output checklist, locales
├── cordis.patch.yml    # Bundle row inserted into the DSH profile
├── locale/
│   ├── en.json         # Plugin Manager metadata (English)
│   └── zh.json         # Plugin Manager metadata (Simplified Chinese)
├── icon.svg
├── package.json
└── LICENSE
```

The runtime files are plain ESM/browser JavaScript. Validate them with:

```sh
node --check index.js
node --check client.js
```

### License

[MIT](LICENSE)

---

<a id="简体中文"></a>
## 简体中文

**在 DeepSeek Harness Web 的侧边栏中永久删除会话，包括仍被 DSH 加载的会话。**

`dsh-hard-delete-session`（页面显示名称：**会话彻底删除**）为每个会话行的“…”菜单和右键菜单增加“永久删除会话…”操作。与“归档会话”不同，该操作会真正移除会话及其存储的历史记录。

### 特性

- **真正永久删除**：递归删除会话的 JSONL 存储目录，而不是将其隐藏或归档。
- **支持已加载会话**：通过 Agent Loop 生命周期先停止并安全卸载正在运行或驻留内存的会话，再执行删除。
- **完整清理**：解除工作区关联，清除置顶/归档记录与投影缓存，并通知已打开的页面移除该会话行。
- **产出文件可选择删除**：列出该会话通过 DSH `present` 工具明确登记且当前仍存在的全部产出文件，默认全部勾选；可逐个取消勾选保留，也可一键全选或全不选。
- **安全交互**：危险操作视觉标识、二次确认、默认聚焦“取消”、对话框焦点限制、请求超时与明确的错误反馈。
- **纯本地、无外部依赖**：不包含运行时依赖、遥测或外部网络请求；Host 端仅提供一个需本机所有者认证的 `POST` 接口。
- **中英双语界面**。

### 环境要求

- DeepSeek Harness Web，使用内置的本机 JSONL 会话持久化后端。
- 产出文件列表读取 DSH 记录的 `deliverables/presented` 事件（即 `present` 工具）。仅在会话期间被修改或创建、但未经 `present` 登记的文件不会作为产出文件列出。
- 已在 DSH `0.3.0-rc.2` 上测试；包声明 `engines.dsh: "^0.3.0-rc.2"`。
- 已加载会话的卸载依赖 DSH 0.3.x 的 Agent Loop 生命周期；DSH 大版本升级后可能需要更新本插件。

### 安装

#### 从 GitHub 安装

在 DSH Web 中打开 **插件 → 添加插件**，输入以下 HTTPS Git 地址：

```text
git+https://github.com/GHTockey/dsh-hard-delete-session.git
```

或通过 DSH CLI 安装：

```sh
dsh plugin --profile web add git+https://github.com/GHTockey/dsh-hard-delete-session.git
```

推荐使用显式的 `git+https` 形式，无需为 GitHub 配置 SSH 密钥；`github:` 简写可能因 pnpm 配置而改用 SSH。

安装完成后，在 **插件** 页面确认“会话彻底删除”已列出并启用。若当前 DSH 进程未自动热加载，请重启 DSH。

#### 从本地源码安装

```sh
git clone https://github.com/GHTockey/dsh-hard-delete-session.git
```

随后在 **插件 → 添加插件** 中选择克隆下来的目录即可。插件为纯 JavaScript，无需构建。

### 使用方式

1. 在侧边栏会话行上点击“…”菜单，或直接右键该行。
2. 选择“永久删除会话…”。
3. 核对会话名称与提示信息。若会话有产出文件，对话框会列出每个现有产出文件的名称、说明和完整路径；默认全部勾选，可取消勾选需要保留的文件，或使用“全选 / 全不选”。
4. 点击“永久删除”确认。

若会话正在运行或仍被 DSH 加载，对话框会额外提示将中断其任务。确认后，插件会停止并卸载该会话，删除已勾选的产出文件，移除日志与元数据，并立即从侧边栏移除该行。

### 删除范围

| 项目 | 处理方式 |
| --- | --- |
| 会话日志目录（`session*.jsonl[.zstd]` 及保留的历史代际） | 递归删除 |
| 工作区归属 | 从所有工作区解除关联 |
| 置顶与归档记录 | 清除 |
| 投影缓存（`session_projcache`） | 删除 |
| `deliverables/presented` 记录的产出文件 | 仅删除对话框中已勾选的文件；未勾选的保留 |
| 实时 Agent 与 Session 句柄 | 先停止、排空并卸载，再删除存储 |
| 已打开的 Web 界面行 | 通过 DSH 的 `api-session/removed` 事件移除 |

### 注意事项与限制

- **操作不可逆**，不提供回收站或撤销。
- **删除当前打开的会话会立即中断其正在执行的任务**，不会等待当前轮次结束。
- **仅支持本机 JSONL 会话存储**；其他持久化后端会被拒绝，不会误删数据。
- **仅列出明确交付的文件**：产出文件指本会话自身历史中、经由 DSH `present` 工具登记且当前仍存在的普通文件；其他在工作区中被修改或创建的文件不会列出，也不会被删除。
- **产出文件可能被共享**：同一路径无法保证只属于当前会话。对话框会显示完整路径和说明，请取消勾选其他会话或项目仍需要的文件。
- **缺失或非普通文件会被跳过**：只列出当前存在的普通文件；目录、符号链接及已不存在的路径不会出现在删除列表中。
- **部分删除失败会明确提示**：若已勾选的某个产出文件无法移除（例如被占用），会话仍会删除，对话框会列出未能删除的文件及原因。
- **不清理内容寻址的附件对象**：附件可能跨会话共享，因此仍保留在 DSH 的附件存储中。
- **不删除项目文件**：仅删除 DSH 会话数据，工作区目录及其中文件保持不变。
- **失败时不会破坏性继续**：若无法定位实时生命周期，或卸载后会话仍处于加载状态，插件会返回错误并停止删除日志。

### 开发

```text
.
├── index.js            # Host 端：认证的产出文件查询与删除接口、实时会话卸载、存储清理
├── client.js           # Web UI：会话菜单贡献、确认对话框、产出文件勾选列表、双语文案
├── cordis.patch.yml    # 插入 DSH Profile 的 Bundle 行
├── locale/
│   ├── en.json         # 插件管理元数据（英文）
│   └── zh.json         # 插件管理元数据（简体中文）
├── icon.svg
├── package.json
└── LICENSE
```

运行时文件为纯 ESM / 浏览器 JavaScript，可执行以下语法检查：

```sh
node --check index.js
node --check client.js
```

### 许可证

[MIT](LICENSE)
