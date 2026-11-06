// Small labelled retrieval benchmark for src/features/rag. Each question has
// exactly one document that answers it. "keyword" questions reuse words from
// the answer; "paraphrase" questions deliberately avoid them, which is where
// a lexical embedder fails and a semantic one should not. "exact" questions
// hinge on a specific token (room number, status code, file name) — the case
// hybrid search's full-text half is meant to catch.

export type EvalDoc = { id: string; title: string; text: string };
export type EvalQuestion = { question: string; answer: string; kind: "keyword" | "paraphrase" | "exact" };

export const EVAL_DOCS: EvalDoc[] = [
  {
    id: "late-policy",
    title: "Late submission policy",
    text: `Work handed in after the deadline loses 10% of its marks for each day it is late, up to a maximum of five days. After five days the submission receives a mark of zero.

Extensions can be granted for illness or family emergencies if the student contacts the instructor before the deadline and provides supporting documentation such as a doctor's note.`,
  },
  {
    id: "plagiarism",
    title: "Academic integrity",
    text: `Copying another person's work, including code from classmates or the internet, without attribution is plagiarism. All submissions are checked by similarity detection software.

A first offence results in a zero for the assignment and a meeting with the department head. Repeated offences are reported to the university disciplinary board and may lead to suspension.`,
  },
  {
    id: "grading",
    title: "Grading breakdown",
    text: `The final grade is made up of four parts: weekly assignments are worth 40%, the midterm exam 20%, the final project 30%, and class participation 10%.

A total of 50% or higher is required to pass the course. Grades are released through the LMS within two weeks of each assessment.`,
  },
  {
    id: "office-hours",
    title: "Office hours and contact",
    text: `The instructor holds office hours every Tuesday and Thursday from 2pm to 4pm in room B-214. No appointment is needed during those times.

Outside office hours, send questions through the LMS messaging system. Emails are answered within two working days; please do not expect replies on weekends.`,
  },
  {
    id: "sql-joins",
    title: "Week 3: SQL joins",
    text: `An INNER JOIN returns only rows that have matching values in both tables. A LEFT JOIN returns every row from the left table, filling columns from the right table with NULL when there is no match.

Joins are how a relational database combines data that normalization split across tables, for example listing each order together with the name of the customer who placed it.`,
  },
  {
    id: "normalization",
    title: "Week 2: Normalization",
    text: `Normalization organizes tables to reduce redundancy. First normal form requires atomic values in every column. Second normal form removes partial dependencies on a composite key. Third normal form removes transitive dependencies, so non-key columns depend only on the key.

Storing a customer's address on every order row is a classic redundancy that leads to update anomalies when the customer moves.`,
  },
  {
    id: "rest-api",
    title: "Week 5: REST API design",
    text: `Resources are named with plural nouns such as /users and /orders. HTTP methods express the action: GET reads, POST creates, PUT or PATCH updates, and DELETE removes.

Responses use standard status codes: 200 for success, 201 when something was created, 400 for invalid input, 401 when authentication is missing, 404 when the resource does not exist, and 500 for server errors.`,
  },
  {
    id: "auth-jwt",
    title: "Week 6: Authentication with JWT",
    text: `A JSON Web Token is a signed string the server issues after a successful login. The client sends it back in the Authorization header on every request, and the server verifies the signature instead of looking up a session.

Tokens should expire after a short time, be sent only over HTTPS, and never contain secrets such as passwords, because their payload is only encoded, not encrypted.`,
  },
  {
    id: "final-project",
    title: "Final project requirements",
    text: `The final project is a full-stack web application built in teams of two or three. It must include a database with at least three related tables, user login, and a deployed public URL.

Teams present a ten-minute live demo in the last week of the semester and submit a short written report describing their architecture and each member's contribution.`,
  },
  {
    id: "git-workflow",
    title: "Version control workflow",
    text: `Every team project lives in a Git repository. Create a new branch for each feature, commit small focused changes with clear messages, and open a pull request for a teammate to review before merging into main.

Never commit passwords or API keys. Store them in environment variables and list the .env file in .gitignore.`,
  },
];

export const EVAL_QUESTIONS: EvalQuestion[] = [
  // keyword
  { question: "How many marks are lost per day for a late submission?", answer: "late-policy", kind: "keyword" },
  { question: "What happens on a first plagiarism offence?", answer: "plagiarism", kind: "keyword" },
  { question: "How much is the midterm exam worth in the final grade?", answer: "grading", kind: "keyword" },
  { question: "When are the instructor's office hours?", answer: "office-hours", kind: "keyword" },
  { question: "What does a LEFT JOIN return?", answer: "sql-joins", kind: "keyword" },
  { question: "What is third normal form?", answer: "normalization", kind: "keyword" },
  { question: "Which status code means the resource does not exist?", answer: "rest-api", kind: "keyword" },
  { question: "Where does the client send the JSON Web Token?", answer: "auth-jwt", kind: "keyword" },
  { question: "How many tables must the final project database have?", answer: "final-project", kind: "keyword" },
  { question: "Should I open a pull request before merging into main?", answer: "git-workflow", kind: "keyword" },
  { question: "What score do I need to pass the course?", answer: "grading", kind: "keyword" },
  { question: "How do I get an extension on the deadline?", answer: "late-policy", kind: "keyword" },
  // paraphrase — little or no word overlap with the answer
  { question: "My homework is three days overdue, what penalty applies?", answer: "late-policy", kind: "paraphrase" },
  { question: "Can I reuse a friend's solution if I tweak it a bit?", answer: "plagiarism", kind: "paraphrase" },
  { question: "What percentage do weekly tasks contribute to my mark?", answer: "grading", kind: "paraphrase" },
  { question: "Where can I find the teacher in person to ask something?", answer: "office-hours", kind: "paraphrase" },
  { question: "How do I combine customer and order records in one query?", answer: "sql-joins", kind: "paraphrase" },
  { question: "Why shouldn't I repeat the same address on each purchase record?", answer: "normalization", kind: "paraphrase" },
  { question: "Which verb should an endpoint use to remove an item?", answer: "rest-api", kind: "paraphrase" },
  { question: "Is it safe to put the user's password inside the login token?", answer: "auth-jwt", kind: "paraphrase" },
  { question: "How big can my group be for the capstone?", answer: "final-project", kind: "paraphrase" },
  { question: "Where should I keep secret credentials instead of the code repository?", answer: "git-workflow", kind: "paraphrase" },
  { question: "I was sick and couldn't finish on time — what are my options?", answer: "late-policy", kind: "paraphrase" },
  { question: "Will the professor reply to my message on Saturday?", answer: "office-hours", kind: "paraphrase" },
  // exact — a specific code / name / number carries the question
  { question: "What happens in B-214?", answer: "office-hours", kind: "exact" },
  { question: "What does 201 mean?", answer: "rest-api", kind: "exact" },
  { question: "Getting a 401, why?", answer: "rest-api", kind: "exact" },
  { question: "What goes in .gitignore?", answer: "git-workflow", kind: "exact" },
  { question: "Authorization header", answer: "auth-jwt", kind: "exact" },
  { question: "ten-minute demo", answer: "final-project", kind: "exact" },
];
