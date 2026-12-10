import { useRef } from "react";
import { matchesStroke } from "../model/strokeRecognition.js";
import styles from "./WritingWorkspace.module.css";
const scale = 400 / 109;

export function WritingPad({ paths, onStroke, showGuide, guide, strokeIndex, grid = true, disabled }) {
  const ref = useRef(null);
  const current = useRef([]);
  const line = useRef(null);
  const expected = useRef(null);
  const pointer = useRef(null);
  const currentGuide = guide?.[strokeIndex];
  const start = currentGuide?.match(/^M\s*([\d.]+)[,\s]+([\d.]+)/);
  function point(e) {
    const r = ref.current.getBoundingClientRect();
    return {
      x: Math.round(((e.clientX - r.left) / r.width) * 109 * 100) / 100,
      y: Math.round(((e.clientY - r.top) / r.height) * 109 * 100) / 100,
    };
  }
  function draw() {
    line.current?.setAttribute("points", current.current.map(({ x, y }) => `${x},${y}`).join(" "));
  }
  function clear() {
    current.current = [];
    pointer.current = null;
    draw();
  }
  return (
    <svg
      ref={ref}
      className={styles.pad}
      viewBox="0 0 400 400"
      role="img"
      aria-label="Vùng viết bằng chuột, ngón tay hoặc bút"
      onPointerDown={(e) => {
        if (disabled || !currentGuide || pointer.current !== null || e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        pointer.current = e.pointerId;
        current.current = [point(e)];
        draw();
      }}
      onPointerMove={(e) => {
        if (pointer.current !== e.pointerId) return;
        current.current.push(point(e));
        draw();
      }}
      onPointerUp={(e) => {
        if (pointer.current !== e.pointerId) return;
        const points = [...current.current, point(e)];
        clear();
        e.currentTarget.releasePointerCapture(e.pointerId);
        onStroke(points, matchesStroke(points, expected.current));
      }}
      onLostPointerCapture={(e) => {
        if (pointer.current === e.pointerId) clear();
      }}
      onPointerCancel={(e) => {
        if (pointer.current === e.pointerId) clear();
      }}
    >
      {grid && (
        <path
          d="M200 0V400M0 200H400"
          stroke="var(--border)"
          strokeDasharray="8 8"
        />
      )}
      {currentGuide && <path ref={expected} d={currentGuide} visibility="hidden" aria-hidden="true" />}
      {showGuide && guide && (
        <g transform={`scale(${scale})`} aria-hidden="true">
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
      <g transform={`scale(${scale})`} fill="none" stroke="var(--primary)" strokeWidth="1.9"
        strokeLinecap="round" strokeLinejoin="round">
        {paths.map((points, i) => (
          <polyline key={i} points={points.map(({ x, y }) => `${x},${y}`).join(" ")} />
        ))}
        <polyline ref={line} />
      </g>
    </svg>
  );
}
