import { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  FileText,
  ScanText,
  Check,
  Target,
  Undo2,
  Upload,
  PenLine,
} from "lucide-react";

import Button from "../components/Button";
import ScoreGauge from "../components/ScoreGauge";

import {
  FADE_UP,
  STAGGER_CONTAINER,
  PAGE_TRANSITION,
} from "../utils/animation";

interface LandingPageProps {
  onAnalyse: () => void;
}

const sectionScores = [
  { label: "Skills", score: 92 },
  { label: "Project impact", score: 71 },
  { label: "Keywords", score: 84 },
  { label: "Formatting", score: 95 },
];

const features = [
  {
    icon: ScanText,
    title: "Understand your ATS score",
    description:
      "Identify missing keywords, formatting issues and sections that need improvement.",
  },
  {
    icon: PenLine,
    title: "Improve your writing",
    description:
      "Correct grammar, remove repeated sentences and strengthen your achievements.",
  },
  {
    icon: Target,
    title: "Match a job description",
    description:
      "Compare your existing skills with the requirements of your target role.",
  },
];

function LandingPage({ onAnalyse }: LandingPageProps) {
  const [accepted, setAccepted] = useState(false);

  return (
    <main id="home" className="landing-page container">
      <section className="hero">
        <motion.div
          className="hero-copy"
          variants={STAGGER_CONTAINER}
          initial="hidden"
          animate="visible"
        >
          <motion.h1
            variants={FADE_UP}
            transition={PAGE_TRANSITION}
          >
            See what your resume
            <span> is missing.</span>
          </motion.h1>

          <motion.p
            variants={FADE_UP}
            transition={PAGE_TRANSITION}
          >
            Check your resume for missing skills, unclear
            bullet points and formatting issues before
            you apply.
          </motion.p>

          <motion.div
            className="hero-actions"
            variants={FADE_UP}
          >
            <Button onClick={onAnalyse}>
              <Upload size={19} strokeWidth={1.7} />
              Analyse my resume
            </Button>

            <a
              href="#sample-report"
              className="text-link"
            >
              Explore sample report
              <ArrowRight size={18} strokeWidth={1.7} />
            </a>
          </motion.div>

          <motion.p
            className="hero-note"
            variants={FADE_UP}
          >
            PDF and DOCX supported. Explore without signing in.
          </motion.p>
        </motion.div>

        <motion.div
          className="hero-preview surface-card"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={PAGE_TRANSITION}
        >
          <div className="preview-header">
            <FileText size={22} strokeWidth={1.7} />

            <div>
              <strong>Software Developer.pdf</strong>
              <p>Example resume analysis</p>
            </div>
          </div>

          <div className="preview-divider" />

          <div className="preview-score">
            <p>Estimated ATS score</p>
            <ScoreGauge score={86} />
            <h3>Room for improvement</h3>
          </div>

          <div className="preview-stats">
            <div>
              <strong>24</strong>
              <p>Skills detected</p>
            </div>

            <div>
              <strong>8</strong>
              <p>Improvements</p>
            </div>
          </div>
        </motion.div>
      </section>

      <section
        id="sample-report"
        className="landing-section"
      >
        <div className="section-heading">
          <h2>Explore a sample report</h2>
          <p>
            See how ResumeAI presents your results.
            All data below is illustrative.
          </p>
        </div>

        <div className="sample-bento">
          <motion.article
            className="surface-card bento-ats"
            whileHover={{ y: -3 }}
          >
            <div className="card-heading">
              <h3>ATS score</h3>
              <ScanText size={21} strokeWidth={1.7} />
            </div>

            <ScoreGauge score={86} />

            <p className="center-text">
              Your resume has a strong foundation.
              Improve project descriptions and keywords.
            </p>
          </motion.article>

          <motion.article
            className="surface-card bento-job"
            whileHover={{ y: -3 }}
          >
            <div className="card-heading">
              <h3>Job compatibility</h3>
              <Target size={21} strokeWidth={1.7} />
            </div>

            <strong className="metric-value">78%</strong>
            <p>Match for Software Developer</p>

            <div className="progress-track">
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: "78%" }}
                viewport={{ once: true }}
                transition={{ duration: 1.4 }}
              />
            </div>
          </motion.article>

          <motion.article
            className="surface-card bento-skills"
            whileHover={{ y: -3 }}
          >
            <div className="card-heading">
              <h3>Skills detected</h3>
              <Check size={21} strokeWidth={1.7} />
            </div>

            <strong className="metric-value">
              24 <small>/ 29</small>
            </strong>

            <p>5 potential skill gaps</p>
          </motion.article>

          <article className="surface-card bento-sections">
            <h3>Section breakdown</h3>

            <div className="section-scores">
              {sectionScores.map(({ label, score }) => (
                <div className="section-score" key={label}>
                  <div className="score-label">
                    <span>{label}</span>
                    <strong>{score}%</strong>
                  </div>

                  <div className="progress-track">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{
                        width: `${score}%`,
                      }}
                      viewport={{ once: true }}
                      transition={{ duration: 1.2 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="surface-card bento-correction">
            <div className="card-heading">
              <h3>Writing improvement</h3>
              <PenLine size={21} strokeWidth={1.7} />
            </div>

            <p>Try accepting a suggested correction.</p>

            <motion.div
              className="correction-example"
              layout
            >
              <p>
                <span
                  className={
                    accepted
                      ? "corrected-text"
                      : "flagged-text"
                  }
                >
                  {accepted
                    ? "Developed"
                    : "Was responsible for making"}
                </span>{" "}
                responsive web applications using React.
              </p>
            </motion.div>

            <div className="suggestion-box">
              <p>
                {accepted
                  ? "Correction applied."
                  : 'Replace weak wording with "Developed".'}
              </p>

              <Button
                variant={accepted ? "secondary" : "primary"}
                onClick={() => setAccepted(!accepted)}
              >
                {accepted ? (
                  <Undo2 size={18} />
                ) : (
                  <Check size={18} />
                )}

                {accepted ? "Undo" : "Accept correction"}
              </Button>
            </div>
          </article>
        </div>
      </section>

      <section
        id="how-it-works"
        className="landing-section"
      >
        <div className="section-heading">
          <h2>How it works</h2>
          <p>
            Understand, improve and tailor your existing resume.
          </p>
        </div>

        <div className="feature-grid">
          {features.map(
            ({ icon: Icon, title, description }) => (
              <motion.article
                className="surface-card feature-card"
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={PAGE_TRANSITION}
                whileHover={{ y: -3 }}
              >
                <Icon size={42} strokeWidth={1.4} />
                <h3>{title}</h3>
                <p>{description}</p>
              </motion.article>
            )
          )}
        </div>
      </section>

      <section className="landing-cta">
        <h2>Ready to review your resume?</h2>

        <Button onClick={onAnalyse}>
          Analyse my resume
          <ArrowRight size={19} />
        </Button>
      </section>

      <footer className="landing-footer">
        <a href="#home" className="wordmark">
          resumeai<span>.</span>
        </a>

        <p>Resume analysis and writing assistance.</p>
      </footer>
    </main>
  );
}

export default LandingPage;