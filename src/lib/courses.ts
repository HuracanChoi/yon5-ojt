import { useCallback, useEffect, useState } from 'react';
import { isBackendReady, supabase } from '@/lib/supabase';

export type CourseLevel = 'basic' | 'advanced';

export type CourseDefinition = {
  name: string;
  icon: string;
  description: string;
  hasAdvanced: boolean;
};

/**
 * 서버에 과정 정보가 아직 없을 때 쓰는 기본 목록.
 * 매니저가 '과정 관리'에서 이름·설명·아이콘을 바꾸면 서버 값이 우선한다.
 */
export const COURSES: CourseDefinition[] = [
  {
    name: '공통',
    icon: 'ri-shield-check-line',
    description: '모든 업무에 공통으로 적용되는 기본 규칙과 안전 기준을 확인합니다.',
    hasAdvanced: true,
  },
  {
    name: '간접',
    icon: 'ri-route-line',
    description: '간접 업무 구역의 작업 절차와 확인 기준을 확인합니다.',
    hasAdvanced: true,
  },
  {
    name: '집품',
    icon: 'ri-shopping-basket-2-line',
    description: '집품 동선과 상품 확인, 오출고를 막는 기준을 확인합니다.',
    hasAdvanced: true,
  },
  {
    name: '리빈',
    icon: 'ri-arrow-left-right-line',
    description: '리빈 작업의 흐름과 재분배 기준, 오류 예방 방법을 확인합니다.',
    hasAdvanced: true,
  },
  {
    name: '포장',
    icon: 'ri-archive-2-line',
    description: '포장 규격과 검수, 파손 방지 기준을 확인합니다.',
    hasAdvanced: true,
  },
  {
    name: '특수 간접 (PS)',
    icon: 'ri-flashlight-line',
    description: 'PS 특수 간접 구역의 작업 기준과 예외 처리를 확인합니다.',
    hasAdvanced: false,
  },
  {
    name: '특수 간접 (재진열)',
    icon: 'ri-layout-grid-line',
    description: '재진열 업무의 우선순위와 진열 기준을 확인합니다.',
    hasAdvanced: false,
  },
];

export const COURSE_NAMES: string[] = COURSES.map((course) => course.name);

export function getCourse(name: string): CourseDefinition | undefined {
  return COURSES.find((course) => course.name === name);
}

export type Course = {
  id: string;
  name: string;
  icon: string;
  description: string;
  hasAdvanced: boolean;
  sortOrder: number;
};

export const DEFAULT_COURSES: Course[] = COURSES.map((course, index) => ({
  id: `default-course-${index + 1}`,
  name: course.name,
  icon: course.icon,
  description: course.description,
  hasAdvanced: course.hasAdvanced,
  sortOrder: index + 1,
}));

type CourseRow = {
  id: string | null;
  name: string | null;
  icon: string | null;
  description: string | null;
  has_advanced: boolean | null;
  sort_order: number | null;
};

export type CourseResult = {
  courses: Course[];
  loading: boolean;
  error: string;
  reload: () => void;
};

/** 화면에 보여 줄 과정 목록을 서버에서 읽어 온다. */
export function useCourses(): CourseResult {
  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!isBackendReady) {
      setCourses(DEFAULT_COURSES);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data, error: queryError } = await supabase
        .from('courses')
        .select('*')
        .order('sort_order', { ascending: true });
      if (queryError) throw queryError;

      const rows = (data ?? []) as CourseRow[];
      const list = rows
        .filter((row) => row.name && row.name.trim().length > 0)
        .map((row, index) => ({
          id: row.id ?? `course-${index}`,
          name: (row.name ?? '').trim(),
          icon: row.icon || 'ri-folder-3-line',
          description: row.description ?? '',
          hasAdvanced: row.has_advanced !== false,
          sortOrder: Number(row.sort_order ?? index + 1),
        }));

      setCourses(list.length > 0 ? list : DEFAULT_COURSES);
      setError('');
    } catch {
      setCourses(DEFAULT_COURSES);
      setError('과정 정보를 불러오지 못했어요.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { courses, loading, error, reload: load };
}

export function levelLabel(level: CourseLevel): string {
  return level === 'advanced' ? '심화' : '기본';
}

export function toCourseLevel(value: unknown): CourseLevel {
  return value === 'advanced' ? 'advanced' : 'basic';
}

/** 과정 관리 화면에서 고를 수 있는 아이콘 목록. */
export const COURSE_ICONS: string[] = [
  'ri-shield-check-line',
  'ri-route-line',
  'ri-shopping-basket-2-line',
  'ri-arrow-left-right-line',
  'ri-archive-2-line',
  'ri-flashlight-line',
  'ri-layout-grid-line',
  'ri-folder-3-line',
  'ri-truck-line',
  'ri-box-3-line',
  'ri-stack-line',
  'ri-store-2-line',
  'ri-file-list-3-line',
  'ri-building-2-line',
];