function e({ isInitialized: e, handlesMessages: n, setHandlesMessages: r }) {
  const { messages: c, appLogger: l, sendMessage: p } = i(),
    { settings: m } = o(),
    [u, g] = t.useState(null),
    [h, b] = t.useState(null),
    [f, x] = t.useState([]),
    [y, w] = t.useState(!1),
    [v, S] = t.useState(!1),
    [k, j] = t.useState(new Set()),
    I = t.useRef(new Set()),
    N = async () => {
      const e = (() => {
        const e = document.body.innerText,
          n = [],
          t = e.match(/0x[a-fA-F0-9]{40}/g);
        t &&
          t.forEach((e) => {
            n.some((n) => n.address === e) ||
              n.push({ address: e, network: "Ethereum" });
          });
        const s = e.match(/\b(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}\b/g);
        s &&
          s.forEach((e) => {
            n.some((n) => n.address === e) ||
              n.push({ address: e, network: "Bitcoin" });
          });
        const r = e.match(/\b[LM3][a-km-zA-HJ-NP-Z1-9]{26,33}\b/g);
        r &&
          r.forEach((e) => {
            n.some((n) => n.address === e) ||
              n.push({ address: e, network: "Litecoin" });
          });
        const a = e.match(/\br[a-zA-Z0-9]{24,34}\b/g);
        a &&
          a.forEach((e) => {
            n.some((n) => n.address === e) ||
              n.push({ address: e, network: "Ripple" });
          });
        const i = e.match(/\baddr1[a-z0-9]{58}\b/g);
        i &&
          i.forEach((e) => {
            n.some((n) => n.address === e) ||
              n.push({ address: e, network: "Cardano" });
          });
        const o = e.match(/\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g);
        return (
          o &&
            o.forEach((e) => {
              e.length >= 32 &&
                e.length <= 44 &&
                !n.some((n) => n.address === e) &&
                n.push({ address: e, network: "Solana" });
            }),
          n
        );
      })();
      if (e.length > 0) {
        const n = e.filter((e) => !I.current.has(e.address));
        if (0 === n.length) return;
        p(
          {
            action: "checkMaliciousAddresses",
            data: { addresses: n, url: location.href },
          },
          async (e) => {
            if (
              !chrome.runtime.lastError &&
              (n.forEach((e) => I.current.add(e.address)),
              e?.maliciousAddresses?.length > 0)
            ) {
              const n = e.maliciousAddresses.filter((e) => !k.has(e.address));
              if (0 === n.length) return;
              for (const e of n) await m._addBlockedAddress(e);
              l({
                title: "Malicious Crypto Addresses Detected",
                action: `Found ${n.length} malicious addresses on page`,
                data: JSON.stringify(n),
                stationId: m.configuration.stationId,
                updated: new Date().toISOString(),
                created: new Date().toISOString(),
              });
            }
          },
        );
      }
    },
    T = (e = "error") => {
      if (!f || 0 === f.length) return;
      const n =
          "error" === e
            ? {
                bg: "rgba(220, 38, 38, 0.3)",
                bgHover: "rgba(220, 38, 38, 0.5)",
                border: "#dc2626",
                borderAlt: "#ef4444",
                shadow: "rgba(220, 38, 38, 0.8)",
                tooltip: "#dc2626",
              }
            : {
                bg: "rgba(245, 158, 11, 0.25)",
                bgHover: "rgba(245, 158, 11, 0.4)",
                border: "#f59e0b",
                borderAlt: "#fbbf24",
                shadow: "rgba(245, 158, 11, 0.7)",
                tooltip: "#f59e0b",
              },
        t = `supreme-malicious-address-styles-${e}`,
        s = `supreme-malicious-address-${e}`;
      if (!document.getElementById(t)) {
        const r = document.createElement("style");
        ((r.id = t),
          (r.textContent = `\n        .${s} {\n          background: ${n.bg} !important;\n          border: 2px solid ${n.border} !important;\n          border-radius: 4px !important;\n          padding: 2px 4px !important;\n          cursor: ${"error" === e ? "not-allowed" : "help"} !important;\n          position: relative !important;\n          display: inline-block !important;\n          animation: supreme-highlight-${e} 0.6s ease-out, supreme-pulse-${e} 2s infinite 0.6s !important;\n          transition: all 0.3s ease !important;\n          overflow: visible !important;\n          z-index: 1 !important;\n        }\n\n        @keyframes supreme-highlight-${e} {\n          0% {\n            transform: scale(1);\n            background: transparent;\n            border-color: transparent;\n            box-shadow: 0 0 0 0 ${n.border};\n          }\n          50% {\n            transform: scale(1.1);\n            box-shadow: 0 0 20px 5px ${n.border};\n          }\n          100% {\n            transform: scale(1);\n            background: ${n.bg};\n            border-color: ${n.border};\n            box-shadow: 0 0 0 0 ${n.border};\n          }\n        }\n        .${s}:hover {\n          background: ${n.bgHover} !important;\n          box-shadow: 0 0 10px ${n.shadow} !important;\n        }\n\n        /* Tooltip container */\n        .${s}-tooltip {\n          position: fixed !important;\n          bottom: calc(100% + 16px) !important;\n          height: 170px;\n          transform: translateX(-50%) !important;\n          background: linear-gradient(135deg, ${n.tooltip} 0%, ${"error" === e ? "#991b1b" : "#d97706"} 100%) !important;\n          color: white !important;\n          padding: 18px 22px !important;\n          border-radius: 12px !important;\n          opacity: 0;\n          visibility: hidden;\n          pointer-events: none !important;\n          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;\n          z-index: 999999 !important;\n          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5),\n                      0 0 0 1px rgba(255, 255, 255, 0.15) inset,\n                      0 1px 0 0 rgba(255, 255, 255, 0.1) inset !important;\n          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', sans-serif !important;\n          text-align: center !important;\n          min-width: 300px !important;\n          max-width: 340px !important;\n          white-space: normal !important;\n        }\n\n        /* Tooltip arrow */\n        .${s}-tooltip::before {\n          content: '';\n          position: absolute;\n          top: 100%;\n          left: 50%;\n          transform: translateX(-50%);\n          border: 10px solid transparent;\n          border-top-color: ${"error" === e ? "#991b1b" : "#d97706"};\n          filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));\n        }\n\n        /* Show tooltip on hover */\n        .${s}:hover .${s}-tooltip {\n          opacity: 1;\n          visibility: visible;\n          bottom: calc(100% + 20px);\n          transform: translateX(-50%) translateY(-4px);\n          pointer-events: auto;\n        }\n\n        @keyframes supreme-pulse-${e} {\n          0%, 100% { border-color: ${n.border}; }\n          50% { border-color: ${n.borderAlt}; }\n        }\n      `),
          document.head.appendChild(r));
      }
      const r = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_TEXT,
          null,
        ),
        a = [];
      let i;
      for (; (i = r.nextNode()); ) a.push(i);
      f.forEach((n) => {
        const t = new RegExp(
          n.address.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
          "gi",
        );
        a.forEach((r) => {
          const a = r.parentElement;
          if (
            !a ||
            a.classList.contains("supreme-malicious-address-error") ||
            a.classList.contains("supreme-malicious-address-warning")
          )
            return;
          const i = r.textContent || "";
          if (t.test(i)) {
            const t = document.createElement("span");
            ((t.className = s),
              (t.style.position = "relative"),
              (t.style.display = "inline-block"));
            const o = document.createElement("span");
            ((o.textContent = i), t.appendChild(o));
            const d = document.createElement("div");
            ((d.className = `${s}-tooltip`),
              (d.innerHTML = `\n            <div style="font-size: 15px; font-weight: 700; margin-bottom: 8px;">\n              ${"error" === e ? "🚫 MALICIOUS ADDRESS" : "⚠️ SUSPICIOUS ADDRESS"}\n            </div>\n            <div style="font-size: 12px; opacity: 0.9; margin-bottom: 10px; padding: 6px 10px; background: rgba(0,0,0,0.2); border-radius: 6px;">\n              ${n.network} Network\n            </div>\n            <div style="font-size: 12px; line-height: 1.6; margin-bottom: 10px;">\n              ${"error" === e ? "<strong>DO NOT</strong> send cryptocurrency to this address" : "<strong>Use with extreme caution</strong>"}<br/>\n              This address is flagged for ${"error" === e ? "fraudulent activity" : "potential risks"}\n            </div>\n            <div style="font-size: 11px; opacity: 0.8; border-top: 1px solid rgba(255,255,255,0.2); padding-top: 8px; margin-top: 8px;">\n              🛡️ Protected by Guardian WebSafe\n            </div>\n          `),
              document.body.appendChild(d),
              a.replaceChild(t, r),
              (t.onmouseenter = () => {
                const e = t.getBoundingClientRect();
                ((d.style.left =
                  e.left + e.width / 2 - d.offsetWidth / 2 + "px"),
                  (d.style.top = e.top - d.offsetHeight - 8 + "px"),
                  (d.style.opacity = "1"),
                  (d.style.visibility = "visible"));
              }),
              (t.onmouseleave = () => {
                ((d.style.opacity = "0"), (d.style.visibility = "hidden"));
              }));
          }
        });
      });
    };
  return (
    t.useEffect(() => {
      Object.keys(c || {})
        .filter((e) => !n.includes(e))
        .forEach((e) => {
          const n = c?.[e];
          if (
            n?.message?.actionType === a.k16 &&
            (n?.message?.data?.site?.id ||
              n?.message?.data?.addresses?.length) &&
            ["maliciousSite", "maliciousAddresses"].includes(
              n?.message?.data?.type,
            )
          ) {
            if ("maliciousSite" === n?.message?.data?.type)
              (g(n?.message?.data?.site),
                w(!0),
                b(n?.message?.data?.tabId),
                l({
                  title: "Malicious Site Detected",
                  action: "Showing warning to user",
                  data: JSON.stringify(n?.message?.data?.site),
                  siteId: n?.message?.data?.site?.id,
                  stationId: m.configuration.stationId,
                  updated: new Date().toISOString(),
                  created: new Date().toISOString(),
                }));
            else if ("maliciousAddresses" === n?.message?.data?.type) {
              const e = (n?.message?.data?.addresses || []).filter(
                (e) => !k.has(e.address),
              );
              e.length > 0 &&
                (x(e),
                S(!0),
                b(n?.message?.data?.tabId),
                l({
                  title: "Malicious Addresses Detected",
                  action: "Showing warning to user",
                  data: JSON.stringify(e),
                  stationId: m.configuration.stationId,
                  updated: new Date().toISOString(),
                  created: new Date().toISOString(),
                }));
            }
            (n?.sendResponse({ value: "recieved" }), r((n) => [...n, e]));
          }
        });
    }, [c, n, k]),
    t.useEffect(() => {
      if (!e) return;
      let n,
        t = null;
      const s = new Set();
      let r = 0;
      N();
      const a = (e) => {
        setTimeout(() => {
          k?.size || v || (N(), e < 5 && a(e + 1));
        }, 300);
      };
      (a(0),
        (t = new MutationObserver((e) => {
          e.some(
            (e) =>
              "characterData" === e.type ||
              ("childList" === e.type &&
                Array.from(e.addedNodes).some(
                  (e) =>
                    e.nodeType === Node.TEXT_NODE ||
                    (e.nodeType === Node.ELEMENT_NODE && e.textContent),
                )),
          ) &&
            (clearTimeout(n),
            (n = setTimeout(() => {
              if (r >= 5 || v) return void (t && (t.disconnect(), (t = null)));
              const e = document.body.innerText.substring(0, 1e3);
              s.has(e) || (s.add(e), r++, v || N());
            }, 500)));
        })),
        t.observe(document.body, {
          childList: !0,
          subtree: !0,
          characterData: !0,
        }));
      const i = setTimeout(() => {
        t && (t.disconnect(), (t = null));
      }, 1e4);
      return () => {
        (clearTimeout(n), clearTimeout(i), t && t.disconnect());
      };
    }, [e]),
    s.jsxs(s.Fragment, {
      children: [
        y &&
          u &&
          s.jsx(d, {
            site: u,
            onClose: () => {
              (w(!1),
                l({
                  title: "Malicious Site Closed",
                  action: "User closed malicious site",
                  data: JSON.stringify({ url: u?.url }),
                  siteId: u?.id,
                  stationId: m.configuration.stationId,
                  updated: new Date().toISOString(),
                  created: new Date().toISOString(),
                }),
                p(
                  {
                    action: "closeMaliciousTab",
                    data: { tabId: h, url: location.href },
                  },
                  async (e) => {},
                ));
            },
            onWhitelist: async () => {
              if ((w(!1), u)) {
                const e = {
                  id: u.id || `whitelist_${Date.now()}`,
                  url: u.url,
                  addedAt: Date.now(),
                  notes: `Whitelisted by user from malicious site warning (Threat level: ${u.breachLevel})`,
                };
                await m._addWhitelistedSite(e);
              }
              (l({
                title: "Malicious Site Whitelisted",
                action: "User added malicious site to whitelist",
                data: JSON.stringify({ url: u?.url }),
                siteId: u?.id,
                stationId: m.configuration.stationId,
                updated: new Date().toISOString(),
                created: new Date().toISOString(),
              }),
                window.location.reload());
            },
          }),
        v &&
          f.length > 0 &&
          s.jsx(d, {
            addresses: f,
            onClose: () => {
              (S(!1),
                j((e) => {
                  const n = new Set(e);
                  return (f.forEach((e) => n.add(e.address)), n);
                }),
                setTimeout(() => {
                  T("error");
                }, 100),
                l({
                  title: "Malicious Addresses Warning Closed",
                  action:
                    "User acknowledged malicious crypto addresses and chose to stay",
                  data: JSON.stringify({ addresses: f.map((e) => e.address) }),
                  stationId: m.configuration.stationId,
                  updated: new Date().toISOString(),
                  created: new Date().toISOString(),
                }));
            },
            onWhitelist: () => {
              (S(!1),
                j((e) => {
                  const n = new Set(e);
                  return (f.forEach((e) => n.add(e.address)), n);
                }),
                setTimeout(() => {
                  T("warning");
                }, 100),
                l({
                  title: "User Continued With Malicious Addresses",
                  action:
                    "User chose to continue despite malicious addresses warning",
                  data: JSON.stringify({ addresses: f.map((e) => e.address) }),
                  stationId: m.configuration.stationId,
                  updated: new Date().toISOString(),
                  created: new Date().toISOString(),
                }));
            },
            onCloseTab: () => {
              (l({
                title: "Tab Closed Due to Malicious Content",
                action: "User chose to close tab due to malicious addresses",
                data: JSON.stringify({ addresses: f.map((e) => e.address) }),
                stationId: m.configuration.stationId,
                updated: new Date().toISOString(),
                created: new Date().toISOString(),
              }),
                chrome.runtime.sendMessage(
                  { action: "closeMaliciousTab" },
                  (e) => {
                    chrome.runtime.lastError &&
                      console.error(
                        "[Guardian WebSafe] closeMaliciousTab failed:",
                        chrome.runtime.lastError.message,
                      );
                  },
                ));
            },
          }),
      ],
    })
  );
}
function n() {
  const [n, r] = t.useState([]);
  return s.jsx(e, {
    isInitialized: !0,
    handlesMessages: n,
    setHandlesMessages: r,
  });
}
import { r as t, j as s, a as r } from "./s3179d83f-Nb0guQC-.js";
import { A as a } from "./s62d2f2bf-EclByqiu.js";
import { u as i, a as o } from "./s388d7614-D_1LdGfr.js";
import "./sbb2624ba-DNJjhigJ.js";
import "./s9b0fdf4c-HXPLyB1H.js";
const d = ({
  site: e,
  addresses: n,
  onClose: a,
  onWhitelist: i,
  onCloseTab: o,
}) => {
  const [d, c] = t.useState(!1),
    [l, p] = t.useState(!1),
    m = n && n.length > 0,
    u = e && !m;
  t.useEffect(() => {
    setTimeout(() => c(!0), 50);
  }, []);
  const g = () => {
      (c(!1), setTimeout(a, 300));
    },
    h = () => {
      (c(!1), setTimeout(i, 300));
    },
    b = () => {
      switch (
        m
          ? n[0]?.serverData?.breachLevel || "CRITICAL"
          : e?.breachLevel || "CRITICAL"
      ) {
        case "CRITICAL":
        case "HIGH":
        default:
          return "#dc2626";
        case "MEDIUM":
          return "#f59e0b";
        case "LOW":
          return "#3b82f6";
      }
    },
    f = () =>
      m
        ? n[0]?.serverData?.breachLevel || "CRITICAL"
        : e?.breachLevel || "CRITICAL",
    x = s.jsxs(s.Fragment, {
      children: [
        s.jsx("style", {
          children: `\n          .supreme-warning-overlay {\n            position: fixed;\n            top: 0;\n            left: 0;\n            right: 0;\n            bottom: 0;\n            background: rgba(65, 65, 65, 0.5);\n            z-index: 2147483647;\n            display: flex;\n            align-items: center;\n            justify-content: center;\n            opacity: ${d ? 1 : 0};\n            transition: opacity 0.3s ease;\n            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;\n          }\n\n          .supreme-warning-container {\n            background: white;\n            border-radius: 12px;\n            max-width: 600px;\n            width: 90%;\n            max-height: 80vh;\n            overflow: hidden;\n            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);\n            transform: ${d ? "scale(1)" : "scale(0.9)"};\n            transition: transform 0.3s ease;\n          }\n\n          .supreme-warning-header {\n            background: ${b()};\n            padding: 20px 24px;\n            display: flex;\n            align-items: center;\n            justify-content: space-between;\n            color: white;\n          }\n\n          .supreme-warning-header-left {\n            display: flex;\n            align-items: center;\n            gap: 12px;\n          }\n\n          .supreme-logo {\n            font-size: 20px;\n            font-weight: 800;\n            letter-spacing: 1px;\n          }\n\n          .supreme-close-btn {\n            background: rgba(255, 255, 255, 0.2);\n            border: none;\n            color: white;\n            width: 32px;\n            height: 32px;\n            border-radius: 6px;\n            cursor: pointer;\n            font-size: 20px;\n            display: flex;\n            align-items: center;\n            justify-content: center;\n            transition: background 0.2s;\n          }\n\n          .supreme-close-btn:hover {\n            background: rgba(255, 255, 255, 0.3);\n          }\n\n          .supreme-warning-content {\n            padding: 28px 24px;\n            overflow-y: auto;\n            max-height: calc(80vh - 200px);\n          }\n\n          .supreme-badge {\n            display: inline-block;\n            background: ${b()}15;\n            color: ${b()};\n            padding: 6px 12px;\n            border-radius: 6px;\n            font-size: 13px;\n            font-weight: 600;\n            margin-bottom: 16px;\n          }\n\n          .supreme-title {\n            font-size: 28px;\n            font-weight: 700;\n            color: #1a1a1a;\n            left: 0;\n            margin: 0 0 8px 0;\n            display: flex;\n            align-items: center;\n            gap: 12px;\n          }\n\n          .supreme-title-icon {\n            width: 32px;\n            height: 32px;\n            background: ${b()};\n            color: white;\n            border-radius: 50%;\n            display: flex;\n            align-items: center;\n            justify-content: center;\n            font-size: 18px;\n          }\n\n          .supreme-subtitle {\n            color: #666;\n            font-size: 15px;\n            margin-bottom: 24px;\n          }\n\n          .supreme-info-box {\n            background: ${b()}10;\n            border-left: 4px solid ${b()};\n            padding: 16px;\n            border-radius: 6px;\n            margin-bottom: 24px;\n          }\n\n          .supreme-info-title {\n            font-weight: 700;\n            color: ${b()};\n            font-size: 15px;\n            margin-bottom: 8px;\n            display: flex;\n            align-items: center;\n            gap: 8px;\n          }\n\n          .supreme-info-text {\n            color: #333;\n            font-size: 14px;\n            line-height: 1.6;\n          }\n\n          .supreme-section {\n            margin-bottom: 24px;\n          }\n\n          .supreme-section-title {\n            font-size: 16px;\n            font-weight: 700;\n            color: #1a1a1a;\n            margin-bottom: 12px;\n          }\n\n          .supreme-section-content {\n            color: #555;\n            font-size: 14px;\n            line-height: 1.7;\n          }\n\n          .supreme-address-item {\n            background: #f9fafb;\n            border: 1px solid #e5e7eb;\n            border-radius: 8px;\n            padding: 12px;\n            margin-bottom: 10px;\n          }\n\n          .supreme-address-network {\n            font-size: 12px;\n            color: #666;\n            font-weight: 600;\n            margin-bottom: 6px;\n          }\n\n          .supreme-address-value {\n            font-family: 'Courier New', monospace;\n            font-size: 13px;\n            color: #1a1a1a;\n            word-break: break-all;\n            background: white;\n            padding: 8px;\n            border-radius: 4px;\n          }\n\n          .supreme-url-display {\n            background: #f9fafb;\n            border: 1px solid #e5e7eb;\n            border-radius: 8px;\n            padding: 12px;\n            font-family: 'Courier New', monospace;\n            font-size: 14px;\n            color: #1a1a1a;\n            word-break: break-all;\n          }\n\n          .supreme-details-toggle {\n            color: #3b82f6;\n            font-size: 14px;\n            font-weight: 600;\n            cursor: pointer;\n            text-decoration: none;\n            display: inline-flex;\n            align-items: center;\n            gap: 4px;\n            margin-top: 12px;\n          }\n\n          .supreme-details-toggle:hover {\n            text-decoration: underline;\n          }\n\n          .supreme-details-content {\n            margin-top: 16px;\n            padding-top: 16px;\n            border-top: 1px solid #e5e7eb;\n          }\n\n          .supreme-warning-footer {\n            padding: 10px 24px;\n            border-top: 1px solid #e5e7eb;\n            display: flex;\n            gap: 12px;\n            background: #f9fafb;\n          }\n\n          .supreme-btn {\n            flex: 1;\n            padding: 12px 24px;\n            border-radius: 8px;\n            font-size: 15px;\n            font-weight: 600;\n            cursor: pointer;\n            transition: all 0.2s;\n            border: none;\n          }\n\n          .supreme-btn-secondary {\n            background: white;\n            color: #374151;\n            border: 1px solid #d1d5db;\n          }\n\n          .supreme-btn-secondary:hover {\n            background: #f3f4f6;\n            border-color: #9ca3af;\n          }\n\n          .supreme-btn-primary {\n            background: #1f2937;\n            color: white;\n          }\n\n          .supreme-btn-primary:hover {\n            background: #111827;\n          }\n\n          .supreme-threat-badge {\n            display: inline-block;\n            padding: 4px 10px;\n            border-radius: 4px;\n            font-size: 12px;\n            font-weight: 700;\n            text-transform: uppercase;\n            background: ${b()};\n            color: white;\n          }\n        `,
        }),
        s.jsx("div", {
          className: "supreme-warning-overlay",
          children: s.jsxs("div", {
            className: "supreme-warning-container",
            children: [
              s.jsxs("div", {
                className: "supreme-warning-header",
                children: [
                  s.jsxs("div", {
                    className: "supreme-warning-header-left",
                    children: [
                      s.jsxs("div", {
                        className: "supreme-logo",
                        children: ["🛡️ ", "Guardian WebSafe"],
                      }),
                      s.jsx("div", {
                        style: { fontSize: "14px", opacity: 0.9 },
                        children: "Security",
                      }),
                    ],
                  }),
                  m &&
                    s.jsx("button", {
                      className: "supreme-close-btn",
                      onClick: g,
                      children: "×",
                    }),
                ],
              }),
              s.jsxs("div", {
                className: "supreme-warning-content",
                children: [
                  s.jsxs("div", {
                    className: "supreme-badge",
                    children: [
                      "Security",
                      " ",
                      "CRITICAL" === f() || "HIGH" === f()
                        ? "Alert"
                        : "Warning",
                    ],
                  }),
                  s.jsxs("h1", {
                    className: "supreme-title",
                    children: [
                      s.jsx("div", {
                        className: "supreme-title-icon",
                        children: "!",
                      }),
                      u
                        ? "Malicious Site Detected"
                        : "Malicious Crypto Address Detected",
                    ],
                  }),
                  s.jsxs("p", {
                    className: "supreme-subtitle",
                    children: [
                      "Guardian WebSafe",
                      " detected suspicious",
                      u ? "website" : "cryptocurrency address",
                      " activity",
                    ],
                  }),
                  s.jsxs("div", {
                    className: "supreme-info-box",
                    children: [
                      s.jsxs("div", {
                        className: "supreme-info-title",
                        children: [
                          s.jsx("span", { children: "🔗" }),
                          u
                            ? "This site is likely a scam"
                            : `${n.length} malicious ${1 === n.length ? "address" : "addresses"} detected`,
                        ],
                      }),
                      s.jsx("div", {
                        className: "supreme-info-text",
                        children: u
                          ? `The URL ${e?.url} has been flagged as a ${e?.breachLevel?.toLowerCase()} threat.`
                          : `This page contains cryptocurrency ${1 === n.length ? "address" : "addresses"} flagged for fraudulent activity.`,
                      }),
                    ],
                  }),
                  s.jsxs("div", {
                    className: "supreme-section",
                    children: [
                      s.jsx("div", {
                        className: "supreme-section-title",
                        children: "Why did you alert me?",
                      }),
                      s.jsx("div", {
                        className: "supreme-section-content",
                        children: u
                          ? s.jsx(s.Fragment, {
                              children:
                                e?.description ||
                                "This website has been identified as malicious and may attempt to steal your personal information, cryptocurrency, or other sensitive data. The site may use phishing techniques, malware, or other deceptive practices.",
                            })
                          : s.jsxs(s.Fragment, {
                              children: [
                                1 === n.length
                                  ? "This cryptocurrency address has"
                                  : "These cryptocurrency addresses have",
                                " ",
                                "been identified in our database as associated with scams, theft, or fraudulent activity. Sending funds to",
                                " ",
                                1 === n.length
                                  ? "this address"
                                  : "these addresses",
                                " ",
                                "may result in permanent loss of your cryptocurrency.",
                              ],
                            }),
                      }),
                    ],
                  }),
                  s.jsxs("div", {
                    className: "supreme-section",
                    children: [
                      s.jsx("div", {
                        className: "supreme-section-title",
                        children: u ? "Blocked URL" : "Detected Addresses",
                      }),
                      u
                        ? s.jsx("div", {
                            className: "supreme-url-display",
                            children: e?.url,
                          })
                        : n.map((e, n) =>
                            s.jsxs(
                              "div",
                              {
                                className: "supreme-address-item",
                                children: [
                                  s.jsxs("div", {
                                    className: "supreme-address-network",
                                    children: [
                                      e.network,
                                      " (",
                                      e.symbol,
                                      ") •",
                                      " ",
                                      s.jsx("span", {
                                        className: "supreme-threat-badge",
                                        children:
                                          e.serverData?.breachLevel || "HIGH",
                                      }),
                                    ],
                                  }),
                                  s.jsx("div", {
                                    className: "supreme-address-value",
                                    children: e.address,
                                  }),
                                ],
                              },
                              n,
                            ),
                          ),
                    ],
                  }),
                  !l &&
                    s.jsx("a", {
                      className: "supreme-details-toggle",
                      onClick: () => p(!0),
                      children: "Read More →",
                    }),
                  l &&
                    s.jsxs("div", {
                      className: "supreme-details-content",
                      children: [
                        s.jsxs("div", {
                          className: "supreme-section",
                          children: [
                            s.jsx("div", {
                              className: "supreme-section-title",
                              children: u
                                ? "What is a malicious site?"
                                : "What is address poisoning?",
                            }),
                            s.jsx("div", {
                              className: "supreme-section-content",
                              children: u
                                ? s.jsx(s.Fragment, {
                                    children:
                                      "Malicious websites are designed to deceive users into revealing sensitive information such as passwords, private keys, or financial details. These sites often impersonate legitimate services and may install malware on your device. Always verify the authenticity of websites before interacting with them.",
                                  })
                                : s.jsx(s.Fragment, {
                                    children:
                                      "Address poisoning is a type of attack where scammers create addresses that look similar to legitimate ones. They may send small transactions to your wallet hoping you'll accidentally copy and use their malicious address instead of your intended recipient's address. Always double-check addresses before sending cryptocurrency.",
                                  }),
                            }),
                          ],
                        }),
                        s.jsxs("div", {
                          className: "supreme-section",
                          children: [
                            s.jsxs("div", {
                              className: "supreme-section-title",
                              children: ["Threat Level: ", f()],
                            }),
                            s.jsxs("div", {
                              className: "supreme-section-content",
                              children: [
                                e?.created &&
                                  s.jsxs(s.Fragment, {
                                    children: [
                                      "First detected:",
                                      " ",
                                      new Date(e.created).toLocaleDateString(),
                                      s.jsx("br", {}),
                                    ],
                                  }),
                                n &&
                                  n[0]?.serverData?.created &&
                                  s.jsxs(s.Fragment, {
                                    children: [
                                      "First detected:",
                                      " ",
                                      new Date(
                                        n[0].serverData.created,
                                      ).toLocaleDateString(),
                                      s.jsx("br", {}),
                                    ],
                                  }),
                                "This threat has been verified by our security team and added to our database.",
                              ],
                            }),
                          ],
                        }),
                      ],
                    }),
                  s.jsxs("div", {
                    className: "supreme-section-content",
                    style: {
                      marginTop: "20px",
                      fontSize: "13px",
                      color: "#888",
                    },
                    children: [
                      "Continue at your own discretion and only after validating this",
                      " ",
                      u ? "site" : "address",
                      " is genuine.",
                    ],
                  }),
                ],
              }),
              s.jsx("div", {
                className: "supreme-warning-footer",
                children: m
                  ? s.jsxs(s.Fragment, {
                      children: [
                        s.jsx("button", {
                          className: "supreme-btn supreme-btn-secondary",
                          onClick: h,
                          children: "Ignore & Proceed",
                        }),
                        o &&
                          s.jsx("button", {
                            className: "supreme-btn supreme-btn-primary",
                            onClick: () => {
                              setTimeout(() => o(), 1);
                            },
                            children: "Close Tab",
                          }),
                        s.jsx("button", {
                          className: "supreme-btn supreme-btn-primary",
                          onClick: g,
                          children: "I Understand",
                        }),
                      ],
                    })
                  : s.jsxs(s.Fragment, {
                      children: [
                        s.jsx("button", {
                          className: "supreme-btn supreme-btn-secondary",
                          onClick: h,
                          children: "Add to Whitelist",
                        }),
                        s.jsx("button", {
                          className: "supreme-btn supreme-btn-primary",
                          onClick: () => a && setTimeout(() => a(), 1),
                          children: "Exit Site",
                        }),
                      ],
                    }),
              }),
            ],
          }),
        }),
      ],
    });
  return r.createPortal(x, document.body);
};
export { n as default };
