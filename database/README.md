# 易测数据库

想按卦名、爻位或六次投掷结果查资料，可以下载 [yice.sqlite3](yice.sqlite3)。在 GitHub 文件页点「Download raw file」，用 SQLite 打开即可。这个文件只含公开的项目内容，和服务端保存账号、卦档、订单的 PostgreSQL 分开。

## 从一个例子开始

直书起卦时，从初爻到上爻依次录入 6、9、8、7、8、9。下面的查询会得到未济之震，动爻是初爻、二爻和上爻。

```sql
SELECT code, original_name, changed_name, moving_lines
FROM cast_lookup WHERE code = '698789';

SELECT h.name, h.guaci, h.tuanci, h.xiangci, l.position, l.label, l.yaoci, l.xiang
FROM hexagrams AS h JOIN lines AS l ON l.hex_id = h.id
WHERE h.id = 64 ORDER BY l.position;

SELECT c.label, t.text_a, t.text_b, s.body
FROM transitions AS t
JOIN transition_signals AS s USING (original_id, changed_id)
JOIN categories AS c ON c.id = s.category
WHERE t.original_id = 1 AND t.changed_id = 2;
```

卦序沿用文王六十四卦。第 29 卦在原文库记作「习坎」，在起卦界面简写为「坎」。跨表查询宜用编号。每组爻都从下往上读，0 是阴，1 是阳。六爻数值 6、7、8、9 依次表示老阴、少阳、少阴、老阳。6 与 9 为动爻。

## SQLite 内容表

[建表语句](schema.sql) 逐列列出类型、主键、外键和约束。表中数字是当前快照的行数。

| 表 | 行数 | 内容与关联方式 |
| --- | ---: | --- |
| `trigrams` | 8 | 先天编号、接口编号、名称、自然象、五行和三爻阴阳位。两个编号体系分别保留。 |
| `hexagrams` | 64 | 卦序、卦符、上下卦、卦辞、彖辞、大象、卦意、能量与吉凶分类。上下卦用 `trigrams.id`。 |
| `lines` | 384 | 每卦六爻的阴阳、爻位、爻辞和小象。按 `hex_id, position` 唯一定位。 |
| `special_lines` | 2 | 乾用九、坤用六单列，不占常规六爻位置。 |
| `categories`、`questions` | 5、25 | 事业、家庭、情感、健康、际遇五类，每类五个预设问题。 |
| `signals`、`openers` | 320、320 | 分主题解读与分语气开场白。按卦序关联。 |
| `transitions` | 148 | 特定本卦与变卦的关系、两版文案、判断和解读提示。方向不可颠倒。 |
| `transition_signals` | 740 | 每组变卦对应五种问事主题，按本卦、变卦和主题查找。 |
| `casts` | 4,096 | 穷举 4 的 6 次方种可能输入。64 种静卦，4,032 种有动爻。静卦的变卦编号为空。 |
| `question_profiles` | 70 | 本地 25 条、云端 25 条、旧版 20 条。保留各自的关键词、解读要点、引导语和追问建议。 |
| `readings` | 22 | 项目编写的 12 条前端样例、10 条服务端样例。 |
| `reference` | 74 | 爻位权重、特殊组合、意图识别、两种追问风格的示例与规则。 |

视图 `cast_lookup` 把数值、卦名、动爻和可用的变卦文案放在一起。4,096 种组合全部可查，其中 148 组有专门撰写的变卦解读。其余组合保留计算结果，对应文案留空。原始 [彖辞文件](../iching-oracle/scripts/source-tuan.json) 没有第 32 卦「恒」的条目，导出时其 `tuanci` 记为 SQL 的 `NULL`。该卦的卦辞、象辞、六条爻辞和小象都在。

## 来源与复现

- [项目卦辞库](../backend/src/data/guaci-db.json) 和 [前端卦辞库](../iching-oracle/src/lib/guaci-db.generated.ts) 来自 [生成脚本](../iching-oracle/scripts/build-guaci-db.mjs)。脚本标注原始资料来自 [open-iching](https://github.com/john-walks-slow/open-iching)，另有 [项目校订内容](../iching-oracle/scripts/guaci-overrides.json)。
- [服务端内容库](../backend/src/data/) 包含卦意、变卦、爻位、语气和追问规则。[前端内容模块](../iching-oracle/src/lib/) 保留本地解读、场景、样例等实现。早期语料设计记录见 [AI 语料目录](../iching-oracle/docs/ai-corpus/)。
- [导出脚本](../iching-oracle/scripts/export-database.mjs) 只导入列出的内容模块和原始文献。它先比对前后台数据，再逐一校验 4,096 种组合、外键与数据库完整性，全部通过后写入新快照。

从仓库根目录运行。此导出流程已用 Node.js 24 验证。

```bash
cd iching-oracle
npm ci
npm run build:database
```

## PostgreSQL 业务结构

[数据库脚本目录](../backend/sql/) 保留初始化和七份迁移脚本。新库以 [迁移程序](../backend/src/db/migrate.js) 的执行顺序为准，`migrate-guest.sql` 用于旧库补字段，新库的 `init.sql` 已含该字段。开发环境配置独立的 PostgreSQL 空库并填写后端环境变量后，在 `backend` 目录运行 `npm run migrate`。

| 表 | 内容与主要约束 |
| --- | --- |
| `users` | 邮箱唯一，保存账号、游客状态、偏好、会员、额度、邀请和次数统计。 |
| `divinations` | 按用户保存问题和卦象，解读正文、六爻、起卦标识与追问在 `ai_response` 中。增删记录时触发用户次数更新。 |
| `redemption_codes`、`redemption_uses` | 保存兑换条件及兑换关系，同一用户对同一码只能兑换一次。 |
| `payment_orders` | 订单号唯一，金额单位为分，关联支付渠道、交易状态和支付时间。 |
| `referrals` | 记录邀请双方，受邀用户具有唯一约束。 |
| `schema_migrations` | 记录已执行的脚本名和应用时间。 |

这里提供业务表结构和迁移程序，未导出生产用户记录、私人问事、支付记录或访问凭据。历史代码中的预设兑换码清单是公开的，后端启动时会尝试写入。重新部署前应停用或更换这些预设值，另行设置数据库密码和服务密钥。
