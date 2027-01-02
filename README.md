# 小伴学 KidPal

面向小学高年级儿童（9–12 岁）的家庭伴学系统。第一阶段只服务一个家庭：家长在本地保存作业和配置，孩子在同一服务上完成学习，学习记录和积分留在本地。

## 本地启动

```bash
pnpm install
pnpm dev
```

常用命令：

```bash
pnpm typecheck
pnpm test
pnpm build
pnpm preview
```

开发地址默认是 `http://localhost:5173/`。孩子端 `/child`，家长端 `/parent`。

## 架构

- Vue 3 + Vite + TypeScript + Vue Router + Pinia
- 公开作业和规则：仓库 `data/` 目录中的 JSON，家长端保存时直接更新
- 孩子学习数据：浏览器 IndexedDB（Dexie，`KidPalLocalDB`）
- 本地打开家长端时写入本机文件；线上 `https://sephive.github.io/parent` 保存时直接更新仓库
- 线上保存使用家长自己浏览器里的 GitHub 令牌，不把令牌写进仓库。孩子端不需要令牌

当前仓库是 `sephive.github.io` 用户站点，因此默认部署在站点根路径：

- 孩子端：`/child`
- 家长端：`/parent`

如果以后把项目放到独立仓库 `sephive/kidpal`，构建时会自动使用 `base: '/kidpal/'`，对应：

- `https://sephive.github.io/kidpal/child`
- `https://sephive.github.io/kidpal/parent`

## 家长每日保存

1. 打开家长端。本地用 `http://localhost:5173/parent`，线上用 `https://sephive.github.io/parent`。
2. 线上第一次保存前，在「保存说明」里填入只保存在这台浏览器的 GitHub 令牌。
3. 编辑当天作业、学科、积分规则或奖励，再点保存。
4. 孩子端刷新后即可看到最新内容。

保存作业不需要下载 JSON，也不需要在电脑上手动 Git 提交或推送。

## 文档

更完整的数据格式、IndexedDB 结构、iPad 使用和备份说明见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。
