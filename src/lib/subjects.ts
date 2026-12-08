import { subjects, type Subject } from '@/mocks/subjects';

export function getSubjectById(subjectId: string): Subject | undefined {
  return subjects.find((subject) => subject.id === subjectId);
}

export function getSubjectTitle(subjectId: string): string {
  return getSubjectById(subjectId)?.shortTitle ?? '세부 업무';
}