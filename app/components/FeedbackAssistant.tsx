"use client";

import { useEffect, useMemo, useState } from "react";

const issueUrl = "https://github.com/alsolisa/alsolisa.github.io/issues/new";
const issueTypes = ["价格或套餐变化", "入口打不开", "榜单数据异常", "教程看不懂", "其他问题"];

export default function FeedbackAssistant() {
  const [type, setType] = useState("价格或套餐变化");
  const [page, setPage] = useState("");
  const [detail, setDetail] = useState("");
  const [copied, setCopied] = useState(false);
  const [occurredAt, setOccurredAt] = useState("填写时自动记录");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const presetType = params.get("type");
    const presetPage = params.get("page");
    const frame = window.requestAnimationFrame(() => {
      if (presetType && issueTypes.includes(presetType)) setType(presetType);
      if (presetPage) setPage(presetPage.slice(0, 100));
      setOccurredAt(new Date().toLocaleString("zh-CN"));
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const template = useMemo(() => [
    `问题类型：${type}`,
    `页面或产品：${page || "请填写"}`,
    `发生时间：${occurredAt}`,
    `看到的情况：${detail || "请填写"}`,
    "隐私确认：未包含密码、验证码、Cookie、API 密钥或付款信息。",
  ].join("\n"), [detail, occurredAt, page, type]);

  async function copyTemplate() {
    await navigator.clipboard.writeText(template);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }

  function openIssue() {
    const query = new URLSearchParams({ title: `[资料反馈] ${type}`, body: template });
    window.open(`${issueUrl}?${query.toString()}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="feedback-assistant">
      <div className="feedback-form">
        <label>问题类型<select value={type} onChange={(event) => setType(event.target.value)}>{issueTypes.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>页面或产品<input value={page} onChange={(event) => setPage(event.target.value)} placeholder="例如：AI 榜单、GamsGo ChatGPT" /></label>
        <label>你看到的情况<textarea value={detail} onChange={(event) => setDetail(event.target.value)} placeholder="写清点击了什么、出现了什么提示或价格差异。不要粘贴账号密码、验证码或密钥。" rows={5} /></label>
      </div>
      <aside className="feedback-preview"><span>自动整理后的反馈</span><pre>{template}</pre><div><button type="button" onClick={copyTemplate}>{copied ? "已复制" : "复制反馈文字"}</button><button type="button" className="secondary-feedback" onClick={openIssue}>打开公开反馈页 ↗</button></div><small>复制不等于已经提交。公开反馈页需要GitHub账号；本站不会自动上传你填写的内容。</small></aside>
    </div>
  );
}
