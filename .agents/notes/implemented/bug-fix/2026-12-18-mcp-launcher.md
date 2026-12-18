# Agent Note: DSH 直接启动 Codex 搜索的 Rust 程序

Status: implemented

## Problem

拼接 profiles/web/node_modules 依赖特定的配置目录和依赖提升方式。JS 启动脚本用 spawnSync 等待 Rust 程序退出，桌面版会多驻留一个 Electron 进程。

## Decision

DSH 0.3.0-rc.4 提供 MCP 客户端，使用可选 peer 声明其版本，避免在配置目录安装第二套宿主库。Cordis 从 baseUrl 加载插件，resolveCommand 从 codex-web-search-mcp 2.3.1 解析平台包，向 stdio 客户端返回绝对路径。Linux 和 macOS 包中的程序权限为 0644，缺少所有者执行位时才添加该位。

## Alternatives considered

保留 JS 启动脚本可以复用平台选择逻辑，但会在整个会话中保留额外进程。

直接调用 PATH 中的命令可简化配置，但桌面宿主不一定能找到配置目录内的命令，且该命令仍指向 JS 启动脚本。

## Consequences

每个 MCP 实例只启动一个 Rust 进程。依赖升级需要核对二进制路径、平台名称和执行权限。Unix 首次启动需要可修改该文件权限。版本标签触发一次 npm 发布，GitHub Release 只发布版本说明，避免同版本重复上传。

## Verification

npm test 通过标准输入输出完成初始化并检查三个工具。Windows 隔离 web 配置安装打包产物后，从 DSH 工具注册表执行普通搜索、深度研究和网页抓取，并核对 Rust 进程的父进程为 DSH 宿主。
