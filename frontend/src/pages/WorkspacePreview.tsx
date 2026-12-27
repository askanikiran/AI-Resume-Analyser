import { useState } from "react";
import type { DragEvent, FormEvent } from "react";
import { ArrowLeft, FileText, History, UploadCloud, X } from "lucide-react";
import ThemeToggle from "../components/ThemeToggle";
import "../styles/workspace.css";

export default function WorkspacePreview() {
    const [file, setFile] = useState<File | null>(null);
    const [description, setDescription] = useState("");
    const [dragging, setDragging] = useState(false);
    const [notice, setNotice] = useState("");

    function selectFile(next: File | undefined) { if (!next) return; if (!/\.(pdf|docx)$/i.test(next.name)) { setFile(null); setNotice("Choose a PDF or DOCX file."); return; } setFile(next); setNotice(""); }
    function handleDrop(event: DragEvent<HTMLLabelElement>) { event.preventDefault(); setDragging(false); selectFile(event.dataTransfer.files[0]); }
    function handleSubmit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (!file) { setNotice("Choose a PDF or DOCX file first."); return; } setNotice("Analysis is not connected yet. Your file has not been uploaded."); }

    return (
        <main className="workspace">
            <header className="workspace-header">
                <a className="workspace-back" href="/"><ArrowLeft size={18} /> Back to home</a>
                <div className="workspace-brand">Resume<span>AI</span></div>
                <ThemeToggle />
            </header>
            <div className="workspace-shell">
                <div className="workspace-intro"><span className="workspace-kicker">Workspace preview</span><h1>Analyse your resume</h1><p>Get ready to see where your resume shines and where it can improve.</p></div>
                <p className="workspace-preview-note">Frontend preview only. Analysis and saving will be available after the backend is connected.</p>
                <div className="workspace-grid">
                    <form className="workspace-card" onSubmit={handleSubmit}>
                        <div className="workspace-card-heading"><div><span className="workspace-step">01 / RESUME</span><h2>Upload your resume</h2><p>Start with the latest version of your resume.</p></div><FileText size={22} /></div>
                        <label className={`workspace-dropzone ${dragging ? "is-dragging" : ""}`} htmlFor="resume-file" onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={handleDrop}>
                            <UploadCloud size={30} aria-hidden="true" />
                            <strong>Drop your resume here, or <span>browse files</span></strong>
                            <small id="file-hint">PDF or DOCX • Your file stays on this device in preview</small>
                            <input className="workspace-file" id="resume-file" type="file" accept=".pdf,.docx" aria-describedby="file-hint" onChange={(event) => { selectFile(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />
                        </label>
                        {file && <div className="workspace-file-chip"><FileText size={18} /><span>{file.name}</span><button type="button" aria-label="Remove selected file" onClick={() => { setFile(null); setNotice(""); }}><X size={18} /></button></div>}
                        <label className="workspace-field-label" htmlFor="job-description">Job description <span>Optional</span></label>
                        <p className="workspace-field-hint" id="job-hint">Paste a job description to compare your resume against a role.</p>
                        <textarea id="job-description" aria-describedby="job-hint" rows={6} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Paste the role details here..." />
                        <div className="workspace-actions"><button type="submit">Analyse resume</button><span>Preview only • No upload yet</span></div>
                        {notice && <p className="workspace-notice" role="status">{notice}</p>}
                    </form>
                    <aside className="workspace-results" aria-label="Analysis dashboard"><section className="workspace-card workspace-score"><div className="workspace-card-heading"><div><span className="workspace-step">02 / INSIGHTS</span><h2>Your analysis</h2></div><span className="workspace-badge">Not available yet</span></div><div className="workspace-score-empty"><div className="workspace-score-ring"><strong>—</strong><span>/ 100</span></div><div><h3>Your score will appear here</h3><p>Connect the analysis service to see your resume score, strengths and opportunities for improvement.</p></div></div><div className="workspace-insights"><div><span>ATS readiness</span><strong>—</strong></div><div><span>Content quality</span><strong>—</strong></div><div><span>Job match</span><strong>—</strong></div></div></section><section className="workspace-card workspace-history"><div className="workspace-card-heading"><div><span className="workspace-step">03 / ACTIVITY</span><h2>Recent analyses</h2></div><History size={20} aria-hidden="true" /></div><div className="workspace-history-empty"><FileText size={22} aria-hidden="true" /><div><strong>No analyses yet</strong><p>Your analysis history will appear here once saving is connected.</p></div></div></section></aside>
                </div>
            </div>
        </main>
    )
}