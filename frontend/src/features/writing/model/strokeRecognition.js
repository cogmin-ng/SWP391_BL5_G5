const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const samples = 24;

// shortcut: the tolerances are heuristic until calibrated with real handwriting samples.
export function matchesStroke(points, guide) {
  if (!guide || points.length < 2) return false;
  const length = guide.getTotalLength();
  const distances = [0];
  for (let index = 1; index < points.length; index++) {
    distances.push(distances[index - 1] + distance(points[index - 1], points[index]));
  }
  const drawnLength = distances.at(-1);
  if (length <= 0 || drawnLength < length * 0.5 || drawnLength > length * 1.8) return false;

  const tolerance = Math.min(19, Math.max(5, length * 0.32));
  const start = guide.getPointAtLength(0);
  const end = guide.getPointAtLength(length);
  const startError = distance(points[0], start);
  const endError = distance(points.at(-1), end);
  if (startError > tolerance || endError > tolerance) return false;
  if (distance(start, end) > length * 0.2 &&
      startError + endError > distance(points[0], end) + distance(points.at(-1), start)) return false;

  // Compare equally spaced points along each path, regardless of drawing speed.
  let segment = 1;
  let error = 0;
  for (let sample = 1; sample < samples; sample++) {
    const fraction = sample / samples;
    const offset = drawnLength * fraction;
    while (distances[segment] < offset) segment++;
    const from = points[segment - 1];
    const to = points[segment];
    const part = (offset - distances[segment - 1]) / (distances[segment] - distances[segment - 1]);
    error += distance({ x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part },
      guide.getPointAtLength(length * fraction));
  }
  return error / (samples - 1) <= tolerance * 0.58;
}
