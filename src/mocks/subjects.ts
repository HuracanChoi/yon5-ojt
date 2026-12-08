import type { CourseLevel } from '@/lib/courses';

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  image?: string;
  imageAlt?: string;
  /** 보관함에 저장된 원본 경로. 수정 시 그대로 다시 저장하기 위해 보관한다. */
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

/**
 * 기본 예시 데이터는 모두 정리했다.
 * 실제 세부 업무와 문제는 매니저가 문제 관리 화면에서 등록한다.
 */
export const subjects: Subject[] = [];