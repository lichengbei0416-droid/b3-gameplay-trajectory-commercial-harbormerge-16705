// Harbor Merge 港湾合成坊 - Deterministic Commercial Merge & Order Engine (Pure ES2022, Zero External Dependencies)
// Produces 100% bit-identical state_hash, score, coins, stamina, and outcomes across Browser & Node.js replay.

export const ENGINE_VERSION = "v1.0.0";
export const GRID_COLS = 5;
export const GRID_ROWS = 4;
export const GRID_SIZE = GRID_COLS * GRID_ROWS;

export const ITEM_LABELS = {
  C1: "木箱", C2: "货柜", C3: "集装箱", C4: "货轮", C5: "旗舰",
  F1: "海鱼", F2: "虾筐", F3: "冷链", F4: "渔船", F5: "皇冠",
};

export const RUN_SCENARIOS = [
  { run_id: "run_01", name: "新手引导通关", scenario_type: "onboarding_clear", seed: 1670501, init_stamina: 80, init_coins: 50, orders_target: 11, event_mode: false },
  { run_id: "run_02", name: "极限连击高分", scenario_type: "combo_high_score", seed: 1670502, init_stamina: 85, init_coins: 60, orders_target: 11, event_mode: false },
  { run_id: "run_03", name: "体力耗尽失败", scenario_type: "stamina_depleted_fail", seed: 1670503, init_stamina: 14, init_coins: 0, orders_target: 12, event_mode: false },
  { run_id: "run_04", name: "商业商店补给兑换", scenario_type: "shop_refill_clear", seed: 1670504, init_stamina: 16, init_coins: 180, orders_target: 11, event_mode: false },
  { run_id: "run_05", name: "限时港湾活动冲刺", scenario_type: "timed_event_rush", seed: 1670505, init_stamina: 82, init_coins: 60, orders_target: 11, event_mode: true },
  { run_id: "run_06", name: "边界误操作与恢复", scenario_type: "invalid_merge_recovery", seed: 1670506, init_stamina: 80, init_coins: 50, orders_target: 11, event_mode: false },
  { run_id: "run_07", name: "低体力残局翻盘", scenario_type: "low_stamina_clutch", seed: 1670507, init_stamina: 14, init_coins: 180, orders_target: 11, event_mode: false },
  { run_id: "run_08", name: "最优路径三星速通", scenario_type: "optimal_speedrun", seed: 1670508, init_stamina: 84, init_coins: 80, orders_target: 12, event_mode: true },
];

const ORDER_POOL = [
  { id: "ORD-1", req: "C2", rewardScore: 300, rewardCoins: 45 },
  { id: "ORD-2", req: "F2", rewardScore: 300, rewardCoins: 45 },
  { id: "ORD-3", req: "C3", rewardScore: 650, rewardCoins: 80 },
  { id: "ORD-4", req: "F3", rewardScore: 650, rewardCoins: 80 },
  { id: "ORD-5", req: "C2", rewardScore: 350, rewardCoins: 50 },
  { id: "ORD-6", req: "F2", rewardScore: 350, rewardCoins: 50 },
];

