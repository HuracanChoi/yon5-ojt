import { isBackendReady, supabase } from '@/lib/supabase';
import { blobToBase64, compressImage } from '@/lib/imageUpload';

const ADMIN_FLAG_KEY = 'ojt-admin-flag-v1';

type TraineeRow = {
  id?: string;
  nickname?: string;
  code?: string;
  is_admin?: boolean;
  created_at?: string;
  attempt_count?: number;
  practical_count?: number;
  practical_passed?: number;
  practical_best?: number;
};

type AdminResponse = {
  isAdmin?: boolean;
  name?: string;
  ok?: boolean;
  id?: string;
  path?: string;
  error?: string;
  allowed?: boolean;
  nickname?: string;
  trainees?: TraineeRow[];
  member?: MemberStats['member'];
  summary?: MemberStats['summary'];
  subjects?: MemberStats['subjects'];
  weakSubject?: MemberStats['weakSubject'];
  recent?: MemberStats['recent'];
  wrongAnswers?: MemberStats['wrongAnswers'];
  practical?: MemberStats['practical'];
  practicalSummary?: MemberStats['practicalSummary'];
  attempt?: {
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
  quizUpdated?: number;
  practicalUpdated?: number;
  exportedAt?: string;
  tables?: Record<string, unknown[]>;
  imagePaths?: string[];
};

/** 일시적인(다시 시도하면 풀리는) 실패인지 구분하기 위한 오류 타입. */
class ApiError extends Error {
  status: number;

  transient: boolean;

  constructor(message: string, status: number, transient: boolean) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.transient = transient;
  }
}

// 서버가 잠깐 준비 중이거나(콜드 스타트), 게이트웨이가 잠시 막은 경우.
// 이런 값은 잠시 뒤 다시 보내면 정상 처리되는 일이 많다.
const TRANSIENT_STATUSES = new Set([0, 502, 503, 504, 520, 521, 522, 524, 546]);

// 저장·삭제처럼 결과가 남는 요청은 재시도를 줄여서 중복 저장 위험을 낮춘다.
const WRITE_ACTIONS = new Set([
  'save-question',
  'save-subject',
  'save-course',
  'save-trainee',
  'delete-question',
  'delete-subject',
  'delete-course',
  'delete-trainee',
  'upload-image',
]);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function invokeOnce(body: Record<string, unknown>): Promise<AdminResponse> {
  const { data, error } = await supabase.functions.invoke('admin-api', { body });
  if (error) {
    // 서버가 실패 응답(400/403/500 등)을 주면 라이브러리는
    // "non-2xx status code" 라는 뭉뚱그린 문구만 돌려준다.
    // 실제로 서버가 보낸 사유를 읽어서 그대로 알려 준다.
    const context = (error as { context?: Response }).context;
    let serverMessage = '';
    let status = 0;
    if (context) {
      status = context.status;
      try {
        const raw = await context.clone().text();
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as { error?: unknown; message?: unknown };
            if (typeof parsed.error === 'string') serverMessage = parsed.error;
            else if (typeof parsed.message === 'string') serverMessage = parsed.message;
          } catch {
            serverMessage = raw.slice(0, 300);
          }
        }
      } catch {
        // 본문을 읽지 못하면 기본 문구로 안내한다.
      }
    }
    const transient =
      TRANSIENT_STATUSES.has(status) || status >= 500 || status === 0;
    if (serverMessage) {
      throw new ApiError(serverMessage, status, transient);
    }
    if (status === 401 || status === 403) {
      throw new ApiError(
        '권한이 없어 요청을 처리하지 못했어요. 관리자 쿠코드로 다시 로그인해 주세요.',
        status,
        false,
      );
    }
    if (status === 404) {
      throw new ApiError('요청한 기능을 찾을 수 없어요. 잠시 후 다시 시도해 주세요.', status, false);
    }
    if (transient) {
      throw new ApiError('서버가 잠시 응답하지 않았어요. 다시 시도해 주세요.', status, true);
    }
    throw new ApiError(error.message || '요청을 처리하지 못했어요.', status, false);
  }
  const parsed = (data ?? {}) as AdminResponse;
  if (parsed.error) throw new ApiError(parsed.error, 400, false);
  return parsed;
}

