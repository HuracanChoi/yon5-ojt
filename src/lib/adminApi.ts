import { compressImage } from '@/lib/imageUpload';
import {
  getLocalCourses,
  getLocalMembers,
  getLocalPracticalRecords,
  getLocalSubjects,
  saveLocalCourses,
  saveLocalMembers,
  saveLocalSubjects,
} from '@/lib/localStore';
import { getAttempts, getSession } from '@/lib/quizStore';
import { reconcileAttempts } from '@/lib/scoreSync';

const ADMIN_FLAG_KEY = 'ojt-admin-flag-v1';

function checkAdmin(code: string) {
  const trimmed = code.trim().toLowerCase();
  const member = getLocalMembers().find((m) => m.code.trim().toLowerCase() === trimmed);
  if (!member || !member.isAdmin) {
    throw new Error('관리자 권한이 없습니다. 매니저 쿠코드로 로그인해 주세요.');
  }
  return member;
}

export async function verifyAdminCode(
  code: string,
): Promise<{ isAdmin: boolean; name: string; code: string }> {
  const trimmed = code.trim().toLowerCase();
  const member = getLocalMembers().find((m) => m.code.trim().toLowerCase() === trimmed);
  return {
    isAdmin: Boolean(member?.isAdmin),
    name: member?.nickname ?? '',
    code: member?.code ?? code.trim(),
  };
}

export async function loginWithCode(
  code: string,
): Promise<{ allowed: boolean; isAdmin: boolean; nickname: string; code: string }> {
  const trimmed = code.trim().toLowerCase();
  const member = getLocalMembers().find((m) => m.code.trim().toLowerCase() === trimmed);
  if (!member) {
    return { allowed: false, isAdmin: false, nickname: '', code: code.trim() };
  }
  return {
    allowed: true,
    isAdmin: Boolean(member.isAdmin),
    nickname: member.nickname,
    code: member.code,
  };
}

export type Trainee = {
  id: string;
  nickname: string;
  code: string;
  isAdmin: boolean;
  createdAt: string;
  attemptCount: number;
  practicalCount: number;
  practicalPassed: number;
  practicalBest: number;
};

export async function fetchTrainees(code: string): Promise<Trainee[]> {
  checkAdmin(code);
  const members = getLocalMembers();
  const currentSession = getSession();
  const localAttempts = getAttempts();
  const localPractical = getLocalPracticalRecords();

  return members.map((m) => {
    const isCurrent = currentSession?.code.trim().toLowerCase() === m.code.trim().toLowerCase();
    const attemptCount = isCurrent ? localAttempts.length : 0;
    const practicalCount = isCurrent ? localPractical.length : 0;
    const practicalPassed = isCurrent ? localPractical.filter((r) => r.passed).length : 0;
    const practicalBest = isCurrent
      ? localPractical.reduce(
          (max, r) => Math.max(max, r.total > 0 ? Math.round((r.score / r.total) * 100) : 0),
          0,
        )
      : 0;
    return {
      id: m.id,
      nickname: m.nickname,
      code: m.code,
      isAdmin: m.isAdmin,
      createdAt: m.createdAt,
      attemptCount,
      practicalCount,
      practicalPassed,
      practicalBest,
    };
  });
}

export type TraineeInput = {
  id?: string;
  nickname: string;
  code: string;
  isAdmin: boolean;
};

export async function saveTrainee(code: string, trainee: TraineeInput): Promise<string> {
  checkAdmin(code);
  const members = getLocalMembers();
  const dup = members.find(
    (m) => m.code.trim().toLowerCase() === trainee.code.trim().toLowerCase() && m.id !== trainee.id,
  );
  if (dup) {
    throw new Error('이미 등록된 쿠코드입니다.');
  }
  if (trainee.id) {
    const next = members.map((m) =>
      m.id === trainee.id
        ? { ...m, nickname: trainee.nickname.trim(), code: trainee.code.trim(), isAdmin: trainee.isAdmin }
        : m,
    );
    saveLocalMembers(next);
    return trainee.id;
  }
  const newId = `member-${Date.now()}`;
  saveLocalMembers([
    ...members,
    {
      id: newId,
      nickname: trainee.nickname.trim(),
      code: trainee.code.trim(),
      isAdmin: trainee.isAdmin,
      createdAt: new Date().toISOString(),
    },
  ]);
  return newId;
}

