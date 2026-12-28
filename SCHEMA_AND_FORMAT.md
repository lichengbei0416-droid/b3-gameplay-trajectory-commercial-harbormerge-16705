# B3 游玩轨迹·商业化上线项目·困难级交付包结构与格式说明

- **交付包标识**：`b3-gameplay-trajectory-commercial-harbormerge-16705`
- **评测对象**：原创商业化规格合成消除与港口订单经营游戏《Harbor Merge 港湾合成坊》（`v1.0.0`，零外部依赖离线 HTML5/Canvas，内置确定性 FNV-1a 状态哈希与 PRNG）
- **交付类别**：游戏类评测素材——商业化上线项目·游玩轨迹（困难级），严格一单交一件。

---

## 1. 目录结构总览

```text
b3-gameplay-trajectory-commercial-harbormerge-16705/
├── SCHEMA_AND_FORMAT.md                  # 本文件：结构规范、三要素对齐契约、验证命令与可供量
├── trajectory_schema.json                # JSON Schema (Draft 2020-12) 三要素事件规范
├── SHA256SUMS.txt                        # 全包逐文件 SHA-256 完整性校验清单
├── 01_trajectories/
│   ├── run_01/ ... run_08/               # 8 局完整商业化场景实录轨迹（总计 >400 组对齐事件）
│   │   ├── video.mp4                     # 30fps H.264 640x400 实录画面（由 Chromium 逐帧渲染经 ffmpeg 封装）
│   │   ├── frames/kf_00.png..kf_07.png   # 每局 8 张里程碑关键帧 PNG（共 64 张）
│   │   ├── inputs.jsonl                  # 毫秒级单调递增输入操作流
│   │   ├── outcomes.jsonl                # 对应步数与时间戳的状态哈希、得分增量、货币/体力与终局结果真值
│   │   └── aligned_timeline.jsonl        # 画面(frame_path/video.mp4/frame_index)·操作(input_event)·结果(state_hash/reward_delta/outcome_flag)三要素统一对齐表
├── 02_playable_source/
│   ├── index.html / styles.css / app.js / engine.js / favicon.svg / README.md
├── 03_verification/
│   ├── verify_trajectory_pack.mjs        # 零依赖 Node.js Schema/三要素重放对齐/合规校验脚本
│   ├── recording_browser_meta.json       # Chromium 录制元数据与 ffprobe 实测流摘要
│   └── verification_report.json          # 全量校验报告
└── 04_provenance_license/
    └── LICENSE_AND_PROVENANCE.md         # 原创溯源表、零外链/零隐私审计与 AI 训练改写授权
```

---

## 2. 8 局商业化对局场景覆盖
- `run_01`：新手引导通关（`onboarding_clear` → `victory`）
- `run_02`：极限连击高分（`combo_high_score` → `victory`）
- `run_03`：体力耗尽失败（`stamina_depleted_fail` → `defeat` / `stamina_depleted_defeat`）
- `run_04`：商业商店补给兑换（`shop_refill_clear`，触发 `-60G +12⚡` 商店体力包 → `victory`）
- `run_05`：限时港湾活动冲刺（`timed_event_rush`，触发 `x2` 活动倍率 → `victory`）
- `run_06`：边界误操作与自动恢复（`invalid_merge_recovery`，含非法合成拦截 → `victory`）
- `run_07`：低体力残局翻盘（`low_stamina_clutch`，残血买体力包翻盘 → `victory`）
- `run_08`：最优路径三星速通（`optimal_speedrun` → `victory`）

---

## 3. 一键可复现验证命令（零 `npm install`、零外部依赖）

```bash
node 03_verification/verify_trajectory_pack.mjs --schema
node 03_verification/verify_trajectory_pack.mjs --align
node 03_verification/verify_trajectory_pack.mjs --compliance
node 03_verification/verify_trajectory_pack.mjs --all
```

---

## 4. 同类可持续可供量说明（AC-3）
- **本单交付量**：1 套完整困难级商业化项目游玩轨迹包（8 局独立对局、>400 组画面·操作·结果毫秒对齐事件、8 段 30fps H.264 MP4 + 64 张关键帧 + 可零误差确定性重放源码）。
- **可持续月度可供量**：基于同一 Chromium + ffmpeg 自动化录制与重放校验管线，可稳定持续供应 **20 套/月** 商业化与休闲游戏游玩轨迹包（覆盖合成消除、塔防策略、卡牌构筑、模拟经营、益智滑块 5 大品类，规则、种子与操作路径均不重复）。
