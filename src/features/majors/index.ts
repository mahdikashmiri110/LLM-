// Public surface of the major recommender. Pages and API routes import from
// here; scripts may import the individual modules directly.
export { recommend, type RecommendResult, type ProgramResult, type Source, type RecommendStatus } from "./recommend";
export { recommendRequestSchema, studentProfileSchema, type RecommendRequest, type StudentProfile } from "./profile";
export { EXAMS, subjectName } from "./subjects";
export { SUPPORTED_LANGUAGES, UNIVERSITY, ADMISSION_EXAM, ADMISSION_YEAR, type Language } from "./config";