function fnv1aHex(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class HarborMergeEngine {
  constructor(scenario = RUN_SCENARIOS[0]) {
    this.reset(scenario);
  }

  reset(scenario) {
    this.scenario = typeof scenario === "string"
      ? RUN_SCENARIOS.find((s) => s.run_id === scenario) || RUN_SCENARIOS[0]
      : scenario;
    this.rng = mulberry32(this.scenario.seed);
    this.board = Array(GRID_SIZE).fill(null);
    this.score = 0;
    this.coins = this.scenario.init_coins;
    this.stamina = this.scenario.init_stamina;
    this.combo = 0;
    this.eventBoostLeft = 0;
    this.ordersCompleted = 0;
    this.ordersTarget = this.scenario.orders_target;
    this.activeOrderIdx = 0;
    this.activeOrder = { ...ORDER_POOL[0] };
    this.status = "playing";
    this.stepCount = 0;
    this.lastOutcomeFlag = "init";
    this.lastHighlightCells = [];
    // Seed 4 deterministic starting items so board is immediately playable
    this.board[0] = "C1";
    this.board[1] = "C1";
    this.board[5] = "F1";
    this.board[6] = "F1";
    return this.getSnapshot();
  }

  _hasAnyMerge() {
    const seen = new Set();
    for (const item of this.board) {
      if (!item) continue;
      const tier = Number(item.slice(1));
      if (tier >= 5) continue;
      if (seen.has(item)) return true;
      seen.add(item);
    }
    return false;
  }

  _checkTerminal(defaultFlag) {
    if (this.ordersCompleted >= this.ordersTarget) {
      this.status = "victory";
      return "victory";
    }
    const canDeliver = this.board.includes(this.activeOrder.req);
    const canBuyStamina = this.coins >= 60;
    if (this.stamina <= 0 && !this._hasAnyMerge() && !canDeliver && !canBuyStamina) {
      this.status = "defeat";
      return "stamina_depleted_defeat";
    }
    if (this.stamina <= 0 && defaultFlag === "no_stamina" && !canBuyStamina) {
      this.status = "defeat";
      return "stamina_depleted_defeat";
    }
    return defaultFlag;
  }

  applyInput(inputEvent) {
    const scoreBefore = this.score;
    this.stepCount += 1;
    this.lastHighlightCells = [];
    let flag = "noop";

    if (this.status !== "playing") {
      this.lastOutcomeFlag = this.status;
      return this._makeResult(scoreBefore, this.status);
    }

    const ev = inputEvent || {};
    switch (ev.type) {
      case "spawn": {
        if (this.stamina <= 0) {
          flag = "no_stamina";
          break;
        }
        const emptyIdx = this.board.findIndex((c) => c === null);
        if (emptyIdx === -1) {
          flag = "board_full";
          break;
        }
        this.stamina -= 1;
        this.combo = 0;
        const line = ev.preferLine === "C" || ev.preferLine === "F"
          ? ev.preferLine
          : (this.rng() < 0.5 ? "C" : "F");
        this.board[emptyIdx] = `${line}1`;
        this.lastHighlightCells = [emptyIdx];
        flag = `spawned_${line}1`;
        break;
      }

      case "merge": {
        const a = ev.from;
        const b = ev.to;
        if (
          !Number.isInteger(a) || !Number.isInteger(b) ||
          a < 0 || a >= GRID_SIZE || b < 0 || b >= GRID_SIZE || a === b
        ) {
          this.combo = 0;
          flag = "invalid_cell_index";
          break;
        }
        const itemA = this.board[a];
        const itemB = this.board[b];
        if (!itemA || !itemB || itemA !== itemB) {
          this.combo = 0;
          flag = "invalid_merge_blocked";
          break;
        }
        const line = itemA[0];
        const tier = Number(itemA.slice(1));
        if (tier >= 5) {
          flag = "max_tier_reached";
          break;
        }
        const nextItem = `${line}${tier + 1}`;
        this.board[a] = null;
        this.board[b] = nextItem;
        this.combo += 1;
        const boost = this.eventBoostLeft > 0 ? 2 : 1;
        if (this.eventBoostLeft > 0) this.eventBoostLeft -= 1;
        const gainScore = tier * 50 * this.combo * boost;
        const gainCoins = tier * 15;
        this.score += gainScore;
        this.coins += gainCoins;
        this.lastHighlightCells = [b];
        flag = `merged_${nextItem}`;
        break;
      }

      case "deliver_order": {
        const idx = this.board.findIndex((c) => c === this.activeOrder.req);
        if (idx === -1) {
          flag = "order_item_missing";
          break;
        }
        this.board[idx] = null;
        const boost = this.eventBoostLeft > 0 ? 2 : 1;
        if (this.eventBoostLeft > 0) this.eventBoostLeft -= 1;
        this.score += this.activeOrder.rewardScore * boost;
        this.coins += this.activeOrder.rewardCoins;
        this.ordersCompleted += 1;
        this.activeOrderIdx = (this.activeOrderIdx + 1) % ORDER_POOL.length;
        this.activeOrder = { ...ORDER_POOL[this.activeOrderIdx] };
        this.lastHighlightCells = [idx];
        flag = "order_delivered";
        break;
      }

      case "buy_stamina_pack": {
        if (this.coins < 60) {
          flag = "insufficient_coins";
          break;
        }
        this.coins -= 60;
        this.stamina += 12;
        flag = "stamina_pack_bought";
        break;
      }

      case "activate_event_boost": {
        if (!this.scenario.event_mode) {
          flag = "event_not_active";
          break;
        }
        this.eventBoostLeft = 15;
        flag = "event_boost_activated";
        break;
      }

      default:
        flag = "unknown_input";
        break;
    }

    flag = this._checkTerminal(flag);
    this.lastOutcomeFlag = flag;
    return this._makeResult(scoreBefore, flag);
  }

  _makeResult(scoreBefore, flag) {
    const snap = this.getSnapshot();
    return {
      score_before: scoreBefore,
      score_after: snap.score,
      reward_delta: snap.score - scoreBefore,
      outcome_flag: flag,
      state_hash: snap.state_hash,
      stamina: snap.stamina,
      coins: snap.coins,
      combo: snap.combo,
      orders_completed: snap.orders_completed,
      status: snap.status,
      snapshot: snap,
    };
  }

  getSnapshot() {
    const sig = JSON.stringify({
      b: this.board,
      s: this.score,
      c: this.coins,
      st: this.stamina,
      cb: this.combo,
      eb: this.eventBoostLeft,
      oc: this.ordersCompleted,
      ao: this.activeOrder.id,
      sts: this.status,
    });
    return {
      run_id: this.scenario.run_id,
      seed: this.scenario.seed,
      step: this.stepCount,
      score: this.score,
      coins: this.coins,
      stamina: this.stamina,
      combo: this.combo,
      event_boost_left: this.eventBoostLeft,
      orders_completed: this.ordersCompleted,
      orders_target: this.ordersTarget,
      active_order: { ...this.activeOrder },
      status: this.status,
      last_outcome_flag: this.lastOutcomeFlag,
      highlight_cells: [...this.lastHighlightCells],
      board: [...this.board],
      state_hash: fnv1aHex(sig),
    };
  }
}
