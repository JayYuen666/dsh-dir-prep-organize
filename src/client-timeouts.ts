// src/client-timeouts.ts —— 卡片侧读取方法超时的取值与夹位（唯一来源，client 半内部用）。
//
// 为什么单独成文件：这两条规则全在 `setTimeout` 的**静默失效**上——延时超过 2^31-1 ms
// 时 V8 只往 stderr 打一条 TimeoutOverflowWarning，然后把延时夹成 1 ms，于是「把超时
// 调大」被反转成「立刻失败」，配置界面上看不出任何异常。规则本身只有两行，但它的
// 理由必须与代码同处（否则下一个人只会看到 `Math.min` 而不知道为什么），而
// client-entry.ts 已经在 max-lines 的线上，把这块挪出来既保住约束又不给主文件加负担。
//
// host 侧对同一件事的夹位见 host.ts 的 MAX_TIMER_MS（`clampInt` 已收编 shared：host 从
// `./tool`、client 从 `./client` 取同一实现）：
// 两边必须用同一种做法，而 client 半**不 import host.ts**（它打的是浏览器包，host.ts 跑在
// node 上），所以同源靠注释锁定。若要再统一，只剩 `MAX_TIMER_MS` 需要提进
// `@jayyuen66/dsh-plugin-shared`。

import { clampInt } from "@jayyuen66/dsh-plugin-shared/client";

/**
 * `setTimeout` 延时上界（Node/V8 的 2^31-1 ms）。
 *
 * 超了它 V8 只往 stderr 打一条 TimeoutOverflowWarning，然后把延时**静默夹成 1 ms**。
 */
export const MAX_TIMER_MS = 2_147_483_647;

/** 配置表单里读不到 `organizeTimeoutMs` 时的回落值（与 host 侧 ORGANIZE_TIMEOUT_MS 同值）。 */
export const ORGANIZE_TIMEOUT_FALLBACK_MS = 120_000;

/** 客户端比 host 多等的余量：host 先超时，客户端留一点时间把它的回执读回来。 */
export const ORGANIZE_TIMEOUT_SLACK_MS = 5000;

/** 配置投影值是否可当作毫秒数用（有限且 > 0；两处取表共用同一判据）。 */
function isUsableTimeoutMs(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/**
 * `organizeTimeoutMs` 的前端取表。
 *
 * 上界与 host 同为 `[1, MAX_TIMER_MS]`：host 自己夹了上界正是为了躲开上面那个静默的夹断，
 * 而这里是**唯一**发起润色读取方法调用的地方，它要是没夹，host 夹得再对也没用。
 *
 * @param value - 配置表单投影值
 * @returns `[1, MAX_TIMER_MS]` 区间内的整数；不合法时 undefined（回落默认）
 */
export function rawOrganizeTimeoutMsOf(value: Record<string, unknown>): number | undefined {
  const key = "organizeTimeoutMs";
  const raw = value[key];
  const usable = isUsableTimeoutMs(raw);
  // 下界也要夹：Math.trunc 会把 (0,1) 的配置值取整成 0，而 0 不是「没超时」而是「立刻超时」，
  // setTimeout 拿到 0 就当场排队，润色请求一发出就判定超时。
  return usable ? clampInt(raw, 1, MAX_TIMER_MS, 1) : undefined;
}

/**
 * 润色请求的客户端超时：host 的润色时限 + 余量，整条结果同样夹进 `[1, MAX_TIMER_MS]`。
 *
 * **加法之后还要再夹一次**，因为 `MAX_TIMER_MS + ORGANIZE_TIMEOUT_SLACK_MS` 自己就越界了
 * （实测 V8 把 2147488647 的延时夹成 1ms，点击润色立刻回「请求超时」）。
 *
 * @param raw - 配置表单投影里的润色时限（未夹）
 * @returns 可安全交给 setTimeout 的毫秒数
 */
export function organizeFetchTimeoutMs(raw: number | undefined): number {
  // 非有限数与 ≤0 一律回落，不折算成极小值：`NaN + 余量` 是 NaN，而 `Math.max(NaN, 1)`
  // 与 `Math.min(NaN, MAX_TIMER_MS)` 都还返回 NaN，`setTimeout(NaN)` 等价 0ms——正是本文件
  // 要消灭的那种静默失败。0 与负数若只夹下界会得到 1ms + 余量，把「配错了」伪装成
  // 「配了一个很小的合法值」；这里与 `rawOrganizeTimeoutMsOf` 回落到同一条默认值。
  const base = isUsableTimeoutMs(raw) ? raw : ORGANIZE_TIMEOUT_FALLBACK_MS;
  // 先给余量留出空间再相加：`MAX_TIMER_MS + 余量` 自己就越界，旧写法靠最后那道 Math.min
  // 把它夹回上界——结果客户端时限**等于** host 时限，余量没有了，回执还在路上就判超时。
  // 把 base 先压到 `MAX_TIMER_MS - 余量`，相加后恒 ≤ MAX_TIMER_MS；只有 base 本身已经贴着
  // 上界时才会与它相等（那种配置下没有多余空间可留，这是物理上限而不是取舍）。
  const capped = Math.min(base, MAX_TIMER_MS - ORGANIZE_TIMEOUT_SLACK_MS);
  // 下界防负数（base 由上方谓词保证 > 0，这里只是把不变量写全）
  return clampInt(
    capped + ORGANIZE_TIMEOUT_SLACK_MS,
    1,
    MAX_TIMER_MS,
    ORGANIZE_TIMEOUT_FALLBACK_MS,
  );
}
