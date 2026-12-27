import { ScanSearch, PenLine, History } from "lucide-react";
import { Link } from "react-router-dom";
const items = [
  [
    "What does ResumeAI check?",
    "Relevant work or practical experience, qualifications, role-specific keywords, achievements and professional writing. For entry-level applicants, internships and substantial projects receive credit.",
  ],
  [
    "Is this an employer’s ATS score?",
    "No. It is a rubric estimate. Each report identifies the scoring method. Your results may differ across employers.",
  ],
  [
    "Which files work?",
    "Upload a text-based PDF or DOCX up to 5 MB. Convert scans to searchable text first.",
  ],
  [
    "Do I need a job description?",
    "No. With a description, the app compares recognized role terms and skills. Only the eligible excerpts contribute to your score.",
  ],
  [
    "How is my resume used?",
    "Choosing Analyse allows eligible resume and role text to be processed by an external AI service. Use only fictional or fully anonymous documents without personal, sensitive or confidential information. Screening cannot guarantee anonymity. The provider may review free-tier inputs and outputs to improve its services. See the linked data-use terms.",
  ],
  [
    "Where is my information saved?",
    "Your account stores the extracted text, job description, file name, results and saved drafts. Delete a report in My reports to remove its versions too.",
  ],
  [
    "What happens if I cancel?",
    "The browser stops waiting. A request already processed may still consume quota or appear in My reports.",
  ],
  [
    "Can I undo an edit?",
    "Yes. Use Undo and Redo in Writing review. Save a version before leaving to keep your changes.",
  ],
  [
    "Will my formatting stay intact?",
    "For supported edits, upload the same original file again to export. Longer lines or complex styles may prevent export. TXT is always available for saved drafts.",
  ],
  [
    "How do I share a report?",
    "Open the report and select Share. If sharing is unavailable, download the PDF and attach it yourself. It may contain personal details.",
  ],
];
export default function Info({ faq }: { faq: boolean }) {
  return (
    <section className="info">
      <small>ResumeAI / {faq ? "Support" : "About"}</small>
      <h1>{faq ? "Frequently asked questions" : "Make each line count."}</h1>
      {faq ? (
        items.map(([q, a]) => (
          <details className="tile" key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
            {q === "How is my resume used?" && (
              <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">
                AI service data-use terms
              </a>
            )}
          </details>
        ))
      ) : (
        <>
          <p>
            ResumeAI helps students and professionals turn a job description and
            a resume into a practical revision plan. You decide which changes
            represent your work accurately.
          </p>
          <article className="tile">
            <ScanSearch />
            <h2>See the evidence</h2>
            <p>
              Compare the skills you list with the role and see where points
              came from.
            </p>
          </article>
          <article className="tile">
            <PenLine />
            <h2>Review each change</h2>
            <p>
              Check flagged lines in context. Keep the facts and your own voice.
            </p>
          </article>
          <article className="tile">
            <History />
            <h2>Follow your progress</h2>
            <p>
              Save drafts and compare reports over time. An estimate cannot
              predict a hiring decision.
            </p>
          </article>
          <p>
            Designed and developed by Kiranteja Askani ·{" "}
            <Link to="/faq">Read the FAQs</Link>
          </p>
        </>
      )}
    </section>
  );
}
