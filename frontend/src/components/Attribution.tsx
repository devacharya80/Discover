import type { Job } from "../types/job.type";
export default function Attribution({ job }: { job: Job }) {
  if (job.source !== "EXTERNAL") return null;
  return job.externalJob?.provider === "ADZUNA" ? (
    <a className="provider" href="https://www.adzuna.co.uk/" target="_blank" rel="noopener noreferrer">
      Adzuna
    </a>
  ) : (
    <p>External listing / {job.externalJob?.provider}</p>
  );
}
