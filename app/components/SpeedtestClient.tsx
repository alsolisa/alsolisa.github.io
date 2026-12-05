"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type SpeedTestType from "@cloudflare/speedtest";

type TestMode = "quick" | "full";

interface SpeedRecord {
  id: string;
  testedAt: string;
  note: string;
  mode: TestMode;
  downloadMbps: number | null;
  uploadMbps: number | null;
  latencyMs: number | null;
  jitterMs: number | null;
  source: "Cloudflare Speed";
}

const STORAGE_KEY = "dtg_speedtest_history_v2";
const STORAGE_EVENT = "dtg-speedtest-storage";
const EMPTY_HISTORY_JSON = "[]";

function subscribeHistory(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getHistorySnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) || EMPTY_HISTORY_JSON;
  } catch {
    return EMPTY_HISTORY_JSON;
  }
}

function getServerHistorySnapshot() {
  return EMPTY_HISTORY_JSON;
}

function formatMetric(value: number | null, decimals = 1) {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toFixed(decimals);
}

function describeDownload(mbps: number | null, running: boolean) {
  if (running) return "测速进行中，正在逐步加大测试包以测出真实峰值…";
  if (mbps === null) return "测完后显示当前下行带宽参考（支持千兆 / 2000+ Mbps 不限速测试）。";
  if (mbps >= 500) return "极快（500 Mbps+），千兆级下行表现，4K/8K 视频和拉取大文件都很轻松。";
  if (mbps >= 100) return "下载很快，看 4K 视频和拉取大文件通常会很轻松。";
  if (mbps >= 30) return "高清视频、日常查资料和下软件基本够用。";
  if (mbps >= 10) return "普通网页和 1080p 视频可看，大文件下载会偏慢。";
  return "下行偏慢，建议换个负载低一点的节点再测一次。";
}

function describeUpload(mbps: number | null, running: boolean) {
  if (running && mbps === null) return "等待下载阶段结束后自动测上传速度…";
  if (running) return "正在测试当前上行带宽…";
  if (mbps === null) return "测完后显示传图、发文件和语音的上行参考。";
  if (mbps >= 100) return "上行非常充裕，同步大文件、推代码或直播都很稳。";
  if (mbps >= 30) return "上行很宽裕，传视频或同步大文件比较稳。";
  if (mbps >= 10) return "日常传图、发附件和视频会议基本顺畅。";
  return "上行偏一般，上传大文件可能需要多等一会儿。";
}

function describeLatency(ms: number | null) {
  if (ms === null) return "往返响应时间，越小点开网页越跟手。";
  if (ms <= 80) return "响应很快，刷网页和聊天几乎没有停顿感。";
  if (ms <= 180) return "响应正常，常见亚洲或美西节点大多在这个区间。";
  if (ms <= 300) return "略有等待感，看网页还行，实时语音可能略延迟。";
  return "延迟偏高，可能绕路或晚高峰拥堵，建议切近一点的地区。";
}

function describeJitter(ms: number | null) {
  if (ms === null) return "延迟抖动幅度，越小说明线路越平稳。";
  if (ms <= 15) return "波动很小，本次测得连接相当平稳。";
  if (ms <= 45) return "轻微波动，日常刷网页看视频影响不大。";
  return "波动偏大，语音视频或游戏偶尔可能会卡一下。";
}

