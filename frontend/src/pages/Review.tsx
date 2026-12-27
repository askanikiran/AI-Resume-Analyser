import { useAnalysis } from "./useAnalysis";
import { download } from "../services/download";
import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Undo2,
  Redo2,
  Check,
  X,
  Bookmark,
  Download,
  RefreshCw,
  ArrowRight,
  FileText,
  PenLine,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import api, { getApiError } from "../services/api";
import "../styles/review.css";
import { Running, type Report } from "./Workspace";

type State = { choices: number[]; custom?: string };
function Review({
  report: r,
  finish,
  refresh,
}: {
  report: Report;
  finish: (id: string, cached: boolean) => void;
  refresh: () => void;
}) {
  const { submit } = useAnalysis();
  const original = r.documentText ?? "";
  const edits = r.edits ?? [];
  // Keep the stored suggestion index for version history. Invalid legacy
  // offsets are hidden instead of slicing into unrelated text.
  const anchored = edits
    .map((e, i) => ({ ...e, i }))
    .filter(
      (e) =>
        Number.isInteger(e.start) &&
        Number.isInteger(e.end) &&
        e.start >= 0 &&
        e.end > e.start &&
        original.slice(e.start, e.end) === e.original,
    )
    .sort((a, b) => a.start - b.start)
    .filter((e, i, all) => i === 0 || e.start >= all[i - 1]!.end);

  const [versions, setVersions] = useState(r.drafts ?? []),
    [past, back] = useState<State[]>([]),
    [future, forward] = useState<State[]>([]),
    [current, set] = useState<State>({ choices: [] }),
    [filter, category] = useState("All"),
    [busy, working] = useState(""),
    [manual, edit] = useState(false),
    [compare, pick] = useState<number>(-1),
    [active, activate] = useState(-1);
  const cancel = useRef<AbortController | null>(null),
    picker = useRef<HTMLInputElement>(null);
  useEffect(() => () => cancel.current?.abort(), []);
  const { choices } = current;
  function move(next: State) {
    back([...past.slice(-49), current]);
    forward([]);
    set(next);
  }
  function choose(i: number, v: number) {
    const copy = [...choices];
    copy[i] = v;
    move({ choices: copy });
  }
  function compose(selection: number[]) {
    let text = original;
    for (let i = anchored.length - 1; i >= 0; i--) {
      const e = anchored[i]!;
      if (selection[e.i] === 1)
        text = text.slice(0, e.start) + e.replacement + text.slice(e.end);
    }
    return text;
  }
  const text = current.custom ?? compose(choices);
  const accepted = anchored.flatMap((e) => (choices[e.i] === 1 ? [e.i] : []));
  const dismissed = anchored.filter((e) => choices[e.i] === 2).length;
  const pending = anchored.length - accepted.length - dismissed;
  const saved = versions.some(
    (v) =>
      v.text === text &&
      JSON.stringify(v.accepted) === JSON.stringify(accepted),
  );
  const visible = anchored.filter(
    (e) => !choices[e.i] && (filter === "All" || e.reason.startsWith(filter)),
  );
  const base = "/analyses/" + r._id;
  async function action(kind: string, file?: File) {
    if (
      !text.trim() ||
      busy ||
      (kind === "Save" && (saved || versions.length >= 20))
    )
      return;
    const c = new AbortController();
    cancel.current = c;
    working(kind);
    try {
      if (kind === "Save") {
        await api.post(base + "/versions", { text, accepted });
        setVersions([
          ...versions,
          { text, accepted, date: new Date().toISOString() },
        ]);
        refresh();
        toast.success("Version saved");
      } else if (kind === "Rescore") {
        const data = await submit(base + "/rescore", { text }, c.signal);
        if (data && !c.signal.aborted) finish(data.id, !!data.cached);
      } else if (file) {
        const body = new FormData();
        body.append("resume", file);
        body.append("report", r._id);
        body.append("text", text);
        const { data } = await api.post("/analyses/export", body, {
          responseType: "blob",
          timeout: 45000,
          signal: c.signal,
        });
        download(data, "revised-" + file.name);
      }
    } catch (e) {
      if (!c.signal.aborted)
        toast.error(
          file
            ? "Could not preserve this layout. Check the original file or download TXT."
            : getApiError(e),
        );
    } finally {
      working("");
    }
  }
  function undo() {
    if (!past.length) return;
    forward([...future, current]);
    set(past.at(-1)!);
    back(past.slice(0, -1));
  }
  function redo() {
    if (!future.length) return;
    back([...past, current]);
    set(future.at(-1)!);
    forward(future.slice(0, -1));
  }
  function focusSuggestion(i: number) {
    category("All");
    activate(i);
    requestAnimationFrame(() => {
      const card = document.getElementById("edit" + i);
      card?.scrollIntoView({
        block: "nearest",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
      card?.focus({ preventScroll: true });
    });
  }
  return (
    <section className="writing-page">
      <header className="writing-head">
        <div>
          <Link className="backlink" to={"/reports/" + r._id}>
            <ArrowLeft />
            Analysis
          </Link>
          <h1>Writing review</h1>
          <p>
            {r.title ?? r.fileName}{" "}
            <span>· Original ATS score {r.result.score}/100</span>
          </p>
        </div>
        <div className="writing-actions">
          <button
            className="ctl"
            disabled={!!busy || !text.trim()}
            aria-describedby="analysis-rescore-notice"
            onClick={() => void action("Rescore")}
          >
            <RefreshCw />
            Reanalyse
          </button>
          <button
            className="ctl primary"
            disabled={!!busy || saved || !text.trim() || versions.length >= 20}
            onClick={() => void action("Save")}
          >
            <Bookmark />
            {busy === "Save"
              ? "Saving…"
              : saved
                ? "Version saved"
                : "Save version"}
          </button>
        </div>
      </header>
      <p className="rescore-notice" id="analysis-rescore-notice">
        By reanalysing, you confirm your draft and role are fictional or fully
        anonymous, contain no personal, sensitive or confidential information,
        and agree to external AI processing and possible service review. <Link to="/faq">Data use</Link>
      </p>
      <div className="review-status tile">
        <div>
          <CheckCircle2 />
          <span>
            <b>{accepted.length}</b> accepted
          </span>
          <span>
            <b>{dismissed}</b> dismissed
          </span>
          <span>
            <b>{pending}</b> pending
          </span>
        </div>
        <div
          className="review-progress"
          role="progressbar"
          aria-label="Reviewed suggestions"
          aria-valuemin={0}
          aria-valuemax={Math.max(1, anchored.length)}
          aria-valuenow={accepted.length + dismissed}
        >
          <i
            style={{
              width: anchored.length
                ? ((accepted.length + dismissed) / anchored.length) * 100 + "%"
                : "0%",
            }}
          />
        </div>
      </div>
      <div className="review-grid">
        <article className="tile review-document">
          <header>
            <div>
              <FileText />
              <b>Resume draft</b>
            </div>
            <div>
              <button
                className="ctl"
                aria-label="Undo"
                title="Undo"
                disabled={!past.length || !!busy}
                onClick={undo}
              >
                <Undo2 />
              </button>
              <button
                className="ctl"
                aria-label="Redo"
                title="Redo"
                disabled={!future.length || !!busy}
                onClick={redo}
              >
                <Redo2 />
              </button>
            </div>
          </header>
          <div className="document-note">
            <small>
              {manual ? "Manual edit mode" : "Resume draft"}
            </small>
            <button onClick={() => edit(!manual)} className="edit-mode">
              <PenLine />
              {manual ? "Preview" : "Edit manually"}
            </button>
          </div>
          {manual ? (
            <textarea
              aria-label="Edit draft"
              maxLength={40000}
              rows={16}
              value={text}
              onChange={(e) => move({ choices, custom: e.target.value })}
            />
          ) : (
            <div className="draft-sheet">
              {current.custom ?? (
                <>
                  {anchored.map((e, index) => (
                    <span key={e.i}>
                      {original.slice(anchored[index - 1]?.end ?? 0, e.start)}
                      {choices[e.i] === 1 ? (
                        <ins>{e.replacement}</ins>
                      ) : choices[e.i] === 2 ? (
                        e.original
                      ) : (
                        <mark
                          className={active === e.i ? "selected" : ""}
                          tabIndex={0}
                          role="button"
                          aria-label={"Review suggestion " + (e.i + 1)}
                          onKeyDown={(ev) => {
                            if (ev.key === "Enter" || ev.key === " ") {
                              ev.preventDefault();
                              focusSuggestion(e.i);
                            }
                          }}
                          onClick={() => focusSuggestion(e.i)}
                        >
                          {e.original}
                        </mark>
                      )}
                    </span>
                  ))}
                  {original.slice(anchored.at(-1)?.end ?? 0)}
                </>
              )}
            </div>
          )}
          <footer>
            Original formatting is retained where supported during export.
          </footer>
        </article>
        <section className="review-feedback">
          <header>
            <h2>
              Suggestions <span>{pending}</span>
            </h2>
          </header>
          {manual || current.custom !== undefined ? (
            <article className="tile">
              <p>
                Manual edits pause sentence highlights. Reanalyse the draft for
                fresh feedback, or use Undo to return.
              </p>
            </article>
          ) : (
            <>
              <label className="review-filter">
                <span>Category</span>
                <select
                  aria-label="Filter corrections"
                  value={filter}
                  onChange={(e) => category(e.target.value)}
                >
                  {[
                    "All",
                    ...new Set(
                      anchored.map((e) => e.reason.split(/ · | — /)[0]),
                    ),
                  ].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              {!visible.length && (
                <article className="tile review-complete">
                  <CheckCircle2 />
                  <b>
                    {pending
                      ? "No more in this category"
                      : "All suggestions reviewed"}
                  </b>
                  <p>
                    {pending
                      ? "Choose another category to continue."
                      : "Save your draft or export your corrected resume."}
                  </p>
                </article>
              )}
              {visible.map((e) => (
                <article
                  key={e.i}
                  id={"edit" + e.i}
                  tabIndex={-1}
                  className={
                    "tile correction " + (active === e.i ? "focused" : "")
                  }
                  onMouseEnter={() => activate(e.i)}
                >
                  <header>
                    <small>
                      <span className="issue-dot" />
                      {e.reason.split(/ · | — /)[0]}
                    </small>
                  </header>
                  <del>{e.original}</del>
                  <ins>{e.replacement || "Remove duplicate line"}</ins>
                  <p>
                    {e.reason.includes(" · ")
                      ? e.reason.slice(e.reason.indexOf(" · ") + 3)
                      : e.reason}
                  </p>
                  <div className="correction-actions">
                    <button
                      className="ctl primary"
                      disabled={!!busy}
                      onClick={() => choose(e.i, 1)}
                    >
                      <Check />
                      Accept
                    </button>
                    <button
                      className="ctl"
                      disabled={!!busy}
                      onClick={() => choose(e.i, 2)}
                    >
                      <X />
                      Dismiss
                    </button>
                  </div>
                </article>
              ))}
            </>
          )}
        </section>
      </div>
      <article className="tile version-panel">
        <header>
          <h2>
            <Clock />
            Versions & export
          </h2>
          <small>{versions.length}/20 saved</small>
        </header>
        <p>
          {versions.length >= 20
            ? "Version limit reached. You can still export your draft."
            : saved
              ? "This draft is saved."
              : "Save your draft to keep it for later."}{" "}
          Choose the original PDF or DOCX for layout-preserving export when
          supported.
        </p>
        <div className="version-actions">
          <button
            className="ctl"
            disabled={!text.trim() || !!busy}
            onClick={() => download(new Blob([text]), "revised.txt")}
          >
            <Download />
            Download TXT
          </button>
          <button
            className="ctl primary"
            disabled={!text.trim() || !!busy}
            onClick={() => picker.current?.click()}
          >
            <Download />
            {busy === "Export" ? "Exporting…" : "Export with original file"}
          </button>
          <input
            hidden
            ref={picker}
            type="file"
            accept=".pdf,.docx"
            onChange={(e) => {
              if (e.target.files?.[0]) void action("Export", e.target.files[0]);
              e.target.value = "";
            }}
          />
        </div>
        {versions.map((v, i) => (
          <div className="version-row" key={i}>
            <div>
              <b>Version {i + 1}</b>
              <small>{new Date(v.date).toLocaleString()}</small>
            </div>
            <button
              className="ctl"
              aria-expanded={compare === i}
              onClick={() => pick(compare === i ? -1 : i)}
            >
              Compare
            </button>
            <button
              className="ctl"
              onClick={() => {
                const c = edits.map((_, j) => (v.accepted.includes(j) ? 1 : 0));
                move({
                  choices: c,
                  custom: v.text === compose(c) ? undefined : v.text,
                });
                edit(false);
                window.scrollTo(0, 0);
              }}
            >
              Restore <ArrowRight />
            </button>
          </div>
        ))}
        {compare >= 0 && (
          <div className="version-compare">
            <div>
              <b>Original</b>
              <p>{original}</p>
            </div>
            <div>
              <b>Version {compare + 1}</b>
              <p>{versions[compare]?.text}</p>
            </div>
          </div>
        )}
      </article>
      {busy === "Rescore" && (
        <Running cancel={() => cancel.current?.abort()} />
      )}
    </section>
  );
}
export default Review;
