"use client";

import { useState } from "react";

type DeviceKey = "windows-x64" | "windows-arm" | "mac-apple" | "mac-intel" | "android" | "ios";

const devices: Record<DeviceKey, { label: string; system: string; file: string; network: string; warning: string }> = {
  "windows-x64": { label: "Windows 普通电脑", system: "Windows 10/11 (x64)", file: "Clash Verge Rev 选择 x64-setup.exe", network: "Windows 唯一主推免费开源 Clash Verge Rev（选 x64-setup.exe）", warning: "不要下载源码包、ARM 版或来源不明的第三方修改压缩包。" },
  "windows-arm": { label: "Windows ARM 电脑", system: "Windows 11 (ARM64)", file: "Clash Verge Rev 选择名称含 arm64 的正式安装包", network: "在 Clash Verge Rev 官方发布页选择 arm64 版本", warning: "常见于高通骁龙芯片笔记本，不要强行装错架构。" },
  "mac-apple": { label: "Mac 苹果芯片", system: "macOS Apple Silicon", file: "Clash Verge Rev 选择 aarch64.dmg", network: "免费开源候选 Clash Verge Rev（M1/M2/M3/M4 选 aarch64.dmg）", warning: "点左上角苹果图标 → 关于本机，看到 Apple M 系列即选 aarch64。" },
  "mac-intel": { label: "Mac Intel 芯片", system: "macOS Intel", file: "Clash Verge Rev 选择 x64.dmg", network: "免费开源候选 Clash Verge Rev（Intel 老款选 x64.dmg）", warning: "较老系统注意看清发布页标注的最低 macOS 版本要求。" },
  android: { label: "Android 手机/平板", system: "Android 8.0+", file: "FlClash 选择 android-arm64.apk（老旧 32 位机选 armv7）", network: "免费开源候选 FlClash（直接从 GitHub 官方发布页下 arm64 APK）", warning: "不要装群文件、网盘 APK 或所谓去限制魔改版。" },
  ios: { label: "iPhone / iPad", system: "iOS / iPadOS", file: "仅从 Apple App Store 安装，绝不装来路不明的 IPA", network: "免费开源候选 Hiddify（App Store 正规上架、免费无广告、兼容 Clash 订阅）", warning: "需要非大陆区 Apple ID 仅在 App Store 商店里登录，切勿登录系统 iCloud。" },
};

export default function DeviceChooser({ context = "downloads" }: { context?: "downloads" | "network" }) {
  const [selected, setSelected] = useState<DeviceKey>("windows-x64");
  const device = devices[selected];
  return (
    <div className="a3-card" style={{ padding: 22, display: "grid", gap: 16 }}>
      <div>
        <span className="a3-pill a3-pill-ok">设备速选</span>
        <h2 style={{ margin: "8px 0 4px", fontSize: 21, fontWeight: 800 }}>先点你的设备，直接告诉你选哪个文件</h2>
        <p style={{ margin: 0, fontSize: 14, color: "var(--ink-2)" }}>四个系统各只留一款免费开源软件，看不懂文件名时对照下面就行。</p>
      </div>
      <div className="a3-chips" aria-label="选择设备">
        {(Object.keys(devices) as DeviceKey[]).map((key) => (
          <button type="button" className="a3-chip" aria-pressed={selected === key} key={key} onClick={() => setSelected(key)}>
            {devices[key].label}
          </button>
        ))}
      </div>
      <div className="a3-grid-3" aria-live="polite">
        <div style={{ padding: 14, borderRadius: 12, background: "var(--bg-subtle)" }}>
          <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)" }}>设备系统</small>
          <strong style={{ display: "block", marginTop: 4 }}>{device.system}</strong>
        </div>
        <div style={{ padding: 14, borderRadius: 12, background: "var(--bg-subtle)" }}>
          <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)" }}>{context === "network" ? "唯一推荐开源客户端" : "下载哪个包"}</small>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, lineHeight: 1.55 }}>{context === "network" ? device.network : device.file}</p>
        </div>
        <div style={{ padding: 14, borderRadius: 12, background: "var(--amber-soft)" }}>
          <small style={{ display: "block", fontSize: 11.5, color: "var(--amber)" }}>避坑提醒</small>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, lineHeight: 1.55 }}>{device.warning}</p>
        </div>
      </div>
    </div>
  );
}