export default function SpeedtestClient() {
  const [mode, setMode] = useState<TestMode>("quick");
  const [lineNote, setLineNote] = useState("");
  const [status, setStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const [phaseLabel, setPhaseLabel] = useState("准备就绪，点按钮即可开始");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [downloadMbps, setDownloadMbps] = useState<number | null>(null);
  const [uploadMbps, setUploadMbps] = useState<number | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [jitterMs, setJitterMs] = useState<number | null>(null);

  const historyJson = useSyncExternalStore(subscribeHistory, getHistorySnapshot, getServerHistorySnapshot);
  const history: SpeedRecord[] = (() => {
    try {
      const parsed = JSON.parse(historyJson);
      return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
    } catch {
      return [];
    }
  })();

  const engineRef = useRef<SpeedTestType | null>(null);
  const recordSeqRef = useRef(0);

  useEffect(() => {
    return () => {
      engineRef.current?.pause();
    };
  }, []);

  const saveHistory = useCallback((next: SpeedRecord[]) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore quota errors
    }
  }, []);

  async function startTest() {
    if (status === "running") return;
    engineRef.current?.pause();
    setErrorMsg(null);
    setDownloadMbps(null);
    setUploadMbps(null);
    setLatencyMs(null);
    setJitterMs(null);
    setStatus("running");
    setPhaseLabel("正在连接 Cloudflare 边缘节点…");

    try {
      const mod = await import("@cloudflare/speedtest");
      const SpeedTest = mod.default;

      const quickMeasurements = [
        { type: "latency" as const, numPackets: 1 },
        { type: "download" as const, bytes: 1e5, count: 1, bypassMinDuration: true },
        { type: "latency" as const, numPackets: 10 },
        { type: "download" as const, bytes: 1e6, count: 4 },
        { type: "download" as const, bytes: 1e7, count: 2 },
        { type: "upload" as const, bytes: 1e5, count: 4 },
        { type: "upload" as const, bytes: 1e6, count: 3 },
      ];

      const fullMeasurements = [
        { type: "latency" as const, numPackets: 1 },
        { type: "download" as const, bytes: 1e5, count: 1, bypassMinDuration: true },
        { type: "latency" as const, numPackets: 20 },
        { type: "download" as const, bytes: 1e5, count: 8 },
        { type: "download" as const, bytes: 1e6, count: 6 },
        { type: "download" as const, bytes: 1e7, count: 4 },
        { type: "download" as const, bytes: 2.5e7, count: 4 },
        { type: "download" as const, bytes: 1e8, count: 2 },
        { type: "upload" as const, bytes: 1e5, count: 6 },
        { type: "upload" as const, bytes: 1e6, count: 5 },
        { type: "upload" as const, bytes: 1e7, count: 4 },
        { type: "upload" as const, bytes: 2.5e7, count: 2 },
      ];

      const engine = new SpeedTest({
        autoStart: false,
        logAimApiUrl: null,
        logMeasurementApiUrl: null,
        bandwidthFinishRequestDuration: mode === "quick" ? 1000 : 2500,
        abortRequestDuration: 20000,
        abortTestDuration: mode === "quick" ? 35000 : 90000,
        measurements: mode === "quick" ? quickMeasurements : fullMeasurements,
      });
      engineRef.current = engine;

      const pullSnapshot = () => {
        const res = engine.results;
        const downBps = res.getDownloadBandwidth();
        const upBps = res.getUploadBandwidth();
        const lat = res.getUnloadedLatency();
        const jit = res.getUnloadedJitter();
        if (typeof downBps === "number") setDownloadMbps(downBps / 1e6);
        if (typeof upBps === "number") setUploadMbps(upBps / 1e6);
        if (typeof lat === "number") setLatencyMs(lat);
        if (typeof jit === "number") setJitterMs(jit);
      };

      engine.onPhaseChange = ({ measurement }) => {
        if (measurement.type === "latency") setPhaseLabel("第 1 步 · 正在测延迟与抖动…");
        else if (measurement.type === "download") setPhaseLabel("第 2 步 · 正在测下载速度…");
        else if (measurement.type === "upload") setPhaseLabel("第 3 步 · 正在测上传速度…");
      };

      engine.onResultsChange = () => {
        pullSnapshot();
      };

      engine.onError = (message) => {
        setErrorMsg(`部分请求遇到网络波动（${message}），如果当前线路不稳定可以稍后再试。`);
      };

      engine.onFinish = (results) => {
        const finalDown = typeof results.getDownloadBandwidth() === "number" ? (results.getDownloadBandwidth() as number) / 1e6 : null;
        const finalUp = typeof results.getUploadBandwidth() === "number" ? (results.getUploadBandwidth() as number) / 1e6 : null;
        const finalLat = typeof results.getUnloadedLatency() === "number" ? (results.getUnloadedLatency() as number) : null;
        const finalJit = typeof results.getUnloadedJitter() === "number" ? (results.getUnloadedJitter() as number) : null;

        setDownloadMbps(finalDown);
        setUploadMbps(finalUp);
        setLatencyMs(finalLat);
        setJitterMs(finalJit);
        setStatus("done");
        setPhaseLabel("本次测速已完成，已自动保存到本机记录");

        recordSeqRef.current += 1;
        const entry: SpeedRecord = {
          id: `run-${recordSeqRef.current}-${Math.round((finalDown || 0) * 10)}-${Math.round(finalLat || 0)}`,
          testedAt: new Intl.DateTimeFormat("zh-CN", {
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }).format(new Date()),
          note: lineNote.trim() || "未填写线路备注",
          mode,
          downloadMbps: finalDown,
          uploadMbps: finalUp,
          latencyMs: finalLat,
          jitterMs: finalJit,
          source: "Cloudflare Speed",
        };
        saveHistory([entry, ...history].slice(0, 15));
      };

      engine.play();
    } catch {
      setStatus("error");
      setPhaseLabel("测速未能启动");
      setErrorMsg("当前网络暂时连不上 Cloudflare 测速接口。如果你正在直连测试，可以切换代理后再试，或点下方官方入口进一步测试。");
    }
  }

  function stopTest() {
    engineRef.current?.pause();
    setStatus("idle");
    setPhaseLabel("已手动停止测速");
  }

  // Smooth live gauge progress (log-like curve scaled to 2000 Mbps for multi-gigabit lines)
  const gaugeProgress = downloadMbps !== null ? Math.min(1, Math.log10(1 + downloadMbps) / Math.log10(2001)) : status === "running" ? 0.14 : 0;
  const arcLen = 251.3;
  const dashOffset = arcLen * (1 - gaugeProgress);

  return (
    <div style={{ display: "grid", gap: 22 }}>
      <section className="a3-speed-stage" aria-label="站内测速工作台">
        <div className="a3-speed-top">
          {/* Live Circular Gauge */}
          <div style={{ display: "grid", placeItems: "center", padding: "12px 6px" }}>
            <div style={{ position: "relative", width: 224, height: 150, display: "grid", placeItems: "center" }}>
              <svg viewBox="0 0 220 130" width="224" height="134" aria-hidden="true">
                <defs>
                  <linearGradient id="speed-arc-grad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#059669" />
                    <stop offset="60%" stopColor="#14b8a6" />
                    <stop offset="100%" stopColor="#3b82f6" />
                  </linearGradient>
                </defs>
                <path
                  d="M 30 112 A 80 80 0 0 1 190 112"
                  fill="none"
                  stroke="var(--bg-subtle)"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <path
                  d="M 30 112 A 80 80 0 0 1 190 112"
                  fill="none"
                  stroke="url(#speed-arc-grad)"
                  strokeWidth="16"
                  strokeLinecap="round"
                  strokeDasharray={arcLen}
                  strokeDashoffset={dashOffset}
                  style={{ transition: "stroke-dashoffset 0.45s cubic-bezier(0.22, 1, 0.36, 1)" }}
                />
              </svg>
              <div style={{ position: "absolute", bottom: 10, textAlign: "center" }}>
                <strong className="tabular" style={{ display: "block", fontSize: 34, fontWeight: 850, lineHeight: 1.05, letterSpacing: "-0.03em" }}>
                  {formatMetric(downloadMbps)}
                </strong>
                <small style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-3)" }}>下载 Mbps</small>
              </div>
            </div>
            <span className={`a3-pill ${status === "running" ? "a3-pill-info" : status === "done" ? "a3-pill-ok" : status === "error" ? "a3-pill-alert" : "a3-pill-muted"}`}>
              <i aria-hidden="true" />
              {phaseLabel}
            </span>
          </div>

          {/* Controls */}
          <div style={{ display: "grid", gap: 16 }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-3)" }}>测速模式：</span>
              <div className="a3-chips" role="group" aria-label="测速模式选择">
                <button
                  type="button"
                  className="a3-chip"
                  aria-pressed={mode === "quick"}
                  disabled={status === "running"}
                  onClick={() => setMode("quick")}
                >
                  快速测速（默认 · 省流量）
                </button>
                <button
                  type="button"
                  className="a3-chip"
                  aria-pressed={mode === "full"}
                  disabled={status === "running"}
                  onClick={() => setMode("full")}
                >
                  完整测速（不限速 · 适合千兆/2000M 跑满）
                </button>
              </div>
              <small style={{ width: "100%", fontSize: 12, color: "var(--ink-3)", lineHeight: 1.55 }}>
                两种模式均<strong>不限制测速上限</strong>，区别仅在于测试包体积与消耗流量：快速模式约耗 10–30 MB 流量；完整模式会自动追加 100 MB 大包以便千兆/2000 Mbps 高速线路跑满峰值（满速跑完约耗 150–300 MB 流量，慢速线路会自动提前结束）。
              </small>
            </div>

            <div style={{ display: "grid", gap: 6 }}>
              <label htmlFor="line-note-input" style={{ fontSize: 13.5, fontWeight: 700 }}>
                线路备注（选填，方便对比不同节点）
              </label>
              <input
                id="line-note-input"
                type="text"
                className="a3-input"
                maxLength={40}
                placeholder="例如：西部数据-日本 A、奶昔-新加坡、关闭代理直连对照"
                value={lineNote}
                onChange={(e) => setLineNote(e.target.value)}
                disabled={status === "running"}
              />
              <small style={{ fontSize: 12, color: "var(--ink-3)" }}>
                浏览器无法自动识别你连的是哪家服务或哪个节点，自己随手填个备注最准确。
              </small>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
              {status !== "running" ? (
                <button
                  type="button"
                  className="a3-btn a3-btn-primary"
                  style={{ minHeight: 50, padding: "0 28px", fontSize: 15.5 }}
                  onClick={startTest}
                >
                  {status === "done" ? "重新开始测速" : "开始测速"}
                </button>
              ) : (
                <button
                  type="button"
                  className="a3-btn a3-btn-dark"
                  style={{ minHeight: 50, padding: "0 24px", fontSize: 15 }}
                  onClick={stopTest}
                >
                  停止测速
                </button>
              )}
              <small style={{ fontSize: 12, color: "var(--ink-3)", flex: "1 1 220px", lineHeight: 1.55 }}>
                测速会消耗实际流量，建议先暂停下载、高清视频或系统更新，避免拖慢结果。
              </small>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="a3-callout warn">
            <strong>测速波动提示</strong>
            <p>{errorMsg}</p>
          </div>
        )}

        {/* 4 Telemetry Cards */}
        <div className="a3-speed-metrics">
          <div style={{ padding: 16, borderRadius: 16, background: "var(--bg-subtle)", border: "1px solid var(--border)", display: "grid", gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-3)" }}>下载速度</span>
            <strong className="tabular" style={{ fontSize: "clamp(24px, 2.8vw, 32px)", fontWeight: 850, lineHeight: 1.1 }}>
              {formatMetric(downloadMbps)}
              <small style={{ fontSize: 12.5, fontWeight: 650, color: "var(--ink-3)", marginLeft: 4 }}>Mbps</small>
            </strong>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55, color: "var(--ink-2)" }}>{describeDownload(downloadMbps, status === "running")}</p>
          </div>

          <div style={{ padding: 16, borderRadius: 16, background: "var(--bg-subtle)", border: "1px solid var(--border)", display: "grid", gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-3)" }}>上传速度</span>
            <strong className="tabular" style={{ fontSize: "clamp(24px, 2.8vw, 32px)", fontWeight: 850, lineHeight: 1.1 }}>
              {formatMetric(uploadMbps)}
              <small style={{ fontSize: 12.5, fontWeight: 650, color: "var(--ink-3)", marginLeft: 4 }}>Mbps</small>
            </strong>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55, color: "var(--ink-2)" }}>{describeUpload(uploadMbps, status === "running")}</p>
          </div>

          <div style={{ padding: 16, borderRadius: 16, background: "var(--bg-subtle)", border: "1px solid var(--border)", display: "grid", gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-3)" }}>延迟（Latency）</span>
            <strong className="tabular" style={{ fontSize: "clamp(24px, 2.8vw, 32px)", fontWeight: 850, lineHeight: 1.1 }}>
              {formatMetric(latencyMs, 0)}
              <small style={{ fontSize: 12.5, fontWeight: 650, color: "var(--ink-3)", marginLeft: 4 }}>ms</small>
            </strong>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55, color: "var(--ink-2)" }}>{describeLatency(latencyMs)}</p>
          </div>

          <div style={{ padding: 16, borderRadius: 16, background: "var(--bg-subtle)", border: "1px solid var(--border)", display: "grid", gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-3)" }}>抖动（Jitter）</span>
            <strong className="tabular" style={{ fontSize: "clamp(24px, 2.8vw, 32px)", fontWeight: 850, lineHeight: 1.1 }}>
              {formatMetric(jitterMs, 1)}
              <small style={{ fontSize: 12.5, fontWeight: 650, color: "var(--ink-3)", marginLeft: 4 }}>ms</small>
            </strong>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55, color: "var(--ink-2)" }}>{describeJitter(jitterMs)}</p>
          </div>
        </div>
      </section>

      {/* Local-Only Browser History */}
      <section className="a3-card" style={{ padding: 24 }} aria-label="本机测速历史">
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 16 }}>
          <div>
            <span className="a3-kicker">仅存你的浏览器 · 不上传服务器</span>
            <h2 style={{ margin: "8px 0 0", fontSize: 21, fontWeight: 800 }}>最近测过的线路对比</h2>
          </div>
          {history.length > 0 && (
            <button type="button" className="a3-btn a3-btn-ghost a3-btn-sm" onClick={() => saveHistory([])}>
              清空记录
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p style={{ margin: 0, fontSize: 14, color: "var(--ink-2)", padding: "14px 16px", borderRadius: 12, background: "var(--bg-subtle)" }}>
            还没有记录。点上面“开始测速”后会自动保存在本机，方便你切不同节点连测几次横向对比。
          </p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {history.map((item) => (
              <div
                key={item.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 1.3fr) repeat(4, minmax(0, auto))",
                  gap: "8px 14px",
                  alignItems: "center",
                  padding: "12px 14px",
                  borderRadius: 12,
                  background: "var(--bg-subtle)",
                  border: "1px solid var(--border)",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: "block", fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {item.note}
                  </strong>
                  <small style={{ fontSize: 12, color: "var(--ink-3)" }}>
                    {item.testedAt} · {item.mode === "quick" ? "快速" : "完整"} · {item.source}
                  </small>
                </div>
                <div className="tabular" style={{ fontSize: 13.5 }}>
                  <small style={{ display: "block", fontSize: 11, color: "var(--ink-3)" }}>下载</small>
                  <strong>{formatMetric(item.downloadMbps)} Mbps</strong>
                </div>
                <div className="tabular" style={{ fontSize: 13.5 }}>
                  <small style={{ display: "block", fontSize: 11, color: "var(--ink-3)" }}>上传</small>
                  <strong>{formatMetric(item.uploadMbps)} Mbps</strong>
                </div>
                <div className="tabular" style={{ fontSize: 13.5 }}>
                  <small style={{ display: "block", fontSize: 11, color: "var(--ink-3)" }}>延迟</small>
                  <strong>{formatMetric(item.latencyMs, 0)} ms</strong>
                </div>
                <div className="tabular" style={{ fontSize: 13.5 }}>
                  <small style={{ display: "block", fontSize: 11, color: "var(--ink-3)" }}>抖动</small>
                  <strong>{formatMetric(item.jitterMs, 1)} ms</strong>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
