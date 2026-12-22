type DiagnosticEntry = {
  time: string;
  type: string;
  message: string;
  source?: string;
  line?: number;
  column?: number;
  stack?: string;
};

const STORAGE_KEY = "crown_bastion_debug_errors_v1";
const MAX_ENTRIES = 30;

function readEntries(): DiagnosticEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DiagnosticEntry[]) : [];
  } catch {
    return [];
  }
}

function errorText(value: unknown): string {
  if (value instanceof Error) {
    return [value.name + ": " + value.message, value.stack || ""]
      .filter(Boolean)
      .join("\n");
  }
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function installDebugDiagnostics() {
  let entries = readEntries();
  let panel: HTMLDivElement | null = null;
  let output: HTMLPreElement | null = null;

  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(-MAX_ENTRIES)));
    } catch {
      // Diagnostics should never interrupt the game if storage is unavailable.
    }
  };

  const render = () => {
    if (!panel || !output) return;
    output.textContent = entries.length
      ? entries.map((entry, index) => {
          const details = [
            `${index + 1}. [${entry.time}] ${entry.type}`,
            entry.message,
            entry.source ? `Source: ${entry.source}` : "",
            entry.line ? `Line: ${entry.line}${entry.column ? `:${entry.column}` : ""}` : "",
            entry.stack || "",
          ].filter(Boolean);
          return details.join("\n");
        }).join("\n\n------------------------------\n\n")
      : "لم يتم تسجيل أخطاء حتى الآن.";
  };

  const ensurePanel = () => {
    if (panel || !document.body) return;
    panel = document.createElement("div");
    panel.id = "crown-debug-diagnostics";
    panel.style.cssText = [
      "position:fixed",
      "inset:8px",
      "z-index:2147483647",
      "display:none",
      "background:#171717",
      "color:#fff",
      "border:2px solid #ff5252",
      "border-radius:10px",
      "padding:12px",
      "box-sizing:border-box",
      "font:14px/1.45 monospace",
      "direction:ltr",
      "text-align:left",
      "overflow:hidden",
      "box-shadow:0 0 0 9999px rgba(0,0,0,.72)"
    ].join(";");

    const heading = document.createElement("div");
    heading.textContent = "GAME DIAGNOSTICS — JavaScript errors";
    heading.style.cssText = "font-weight:bold;color:#ff7777;margin-bottom:8px";

    const note = document.createElement("div");
    note.textContent = "أُوقف اللعب مؤقتاً؟ هذه الرسائل محفوظة حتى بعد إعادة تحميل الصفحة.";
    note.style.cssText = "font:13px sans-serif;margin-bottom:8px;direction:rtl;text-align:right";

    output = document.createElement("pre");
    output.style.cssText = "white-space:pre-wrap;overflow:auto;max-height:70%;margin:0;padding:8px;background:#252525;border-radius:6px;user-select:text;";

    const controls = document.createElement("div");
    controls.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-top:10px";

    const makeButton = (label: string, action: () => void) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.style.cssText = "padding:10px 14px;border:0;border-radius:6px;background:#eee;color:#111;font-weight:bold";
      button.addEventListener("click", action);
      return button;
    };

    controls.append(
      makeButton("نسخ التقرير", async () => {
        const report = output?.textContent || "";
        try {
          await navigator.clipboard.writeText(report);
          alert("تم نسخ التقرير. أرسله في المحادثة.");
        } catch {
          if (!output) return;
          const range = document.createRange();
          range.selectNodeContents(output);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
          alert("تم تحديد التقرير. اضغط مطولاً ثم اختر نسخ.");
        }
      }),
      makeButton("إخفاء", () => {
        if (panel) panel.style.display = "none";
      }),
      makeButton("مسح السجل", () => {
        entries = [];
        save();
        render();
      })
    );

    panel.append(heading, note, output, controls);
    document.body.appendChild(panel);
    render();
  };

  const record = (entry: Omit<DiagnosticEntry, "time">) => {
    entries.push({ time: new Date().toISOString(), ...entry });
    entries = entries.slice(-MAX_ENTRIES);
    save();
    ensurePanel();
    if (panel) panel.style.display = "block";
    render();
  };

  window.addEventListener("error", (event) => {
    const e = event as ErrorEvent;
    record({
      type: "window.error",
      message: e.message || "Unknown JavaScript error",
      source: e.filename,
      line: e.lineno,
      column: e.colno,
      stack: e.error instanceof Error ? e.error.stack : undefined,
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    const rejection = event as PromiseRejectionEvent;
    record({
      type: "unhandledrejection",
      message: errorText(rejection.reason),
      stack: rejection.reason instanceof Error ? rejection.reason.stack : undefined,
    });
  });

  const originalConsoleError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    originalConsoleError(...args);
    record({
      type: "console.error",
      message: args.map(errorText).join(" "),
    });
  };

  return {
    reportReactError(error: unknown, componentStack?: string) {
      record({
        type: "react.error-boundary",
        message: errorText(error),
        stack: componentStack,
      });
    },
  };
}
