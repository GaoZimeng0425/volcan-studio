# 火山文生图/文生视频 Tauri 应用设计

## 概述

基于 Tauri v2 构建的桌面应用，集成火山引擎 Ark API，支持文生图（doubao-seedream）和文生视频（doubao-seedance）。

## 技术栈

- **框架**: Tauri v2 (Rust 后端 + React 前端)
- **前端**: React 19, TypeScript, Vite 7, Tailwind CSS, shadcn/ui
- **状态管理**: Zustand (全局) + React Query (异步)
- **路由**: React Router
- **代码质量**: Biome (lint + format)
- **包管理**: bun

## 架构

```
┌─────────────────────────────────────────┐
│               Tauri Window              │
├──────────┬──────────────────────────────┤
│          │                              │
│  侧边栏   │         主工作区              │
│          │                              │
│ ┌──────┐ │  ┌──────────────────────┐    │
│ │文生图 │ │  │   Prompt 输入区       │    │
│ │文生视频│ │  │   (textarea + 参数)  │    │
│ │历史记录│ │  ├──────────────────────┤    │
│ │设置   │ │  │   结果展示区          │    │
│ └──────┘ │  │   (图片/视频播放)     │    │
│          │  ├──────────────────────┤    │
│          │  │   历史任务列表        │    │
│          │  └──────────────────────┘    │
└──────────┴──────────────────────────────┘
```

### 前端 (React + TypeScript)

- React Router 管理页面路由
- React Query 管理异步状态（提交任务、轮询结果）
- Zustand 管理全局状态（当前视图、设置）
- shadcn/ui + Tailwind CSS 构建 UI
- Biome 替代 ESLint/Prettier

### Rust 后端 (src-tauri)

- `reqwest` HTTP 客户端代理火山 API 请求
- `tauri-plugin-store` 持久化 API Key 和设置
- 本地 JSON 文件存储任务历史
- Tauri commands 暴露给前端

## API 集成

### 基础配置

- Base URL: `https://ark.cn-beijing.volces.com/api/v3`
- Auth: `Authorization: Bearer <api-key>`
- API Key 格式: UUID 格式

### 文生图 (doubao-seedream-5-0-260128) — 同步

```
POST /api/v3/images/generations
{
  "model": "doubao-seedream-5-0-260128",
  "prompt": "描述文字",
  "size": "1024x1024",  // 支持: 1024x1024, 1024x1536, 1536x1024
  "n": 1
}
→ 同步返回 { data: [{ url: "..." }] }
```

### 文生视频 (doubao-seedance-2-0-260128) — 异步

```
提交: POST /api/v3/contents/generations/tasks
      {
        "model": "doubao-seedance-2-0-260128",
        "content": [{"type": "text", "text": "描述文字"}]
      }
      → { "id": "task_id", "status": "submitted" }

轮询: GET /api/v3/contents/generations/tasks/{task_id}
      → { "id": "...", "status": "processing|succeeded|failed", ... }
      → succeeded 时包含视频 URL
```

## Tauri Commands

| Command | 描述 |
|---------|------|
| `generate_image(prompt, size, n)` | 同步生成图片，返回 URL 列表 |
| `submit_video_task(prompt)` | 提交视频生成任务，返回 task_id |
| `poll_video_task(task_id)` | 查询视频任务状态 |
| `save_api_key(key)` | 保存 API Key |
| `get_api_key()` | 获取 API Key |
| `get_tasks(page, limit)` | 获取历史任务列表 |
| `get_task(id)` | 获取单个任务详情 |

## 数据模型

### 任务记录

```typescript
interface Task {
  id: string;           // UUID
  type: "image" | "video";
  prompt: string;
  model: string;
  status: "pending" | "processing" | "succeeded" | "failed";
  result_urls: string[];
  error?: string;
  created_at: string;   // ISO datetime
  params?: {
    size?: string;      // 图片尺寸
    n?: number;         // 图片数量
  };
}
```

### 存储

- API Key → tauri-plugin-store
- 任务历史 → 本地 JSON 文件 (`~/.video-app/tasks.json`)

## 前端页面

| 路由 | 页面 | 描述 |
|------|------|------|
| `/` | 文生图 | 默认页面，输入 prompt 生成图片 |
| `/video` | 文生视频 | 输入 prompt 提交视频生成任务 |
| `/history` | 历史记录 | 所有生成任务的时间线列表 |
| `/settings` | 设置 | API Key 管理、模型确认 |

## 前端组件

### 文生图页面
- `PromptInput` — 文本输入 + 尺寸选择（1024x1024, 1024x1536, 1536x1024）
- `ImageResult` — 图片网格展示（大图查看、下载、复制）
- `GenerateButton` — 提交按钮 + loading 状态

### 文生视频页面
- `VideoPromptInput` — 文本输入区
- `VideoTaskCard` — 任务卡片：prompt、进度条、状态标签
- `VideoPlayer` — 视频播放器
- `TaskPoller` — React Query refetchInterval 轮询

### 设置页面
- API Key 输入（password）+ 连接测试按钮
- 模型信息展示

### 通用组件 (shadcn/ui)
- Sidebar, Card, Input, Textarea, Button, Dialog, Toast, Skeleton, Progress, ScrollArea

## 实现步骤

1. 初始化前端基础设施（Tailwind, shadcn/ui, Biome, React Router, React Query, Zustand）
2. 搭建应用骨架（侧边栏布局、路由、页面占位）
3. 实现 Rust 后端 API 模块（reqwest HTTP 客户端、API Key 存储）
4. 实现文生图功能（前后端联调）
5. 实现文生视频功能（异步任务 + 轮询）
6. 实现历史记录功能
7. 实现设置页面
8. 测试和优化
