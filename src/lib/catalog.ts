import { useCallback, useEffect, useState } from 'react';
import { isBackendReady, supabase } from '@/lib/supabase';
import { subjects as fallbackSubjects, type QuizQuestion, type Subject } from '@/mocks/subjects';
import { DEFAULT_COURSES, type Course, type CourseLevel, toCourseLevel } from '@/lib/courses';

type SubjectRow = {
  id: string;
  title: string;
  short_title: string | null;
  category: string | null;
  level: string | null;
  icon: string | null;
  description: string | null;
  badge: string | null;
  image: string | null;
  image_alt: string | null;
  estimated_minutes: number | null;
  sort_order: number | null;
};

type QuestionRow = {
  id: string;
  subject_id: string;
  question: string;
  choices: unknown;
  answer_index: number | null;
  explanation: string | null;
  image_path: string | null;
  sort_order: number | null;
};

const IMAGE_BUCKET = 'question-images';

function isRemoteUrl(value: string): boolean {
  return /^https?:\/\//i.test(value) || value.startsWith('data:');
}

async function resolveImageUrls(rows: QuestionRow[]): Promise<Record<string, string>> {
  const paths = rows
    .map((row) => row.image_path)
    .filter((path): path is string => Boolean(path) && !isRemoteUrl(path as string));

  if (paths.length === 0) return {};

  const map: Record<string, string> = {};
  try {
    const { data } = await supabase.storage.from(IMAGE_BUCKET).createSignedUrls(paths, 3600);
    ((data ?? []) as Array<{ path?: string; signedUrl?: string }>).forEach((item) => {
      if (item.path && item.signedUrl) map[item.path] = item.signedUrl;
    });
  } catch {
    return map;
  }
  return map;
}

function toQuestion(row: QuestionRow, imageUrl: string | undefined): QuizQuestion {
  const choices = Array.isArray(row.choices)
    ? (row.choices as unknown[]).map((choice) => String(choice ?? ''))
    : [];

  return {
    id: row.id,
    question: row.question,
    options: choices,
    answerIndex: Number(row.answer_index ?? 0),
    explanation: row.explanation ?? '',
    image: imageUrl,
    imageAlt: imageUrl ? '문제 참고 이미지' : undefined,
    imagePath: row.image_path ?? undefined,
  };
}

async function fetchCatalog(): Promise<Subject[]> {
  const { data: subjectRows, error: subjectError } = await supabase
    .from('subjects')
    .select('*')
    .order('sort_order', { ascending: true });
  if (subjectError) throw subjectError;

  const { data: questionRows, error: questionError } = await supabase
    .from('questions')
    .select('*')
    .order('sort_order', { ascending: true });
  if (questionError) throw questionError;

  const rows = (subjectRows ?? []) as SubjectRow[];
  const questions = (questionRows ?? []) as QuestionRow[];
  if (rows.length === 0) return [];

  const signed = await resolveImageUrls(questions);
  const bySubject = new Map<string, QuizQuestion[]>();

  questions.forEach((row) => {
    const imageUrl = row.image_path
      ? isRemoteUrl(row.image_path)
        ? row.image_path
        : signed[row.image_path]
      : undefined;
    const list = bySubject.get(row.subject_id) ?? [];
    list.push(toQuestion(row, imageUrl));
    bySubject.set(row.subject_id, list);
  });

  return rows.map((row) => {
    const level = toCourseLevel(row.level);
    return {
      id: row.id,
      title: row.title,
      shortTitle: row.short_title || row.title,
      category: row.category || '공통',
      level,
      icon: row.icon || 'ri-book-open-line',
      description: row.description ?? '',
      badge: row.badge || (level === 'advanced' ? '심화' : '기본'),
      image: row.image ?? '',
      imageAlt: row.image_alt || `${row.title} 안내 이미지`,
      estimatedMinutes: Number(row.estimated_minutes ?? 3),
      questions: bySubject.get(row.id) ?? [],
    };
  });
}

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

/**
 * 과정 목록은 고정되어 있고, 세부 업무의 category 값으로 묶는다.
 * 등록된 세부 업무가 없는 과정도 항상 카드로 보여 준다.
 */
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

/**
 * 세부 업무·문제를 서버에서 읽어 화면에 쓸 수 있는 형태로 돌려준다.
 * 서버에 자료가 아직 없으면 빈 목록으로 동작한다.
 */
export function useCatalog(): CatalogResult {
  const [subjects, setSubjects] = useState<Subject[]>(fallbackSubjects);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!isBackendReady) {
      setSubjects(fallbackSubjects);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const list = await fetchCatalog();
      setSubjects(list);
    } catch {
      setSubjects(fallbackSubjects);
      setError('데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { subjects, loading, error, reload: load };
}