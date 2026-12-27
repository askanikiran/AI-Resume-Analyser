import { useRef, useEffect, useState } from "react";
import { animate, useReducedMotion } from "motion/react";

interface ScoreGaugeProps {
  score: number;
}

function ScoreGauge({ score }: ScoreGaugeProps) {
  const safeScore = Math.max(0, Math.min(100, score));
  const [displayScore, setDisplayScore] = useState(0);
  const current = useRef(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const controls = animate(current.current, safeScore, {
      duration: reducedMotion ? 0 : 1.4,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (value) => {
        current.current = value;
        setDisplayScore(value);
      },
    });

    return () => controls.stop();
  }, [safeScore, reducedMotion]);

  return (
    <div
      className="score-gauge"
      role="img"
      aria-label={`Estimated ATS score: ${safeScore} out of 100`}
    >
      <svg viewBox="0 0 240 140" aria-hidden="true">
        <path
          d="M 20 120 A 100 100 0 0 1 220 120"
          fill="none"
          stroke="var(--border)"
          strokeWidth="13"
          strokeLinecap="round"
        />

        <path
          d="M 20 120 A 100 100 0 0 1 220 120"
          fill="none"
          stroke="var(--brand)"
          strokeWidth="13"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray="100 100"
          strokeDashoffset={100-displayScore}
          opacity={displayScore > 0 ? 1 : 0}
        />
        <text x="120" y="100" textAnchor="middle" fill="var(--text)" fontSize="52" fontWeight="600">{Math.round(displayScore)}</text>
        <text x="120" y="124" textAnchor="middle" fill="var(--text-secondary)" fontSize="15">/ 100</text>
      </svg>
    </div>
  );
}
export default ScoreGauge;
