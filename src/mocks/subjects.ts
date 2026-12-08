import type { CourseLevel } from '@/lib/courses';
import { BACKUP_SUBJECTS } from '@/mocks/backupData';

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  image?: string;
  imageAlt?: string;
  imagePath?: string;
};

export type Subject = {
  id: string;
  title: string;
  shortTitle: string;
  category: string;
  level: CourseLevel;
  icon: string;
  description: string;
  badge: string;
  image: string;
  imageAlt: string;
  estimatedMinutes: number;
  questions: QuizQuestion[];
};

export const subjects: Subject[] = BACKUP_SUBJECTS;
