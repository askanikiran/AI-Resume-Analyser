import { useState } from "react";
import { Code2, Cog, ChartColumn, ArrowRight, Upload } from "lucide-react";
import { samples } from "./sampleReports";
import "../styles/samples.css";

const icons = [Code2, Cog, ChartColumn];

function SampleGallery({ onStart, hasReports }: { onStart: () => void; hasReports: boolean }) {
  const [index, setIndex] = useState(0);
  const sample = samples[index]!;
  return (
    <section className="examples" aria-label="Sample analyses">
      <div className="example-top">
        <div>
          <span className="workspace-kicker">Sample reports</span>
          <h1>See what makes a stronger resume</h1>
          <p>Explore an illustrative, fictional example. These reports stay out of your history.</p>
        </div>
        <button className="example-start" onClick={onStart}>
          <Upload size={18} aria-hidden />{hasReports ? "Back to my workspace" : "Analyse my resume"}
        </button>
      </div>
      <div className="example-options" role="group" aria-label="Choose a role">
        {samples.map(({role}, i) => {
          const Icon = icons[i]!;
          return <button key={role} aria-pressed={index === i} onClick={() => setIndex(i)}>
            <Icon size={19} strokeWidth={1.6} aria-hidden />{role}
          </button>;
        })}
      </div>
      <div className="example-grid" key={sample.role}>
        <article className="example-panel">
          <h2>Estimated ATS score</h2>
          <div className="example-numbers" aria-live="polite">
            <div><small>Original</small><strong>{sample.score}</strong></div>
            <ArrowRight aria-hidden />
            <div><small>Revised</small><strong>{sample.updated}</strong></div>
          </div>
          <p>Out of 100 · {sample.role}</p>
          <h3>Missing terms after revision</h3>
          <p>{sample.missing.join(", ") || "All recognized terms matched"}</p>
          <details>
            <summary>Compare score breakdowns</summary>
            {sample.rows.map(row => <div className="example-line" key={row.label}>
              <span>{row.label}</span><b>{row.points} → {row.updated} / {row.max}</b>
            </div>)}
          </details>
        </article>
        <article className="example-panel">
          <h2>One project bullet, rewritten</h2>
          <h3>Original</h3><p>{sample.before}</p>
          <div className="example-edit"><h3>Revised</h3><p>{sample.after}</p></div>
          <p>The revision names the action and measures its impact. Use only numbers you can verify.</p>
          <details>
            <summary>See the job and resume details</summary>
            <h3>Job requirements</h3><p>{sample.job}</p>
            <h3>Skills</h3><p>{sample.skills}</p>
            <h3>Other project bullet</h3><p>{sample.project}</p>
            <p>Both versions include a contact email and an education section.</p>
          </details>
        </article>
      </div>
    </section>
  );
}
export default SampleGallery;
