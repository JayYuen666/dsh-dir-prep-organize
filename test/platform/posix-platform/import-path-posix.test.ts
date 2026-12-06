// test/platform/posix-platform/import-path-posix.test.ts —— 反斜杠在 POSIX 上只是文件名字符。
//
// 从 test/platform/paths.platform.test.ts 拆出：Windows 上 `\` 是分隔符，同一串会被判成盘符
// 绝对形并落在 cwd 之外，因此这条用例的前提只在 POSIX 成立。平台条件由 vitest.config.ts
// 的 test.exclude 表达（test/platform/posix-platform/** 只在 win32 被排除）。
import { describe, it } from "vitest";
import assert from "node:assert/strict";

import { importPathError } from "../../../host.ts";
import { HOST_MESSAGES } from "../../../src/host-messages.ts";

const { zh } = HOST_MESSAGES;

describe("win32 字形在 POSIX 判据下的结果：盘符绝对形被当成字面文件名放行", () => {
  // 标题写成模板字面量：用例名里的 `C:\repo\x.md` 是反斜杠字面量，用它同时满足
  // unicorn(prefer-string-raw) 与 vitest(prefer-lowercase-title)（字面量标题才算「标题」）。
  it(
    String.raw`C:\repo\x.md 在 POSIX 上是 cwd 内的普通文件名（读不出 cwd，fail-safe 放行）`,
    () => {
      // /tmp/proj/C:\repo\x.md —— 一个名字很怪的文件，读不出 cwd，fail-safe。
      assert.equal(importPathError(String.raw`C:\repo\x.md`, "/tmp/proj", [], zh), undefined);
    },
  );
});
