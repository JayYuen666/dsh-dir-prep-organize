// test/platform/posix/filesystem-permissions.test.ts —— 目录枚举的 POSIX 权限降级。
//
// 从 test/integration/filesystem.test.ts 拆出的两条用例（同一套真 FileSystem 台架）：
// chmod 000 让子目录列不出来只在 POSIX 且非 root 时成立，平台条件由 vitest.config.ts
// 的 test.exclude 表达，用例正文里没有条件跳过。
import { afterEach, beforeEach, describe, it } from "vitest";
import { strict as assert } from "node:assert";
import { chmod, mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { Context } from "@deepseek-ai/cordis";

import { collectAgentTemplates } from "../../../host.ts";
import { HOST_MESSAGES } from "../../../src/host-messages.ts";
import { DiskFileSystem } from "../../integration/real-fs.ts";

const MESSAGES = HOST_MESSAGES.zh;

/** 带正文的角色文件（与台架里其余角色夹具同形）。 */
function roleFile(name: string, body: string): string {
  return `---\nname: ${name}\n---\n${body}\n`;
}

interface Tree {
  readonly root: string;
  readonly fs: DiskFileSystem;
  readonly ctx: Context;
}

let current: Tree | undefined;

/** 铺一棵临时目录树并把真 DiskFileSystem 挂进真实 Context。 */
async function makeTree(): Promise<Tree> {
  const root = await mkdtemp(path.join(os.tmpdir(), "organize-fs-"));
  const ctx = new Context();
  const fs = new DiskFileSystem(ctx);
  return { root, fs, ctx };
}

/** 写盘并回传路径。 */
async function disk(file: string, body: string | Uint8Array): Promise<string> {
  await writeFile(file, body);
  return file;
}

/* oxlint-disable vitest/require-top-level-describe */
beforeEach(async () => {
  current = await makeTree();
});

afterEach(async () => {
  const built = current;
  current = undefined;
  if (built !== undefined) {
    try {
      await built.ctx.fiber.dispose();
    } finally {
      await rm(built.root, { recursive: true, force: true });
    }
  }
});
/* oxlint-enable vitest/require-top-level-describe */

/** 取当前台（断言"在用例里"而不是把 undefined 传进生产代码）。 */
function tree(): Tree {
  const built = current;
  if (built === undefined) {
    throw new Error("用例没建起目录台");
  }
  return built;
}

/** 模板条目 → 角色名列表（与台架同一投影）。 */
function names(entries: readonly { name: string }[]): string[] {
  return entries.map((item) => item.name);
}

/** 造一个 chmod 000 的子目录（POSIX 专属：Windows 上 chmod 等价于只读，列不出来造不出）。 */
async function lockDir(dir: string): Promise<void> {
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "deep.md"), roleFile("锁内角色", "正文"), "utf8");
  await chmod(dir, 0o000);
}

/** 把一个目录的权限改回去（用例收尾要复原，否则临时树删不掉）。 */
async function unlockDir(dir: string): Promise<void> {
  await chmod(dir, 0o755);
}

describe("目录枚举逐个降级：一个坏子目录不牵连其余条目", () => {
  it("读不动的子目录 → 只自己计 unreadable，同层好文件照常导入", async () => {
    const { fs, root } = tree();
    const roles = path.join(root, "roles");
    const locked = path.join(roles, "locked");
    await mkdir(roles, { recursive: true });
    await disk(path.join(roles, "ok.md"), roleFile("好角色", "正文"));
    await lockDir(locked);
    try {
      const result = await collectAgentTemplates(fs, "roles", root, MESSAGES, {
        allowRoots: [root],
        limits: { maxSnippetBytes: 65_536, readConcurrency: 4 },
      });
      assert.deepEqual(names(result.entries), ["好角色"], "一个锁住的子目录不该让整次导入归零");
      assert.equal(result.error, undefined);
      assert.equal(result.skipped.unreadable, 1, "列不出来的目录要计入 unreadable");
    } finally {
      await unlockDir(locked);
    }
  });

  it("第三层目录读不动 → 同样只自己降级（清点层曾让整次导入失败）", async () => {
    const { fs, root } = tree();
    const roles = path.join(root, "roles");
    const sub = path.join(roles, "sub");
    const locked = path.join(sub, "locked");
    await mkdir(sub, { recursive: true });
    await disk(path.join(roles, "ok.md"), roleFile("好角色", "正文"));
    await lockDir(locked);
    try {
      const result = await collectAgentTemplates(fs, "roles", root, MESSAGES, {
        allowRoots: [root],
        limits: { maxSnippetBytes: 65_536, readConcurrency: 4 },
      });
      assert.deepEqual(names(result.entries), ["好角色"], "第三层读不动不该让整次导入归零");
      assert.equal(result.error, undefined);
      assert.ok(result.skipped.unreadable >= 1, "列不出来的深层目录要计入 unreadable");
    } finally {
      await unlockDir(locked);
    }
  });
});
