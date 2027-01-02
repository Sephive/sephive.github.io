# 小伴学 KidPal 开发与使用说明

## 数据文件

公开仓库只保存不敏感的作业和配置。

### 每日作业 `data/assignments/YYYY-MM-DD.json`

- `schema_version`: 固定为 `1`
- `date`: `YYYY-MM-DD`
- `updated_at`: ISO 时间
- `items[]`:
  - `id`: 稳定任务 ID，同一天修改作业时不要改已有 ID
  - `title` / `subject` / `description`
  - `estimated_minutes`
  - `points`: 可选；缺省时按积分规则计算
  - `priority`: `normal` 或 `high`
  - `sort_order`
  - `enabled`: 兼容旧文件保留；家长端添加的作业一律显示给孩子，保存时写为 `true`

家长端保存后会直接更新对应的 JSON，不需要再下载文件或手动 Git 推送。

- 今日作业：`data/assignments/YYYY-MM-DD.json`
- 学科：`data/subjects.json`
- 积分规则：`data/config/points-rules.json`
- 奖励：`data/config/rewards.json`

本地服务里保存时，会写入开发目录和预览目录。线上 `https://sephive.github.io/parent` 保存时，会用这台浏览器里的 GitHub 令牌直接更新仓库 `master` 分支。孩子端在线上会先读取仓库里的最新 JSON，刷新后即可看到。令牌只存在家长这台浏览器，不进入仓库，也不给孩子端使用。

### 学科 `data/subjects.json`

包含学科 `id`、`name`、`icon`、`sort_order`、`enabled`。

### 积分规则 `data/config/points-rules.json`

- `normal_task_points`
- `priority_task_points`
- `daily_all_complete_points`
- `focus_reward_points`
- `focus_minutes`

### 奖励 `data/config/rewards.json`

包含奖励 `id`、`name`、`description`、`category`、`points`、`enabled`、`sort_order`。

`reward-extra-game` 是孩子端的「5 分钟休闲游戏」，默认 10 积分。兑换后可选择 `破核`、`小侦探记忆卡` 或 `Plop 解压小玩具`。前两个的游戏文件在 `apps/web/public/games/`；Plop 通过 iframe 嵌入 `https://plop.toys/`，需要联网，并限制其跳出计时页面。游戏列表在 `apps/web/src/child/data/casualGames.ts`。

孩子端兑换页固定提供「其他兑换」，可临时填写兑换内容和积分，记录的 `reward_id` 为 `reward-custom`。

## IndexedDB

数据库名：`KidPalLocalDB`，版本 `4`。

| 表 | 用途 |
|---|---|
| `taskProgress` | 每项作业的本地完成状态，唯一键 `assignment_date + task_id` |
| `learningSessions` | 学习会话，使用时间戳计算有效时长 |
| `pointsLedger` | 积分流水，余额由流水计算 |
| `rewardsRedemptions` | 奖励兑换记录 |
| `settings` | 昵称、首次使用日期、计时偏好、备份时间 |
| `assignmentCache` | 最近一次成功读取的公开作业，供离线查看 |
| `examScores` | 孩子端记录的考试成绩，仅保存在本机 |
| `customTasks` | 孩子端临时添加的作业，仅保存在本机，随学习档案备份 |
| `playSessions` | 休闲游戏通行证。兑换后可玩 5 分钟，到时结束，需再次兑换 |

积分来源标识：

- 任务完成：`task-completion:{date}:{task_id}`
- 当日全勤：`daily-completion:{date}`
- 专注奖励：`focus-reward:{session_id}`
- 惩罚扣分：`penalty:{preset_id}:{id}`
- 撤销扣分：`penalty-revoke:{ledger_id}`

孩子端「奖惩」页包含奖励兑换和惩罚扣分。预设扣分类别在 `apps/web/src/shared/data/penalties.ts`，也可以填写其他原因。扣分以负数 `adjustment` 流水记录，允许余额为负，余额不足时仍不能兑换奖励；撤销会追加一条反向流水。扣分记录随学习档案一起备份。

孩子端「今日作业」可添加临时作业（ID 以 `custom-task-` 开头），排在家长发布的作业之后，积分限 0、5、10。未完成的临时作业可在详情页修改或删除。当日全勤奖励只统计家长发布的作业。

新作业只会按 `task_id` 补齐缺失进度，不会清空旧记录或积分流水。

连续学习天数：从今天往前数，当天至少完成 1 项任务才计入；如果今天还没完成，则从昨天开始。

孩子端首页昵称下方会显示每日一句，内容为作文金句或好的学习习惯。按日期从本地语料轮换，同一天会缓存在本机；旧的古诗词缓存会被忽略。

孩子端首页会给出「下一步」作业，可一键开始或继续计时，并显示今日未完成作业的剩余预计用时。家长端首页可读取同一台设备上的本地学习小结：完成项、用时和今日积分。换设备或清空浏览器后，小结不会自动出现。

## GitHub Pages

工作流：`.github/workflows/deploy.yml`

- 监听 `main` / `master` 的 push，以及 `workflow_dispatch`
- Node.js 22 + pnpm
- 类型检查、测试、构建
- 生成 `404.html` 和 `.nojekyll`
- 使用官方 Pages artifact 部署

构建后的 `404.html` 与 `index.html` 相同，因此直接打开或刷新 `/child`、`/parent` 不会白屏。

## iPad 首次使用

1. 用 Safari 打开孩子端地址。
2. 点分享，选择“添加到主屏幕”。
3. 从主屏幕打开小伴学，确认今日作业能显示。
4. 在“我的”里设置昵称，并导出一次学习档案。

首次访问需要网络。之后离线时可查看已缓存的应用和最近一次作业，但系统仍可能清理浏览器存储，所以要定期备份。

## 备份与恢复

1. 孩子端打开“我的”。
2. 点“导出学习档案”，得到 `kidpal-backup-YYYY-MM-DD.json`。
3. 恢复时选择该文件，先预览，再选择“合并导入”或“完整恢复”。
4. 合并导入会跳过相同 ID 和相同积分来源，避免重复加分。
5. 完整恢复需要两次确认。
