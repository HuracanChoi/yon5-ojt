import { useCallback, useEffect, useState } from 'react';
import { getLocalCourses } from '@/lib/localStore';
import { BACKUP_COURSES } from '@/mocks/backupData';

export type CourseLevel = 'basic' | 'advanced';

export type CourseDefinition = {
  name: string;
  icon: string;
  description: string;
  hasAdvanced: boolean;
};

export type Course = {
  id: string;
  name: string;
  icon: string;
  description: string;
  hasAdvanced: boolean;
  sortOrder: number;
};

export const DEFAULT_COURSES: Course[] = BACKUP_COURSES;

export const COURSES: CourseDefinition[] = DEFAULT_COURSES.map((c) => ({
  name: c.name,
  icon: c.icon,
  description: c.description,
  hasAdvanced: c.hasAdvanced,
}));

export const COURSE_NAMES: string[] = COURSES.map((course) => course.name);

export function getCourse(name: string): CourseDefinition | undefined {
  return COURSES.find((course) => course.name === name);
}

export type CourseResult = {
  courses: Course[];
  loading: boolean;
  error: string;
  reload: () => void;
};

export function useCourses(): CourseResult {
  const [courses, setCourses] = useState<Course[]>(() => getLocalCourses());
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setCourses(getLocalCourses());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { courses, loading, error: '', reload: load };
}

export function levelLabel(level: CourseLevel): string {
  return level === 'advanced' ? '심화' : '기본';
}

export function toCourseLevel(value: unknown): CourseLevel {
  return value === 'advanced' ? 'advanced' : 'basic';
}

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