/**
 * 서버 호출을 감싸서, 일시적인 실패는 조용히 몇 번 다시 시도한다.
 * (응답이 오지 않았거나 게이트웨이가 잠시 막은 경우)
 * 입력값 오류(400)·권한 오류(403)는 다시 시도해도 결과가 같으므로 즉시 알려 준다.
 */
async function invoke(body: Record<string, unknown>): Promise<AdminResponse> {
  if (!isBackendReady) {
    throw new Error('서버가 연결되어 있지 않아 관리자 기능을 쓸 수 없어요.');
  }
  const action = typeof body.action === 'string' ? body.action : '';
  const maxAttempts = WRITE_ACTIONS.has(action) ? 2 : 3;
  let lastError = new Error('요청을 처리하지 못했어요.');

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await invokeOnce(body);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('요청을 처리하지 못했어요.');
      const transient = error instanceof ApiError ? error.transient : true;
      if (!transient || attempt === maxAttempts) break;
      await sleep(400 * attempt + Math.floor(Math.random() * 250));
    }
  }

  throw lastError;
}

/** 입력한 쿠코드가 관리자 명단에 있는지 서버에 확인한다. */
export async function verifyAdminCode(
  code: string,
): Promise<{ isAdmin: boolean; name: string; code: string }> {
  const result = await invoke({ action: 'verify', code: code.trim() });
  return {
    isAdmin: Boolean(result.isAdmin),
    name: result.name ?? '',
    code: result.code ?? '',
  };
}

/**
 * 등록된 회원(또는 관리자)만 로그인할 수 있도록 서버에서 확인한다.
 * 응시자 명단은 관리자만 관리하고, 화면에는 노출하지 않는다.
 * 쿠코드는 대소문자를 구분하지 않으며, 서버에 저장된 표기를 함께 돌려받는다.
 */
