import type { Subject } from '@/mocks/subjects';
import type { Attempt } from '@/lib/quizStore';
import { DEFAULT_COURSES, type Course } from '@/lib/courses';

/**
 * 세부 업무 점수는 문항 수가 적어 편차가 큽니다.
 * 그래서 과정(집품·포장·리빈 등) 단위로 문항을 합산해 정답률을 계산합니다.
 */
export type CourseStat = {
  name: string;
  icon: string;
  hasAdvanced: boolean;
  /** 이 과정에 등록된 세부 업무 수 */
  totalSubjects: number;
  /** 한 번이라도 응시한 세부 업무 수 */
  attemptedSubjects: number;
  /** 이 과정의 전체 문항 수 */
  questionCount: number;
  /** 응시한 문항 수 (최근 응시 기준) */
  answeredCount: number;
  /** 맞힌 문항 수 */
  correctCount: number;
  /** 과정 정답률 (%) */
  accuracy: number;
  /** 세부 업무 응시 완료율 (%) */
  completedPercent: number;
};

export function courseNameOf(subject: Subject): string {
  return (subject.category ?? '').trim() || '공통';
}

/**
 * 과정 목록(고정)과 세부 업무·응시 기록을 합쳐 과정별 점수를 만든다.
 * 등록된 세부 업무가 없는 과정도 0%로 함께 보여 준다.
 */
export function buildCourseStats(
  subjects: Subject[],
  attempts: Attempt[],
  courses: Course[] = DEFAULT_COURSES,
): CourseStat[] {
  const definitions: Array<{ name: string; icon: string; hasAdvanced: boolean }> = courses.map(
    (course) => ({ name: course.name, icon: course.icon, hasAdvanced: course.hasAdvanced }),
  );

  subjects.forEach((subject) => {
    const name = courseNameOf(subject);
    if (!definitions.some((item) => item.name === name)) {
      definitions.push({
        name,
        icon: subject.icon || 'ri-folder-3-line',
        hasAdvanced: subject.level === 'advanced',
      });
    }
  });

  const attemptBySubject = new Map<string, Attempt>();
  attempts.forEach((attempt) => {
    attemptBySubject.set(attempt.subjectId, attempt);
  });

  return definitions.map((definition) => {
    const list = subjects.filter((subject) => courseNameOf(subject) === definition.name);

    let questionCount = 0;
    let answeredCount = 0;
    let correctCount = 0;
    let attemptedSubjects = 0;

    list.forEach((subject) => {
      questionCount += subject.questions.length;
      const attempt = attemptBySubject.get(subject.id);
      if (attempt && attempt.total > 0) {
        attemptedSubjects += 1;
        answeredCount += attempt.total;
        correctCount += attempt.score;
      }
    });

    return {
      name: definition.name,
      icon: definition.icon,
      hasAdvanced: definition.hasAdvanced,
      totalSubjects: list.length,
      attemptedSubjects,
      questionCount,
      answeredCount,
      correctCount,
      accuracy: answeredCount === 0 ? 0 : Math.round((correctCount / answeredCount) * 100),
      completedPercent:
        list.length === 0 ? 0 : Math.round((attemptedSubjects / list.length) * 100),
    };
  });
}

/** 응시 기록이 있는 과정만 정답률이 낮은 순으로 정렬한다. */
export function weakestCourses(stats: CourseStat[]): CourseStat[] {
  return stats
    .filter((stat) => stat.answeredCount > 0)
    .slice()
    .sort((a, b) => a.accuracy - b.accuracy);
}

/** 정답률이 낮은 순으로 몇 번째인지 (1부터). 응시 기록이 없으면 0 */
export function courseWeakRank(stats: CourseStat[], name: string): number {
  const ranked = weakestCourses(stats);
  const index = ranked.findIndex((stat) => stat.name === name);
  return index < 0 ? 0 : index + 1;
}

export type AccuracyTone = 'low' | 'mid' | 'high';

export function accuracyTone(accuracy: number): AccuracyTone {
  if (accuracy < 60) return 'low';
  if (accuracy < 80) return 'mid';
  return 'high';
}

/**
 * 정답률만으로 과정 상태를 구분한다.
 * 100%와 80% 이상은 '부족'이 아니라 안정권으로 취급한다.
 */
export type CourseStanding = 'perfect' | 'stable' | 'watch' | 'weak';

export function courseStanding(accuracy: number): CourseStanding {
  if (accuracy >= 100) return 'perfect';
  if (accuracy >= 80) return 'stable';
  if (accuracy >= 60) return 'watch';
  return 'weak';
}

/**
 * 과정 상태 배지 문구를 만든다. 정답률이 높을 때는 '부족'이라는 표현을 쓰지 않는다.
 * rank는 낮은 정답률 순위(1부터)이다.
 */
export function courseStandingLabel(accuracy: number, rank: number): string {
  const standing = courseStanding(accuracy);
  if (standing === 'perfect') return '만점 과정';
  if (standing === 'stable') return '안정권 과정';
  if (standing === 'watch') return rank === 1 ? '가장 낮은 정답률' : `보완 순위 ${rank}위`;
  return rank === 1 ? '가장 부족한 과정' : `취약 순위 ${rank}위`;
}

export function accuracyBarClass(accuracy: number): string {
  const tone = accuracyTone(accuracy);
  if (tone === 'low') return 'bg-primary-500';
  if (tone === 'mid') return 'bg-accent-500';
  return 'bg-secondary-500';
}

export function accuracyTextClass(accuracy: number): string {
  const tone = accuracyTone(accuracy);
  if (tone === 'low') return 'text-primary-600';
  if (tone === 'mid') return 'text-accent-700';
  return 'text-secondary-700';
}