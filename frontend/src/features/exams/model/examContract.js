/** @typedef {{id:string,mode:'practice'|'mock',status:'IN_PROGRESS'|'SUBMITTED'|'ABANDONED',section:number,deadline:string|null}} ExamAttempt */
/** Provisional UI methods: listExams, getExam, startExam, getAttempt, saveExamAnswer, submitSection, abandonExam. No approved backend DTO. */
export function scoreExam(sections, questions, answers) {
  const counts = sections.map((s) => ({
    total: s.questionIds.length,
    correct: s.questionIds.filter(
      (id) => answers[id] === questions.find((q) => q.id === id)?.correct,
    ).length,
  }));
  const first = Math.round(
    ((counts[0].correct + counts[1].correct) /
      (counts[0].total + counts[1].total)) *
      120,
  );
  const listening = Math.round((counts[2].correct / counts[2].total) * 60);
  return { counts, first, listening, total: first + listening };
}
export function isPassed(result, level) {
  return (
    result.total >= (level === "N4" ? 90 : 80) &&
    result.first >= 38 &&
    result.listening >= 19
  );
}
