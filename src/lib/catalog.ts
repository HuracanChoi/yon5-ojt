import { useCallback, useEffect, useState } from 'react';
import { type QuizQuestion, type Subject } from '@/mocks/subjects';
import { DEFAULT_COURSES, type Course, type CourseLevel } from '@/lib/courses';
import { getLocalSubjects } from '@/lib/localStore';

export type SubjectGroup = {
  name: string;
  icon: string;
  description: string;
  hasAdvanced: boolean;
  basic: Subject[];
  advanced: Subject[];
  subjects: Subject[];
  questionCount: number;
};

export function subjectsOfLevel(group: SubjectGroup, level: CourseLevel): Subject[] {
  return level === 'advanced' ? group.advanced : group.basic;
}

export function buildSubjectGroups(
  subjects: Subject[],
  courses: Course[] = DEFAULT_COURSES,
): SubjectGroup[] {
  const groups: SubjectGroup[] = courses.map((course) => ({
    name: course.name,
    icon: course.icon,
    description: course.description,
    hasAdvanced: course.hasAdvanced,
    basic: [],
    advanced: [],
    subjects: [],
    questionCount: 0,
  }));

  subjects.forEach((subject) => {
    const name = subject.category.trim() || '공통';
    let group = groups.find((item) => item.name === name);

    if (!group) {
      group = {
        name,
        icon: subject.icon || 'ri-folder-3-line',
        description: '',
        hasAdvanced: false,
        basic: [],
        advanced: [],
        subjects: [],
        questionCount: 0,
      };
      groups.push(group);
    }

    if (subject.level === 'advanced') {
      group.advanced.push(subject);
      group.hasAdvanced = true;
    } else {
      group.basic.push(subject);
    }
    group.subjects.push(subject);
    group.questionCount += subject.questions.length;
  });

  return groups;
}

export type CatalogResult = {
  subjects: Subject[];
  loading: boolean;
  error: string;
  reload: () => void;
};

export function useCatalog(): CatalogResult {
  const [subjects, setSubjects] = useState<Subject[]>(() => getLocalSubjects());
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setSubjects(getLocalSubjects());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { subjects, loading, error: '', reload: load };
}
