# DSH T3 Code Sidebar

[English](README.md) · **简体中文**

给 DeepSeek Harness 的侧边栏插件：在 **T3 Code 风格侧栏** 和 **DSH 原版侧边栏** 之间一键切换。

![DSH T3 Code Sidebar](docs/screenshots/hero.png)

## 一键切换

- 原版侧边栏底部：点击 **T3 模式**。
- T3 模式底部：点击 **T3 / DSH**。
- 快捷键：Mac 上 **⌘⇧T**，Windows/Linux 上 **Ctrl+Shift+T**。
- 选择会自动记忆，重启 DSH 后仍保持。

## T3 Code 模式

- 扁平的线程卡片，项目、标题、路径、时间和状态一眼可见。
- 工作中 / 已暂缓 / 已收尾分组，可折叠、计数、拖拽排序。
- 全局搜索、工作区筛选、固定、暂缓、收尾、重命名、归档。
- Git 分支与 linked worktree 标记；非 Git 目录使用路径图标。
- T3 风格的头像、设置和底部操作栏。
- 深色下使用 true black，浅色下使用 zinc 层级。

## 原版模式

保留 DSH 原生侧边栏、设置、账号、插件和归档视图；底部账户行提供 **T3 模式** 入口。

## 安装与使用

已发布到 npm：[dsh-t3code-sidebar-plugin](https://www.npmjs.com/package/dsh-t3code-sidebar-plugin)。

### 从 npm 安装

1. 打开 **DSH → 插件 → 添加插件**。
2. 输入包名：`dsh-t3code-sidebar-plugin`。
3. 安装后默认进入 T3 模式，用底部的 **T3 / DSH** 切回原版。

### 从源码安装

    git clone https://github.com/tiiime/dsh-t3code-sidebar-plugin.git

在 **DSH → 插件 → 添加插件** 中选择克隆下来的 `plugin` 目录，必须使用绝对路径，例如 `.../dsh-t3code-sidebar-plugin/plugin`。

> 插件页不接受 `~/...`，请使用绝对路径。

## 隐私

只读取本地 DSH 会话与工作区元数据；账户授权后读取名称和头像，仅用于侧栏展示。模式、状态和排序保存在 DSH 的浏览器 localStorage；搜索请求交给 DSH Host。没有遥测，也不会向第三方上传数据。头像按 DSH 账户资料返回的 URL 加载，并禁用 Referer。

## 致谢

- **[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)**：插件运行环境，以及原生 sidebar、设置和账户能力。
- **[T3 Code](https://github.com/pingdotgg/t3code)**：侧边栏布局、交互和视觉参考。
