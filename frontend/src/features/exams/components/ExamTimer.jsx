import { useEffect, useState } from "react";

export function ExamTimer({ deadline, now, onExpire }) {
  const [end] = useState(() => performance.now() + Date.parse(deadline) - Date.parse(now));
  const [remaining, setRemaining] = useState(() => end - performance.now());

  useEffect(() => {
    const timer = setInterval(() => setRemaining(end - performance.now()), 250);
    return () => clearInterval(timer);
  }, [end]);

  const seconds = Math.max(0, Math.ceil(remaining / 1000));
  useEffect(() => {
    if (seconds === 0) onExpire();
  }, [seconds, onExpire]);

  return (
    <p role="timer" aria-label="Thời gian còn lại">
      Còn lại
      <strong>
        {String(Math.floor(seconds / 60)).padStart(2, "0")}:
        {String(seconds % 60).padStart(2, "0")}
      </strong>
    </p>
  );
}
