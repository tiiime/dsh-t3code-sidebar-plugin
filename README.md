# DSH T3 Code Sidebar

[English](README.md) · [简体中文](README.zh.md)

A sidebar plugin for DeepSeek Harness. Switch with one click between a **T3 Code-style sidebar** and the **original DSH sidebar**.

![DSH T3 Code Sidebar](docs/screenshots/hero.png)

## One-click switch

- Original sidebar footer: click **T3 mode**.
- T3 mode footer: click **T3 / DSH**.
- Shortcut: **⌘⇧T** on macOS, **Ctrl+Shift+T** on Windows/Linux.
- Your choice is remembered across DSH restarts.

## T3 Code mode

- Flat thread cards that show project, title, path, time, and status at a glance.
- Working / Snoozed / Settled shelves with collapse, counts, and drag reordering.
- Global search, workspace filter, pin, snooze, settle, rename, and archive.
- T3-style avatar, settings, and bottom action bar.
- True black in dark mode and zinc surfaces in light mode.

## Original mode

Keeps the native DSH sidebar, settings, account, plugins, and archive views. The footer account row provides the **T3 mode** entry.

## Install and usage

Repository: [tiiime/dsh-t3code-sidebar-plugin](https://github.com/tiiime/dsh-t3code-sidebar-plugin)

Clone it, then add the `plugin` directory in DSH:

    git clone https://github.com/tiiime/dsh-t3code-sidebar-plugin.git

1. Open **DSH → Plugins → Add plugin**.
2. Choose the **absolute path** to the cloned `plugin` directory, for example `.../dsh-t3code-sidebar-plugin/plugin`.
3. T3 mode is enabled by default. Use **T3 / DSH** in the footer to switch back.

> The plugin manager does not accept `~/...`; use an absolute path. npm and marketplace distribution may follow.

## Privacy

The plugin reads local DSH session and workspace metadata. With account access granted, it reads the account name and avatar only to render the footer. Mode, status, and ordering live in DSH's browser storage; search requests go through DSH Host. There is no telemetry and no third-party upload. Avatar images are loaded from the URL provided by DSH's account profile, with no referrer.

## Acknowledgements

- **[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)**: plugin runtime and native sidebar, settings, and account integration.
- **[T3 Code](https://github.com/pingdotgg/t3code)**: sidebar layout, interaction, and visual reference.
