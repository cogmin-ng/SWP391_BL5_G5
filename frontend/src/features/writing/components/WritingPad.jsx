import { useRef } from "react";
import styles from "./WritingWorkspace.module.css";
export function WritingPad({ paths, onStroke, ghost, guide, strokeIndex, grid = true }) {
  const ref = useRef(null);
  const current = useRef([]);
  const line = useRef(null);
  const currentGuide = guide?.[strokeIndex];
  const start = currentGuide?.match(/^M\s*([\d.]+)[,\s]+([\d.]+)/);
  function point(e) {
    const r = ref.current.getBoundingClientRect();
    return `${Math.round(((e.clientX - r.left) / r.width) * 400)},${Math.round(((e.clientY - r.top) / r.height) * 400)}`;
  }
  return (
    <svg
      ref={ref}
      className={styles.pad}
      viewBox="0 0 400 400"
      role="img"
      aria-label="Vùng viết bằng chuột, ngón tay hoặc bút"
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        current.current = [point(e)];
        line.current?.setAttribute("points", current.current.join(" "));
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        current.current.push(point(e));
        line.current?.setAttribute("points", current.current.join(" "));
      }}
      onPointerUp={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        e.currentTarget.releasePointerCapture(e.pointerId);
        if (current.current.length > 1) onStroke(current.current.join(" "));
        current.current = [];
        line.current?.setAttribute("points", "");
      }}
      onPointerCancel={() => {
        current.current = [];
        line.current?.setAttribute("points", "");
      }}
    >
      {grid && (
        <path
          d="M200 0V400M0 200H400"
          stroke="var(--border)"
          strokeDasharray="8 8"
        />
      )}
      {guide && (
        <g transform="scale(3.66972477)" aria-hidden="true">
          {guide.map((d, index) => (
            <path key={index} d={d} className={styles.guidePath} />
          ))}
          {currentGuide && (
            <path
              key={strokeIndex}
              d={currentGuide}
              className={styles.activeGuide}
              pathLength="1"
            />
          )}
          {start && (
            <>
              <circle cx={start[1]} cy={start[2]} r="3.7" className={styles.guideDot} />
              <text x={start[1]} y={start[2]} className={styles.guideNumber}>
                {strokeIndex + 1}
              </text>
            </>
          )}
        </g>
      )}
      {ghost && !guide && (
        <text
          x="200"
          y="290"
          textAnchor="middle"
          fontFamily="var(--font-jp)"
          fontSize="240"
          fill="var(--border)"
        >
          {ghost}
        </text>
      )}
      {paths.map((p, i) => (
        <polyline
          key={i}
          points={p}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      <polyline
        ref={line}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
