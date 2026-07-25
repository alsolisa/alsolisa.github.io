(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,82655,e=>{"use strict";var t=e.i(43476),a=e.i(71645);let n=[{id:"task-brief",title:"任务说明四要素",category:"通用",summary:"把模糊要求变成有读者、有边界、可验收的任务。",filename:"任务说明模板.md",content:`# 任务说明

## 1. 要完成什么
- 目标：
- 最终使用者：
- 使用场景：

## 2. 可用输入
- 已提供材料：
- 可访问范围：
- 信息截止日期：
- 不得使用或上传：

## 3. 约束
- 输出格式与长度：
- 必须保留的术语或结构：
- 需要先确认的动作：
- 时间与资源限制：

## 4. 验收
- [ ] 核心事实可追溯
- [ ] 不确定内容已标出
- [ ] 输出符合指定格式
- [ ] 没有超出授权范围
- [ ] 另一位读者可以独立理解并继续工作
`},{id:"evidence-ledger",title:"来源与结论台账",category:"研究",summary:"把每项时效性结论映射到来源、日期和可信程度。",filename:"来源与结论台账.md",content:`# 来源与结论台账

> 结论必须能回到原始来源；搜索摘要只能帮助定位，不作为最终证据。

| 编号 | 结论或声明 | 原始来源 | 来源发布日期 | 本次核验日期 | 证据等级 | 适用范围 | 不确定性 |
|---|---|---|---|---|---|---|---|
| E-01 |  |  |  | YYYY-MM-DD | 一手 / 二手 / 待核 |  |  |

## 冲突来源
- 冲突点：
- 各来源立场：
- 采用哪一项及理由：

## 复核
- 下次复核日期：
- 触发提前复核的事件：
- 负责人：
`},{id:"agents-md",title:"AGENTS.md 最小模板",category:"Codex",summary:"让 Codex 先理解仓库边界、命令、测试与交付要求。",filename:"AGENTS.md",content:`# 项目协作规则

## 项目目标
- 本仓库用于：
- 不在本仓库范围内：

## 开始修改前
- 先读取：
- 检查工作区：
- 保留用户已有改动，不覆盖无关文件。

## 常用命令
- 安装：
- 开发：
- 检查：
- 测试：
- 构建：

## 修改边界
- 可以直接修改：
- 必须先确认：
- 禁止：

## 验收
- [ ] 类型检查通过
- [ ] 相关测试通过
- [ ] 构建通过
- [ ] 界面改动完成桌面与手机检查
- [ ] 最终说明列出改动、验证与剩余限制
`},{id:"permission-review",title:"权限审批清单",category:"治理",summary:"按读取、修改、外部写入与公开发布四级审查动作。",filename:"权限审批清单.md",content:`# 权限审批清单

| 动作 | 精确目标 | 数据范围 | 可逆性 | 外部影响 | 审批人 | 结果 |
|---|---|---|---|---|---|---|
| 只读检查 |  |  | 是 | 无 |  |  |
| 本地修改 |  |  | 通常可回退 | 无 |  |  |
| 外部写入 |  |  | 视系统而定 | 有 |  |  |
| 公开发布 |  |  | 可撤回但已传播 | 高 |  |  |

## 批准前必须回答
- 目标是否精确，是否可能命中无关数据？
- 是否包含凭据、个人信息、客户资料或未公开内容？
- 能否先做只读预检查或预览？
- 失败后怎样恢复？由谁执行？
- 批准是否有期限和范围？
`},{id:"long-task-checkpoints",title:"长任务检查点",category:"Work",summary:"用五个阶段控制范围、证据、草稿、成品和移交。",filename:"长任务检查点.md",content:`# 长任务检查点

## 0. 范围
- 目标、读者、产物、截止时间：
- 不做什么：

## 1. 证据
- 已收到：
- 缺失：
- 冲突：
- 是否允许继续：

## 2. 结构草稿
- 目录或文件清单：
- 需要用户决定的三件事：

## 3. 成品检查
- 事实、数字和引用：
- 文件之间的一致性：
- 隐私、权限与品牌：

## 4. 移交
- 最终文件：
- 来源台账：
- 已知限制：
- 下一步与负责人：
`},{id:"failure-recovery",title:"失败与降级记录",category:"通用",summary:"失败时保存现场、缩小影响，并交付可信的最小结果。",filename:"失败与降级记录.md",content:`# 失败与降级记录

- 时间：
- 环境与版本：
- 原任务：
- 失败发生在哪一步：
- 原始错误或可见现象：

## 已确认事实
1.

## 尚未确认的假设
1.

## 影响
- 受影响的产物或用户：
- 没有受影响的部分：

## 已尝试
| 尝试 | 证据 | 结果 | 是否回退 |
|---|---|---|---|
|  |  |  |  |

## 最小可交付结果
- 仍可交付：
- 暂不能交付：
- 恢复所需的最小下一步：
`},{id:"image-brief",title:"专业生图简报",category:"视觉",summary:"把用途、视觉系统、一致性和禁区写成可复跑的生图说明。",filename:"专业生图简报.md",content:`# 生图简报

## 使用目的
- 使用位置：
- 目标读者：
- 画幅与最终尺寸：

## 画面
- 主体：
- 动作或状态：
- 环境：
- 构图与镜头：
- 光线：
- 材质与色彩：

## 系统一致性
- 必须保持不变：
- 允许变化：
- 系列编号与关系：

## 文字
- 精确文字：
- 语言与大小写：
- 若文字不可靠，后期处理方案：

## 禁区
- 不出现：
- 不模仿：
- 权利或隐私限制：

## 验收
- [ ] 主体结构正确
- [ ] 构图服务用途
- [ ] 系列特征一致
- [ ] 文字逐字核对
- [ ] 无多余肢体、连接错误和不合理透视
- [ ] 缩小到实际尺寸仍清楚
`},{id:"research-plan",title:"Deep Research 研究计划",category:"研究",summary:"先约束问题、来源、截止日期和停止条件，再开始深度研究。",filename:"研究计划.md",content:`# 研究计划

## 决策问题
- 这项研究要支持什么决定：
- 目标读者：
- 信息截止日期：

## 子问题
1.
2.
3.

## 来源策略
- 优先一手来源：
- 允许的二手来源：
- 排除：
- 需要交叉核验：

## 输出
- 管理层摘要：
- 详细报告：
- 来源台账：
- 未解决问题：

## 停止条件
- 至少覆盖：
- 出现哪些冲突必须暂停：
- 时间或来源上限：

## 验收
- [ ] 每项关键结论至少一个直接来源
- [ ] 时效性结论带日期
- [ ] 事实、推断和建议分开
- [ ] 不确定性没有被删掉
`},{id:"verification-report",title:"测试与验收报告",category:"Codex",summary:"让“已经完成”由命令、场景和结果证明，而非口头声明。",filename:"测试与验收报告.md",content:`# 测试与验收报告

- 变更范围：
- 环境：
- 提交或版本：
- 验收日期：

## 自动检查
| 检查 | 命令 | 结果 | 证据位置 |
|---|---|---|---|
| 类型 |  |  |  |
| 单元测试 |  |  |  |
| 构建 |  |  |  |

## 人工场景
| 场景 | 前置条件 | 操作 | 预期 | 实际 |
|---|---|---|---|---|
|  |  |  |  |  |

## 非功能质量
- 无障碍：
- 手机与桌面：
- 性能：
- 安全与权限：

## 未通过与限制
- 已知问题：
- 影响：
- 下一步：
`},{id:"governance-review",title:"企业 AI 治理复核",category:"治理",summary:"按资产、角色、连接、数据、事件和证据进行周期复核。",filename:"企业AI治理复核.md",content:`# 企业 AI 治理复核

- 工作区：
- 复核周期：
- 负责人：
- 下次复核：

## 资产
- 模型与产品：
- Skills / Plugins / Apps / MCP：
- 自动化任务：

## 访问
- 管理角色：
- 高权限例外及到期日：
- 离职或转岗账号：

## 数据
- 允许的数据类别：
- 禁止的数据类别：
- 保留与删除：
- 导出与审计：

## 外部动作
- 可写连接：
- 公开发布：
- 人工审批点：

## 事件准备
- 联系人：
- 停用方法：
- 证据保全：
- 最近一次演练：

## 结论
- 立即整改：
- 本季度整改：
- 接受的剩余风险及批准人：
`}],i=["全部",...new Set(n.map(e=>e.category))];e.s(["TemplateLibrary",0,function(){let[e,r]=(0,a.useState)("全部"),[l,c]=(0,a.useState)(null),[o,s]=(0,a.useState)(""),m=(0,a.useSyncExternalStore)(()=>()=>void 0,()=>!0,()=>!1),d=(0,a.useMemo)(()=>"全部"===e?n:n.filter(t=>t.category===e),[e]);async function u(e){try{await navigator.clipboard.writeText(e.content),s(`已复制《${e.title}》`)}catch{s("浏览器未允许自动复制，请展开模板后手动选择文字。")}}return(0,t.jsxs)(t.Fragment,{children:[(0,t.jsx)("div",{className:"template-toolbar","aria-label":"模板筛选",children:i.map(a=>(0,t.jsx)("button",{className:e===a?"is-active":"",disabled:!m,onClick:()=>r(a),type:"button",children:a},a))}),(0,t.jsx)("p",{className:"sr-only","aria-live":"polite",children:o}),(0,t.jsx)("div",{className:"template-grid",children:d.map((e,a)=>{let n=l===e.id;return(0,t.jsxs)("article",{className:"template-card",children:[(0,t.jsxs)("span",{className:"eyebrow",children:[(0,t.jsx)("span",{}),"TEMPLATE / ",(a+1).toString().padStart(2,"0")]}),(0,t.jsx)("h2",{children:e.title}),(0,t.jsx)("p",{children:e.summary}),(0,t.jsxs)("div",{className:"template-actions",children:[(0,t.jsx)("button",{"aria-expanded":n,onClick:()=>c(n?null:e.id),type:"button",children:n?"收起内容":"预览内容"}),(0,t.jsx)("button",{onClick:()=>void u(e),type:"button",children:"复制"}),(0,t.jsx)("button",{onClick:()=>{let t,a,n;return t=new Blob([e.content],{type:"text/markdown;charset=utf-8"}),a=URL.createObjectURL(t),void((n=document.createElement("a")).href=a,n.download=e.filename,document.body.appendChild(n),n.click(),n.remove(),URL.revokeObjectURL(a))},type:"button",children:"下载 .md"})]}),n?(0,t.jsx)("pre",{className:"template-preview",tabIndex:0,children:e.content}):null,(0,t.jsxs)("footer",{children:[(0,t.jsx)("span",{children:e.category}),(0,t.jsx)("span",{children:e.filename})]})]},e.id)})})]})}],82655)}]);