# 小伴学 KidPal

面向小学高年级儿童（9–12 岁）的家庭伴学系统。第一阶段只服务一个家庭：家长把作业发布到 GitHub，孩子在 iPad 上完成学习，学习记录和积分留在 iPad 本地。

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
- 公开作业和规则：仓库 `data/` 目录中的 JSON
- 孩子学习数据：iPad IndexedDB（Dexie，`KidPalLocalDB`）
- 部署：GitHub Pages + GitHub Actions
- 无登录、无后端、无 GitHub Token

当前仓库是 `sephive.github.io` 用户站点，因此默认部署在站点根路径：

- 孩子端：`/child`
- 家长端：`/parent`

如果以后把项目放到独立仓库 `sephive/kidpal`，构建时会自动使用 `base: '/kidpal/'`，对应：

- `https://sephive.github.io/kidpal/child`
- `https://sephive.github.io/kidpal/parent`

## 家长每日发布

1. 打开家长端，编辑当天作业。
2. 下载 `YYYY-MM-DD.json`。
3. 把文件放到 `data/assignments/`。
4. 如修改了规则或奖励，同时更新 `data/config/`。
5. 执行：

```bash
git pull
git add data/
git commit -m "发布每日作业"
git push
```

## 文档

更完整的数据格式、IndexedDB 结构、iPad 使用和备份说明见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。