export async function deleteTrainee(code: string, id: string): Promise<void> {
  checkAdmin(code);
  const target = getLocalMembers().find((m) => m.id === id);
  if (target?.isOwner) {
    throw new Error('최고 관리자 계정은 삭제할 수 없어요.');
  }
  saveLocalMembers(getLocalMembers().filter((m) => m.id !== id));
}

export type MemberSubjectStat = {
  id: string;
  title: string;
  shortTitle: string;
  category: string;
  questionCount: number;
  answeredCount: number;
  correctCount: number;
  accuracy: number;
  attemptCount: number;
  lastScore: number | null;
  lastTotal: number | null;
  lastAt: string;
};

export type MemberWrongAnswer = {
  questionId: string;
  subjectId: string;
  subjectTitle: string;
  question: string;
  choices: string[];
  answerIndex: number;
  selectedIndex: number;
  explanation: string;
  imageUrl: string;
  answeredAt: string;
};

export type MemberPracticalRecord = {
  id: string;
  score: number;
  total: number;
  basicScore: number;
  basicTotal: number;
  advancedScore: number;
  advancedTotal: number;
  passed: boolean;
  createdAt: string;
};

export type MemberPracticalSummary = {
  attemptCount: number;
  passedCount: number;
  bestScore: number;
  lastScore: number | null;
  lastAt: string;
};

export type MemberStats = {
  member: { id: string; nickname: string; code: string; isAdmin: boolean; createdAt: string };
  summary: {
    totalQuestions: number;
    answeredQuestions: number;
    correctQuestions: number;
    accuracy: number;
    progress: number;
    attemptCount: number;
    averageScore: number;
    lastAt: string;
  };
  subjects: MemberSubjectStat[];
  weakSubject: MemberSubjectStat | null;
  recent: Array<{
    id: string;
    subjectId: string;
    subjectTitle: string;
    score: number;
    total: number;
    createdAt: string;
  }>;
  wrongAnswers: MemberWrongAnswer[];
  practical: MemberPracticalRecord[];
  practicalSummary: MemberPracticalSummary;
};

export async function fetchMemberStats(code: string, id: string): Promise<MemberStats> {
  checkAdmin(code);
  const member = getLocalMembers().find((m) => m.id === id);
  if (!member) throw new Error('계정을 찾을 수 없어요.');

  const subjects = getLocalSubjects();
  const currentSession = getSession();
  const isCurrent = currentSession?.code.trim().toLowerCase() === member.code.trim().toLowerCase();
  const attempts = isCurrent ? reconcileAttempts(getAttempts(), subjects) : [];
  const practical = isCurrent ? getLocalPracticalRecords() : [];

  const totalQuestions = subjects.reduce((sum, s) => sum + s.questions.length, 0);
  let answeredQuestions = 0;
  let correctQuestions = 0;
  const wrongAnswers: MemberWrongAnswer[] = [];

  const subjectStats: MemberSubjectStat[] = subjects.map((s) => {
    const attempt = attempts.find((a) => a.subjectId === s.id);
    const ans = attempt?.answers ?? [];
    const correct = ans.filter((a) => a.isCorrect).length;
    answeredQuestions += ans.length;
    correctQuestions += correct;

    ans.forEach((a) => {
      if (!a.isCorrect) {
        const q = s.questions.find((item) => item.id === a.questionId);
        if (q) {
          wrongAnswers.push({
            questionId: q.id,
            subjectId: s.id,
            subjectTitle: s.title,
            question: q.question,
            choices: q.options,
            answerIndex: q.answerIndex,
            selectedIndex: a.selectedIndex,
            explanation: q.explanation,
            imageUrl: q.image ?? '',
            answeredAt: attempt?.completedAt ?? '',
          });
        }
      }
    });

    return {
      id: s.id,
      title: s.title,
      shortTitle: s.shortTitle,
      category: s.category,
      questionCount: s.questions.length,
      answeredCount: ans.length,
      correctCount: correct,
      accuracy: ans.length > 0 ? Math.round((correct / ans.length) * 100) : 0,
      attemptCount: attempt ? 1 : 0,
      lastScore: attempt ? attempt.score : null,
      lastTotal: attempt ? attempt.total : null,
      lastAt: attempt?.completedAt ?? '',
    };
  });

  const attemptedSubjects = subjectStats.filter((s) => s.attemptCount > 0);
  const weakSubject =
    attemptedSubjects.sort((a, b) => a.accuracy - b.accuracy)[0] ?? null;

  const averageScore =
    attempts.length === 0
      ? 0
      : Math.round(
          attempts.reduce((sum, a) => sum + (a.total > 0 ? (a.score / a.total) * 100 : 0), 0) /
            attempts.length,
        );

  return {
    member: {
      id: member.id,
      nickname: member.nickname,
      code: member.code,
      isAdmin: member.isAdmin,
      createdAt: member.createdAt,
    },
    summary: {
      totalQuestions,
      answeredQuestions,
      correctQuestions,
      accuracy: answeredQuestions > 0 ? Math.round((correctQuestions / answeredQuestions) * 100) : 0,
      progress: totalQuestions > 0 ? Math.round((answeredQuestions / totalQuestions) * 100) : 0,
      attemptCount: attempts.length,
      averageScore,
      lastAt: attempts[attempts.length - 1]?.completedAt ?? '',
    },
    subjects: subjectStats,
    weakSubject,
    recent: attempts.map((a, idx) => ({
      id: `attempt-${idx}`,
      subjectId: a.subjectId,
      subjectTitle: subjects.find((s) => s.id === a.subjectId)?.title ?? '',
      score: a.score,
      total: a.total,
      createdAt: a.completedAt,
    })),
    wrongAnswers,
    practical,
    practicalSummary: {
      attemptCount: practical.length,
      passedCount: practical.filter((p) => p.passed).length,
      bestScore: practical.reduce(
        (max, p) => Math.max(max, p.total > 0 ? Math.round((p.score / p.total) * 100) : 0),
        0,
      ),
      lastScore: practical[0]?.score ?? null,
      lastAt: practical[0]?.createdAt ?? '',
    },
  };
}

