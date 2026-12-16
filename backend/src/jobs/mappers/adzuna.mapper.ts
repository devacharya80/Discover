import type { ExperienceLevel, WorkMode, WorkType } from "../../generated/prisma/client.js";

const normalize = (value?: string) => value?.toLowerCase().replace(/[_-]/g, " ").trim() ?? "";

export const mapAdzunaWorkType = (
  contractTime?: string,
  contractType?: string,
  title?: string,
): WorkType => {
  const time = normalize(contractTime);
  const contract = normalize(contractType);
  const jobTitle = normalize(title);

  if (/\bintern(ship)?\b/.test(jobTitle + " " + contract)) return "INTERNSHIP";
  if (jobTitle.includes("freelance") || contract.includes("freelance")) return "FREELANCE";
  if (time === "part time") return "PART_TIME";
  if (time === "contract" || contract === "contract") return "CONTRACT";
  return time === "full time" ? "FULL_TIME" : "UNKNOWN";
};

export const mapAdzunaWorkMode = (description?: string): WorkMode | undefined => {
  if (!description) return undefined;
  const text = description.toLowerCase();
  if (/\b(no|not|non)[ -]+remote/.test(text)) return undefined;
  if (/\bhybrid\b/i.test(text)) return "HYBRID";
  if (/\bremote\b|work[ -]?from[ -]?home|\bwfh\b/i.test(text)) return "REMOTE";
  if (/\bon[ -]?site\b/i.test(text)) return "ON_SITE";
  return undefined;
};

export const mapAdzunaExperienceLevel = (title: string): ExperienceLevel => {
  const normalizedTitle = title.toLowerCase();
  if (/\b(chief|cto|ceo|cfo|coo)\b/.test(normalizedTitle)) return "EXECUTIVE";
  if (/\b(principal|staff|lead)\b/.test(normalizedTitle)) return "LEAD";
  if (/\b(senior|sr\.? )\b/.test(normalizedTitle + " ")) return "SENIOR";
  if (/\b(junior|jr\.? )\b/.test(normalizedTitle + " ")) return "JUNIOR";
  return /\b(entry.level|graduate|fresher)\b/.test(normalizedTitle) ? "ENTRYLEVEL" : "UNKNOWN";
};

const KNOWN_SKILLS = [
  "javascript",
  "typescript",
  "python",
  "java",
  "c++",
  "c#",
  "go",
  "rust",
  "php",
  "react",
  "next.js",
  "angular",
  "vue",
  "node.js",
  "express",
  "nestjs",
  "fastapi",
  "django",
  "spring boot",
  "mongodb",
  "postgresql",
  "mysql",
  "redis",
  "docker",
  "kubernetes",
  "aws",
  "azure",
  "gcp",
  "graphql",
  "rest api",
  "git",
  "linux",
  "machine learning",
  "tensorflow",
  "pytorch",
  "sql",
];

export const extractAdzunaSkills = (title: string, description: string): string[] => {
  const text = (title + " " + description).toLowerCase();
  return KNOWN_SKILLS.filter((skill) => {
    const escapedSkill = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escapedSkill}(?=$|[^a-z0-9])`, "i").test(text);
  }).slice(0, 20);
};

export const parseAdzunaLocation = (displayName: string, area: string[]) => {
  const parts = displayName
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return {
    name: displayName,
    city: area[0] === "India" && area[2] ? area[2] : parts[0] || area.at(-1),
    state: area.length >= 3 ? area[1] : parts[1],
    country: area[0],
  };
};