export async function loginWithCode(
  code: string,
): Promise<{ allowed: boolean; isAdmin: boolean; nickname: string; code: string }> {
  const result = await invoke({ action: 'login', code: code.trim() });
  return {
    allowed: Boolean(result.allowed),
    isAdmin: Boolean(result.isAdmin),
    nickname: result.nickname ?? '',
    code: result.code ?? '',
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

/** 관리자가 등록한 계정 목록을 가져온다. */
export async function fetchTrainees(code: string): Promise<Trainee[]> {
  const result = await invoke({ action: 'list-trainees', code: code.trim() });
  return (result.trainees ?? []).map((row) => ({
    id: row.id ?? '',
    nickname: row.nickname ?? '',
    code: row.code ?? '',
    isAdmin: Boolean(row.is_admin),
    createdAt: row.created_at ?? '',
    attemptCount: Number(row.attempt_count ?? 0),
    practicalCount: Number(row.practical_count ?? 0),
    practicalPassed: Number(row.practical_passed ?? 0),
    practicalBest: Number(row.practical_best ?? 0),
  }));
}

export type TraineeInput = {
  id?: string;
  nickname: string;
  code: string;
  isAdmin: boolean;
};

/** 계정을 새로 추가하거나 정보를 수정한다. */
export async function saveTrainee(code: string, trainee: TraineeInput): Promise<string> {
  const result = await invoke({ action: 'save-trainee', code: code.trim(), trainee });
  return result.id ?? '';
}

export async function deleteTrainee(code: string, id: string): Promise<void> {
  await invoke({ action: 'delete-trainee', code: code.trim(), id });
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
  firstScore: number | null;
  firstAt: string;
  growth: number;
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

/** 한 계정의 전체 문제 대비 진행도와 세부 업무별 정답률을 가져온다. */
export async function fetchMemberStats(code: string, id: string): Promise<MemberStats> {
  const result = await invoke({ action: 'member-stats', code: code.trim(), id });
  if (!result.member || !result.summary) {
    throw new Error('점수 현황을 불러오지 못했어요.');
  }
  return {
    member: result.member,
    summary: result.summary,
    subjects: result.subjects ?? [],
    weakSubject: result.weakSubject ?? null,
    recent: result.recent ?? [],
    wrongAnswers: result.wrongAnswers ?? [],
    practical: result.practical ?? [],
    practicalSummary: result.practicalSummary ?? {
      attemptCount: 0,
      passedCount: 0,
      bestScore: 0,
      lastScore: null,
      lastAt: '',
      firstScore: null,
      firstAt: '',
      growth: 0,
    },
  };
}

export type PracticalAttemptDetail = {
  id: string;
  score: number;
  total: number;
  basicScore: number;
  basicTotal: number;
  advancedScore: number;
  advancedTotal: number;
  passed: boolean;
  createdAt: string;
  wrongAnswers: MemberWrongAnswer[];
};

/** 실전 테스트 기록 한 건의 오답 문항과 해설을 가져온다. */
export async function fetchPracticalAttemptDetail(
  code: string,
  id: string,
  memberCode: string,
): Promise<PracticalAttemptDetail> {
  const result = await invoke({
    action: 'practical-attempt',
    code: code.trim(),
    id,
    memberCode: memberCode.trim(),
  });
  if (!result.attempt) {
    throw new Error('실전 테스트 기록을 불러오지 못했어요.');
  }
  return {
    ...result.attempt,
    wrongAnswers: result.wrongAnswers ?? [],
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
  const result = await invoke({ action: 'save-question', code: code.trim(), question });
  return result.id ?? '';
}

export type ScoreRecalcResult = { quizUpdated: number; practicalUpdated: number };

/** 정답을 고친 뒤, 이미 제출된 응시 기록을 현재 정답 기준으로 다시 채점한다. */
export async function recalcAllScores(code: string): Promise<ScoreRecalcResult> {
  const result = await invoke({ action: 'recalc-scores', code: code.trim() });
  return {
    quizUpdated: Number(result.quizUpdated ?? 0),
    practicalUpdated: Number(result.practicalUpdated ?? 0),
  };
}

export async function deleteQuestion(code: string, id: string): Promise<void> {
  await invoke({ action: 'delete-question', code: code.trim(), id });
}

/** 고른 사진을 줄여서 서버 보관함에 올리고, 문제에 저장할 경로를 돌려준다. */
export async function uploadQuestionImage(
  code: string,
  file: File,
): Promise<{ path: string; previewUrl: string }> {
  const blob = await compressImage(file);
  const data = await blobToBase64(blob);
  const result = await invoke({
    action: 'upload-image',
    code: code.trim(),
    contentType: blob.type || 'image/jpeg',
    data,
  });
  if (!result.path) {
    throw new Error('이미지를 올리지 못했어요.');
  }
  return { path: result.path, previewUrl: URL.createObjectURL(blob) };
}

export async function saveSubject(code: string, subject: AdminSubjectInput): Promise<string> {
  const result = await invoke({ action: 'save-subject', code: code.trim(), subject });
  return result.id ?? '';
}

export async function deleteSubject(code: string, id: string): Promise<void> {
  await invoke({ action: 'delete-subject', code: code.trim(), id });
}

export type AdminCourseInput = {
  id?: string;
  name: string;
  icon?: string;
  description?: string;
  hasAdvanced?: boolean;
  sortOrder?: number;
};

/** 과정 이름·설명·아이콘을 저장한다. 이름을 바꾸면 속한 세부 업무도 함께 옮겨진다. */
export async function saveCourse(code: string, course: AdminCourseInput): Promise<string> {
  const result = await invoke({ action: 'save-course', code: code.trim(), course });
  return result.id ?? '';
}

export async function deleteCourse(code: string, id: string): Promise<void> {
  await invoke({ action: 'delete-course', code: code.trim(), id });
}

export type BackupPayload = {
  exportedAt: string;
  tables: Record<string, unknown[]>;
  imagePaths: string[];
};

/** 회원·문제·점수 기록 전체를 서버에서 받아 온다. (이전·보관용) */
export async function fetchBackup(code: string): Promise<BackupPayload> {
  const result = await invoke({ action: 'export-backup', code: code.trim() });
  return {
    exportedAt: result.exportedAt ?? new Date().toISOString(),
    tables: result.tables ?? {},
    imagePaths: result.imagePaths ?? [],
  };
}

/** 관리자로 확인된 쿠코드를 이 브라우저에 표시용으로 기억해 둔다. */
export function setAdminFlag(code: string): void {
  try {
    localStorage.setItem(ADMIN_FLAG_KEY, code.trim());
  } catch {
    // 저장할 수 없는 환경에서는 메뉴가 보이지 않을 뿐, 기능 자체는 동작한다.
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