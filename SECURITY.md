# Security Policy / 安全策略

## Supported versions / 受支持的版本

Only the latest published version on npm receives security fixes; the host support window (`engines.dsh`) rolls with it. / 只有 npm 上的最新发布版会收到安全修复；`engines.dsh` 声明的宿主支持窗口随它滚动。

## Reporting a vulnerability / 报告漏洞

Please report security issues privately through GitHub's private vulnerability reporting for this repository (<https://github.com/JayYuen666/dsh-dir-prep-organize/security/advisories/new>) — do **not** open a public issue with exploit details. / 安全问题请通过本仓库的 GitHub 私密漏洞上报提交（勿带利用细节开公开 issue）。

Include: the dsh host version, the workspace directory involved, and a minimal reproduction. / 请附上：dsh 宿主版本、涉及的工作区目录，以及最小复现。

## Scope / 范围

- File-system effects: anything the plugin writes, moves or deletes in the workspace, and any path escape beyond the directory the model or user named.
- The vendored `agents/` role library: data integrity of the upstream MIT content shipped in the package (byte-for-byte comparisons are gated by the umbrella's `vendored:check`).
- Prompt content that reaches the model from directory listings or templates (injection through file or directory names).

## What is out of scope / 不在范围内

- The upstream project's own behavior ([agency-agents-zh](https://github.com): vendored, MIT) outside what this package ships — report upstream issues upstream.
- Host-side file sandboxing: the official sandbox's file-effect vocabulary governs what the host permits; this plugin's own policy runs inside that vocabulary.

## Hardening notes / 加固说明

Directory-preparation writes land under the workspace the session is rooted in; a reproduction that escapes that root with default settings is a high-priority report. / 目录整理的写入落在会话所在工作区内；默认设置下能逃出该根的复现属高优先级报告。