export type AdminQuestionInput = {
  id?: string;
  subjectId: string;
  question: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
  imagePath?: string;
  sortOrder?: number;
};

export type AdminSubjectInput = {
  id?: string;
  title: string;
  shortTitle?: string;
  category?: string;
  level?: string;
  icon?: string;
  description?: string;
  badge?: string;
  image?: string;
  imageAlt?: string;
  estimatedMinutes?: number;
  sortOrder?: number;
};

export async function saveQuestion(code: string, question: AdminQuestionInput): Promise<string> {
  checkAdmin(code);
  const subjects = getLocalSubjects();
  const qId = question.id || `q-${Date.now()}`;
  const imageUrl = question.imagePath
    ? question.imagePath.startsWith('data:') || question.imagePath.startsWith('/')
      ? question.imagePath
      : `/questions/${question.imagePath.split('/').pop()}`
    : undefined;

  const nextSubjects = subjects.map((sub) => {
    const filtered = sub.questions.filter((q) => q.id !== qId);
    if (sub.id !== question.subjectId) {
      return { ...sub, questions: filtered };
    }
    const existingIdx = sub.questions.findIndex((q) => q.id === qId);
    const updatedItem = {
      id: qId,
      question: question.question,
      options: question.choices,
      answerIndex: question.answerIndex,
      explanation: question.explanation,
      image: imageUrl,
      imageAlt: imageUrl ? '문제 참고 이미지' : undefined,
      imagePath: question.imagePath || undefined,
    };
    const nextQuestions = [...sub.questions];
    if (existingIdx >= 0) nextQuestions[existingIdx] = updatedItem;
    else nextQuestions.push(updatedItem);
    return { ...sub, questions: nextQuestions };
  });

  saveLocalSubjects(nextSubjects);
  return qId;
}

export type ScoreRecalcResult = { quizUpdated: number; practicalUpdated: number };

export async function recalcAllScores(code: string): Promise<ScoreRecalcResult> {
  checkAdmin(code);
  return { quizUpdated: 0, practicalUpdated: 0 };
}

export async function deleteQuestion(code: string, id: string): Promise<void> {
  checkAdmin(code);
  const next = getLocalSubjects().map((sub) => ({
    ...sub,
    questions: sub.questions.filter((q) => q.id !== id),
  }));
  saveLocalSubjects(next);
}

