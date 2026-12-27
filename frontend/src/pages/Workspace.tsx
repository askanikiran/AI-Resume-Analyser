import { useAnalysis } from "./useAnalysis";
import { download } from "../services/download";
import { useState, useEffect, useRef } from "react";
import {
  Routes,
  Route,
  NavLink,
  Link,
  Navigate,
  useNavigate,
  useLocation,
  useParams,
} from "react-router-dom";
import {
  LayoutDashboard,
  FilePlus2,
  FolderOpen,
  Settings,
  Info as InfoIcon,
  CircleHelp,
  LogOut,
  PanelLeft,
  Menu,
  X,
  ArrowRight,
  ArrowUpRight,
  CloudUpload,
  ShieldCheck,
  RefreshCw,
  BriefcaseBusiness,
  FileCheck,
  Download,
  Share2,
  PenLine,
  Trash2,
  Ellipsis,
  ArrowDownUp,
  Search,
  Check,
  Clock,
  ChevronRight,
  ChartNoAxesCombined,
  Trophy,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { toast } from "sonner";
import api, { getApiError } from "../services/api";
import { useAuth } from "../context/authContextValue";
import ThemeToggle from "../components/ThemeToggle";
import ScoreGauge from "../components/ScoreGauge";
import { Skeleton, SkeletonGroup } from "../components/Skeleton";
import SampleGallery from "./SampleGallery";
import Info from "./Info";
import Review from "./Review";
import { Profile, AccountSettings } from "./Profile";
import "../styles/studio.css";
import "../styles/dashboard.css";
import "../styles/ats.css";
import "../styles/upload.css";
import "../styles/reports.css";

export type Report = {
  _id: string;
  createdAt: string;
  fileName: string;
  title?: string;
  source?: string;
  previousScore?: number;
  documentText?: string;
  correctedText?: string;
  correctedScore?: number;
  edits?: {
    start: number;
    end: number;
    reason: string;
    original: string;
    replacement: string;
  }[];
  drafts?: { date: string; text: string; accepted: number[] }[];
  result: {
    score: number;
    rubricVersion?: number;
    summary: string;
    strengths: string[];
    improvements: string[];
    missingKeywords: string[];
    breakdown?: {
      label: string;
      points: number;
      max: number;
      detail: string;
    }[];
  };
};
const links = [
  ["/dashboard", "Dashboard", LayoutDashboard],
  ["/analyse", "New analysis", FilePlus2],
  ["/reports", "My reports", FolderOpen],
  ["/settings", "Settings", Settings],
  ["/about", "About", InfoIcon],
  ["/faq", "Help & FAQs", CircleHelp],
] as const;
const date = (v: string) =>
  new Date(v).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
function Load() {
  return (
    <SkeletonGroup>
      <Skeleton style={{ height: 65 }} />
      <Skeleton style={{ height: 300 }} />
    </SkeletonGroup>
  );
}
function Home({ list }: { list: Report[] }) {
  const go = useNavigate(),
    latest = list[0];
  if (!latest)
    return <SampleGallery hasReports={false} onStart={() => go("/analyse")} />;
  // Compare like-for-like scores; leave previous rubric reports accessible.
  const comparable = list.filter(r => (r.result.rubricVersion ?? 1) === (latest.result.rubricVersion ?? 1));
  const scores = comparable.map((r) => r.result.score),
    delta = comparable[1] ? latest.result.score - comparable[1].result.score : null;
  const series = comparable.slice(0, 6).reverse();
  const time = (v: string) =>
    new Date(v).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  const day = (v: string) =>
    new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const sameDay = series.every(
    (r) => date(r.createdAt) === date(latest.createdAt),
  );
  const values = series.map((r) => r.result.score);
  const low = Math.max(0, Math.floor((Math.min(...values) - 5) / 10) * 10);
  const high = Math.min(100, Math.ceil((Math.max(...values) + 5) / 10) * 10);
  const points = values.map((n, i) => ({
    x: (i * 100) / Math.max(1, series.length - 1),
    y: (100 * (high - n)) / (high - low),
  }));
  const path = points
    .map(({ x, y }, i) => (i ? "L" : "M") + x + " " + y)
    .join(" ");
  return (
    <section className="overview">
      <header>
        <h1>Dashboard</h1>
        <Link className="ctl primary" to="/analyse">
          <FilePlus2 />
          New analysis
        </Link>
      </header>
      <div className="overview-grid">
        <article className="tile featured">
          <header>
            <h2>Latest ATS score</h2>
            {delta !== null && (
              <span
                className={delta >= 0 ? "change" : "change lower"}
                title="Change from the previous comparable report"
              >
                {delta >= 0 ? <TrendingUp /> : <TrendingDown />}
                {delta > 0 ? "+" : ""}
                {delta} pts
              </span>
            )}
          </header>
          <ScoreGauge score={latest.result.score} />
          <strong>{latest.title ?? latest.fileName}</strong>
          <small>
            {date(latest.createdAt)} · {time(latest.createdAt)}
          </small>
          <Link className="ctl" to={"/reports/" + latest._id}>
            View report <ArrowUpRight />
          </Link>
        </article>
        <article className="tile history">
          <header>
            <h2>Score history</h2>
            <small>
              {sameDay
                ? day(latest.createdAt)
                : "Last " + series.length + " reports"}
            </small>
          </header>
          {series.length < 2 ? (
            <p>Analyse another resume to compare your scores using the same scoring rubric.</p>
          ) : (
            <div className="plot">
              {[high, (high + low) / 2, low].map((v, i) => (
                <div key={v} className="guide" style={{ top: i * 50 + "%" }}>
                  <span>{v}</span>
                </div>
              ))}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="underLine" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="var(--brand)" stopOpacity=".33" />
                    <stop
                      offset="1"
                      stopColor="var(--brand)"
                      stopOpacity=".015"
                    />
                  </linearGradient>
                </defs>
                <path d={path + " L100 100 L0 100Z"} fill="url(#underLine)" />
                <path
                  d={path}
                  stroke="var(--brand)"
                  strokeWidth="3"
                  vectorEffect="non-scaling-stroke"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
              {series.map((r, i) => (
                <div
                  className="point"
                  key={r._id}
                  style={{ left: points[i]!.x + "%" }}
                >
                  <Link
                    aria-label={
                      (r.title ?? r.fileName) +
                      " " +
                      date(r.createdAt) +
                      " " +
                      time(r.createdAt) +
                      " score " +
                      r.result.score
                    }
                    style={{ top: points[i]!.y + "%" }}
                    to={"/reports/" + r._id}
                  >
                    <b>{r.result.score}</b>
                    <i />
                    <span>
                      {r.title ?? r.fileName} · {day(r.createdAt)} ·{" "}
                      {time(r.createdAt)}
                    </span>
                  </Link>
                  <small>
                    {sameDay ? time(r.createdAt) : day(r.createdAt)}
                  </small>
                </div>
              ))}
            </div>
          )}
        </article>
        <article className="tile stat">
          <small>
            <Trophy />
            Best score
          </small>
          <strong>{Math.max(...scores)}</strong> / 100
        </article>
        <article className="tile stat">
          <small>
            <ChartNoAxesCombined />
            Average score
          </small>
          <strong>
            {Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}
          </strong>{" "}
          / 100
        </article>
      </div>
      {comparable.length < list.length && <small className="muted">Score statistics use the latest scoring rubric. Older reports remain in My reports.</small>}
      <article className="tile recently">
        <header>
          <h2>Recent reports</h2>
          <Link to="/reports">
            View all <ArrowRight />
          </Link>
        </header>
        {list.slice(0, 3).map((r) => (
          <Link key={r._id} to={"/reports/" + r._id} className="recent-file">
            <FileCheck />
            <b>{r.title ?? r.fileName}</b>
            <small>
              {day(r.createdAt)} · {time(r.createdAt)}
            </small>
            <small>
              {r.drafts?.length ?? 0}{" "}
              {r.drafts?.length === 1 ? "version" : "versions"}
            </small>
            <strong>
              {r.result.score}
              <em>/100</em>
            </strong>
            <ChevronRight />
          </Link>
        ))}
      </article>
    </section>
  );
}
function Library({ list, refresh }: { list: Report[]; refresh: () => void }) {
  const [q, setQ] = useState(""),
    [sort, order] = useState("new"),
    [menu, open] = useState(""),
    [selected, pick] = useState<{ r: Report; remove: boolean }>(),
    [title, name] = useState(""),
    [busy, working] = useState(false);
  useEffect(() => {
    if (!menu) return;
    function outside(e: Event) {
      if (!(e.target as Element)?.closest?.(".report-options")) open("");
    }
    function close(e: KeyboardEvent) {
      if (e.key === "Escape") {
        open("");
        document.getElementById("more-" + menu)?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", close);
    };
  }, [menu]);
  const filtered = list
    .filter((r) =>
      [r.fileName, r.title ?? ""].some((v) =>
        v.toLowerCase().includes(q.trim().toLowerCase()),
      ),
    )
    .sort((a, b) => {
      const diff = Date.parse(b.createdAt) - Date.parse(a.createdAt);
      return sort === "old"
        ? -diff
        : sort === "best"
          ? b.result.score - a.result.score || diff
          : diff;
    });
  function show(r: Report, remove: boolean) {
    open("");
    name(r.title ?? r.fileName);
    pick({ r, remove });
  }
  async function save() {
    if (!selected || busy) return;
    working(true);
    try {
      const url = "/analyses/" + selected.r._id;
      if (selected.remove) await api.delete(url);
      else await api.post(url + "/rename", { title: title.trim() });
      toast.success(selected.remove ? "Report deleted" : "Report renamed");
      pick(undefined);
      refresh();
    } catch (e) {
      toast.error(getApiError(e));
    } finally {
      working(false);
    }
  }
  return (
    <section className="report-list">
      <header>
        <h1>My reports</h1>
        <Link className="ctl primary" to="/analyse">
          <FilePlus2 />
          New analysis
        </Link>
      </header>
      <article className="tile">
        <div className="report-filters">
          <label>
            <Search />
            <input
              type="search"
              aria-label="Search reports"
              placeholder="Search reports or file names"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <label>
            <ArrowDownUp />
            <select
              value={sort}
              aria-label="Sort reports"
              onChange={(e) => order(e.target.value)}
            >
              <option value="new">Newest first</option>
              <option value="old">Oldest first</option>
              <option value="best">Highest score</option>
            </select>
          </label>
        </div>
        <div className="report-cols" aria-hidden="true">
          <span>Report</span>
          <span>Analysed</span>
          <span>Versions</span>
          <span>ATS score</span>
        </div>
        {filtered.map((r, i) => {
          const label = r.title ?? r.fileName;
          const when = new Date(r.createdAt).toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
          });
          const url = "/reports/" + r._id;
          return (
            <div className="report-item" key={r._id}>
              <Link to={url} className="report-cols">
                <span className="report-title">
                  <FileCheck />
                  <span>
                    <b>{label}</b>
                    {r.title && r.title !== r.fileName && (
                      <small>{r.fileName}</small>
                    )}
                  </span>
                </span>
                <small>
                  {date(r.createdAt)} · {when}
                </small>
                <small>
                  {r.drafts?.length ?? 0}{" "}
                  {r.drafts?.length === 1 ? "version" : "versions"}
                </small>
                <strong>
                  {r.result.score}
                  <span>/100</span>
                </strong>
              </Link>
              <div className="report-options">
                <button
                  id={"more-" + r._id}
                  aria-label={"Actions for " + label + " at " + when}
                  aria-expanded={menu === r._id}
                  onClick={() => open(menu === r._id ? "" : r._id)}
                >
                  <Ellipsis />
                </button>
                {menu === r._id && (
                  <div
                    className={i === filtered.length - 1 && i > 0 ? "up" : ""}
                  >
                    <Link to={url}>
                      <ArrowUpRight />
                      Open report
                    </Link>
                    <button onClick={() => show(r, false)}>
                      <PenLine />
                      Rename
                    </button>
                    <button onClick={() => show(r, true)}>
                      <Trash2 />
                      Delete report
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {!filtered.length && (
          <p>
            {q
              ? "No reports match this search."
              : "Your first report will appear here."}
          </p>
        )}
        <footer aria-live="polite">
          {q ? filtered.length + " of " : ""}
          {list.length} saved {list.length === 1 ? "report" : "reports"}
        </footer>
      </article>
      {selected && (
        <Modal
          close={() => {
            if (!busy) pick(undefined);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <h2>{selected.remove ? "Delete report?" : "Rename report"}</h2>
            {selected.remove ? (
              <p>
                “{selected.r.title ?? selected.r.fileName}” and all its saved
                versions will be permanently deleted.
              </p>
            ) : (
              <label>
                Report name
                <input
                  autoFocus
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => name(e.target.value)}
                />
              </label>
            )}
            <button
              className="ctl"
              type="button"
              disabled={busy}
              onClick={() => pick(undefined)}
            >
              Cancel
            </button>
            <button
              className={"ctl " + (selected.remove ? "danger" : "primary")}
              disabled={busy || (!selected.remove && !title.trim())}
            >
              {selected.remove ? (
                <>
                  <Trash2 />
                  Delete report
                </>
              ) : (
                <>
                  <Check />
                  Save name
                </>
              )}
            </button>
          </form>
        </Modal>
      )}
    </section>
  );
}
export function Modal({
  close,
  children,
}: {
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      {children}
    </dialog>
  );
}
export function Running({ cancel }: { cancel: () => void }) {
  const [seconds, set] = useState(0);
  useEffect(() => {
    const t = setInterval(() => set((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <Modal close={cancel}>
      <div className="spinner" />
      <h2>Analysing your resume</h2>
      <p>Preparing your score and writing suggestions.</p>
      <small>
        <Clock />
        {seconds}s elapsed
      </small>
      <button className="ctl danger" onClick={cancel}>
        <X />
        Cancel analysis
      </button>
    </Modal>
  );
}
function Upload({ finish }: { finish: (id: string, cached: boolean) => void }) {
  const { submit } = useAnalysis();
  const [file, set] = useState<File>(),
    [job, setJob] = useState(""),
    [drag, over] = useState(false),
    [busy, run] = useState(false);
  const picker = useRef<HTMLInputElement>(null),
    ctrl = useRef<AbortController | null>(null);
  function choose(files: FileList) {
    const f = files[0];
    if (
      files.length !== 1 ||
      !f ||
      !f.size ||
      f.size > 5242880 ||
      !/[.](pdf|docx)$/i.test(f.name)
    ) {
      toast.error("Choose one PDF or DOCX up to 5 MB.");
      return;
    }
    set(f);
  }
  useEffect(() => {
    function paste(e: ClipboardEvent) {
      if (!busy && e.clipboardData?.files.length) {
        e.preventDefault();
        choose(e.clipboardData.files);
      }
    }
    document.addEventListener("paste", paste);
    return () => document.removeEventListener("paste", paste);
  }, [busy]);
  useEffect(() => () => ctrl.current?.abort(), []);
  async function start(demo = false) {
    if ((!demo && !file) || busy) return;
    const c = new AbortController();
    ctrl.current = c;
    run(true);
    const body = new FormData();
    try {
      let selected = file;
      if (demo) {
        const response = await fetch(import.meta.env.BASE_URL + "Sample.pdf", {
          signal: c.signal,
        });
        if (!response.ok) throw new Error("Missing sample");
        selected = new File([await response.blob()], "Sample.pdf", {
          type: "application/pdf",
        });
      }
      if (!selected) return;
      body.append("resume", selected);
      body.append("jobDescription", demo ? "React, TypeScript, Docker" : job);
      const data = await submit("/analyses", body, c.signal);
      if (data && !c.signal.aborted) finish(data.id, !!data.cached);
    } catch (e) {
      if (!c.signal.aborted) toast.error(getApiError(e));
    } finally {
      run(false);
    }
  }
  return (
    <div className="upload-page">
      <h1>Analyse your resume</h1>
      <p>Get an ATS score and writing suggestions in one report.</p>
      <article className="tile">
        <input
          hidden
          ref={picker}
          type="file"
          accept=".pdf,.docx"
          onChange={(e) => {
            if (e.target.files?.length) choose(e.target.files);
            e.target.value = "";
          }}
        />
        <div className="upload-row">
          <b>Resume</b>
          {!file && !job && (
            <button
              className="sample-link"
              disabled={busy}
              aria-describedby="analysis-data-notice"
              onClick={() => start(true)}
            >
              <FileCheck />
              Try sample resume
            </button>
          )}
        </div>
        <section
          className={
            "file-zone" + (drag ? " hovering" : "") + (file ? " chosen" : "")
          }
          onDragOver={(e) => {
            e.preventDefault();
            over(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null))
              over(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            over(false);
            if (!busy) choose(e.dataTransfer.files);
          }}
        >
          {file ? (
            <>
              <FileCheck />
              <div className="file-info" aria-live="polite">
                <b>{file.name}</b>
                <small>
                  {file.name.split(".").pop()?.toUpperCase()} ·{" "}
                  {Math.ceil(file.size / 1024)} KB ·{" "}
                  {drag ? "Drop to replace" : "Ready to analyse"}
                </small>
              </div>
              <div className="file-tools">
                <button className="ctl" onClick={() => picker.current?.click()}>
                  <RefreshCw />
                  Replace
                </button>
                <button className="ctl danger" onClick={() => set(undefined)}>
                  <X />
                  Cancel upload
                </button>
              </div>
            </>
          ) : (
            <button
              className="browse-zone"
              onClick={() => picker.current?.click()}
            >
              <CloudUpload />
              <b>{drag ? "Drop to select" : "Drop your resume here"}</b>
              <span>
                <strong>Browse files</strong> or paste a copied file
              </span>
              <small>PDF or DOCX · Up to 5 MB</small>
            </button>
          )}
        </section>
        <label htmlFor="role-text" className="role-label">
          <BriefcaseBusiness />
          Job description <span>Optional</span>
        </label>
        <textarea
          id="role-text"
          rows={4}
          maxLength={20000}
          placeholder="Paste the job description to compare your skills with the role."
          value={job}
          onChange={(e) => setJob(e.target.value)}
        />
        <div className="upload-actions">
          <div className="analysis-notice" id="analysis-data-notice">
            <b><ShieldCheck /> AI-powered analysis</b>
            <p>
              Use fictional or fully anonymous documents only. By analysing,
              you confirm there is no personal, sensitive or confidential
              information and agree to external AI processing and possible service review.{" "}
              <Link to="/faq">Data use</Link>
            </p>
          </div>
          <button
            className="ctl primary"
            disabled={!file || busy}
            aria-describedby="analysis-data-notice"
            onClick={() => start()}
          >
            Analyse resume <ArrowRight />
          </button>
        </div>
      </article>
      {busy && <Running cancel={() => ctrl.current?.abort()} />}
    </div>
  );
}
function Details({ r }: { r: Report }) {
  const [pdf, setPdf] = useState<File>();
  async function getPdf(share: boolean) {
    try {
      const file =
        pdf ??
        new File(
          [
            (
              await api.get("/analyses/" + r._id + "/pdf", {
                responseType: "blob",
              })
            ).data,
          ],
          "ResumeAI-" + r._id + ".pdf",
          { type: "application/pdf" },
        );
      setPdf(file);
      if (share && navigator.canShare?.({ files: [file] })) {
        if (!navigator.userActivation.isActive) {
          toast.info("PDF ready. Tap Share report again.");
          return;
        }
        await navigator.share({ files: [file], title: "Resume analysis" });
        return;
      }
      if (share) toast.info("Sharing unavailable. PDF downloaded.");
      download(file, file.name);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      toast.error(
        "PDF or sharing unavailable. Try Download PDF and check the Python installation.",
      );
    }
  }
  const {
    score,
    summary,
    breakdown = [],
    improvements,
    strengths,
    missingKeywords,
  } = r.result;
  const ratios = breakdown.map((row) => row.points / row.max);
  const weak =
    Math.min(...ratios) < Math.max(...ratios)
      ? ratios.indexOf(Math.min(...ratios))
      : -1;
  const count = r.edits?.length ?? 0,
    versions = r.drafts?.length ?? 0;
  const coverage =
    summary.match(
      /^Based on .+? resume lines(?: and .+? job lines)?\. /,
    )?.[0] ?? "";
  return (
    <section className="ats-view">
      <header className="ats-head">
        <div>
          <small>
            <Link to="/reports">My reports</Link>
            <ChevronRight />
            {date(r.createdAt)}
          </small>
          <h1>{r.title ?? r.fileName}</h1>
        </div>
        <div>
          <div className="ats-buttons">
            <button className="ctl" onClick={() => getPdf(true)}>
              <Share2 />
              Share report
            </button>
            <button className="ctl primary" onClick={() => getPdf(false)}>
              <Download />
              Download PDF
            </button>
          </div>
          <small>PDFs may include personal details.</small>
        </div>
      </header>
      <div className="ats-grid">
        <article className="tile ats-main">
          <h2>ATS compatibility score</h2>
          <ScoreGauge score={score} />
          {r.previousScore !== undefined && (
            <small>Previous score · {r.previousScore}/100</small>
          )}
          <p>{summary.slice(coverage.length)}</p>
          {r.documentText ? (
            <Link className="open-review" to="review">
              <PenLine />
              <span>
                Writing review
                <small>
                  {count} {count === 1 ? "suggestion" : "suggestions"} ·{" "}
                  {versions} {versions === 1 ? "version" : "versions"}
                </small>
              </span>
              <ArrowRight />
            </Link>
          ) : (
            <p>Upload this resume again to enable writing review.</p>
          )}
        </article>
        <article className="tile ats-bars">
          <h2>Score breakdown</h2>
          {breakdown.map((row, i) => (
            <details key={row.label} className={i === weak ? "focus-row" : ""}>
              <summary>
                <span>{row.label}</span>
                <strong>
                  {row.points}
                  <em>/{row.max}</em>
                </strong>
                <ChevronRight />
                <span className="meter">
                  <i style={{ width: 100 * ratios[i]! + "%" }} />
                </span>
              </summary>
              <p>{row.detail}</p>
            </details>
          ))}
          {!breakdown.length && <p>No breakdown available for this report.</p>}
          {weak >= 0 && (
            <div className="focus-note">
              <TrendingUp />
              Focus first on {breakdown[weak]!.label.toLowerCase()}
            </div>
          )}
        </article>
        {[improvements, strengths].map((lines, i) => (
          <article className={"tile findings " + (i ? "positive" : "")} key={i}>
            <h2>{i ? "Strengths" : "Priority improvements"}</h2>
            {lines.map((line, n) => (
              <p key={n}>
                {i ? <Check /> : <span>{n + 1}</span>}
                {line}
              </p>
            ))}
            {!lines.length && <p>None recorded.</p>}
          </article>
        ))}
      </div>
      {missingKeywords.length > 0 && (
        <article className="tile terms">
          <h2>Missing keywords</h2>
          {missingKeywords.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </article>
      )}
      <details className="ats-meta">
        <summary>
          <InfoIcon />
          About this estimate
        </summary>
        <p>
          {r.result.rubricVersion === 2 ? "Experience-weighted estimate. " : "Earlier scoring rubric. "}{coverage}The score is based on
          extracted text. Hiring systems may weigh the same resume differently.
        </p>
      </details>
      {r.correctedText && (
        <button
          className="ctl"
          onClick={() =>
            download(new Blob([r.correctedText!]), "legacy-draft.txt")
          }
        >
          Download previous draft
        </button>
      )}
    </section>
  );
}
type Finish = (id: string, cached: boolean) => void;
function ReportPage({
  writing,
  finish,
  refresh,
}: {
  writing?: boolean;
  finish: Finish;
  refresh: () => void;
}) {
  const { id } = useParams();
  const [r, set] = useState<Report>(),
    [error, fail] = useState("");
  useEffect(() => {
    const c = new AbortController();
    api
      .get("/analyses/" + id, { signal: c.signal })
      .then(({ data }) => set(data.analysis))
      .catch((e) => {
        if (!c.signal.aborted) fail(getApiError(e));
      });
    return () => c.abort();
  }, [id]);
  if (error) return <p role="alert">{error}</p>;
  if (!r || r._id !== id) return <Load />;
  return writing && r.documentText ? (
    <Review key={id} report={r} finish={finish} refresh={refresh} />
  ) : (
    <Details key={id} r={r} />
  );
}
function Workspace({
  signOut,
  busyLogout,
}: {
  signOut: () => Promise<void>;
  busyLogout: boolean;
}) {
  const { user } = useAuth(),
    go = useNavigate(),
    { pathname } = useLocation();
  const [mini, toggle] = useState(() => localStorage.getItem("rail") === "1"),
    [list, set] = useState<Report[]>(),
    [error, fail] = useState(""),
    [rev, update] = useState(0),
    [done, complete] = useState("");
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    drawer.current?.close();
  }, [pathname]);
  useEffect(() => {
    const c = new AbortController();
    api
      .get("/analyses", { signal: c.signal })
      .then(({ data }) => {
        set(data.analyses);
        fail("");
      })
      .catch((e) => {
        if (!c.signal.aborted) fail(getApiError(e));
      });
    return () => c.abort();
  }, [rev]);
  function refresh() {
    update((x) => x + 1);
  }
  function finish(id: string, cached: boolean) {
    refresh();
    go("/reports/" + id);
    complete(id);
    if (cached) toast.info("Reused your saved analysis.");
  }
  function rail(compact: boolean, mobile = false) {
    return (
      <div className="rail">
        <div className="rail-top">
          {!compact && (
            <b>
              resumeai<i>.</i>
            </b>
          )}
          <button
            aria-label={mobile ? "Close navigation" : "Toggle navigation"}
            onClick={() => {
              if (mobile) drawer.current?.close();
              else {
                toggle(!mini);
                localStorage.setItem("rail", mini ? "0" : "1");
              }
            }}
          >
            {mobile ? <X /> : <PanelLeft />}
          </button>
        </div>
        <NavLink
          className="identity"
          to="/profile"
          title="My profile"
          aria-label="My profile"
          onClick={() => drawer.current?.close()}
        >
          <span className="initials">
            {(user?.name ?? "U")
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((v) => v[0]?.toUpperCase())
              .join("")}
          </span>
          {!compact && (
            <span>
              {user?.name}
              <small>My profile</small>
            </span>
          )}
        </NavLink>
        {links.map(([path, label, Icon]) => (
          <NavLink
            key={path}
            onClick={() => drawer.current?.close()}
            to={path}
            aria-label={label}
            title={label}
          >
            <Icon />
            {!compact && label}
          </NavLink>
        ))}
        <div className="rail-bottom">
          <ThemeToggle />
          <button
            title="Sign out"
            aria-label="Sign out"
            disabled={busyLogout}
            onClick={() => {
              drawer.current?.close();
              go("/");
              void signOut();
            }}
          >
            <LogOut />
            {!compact && "Sign out"}
          </button>
        </div>
      </div>
    );
  }
  const home = error ? (
    <article className="tile">
      <p>{error}</p>
      <button className="ctl" onClick={refresh}>
        Retry
      </button>
    </article>
  ) : !list ? (
    <Load />
  ) : pathname === "/reports" ? (
    <Library list={list} refresh={refresh} />
  ) : (
    <Home list={list} />
  );
  return (
    <div className={"studio shell " + (mini ? "compact" : "")}>
      <aside>{rail(mini)}</aside>
      <dialog
        className="drawer"
        ref={drawer}
        onClick={(e) => {
          if (e.target === drawer.current) drawer.current.close();
        }}
      >
        {rail(false, true)}
      </dialog>
      <div className="phone">
        <button
          aria-label="Open navigation"
          onClick={() => drawer.current?.showModal()}
        >
          <Menu />
        </button>
        <b>resumeai.</b>
        <ThemeToggle />
      </div>
      <main>
        <Routes>
          <Route path="/dashboard" element={home} />
          <Route path="/analyse" element={<Upload finish={finish} />} />
          <Route path="/reports" element={home} />
          <Route
            path="/reports/:id"
            element={<ReportPage refresh={refresh} finish={finish} />}
          />
          <Route
            path="/reports/:id/review"
            element={<ReportPage writing refresh={refresh} finish={finish} />}
          />
          <Route path="/about" element={<Info faq={false} />} />
          <Route path="/faq" element={<Info faq />} />
          <Route path="/profile" element={<Profile />} />
          <Route
            path="/settings"
            element={
              <AccountSettings signOut={signOut} busyLogout={busyLogout} />
            }
          />
          <Route path="*" element={<Navigate replace to="/dashboard" />} />
        </Routes>
      </main>
      {done && (
        <Modal close={() => complete("")}>
          <Check />
          <h2>Your report is ready</h2>
          <p>
            Review writing suggestions now or return to them from My reports.
          </p>
          <button
            className="ctl primary"
            onClick={() => {
              go("/reports/" + done + "/review");
              complete("");
            }}
          >
            Review now
          </button>
          <button className="ctl" onClick={() => complete("")}>
            Maybe later
          </button>
        </Modal>
      )}
    </div>
  );
}
export default Workspace;
