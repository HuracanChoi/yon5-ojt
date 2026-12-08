import { BACKUP_COURSES, BACKUP_MEMBERS, BACKUP_SUBJECTS, type LocalMember } from '@/mocks/backupData';
import type { Course } from '@/lib/courses';
import type { Subject } from '@/mocks/subjects';
import type { PracticalRecord } from '@/lib/practicalApi';
import type { QuestionReport } from '@/lib/reportApi';

const COURSES_KEY = 'ojt-local-courses-v1';
const SUBJECTS_KEY = 'ojt-local-subjects-v1';
const MEMBERS_KEY = 'ojt-local-members-v1';
const PRACTICAL_KEY = 'ojt-practical-attempts-v1';
const REPORTS_KEY = 'ojt-local-reports-v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // noop
  }
}

export function getLocalCourses(): Course[] {
  const stored = readJson<Course[] | null>(COURSES_KEY, null);
  return stored && Array.isArray(stored) && stored.length > 0 ? stored : BACKUP_COURSES;
}

export function saveLocalCourses(list: Course[]): void {
  writeJson(COURSES_KEY, list);
}

export function getLocalSubjects(): Subject[] {
  const stored = readJson<Subject[] | null>(SUBJECTS_KEY, null);
  return stored && Array.isArray(stored) ? stored : BACKUP_SUBJECTS;
}

export function saveLocalSubjects(list: Subject[]): void {
  writeJson(SUBJECTS_KEY, list);
}

export function getLocalMembers(): LocalMember[] {
  const stored = readJson<LocalMember[] | null>(MEMBERS_KEY, null);
  return stored && Array.isArray(stored) && stored.length > 0 ? stored : BACKUP_MEMBERS;
}

export function saveLocalMembers(list: LocalMember[]): void {
  writeJson(MEMBERS_KEY, list);
}

export function getLocalReports(): QuestionReport[] {
  return readJson<QuestionReport[]>(REPORTS_KEY, []);
}

export function saveLocalReports(list: QuestionReport[]): void {
  writeJson(REPORTS_KEY, list);
}

export function getLocalPracticalRecords(): PracticalRecord[] {
  try {
    const raw = localStorage.getItem(PRACTICAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{
      id: string;
      score: number;
      total: number;
      basicScore: number;
      basicTotal: number;
      advancedScore: number;
      advancedTotal: number;
      completedAt: string;
    }>;
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      id: item.id,
      score: Number(item.score ?? 0),
      total: Number(item.total ?? 0),
      basicScore: Number(item.basicScore ?? 0),
      basicTotal: Number(item.basicTotal ?? 0),
      advancedScore: Number(item.advancedScore ?? 0),
      advancedTotal: Number(item.advancedTotal ?? 0),
      passed: item.total > 0 && item.score / item.total >= 0.6,
      createdAt: item.completedAt || new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}
