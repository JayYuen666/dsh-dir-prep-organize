// src/client-styles.ts —— 插件样式表的唯一来源。
//
// 为什么单独成文件：这是一份纯数据，与逻辑零耦合，且它是本包里体量最大的单块
// 非逻辑内容。混在 client-entry.ts 里既让那份文件长期顶在 eslint/max-lines
// 的红线上（该规则 max=2000 且 skipComments/skipBlankLines 都为 false ⇒ 纯数据行照样计数），
// 也让「改样式要翻逻辑」变得容易。build-client.mjs 通过 ModuleLoader 的 meta.stylesheets
// 把文本交给宿主 renderer 管理。
//
// 约束：颜色一律走宿主的设计别名（--dsw-*），自动跟随明暗主题；字号没有对应的设计别名，
// 按「正文 / 副标题 / 卡片标题」的层次写成固定像素值，改主题不会跟着变。
// 每个 var() 都带默认值：自定义属性替换失败会让整条声明在计算值阶段失效（等价
// unset），宿主旧版本缺某个别名时表现为背景透明、边框消失；默认值让缺失退成
// 「继承色 / 透明」而不是丢掉整条声明。
// 规则按「按钮 / 菜单 / 设置卡 / 行内输入」分组书写，顺序即层叠顺序。
export const CARD_STYLES = [
  // 画板 F 的 split 按钮：32 高、13px、6px 圆角；主钮与 caret 共享一条外框，宽度由内容决定。
  ".dpi-btn{appearance:none;border:1px solid var(--dsu-line,currentColor);background:var(--dsw-alias-bg-layer-1,transparent);color:var(--dsw-alias-label-primary,inherit);font:inherit;font-size:13px;line-height:1;height:32px;border-radius:6px;padding:0 10px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:background .16s,border-color .16s,color .16s}",
  ".dpi-btn:hover:not(:disabled){border-color:var(--dsw-alias-border-l3,currentColor);background:var(--dsu-hover,transparent)}",
  ".dpi-btn:disabled{opacity:.55;cursor:not-allowed}",
  '.dpi-btn:disabled[data-state="loading"]{cursor:progress}',
  ".dpi-btn:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,currentColor);outline-offset:1px}",
  ".dpi-btn svg{width:14px;height:14px;flex:none}",
  ".dpi-btn-err{border-color:var(--dsw-alias-state-error-primary,currentColor);color:var(--dsw-alias-state-error-secondary,currentColor)}",
  ".dpi-btn-err:hover:not(:disabled){border-color:var(--dsw-alias-state-error-primary,currentColor)}",
  ".dpi-spin{animation:dpi-rotate .8s linear infinite}",
  "@keyframes dpi-rotate{to{transform:rotate(360deg)}}",
  "@media (prefers-reduced-motion:reduce){.dpi-spin{animation:none}.dpi-btn{transition:none}}",
  ".dpi-wrap{position:relative;display:inline-flex;isolation:isolate}",
  ".dpi-caretWrap{display:inline-flex}",
  ".dpi-polish-menu{width:280px}",
  ".dpi-split{display:inline-flex;align-items:stretch}",
  ".dpi-split .dpi-main{border-top-right-radius:0;border-bottom-right-radius:0;padding-right:10px}",
  ".dpi-split .dpi-caret{width:32px;min-width:32px;padding:0;justify-content:center;border-left:0;border-top-left-radius:0;border-bottom-left-radius:0}",
  ".dpi-split .dpi-caret svg{width:16px;height:16px;display:block;flex:none}",
  ".dpic-row{padding:10px 0;border-bottom:1px dashed var(--dsu-line,currentColor)}",
  ".dpic-name{flex:1;min-width:0}",
  ".dpic-rowhead .dpic-name{width:auto}",
  ".dpic-rowhead .dpic-emoji{width:44px;flex:none;text-align:center}",
  ".dpic-rowhead .dpic-group{width:84px;flex:none}",
  ".dpic-desc{width:100%;margin-top:6px}",
  ".dpic-text{width:100%;margin-top:6px}",
  ".dpic-importpath{flex:1;min-width:0}",
  ".dpic-rowhead .dpic-importpath{width:auto}",
  ".dpic-del{flex:none}",
  ".dpic-toolbar{display:flex;gap:8px;flex-wrap:wrap;padding:8px 0}",
  ".dpic-rowhead{display:flex;gap:8px;align-items:center}",
  ".dpic-idx{font-size:12px;color:var(--dsu-text-tertiary,inherit);flex:none;min-width:26px}",
  ".dpic-importrow{padding:12px 0;border-bottom:1px dashed var(--dsu-line,currentColor)}",
].join("\n");
