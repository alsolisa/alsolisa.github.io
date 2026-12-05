import aiResourcesData from "../../data/ai-resources.json";
import type { AiResourceItem } from "../../data/upgrade-contracts";
import { PageShell } from "../components/SiteChrome";
import AiResourcesClient from "../components/AiResourcesClient";
import { EditorialSceneArt } from "../components/EditorialSceneArt";

const items = aiResourcesData as AiResourceItem[];

export const metadata = {
  title: "自由模型与生图｜Unlid、Experiential、Venice AI、Modal 与 ImageFree 深度横评",
  description: "逐一讲清 5 款热门自由模型与生图平台的公司背景、按量 API vs 验卡额度 vs 会员模式区别、模型质量与真实社区评价。",
  alternates: { canonical: `${process.env.GITHUB_PAGES === "true" ? "/digital-tools-guide" : ""}/resources/` },
};

export default function ResourcesPage() {
  return (
    <PageShell>
      <div className="a3-wrap">
        <section className="a3-hero-split">
          <div>
            <span className="a3-kicker">
              <span className="a3-kicker-dot" aria-hidden="true" />
              自由模型与生图 · 5 款差异一眼看透
            </span>
            <h1 className="a3-h1">
              按量 API、验卡网关与隐私会员，
              <br />
              <em>讲透背景再选。</em>
            </h1>
            <p className="a3-lead">
              很多平台官网信息太杂、英文条款密密麻麻。这里替你把 <strong>Unlid</strong>、<strong>Experiential Labs</strong>、<strong>Venice AI</strong>、<strong>Modal</strong> 和 <strong>ImageFree</strong> 的公司实力、计费验卡规则、模型水平和网上真实口碑浓缩成四格卡片，几秒就能分清谁适合你。
            </p>
            <div className="a3-actions">
              <a className="a3-btn a3-btn-primary" href="#resource-list">直接看 5 款横评 ↓</a>
            </div>
          </div>

          <EditorialSceneArt
            kind="resources"
            caption="API 按量、0% 加价验卡网关、隐私会员、云端 GPU 与免注册生图各司其职"
          />
        </section>

        <section className="a3-section" id="resource-list">
          <AiResourcesClient items={items} />
        </section>

        <section className="a3-section">
          <div className="a3-callout">
            <strong>透明说明与隐私边界</strong>
            <p>
              Unlid、Experiential Labs 与 Venice AI 的跳转按钮已内置本站官方推广链接，通过这些入口注册或订阅不会增加你的费用，也不会影响官方新户权益；Modal 与 ImageFree 均指向公开官方入口（绝不暴露个人私有控制台地址）。无论选用哪家平台，都建议首次先小额测试并关闭不需要的自动续充。
            </p>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
