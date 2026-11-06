import { ADMISSION_EXAM, EXAMS, UNIVERSITY } from "@/features/majors";
import { RecommenderForm } from "./recommender-form";

// Server part: hands the university name and the exam's subject list to the
// client form. Auth is handled by the student layout (students only).
export default function MajorsPage() {
  const exam = EXAMS[ADMISSION_EXAM];
  return (
    <RecommenderForm
      university={UNIVERSITY.name}
      exam={{
        code: ADMISSION_EXAM,
        name: exam.name,
        maxTotalScore: exam.maxTotalScore,
        maxSubjectScore: exam.maxSubjectScore,
        subjects: Object.entries(exam.subjects).map(([code, name]) => ({ code, name })),
      }}
    />
  );
}
