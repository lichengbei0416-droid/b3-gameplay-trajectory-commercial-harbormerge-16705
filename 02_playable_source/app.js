import { HarborMergeEngine, RUN_SCENARIOS, GRID_COLS, GRID_ROWS, ITEM_LABELS } from "./engine.js";

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const runSelect = document.getElementById("run-select");
const info = document.getElementById("info");

const engine = new HarborMergeEngine(RUN_SCENARIOS[0]);
let selectedCell = -1;

const PALETTE = {
  C1: "#b45309", C2: "#d97706", C3: "#f59e0b", C4: "#fbbf24", C5: "#fde047",
  F1: "#0369a1", F2: "#0284c7", F3: "#0ea5e9", F4: "#38bdf8", F5: "#7dd3fc",
};

function render(meta = {}) {
  const st = engine.getSnapshot();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Header bar inside canvas (so video/frames carry self-contained telemetry!)
  ctx.fillStyle = "#102036";
  ctx.fillRect(0, 0, canvas.width, 64);
  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`Harbor Merge | ${st.run_id} (${engine.scenario.name})`, 16, 26);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "12px monospace";
  const tsTxt = meta.timestamp_ms !== undefined ? `t=${meta.timestamp_ms}ms` : `step=${st.step}`;
  ctx.fillText(
    `${tsTxt} | Score:${st.score} | Coins:${st.coins} | Stamina:${st.stamina} | Combo:x${Math.max(1, st.combo)} | Orders:${st.orders_completed}/${st.orders_target} | Hash:${st.state_hash}`,
    16, 48
  );

  // Active order pill
  ctx.fillStyle = "#064e3b";
  ctx.fillRect(16, 74, 608, 34);
  ctx.strokeStyle = "#10b981";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 74, 608, 34);
  ctx.fillStyle = "#a7f3d0";
  ctx.font = "bold 13px sans-serif";
  ctx.fillText(
    `当前港口订单 ${st.active_order.id}: 需要 [${st.active_order.req} ${ITEM_LABELS[st.active_order.req]}]  奖励 +${st.active_order.rewardScore}分 / +${st.active_order.rewardCoins}金币  |  结果: ${st.last_outcome_flag}`,
    26, 96
  );

  // 5x4 Merge Board
  const startX = 70;
  const startY = 122;
  const cellW = 96;
  const cellH = 62;
  const gap = 8;

  for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) {
    const col = i % GRID_COLS;
    const row = Math.floor(i / GRID_COLS);
    const x = startX + col * (cellW + gap);
    const y = startY + row * (cellH + gap);
    const item = st.board[i];
    const hl = st.highlight_cells.includes(i);

    ctx.fillStyle = item ? (PALETTE[item] || "#334155") : "#132238";
    ctx.fillRect(x, y, cellW, cellH);
    ctx.strokeStyle = i === selectedCell ? "#facc15" : hl ? "#22c55e" : "#2b4263";
    ctx.lineWidth = (i === selectedCell || hl) ? 3 : 1.5;
    ctx.strokeRect(x, y, cellW, cellH);

    ctx.fillStyle = item ? "#0f172a" : "#475569";
    ctx.font = item ? "bold 14px sans-serif" : "11px monospace";
    ctx.textAlign = "center";
    if (item) {
      ctx.fillText(`${item} ${ITEM_LABELS[item]}`, x + cellW / 2, y + 36);
    } else {
      ctx.fillText(`#${i}`, x + cellW / 2, y + 35);
    }
  }

  // Terminal banner overlay
  if (st.status === "victory" || st.status === "defeat") {
    ctx.fillStyle = st.status === "victory" ? "rgba(6,78,59,0.88)" : "rgba(127,29,29,0.88)";
    ctx.fillRect(150, 210, 340, 68);
    ctx.strokeStyle = st.status === "victory" ? "#34d399" : "#f87171";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(150, 210, 340, 68);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(st.status === "victory" ? `VICTORY · Score ${st.score}` : `DEFEAT · Stamina Depleted`, 320, 250);
  }

  document.getElementById("hud-run").textContent = st.run_id;
  document.getElementById("hud-score").textContent = String(st.score);
  document.getElementById("hud-coins").textContent = String(st.coins);
  document.getElementById("hud-stamina").textContent = String(st.stamina);
  document.getElementById("hud-orders").textContent = `${st.orders_completed}/${st.orders_target}`;
  document.getElementById("hud-status").textContent = st.status;
  info.textContent = `状态=${st.status} | 哈希=${st.state_hash} | 最近结果=${st.last_outcome_flag}`;
}

for (const sc of RUN_SCENARIOS) {
  const opt = document.createElement("option");
  opt.value = sc.run_id;
  opt.textContent = `${sc.run_id} · ${sc.name}`;
  runSelect.appendChild(opt);
}

runSelect.addEventListener("change", () => {
  selectedCell = -1;
  engine.reset(runSelect.value);
  render();
});

document.getElementById("btn-spawn").addEventListener("click", () => { engine.applyInput({ type: "spawn" }); render(); });
document.getElementById("btn-deliver").addEventListener("click", () => { engine.applyInput({ type: "deliver_order" }); render(); });
document.getElementById("btn-shop").addEventListener("click", () => { engine.applyInput({ type: "buy_stamina_pack" }); render(); });
document.getElementById("btn-boost").addEventListener("click", () => { engine.applyInput({ type: "activate_event_boost" }); render(); });

canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
  const my = (e.clientY - rect.top) * (canvas.height / rect.height);
  const col = Math.floor((mx - 70) / 104);
  const row = Math.floor((my - 122) / 70);
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return;
  const idx = row * GRID_COLS + col;
  if (selectedCell === -1) {
    if (engine.board[idx]) selectedCell = idx;
  } else if (selectedCell === idx) {
    selectedCell = -1;
  } else {
    engine.applyInput({ type: "merge", from: selectedCell, to: idx });
    selectedCell = -1;
  }
  render();
});

window.__HARBOR__ = {
  reset: (runId) => {
    selectedCell = -1;
    const snap = engine.reset(runId);
    runSelect.value = snap.run_id;
    render({ timestamp_ms: 0 });
    return snap;
  },
  step: (inputEvent, timestampMs) => {
    const res = engine.applyInput(inputEvent);
    render({ timestamp_ms: timestampMs });
    return res;
  },
  capturePngDataUrl: () => canvas.toDataURL("image/png"),
  getSnapshot: () => engine.getSnapshot(),
};

render({ timestamp_ms: 0 });