export async function uploadQuestionImage(
  code: string,
  file: File,
): Promise<{ path: string; previewUrl: string }> {
  checkAdmin(code);
  const blob = await compressImage(file);
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('이미지를 읽지 못했어요.'));
    reader.readAsDataURL(blob);
  });
  return { path: dataUrl, previewUrl: dataUrl };
}

export async function saveSubject(code: string, subject: AdminSubjectInput): Promise<string> {
  checkAdmin(code);
  const subjects = getLocalSubjects();
  const level = subject.level === 'advanced' ? 'advanced' : 'basic';
  if (subject.id) {
    const next = subjects.map((s) =>
      s.id === subject.id
        ? {
            ...s,
            title: subject.title,
            shortTitle: subject.shortTitle || subject.title,
            category: subject.category || s.category,
            level,
            badge: subject.badge || (level === 'advanced' ? '심화' : '기본'),
            description: subject.description ?? s.description,
            estimatedMinutes: subject.estimatedMinutes ?? s.estimatedMinutes,
          }
        : s,
    );
    saveLocalSubjects(next);
    return subject.id;
  }
  const newId = `subject-${Date.now()}`;
  saveLocalSubjects([
    ...subjects,
    {
      id: newId,
      title: subject.title,
      shortTitle: subject.shortTitle || subject.title,
      category: subject.category || '공통',
      level,
      icon: subject.icon || 'ri-book-open-line',
      description: subject.description || '',
      badge: subject.badge || (level === 'advanced' ? '심화' : '기본'),
      image: '',
      imageAlt: `${subject.title} 안내 이미지`,
      estimatedMinutes: subject.estimatedMinutes || 3,
      questions: [],
    },
  ]);
  return newId;
}

export async function deleteSubject(code: string, id: string): Promise<void> {
  checkAdmin(code);
  const target = getLocalSubjects().find((s) => s.id === id);
  if (target && target.questions.length > 0) {
    throw new Error('문제가 남아 있는 세부 업무는 삭제할 수 없어요.');
  }
  saveLocalSubjects(getLocalSubjects().filter((s) => s.id !== id));
}

export type AdminCourseInput = {
  id?: string;
  name: string;
  icon?: string;
  description?: string;
  hasAdvanced?: boolean;
  sortOrder?: number;
};

export async function saveCourse(code: string, course: AdminCourseInput): Promise<string> {
  checkAdmin(code);
  const courses = getLocalCourses();
  if (course.id) {
    const prev = courses.find((c) => c.id === course.id);
    const next = courses.map((c) =>
      c.id === course.id
        ? {
            ...c,
            name: course.name,
            icon: course.icon || c.icon,
            description: course.description ?? c.description,
            hasAdvanced: course.hasAdvanced ?? c.hasAdvanced,
          }
        : c,
    );
    saveLocalCourses(next);
    if (prev && prev.name !== course.name) {
      const updatedSubjects = getLocalSubjects().map((s) =>
        s.category === prev.name ? { ...s, category: course.name } : s,
      );
      saveLocalSubjects(updatedSubjects);
    }
    return course.id;
  }
  const newId = `course-${Date.now()}`;
  saveLocalCourses([
    ...courses,
    {
      id: newId,
      name: course.name,
      icon: course.icon || 'ri-folder-3-line',
      description: course.description || '',
      hasAdvanced: course.hasAdvanced ?? true,
      sortOrder: course.sortOrder ?? courses.length + 1,
    },
  ]);
  return newId;
}

export async function deleteCourse(code: string, id: string): Promise<void> {
  checkAdmin(code);
  saveLocalCourses(getLocalCourses().filter((c) => c.id !== id));
}

export function setAdminFlag(code: string): void {
  try {
    localStorage.setItem(ADMIN_FLAG_KEY, code.trim());
  } catch {
    // noop
  }
}

export function clearAdminFlag(): void {
  try {
    localStorage.removeItem(ADMIN_FLAG_KEY);
  } catch {
    // noop
  }
}

export function hasAdminFlag(code?: string): boolean {
  try {
    const stored = localStorage.getItem(ADMIN_FLAG_KEY);
    if (!stored) return false;
    return code ? stored === code.trim() : true;
  } catch {
    return false;
  }
}
