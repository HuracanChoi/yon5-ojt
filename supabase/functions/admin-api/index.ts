import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const IMAGE_BUCKET = 'question-images';

// 관리자 확인과 문제 저장은 브라우저에서 직접 할 수 없으므로
// 서버에서만 동작하는 권한으로 처리한다.
const db = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function text(value: unknown, max = 2000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

/** LIKE 패턴에서 특수문자를 그대로 글자로 취급하게 만든다. */
function codePattern(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

function intOr(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
}

/** 순서 값을 넘기지 않았으면 null 로 구분해서, 기존 순서를 건드리지 않게 한다. */
function sortOrderOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
}

/** 한 세부 업무 안에서 가장 뒤에 붙는 순서 값을 구한다. (순서 중복 저장 방지) */
async function nextSortOrder(subjectId: string): Promise<number> {
  const { data, error } = await db
    .from('questions')
    .select('sort_order')
    .eq('subject_id', subjectId)
    .order('sort_order', { ascending: false })
    .limit(1);
  if (error) return 0;
  const top = ((data ?? [])[0] as { sort_order?: number } | undefined)?.sort_order;
  const parsed = Number(top);
  return Number.isFinite(parsed) ? Math.trunc(parsed) + 1 : 0;
}

type AdminRow = { code: string; name: string | null; is_owner: boolean | null };

// 쿠코드는 대소문자를 구분하지 않는다. (저장된 표기와 무관하게 확인한다)
async function findAdmin(code: string): Promise<AdminRow | null> {
  if (!code) return null;
  const { data, error } = await db
    .from('admins')
    .select('code, name, is_owner')
    .ilike('code', codePattern(code))
    .order('code', { ascending: true })
    .limit(1);
  if (error) throw error;
  return ((data ?? [])[0] as AdminRow | undefined) ?? null;
}

type TraineeRow = {
  id: string;
  nickname: string | null;
  code: string | null;
  is_admin: boolean | null;
  created_at: string | null;
};

async function findTraineeByCode(code: string): Promise<TraineeRow | null> {
  if (!code) return null;
  const { data, error } = await db
    .from('trainees')
    .select('id, nickname, code, is_admin, created_at')
    .ilike('code', codePattern(code))
    .order('code', { ascending: true })
    .limit(1);
  if (error) throw error;
  return ((data ?? [])[0] as TraineeRow | undefined) ?? null;
}

type Account = { name: string; code: string; isAdmin: boolean; isOwner: boolean };

/** 최고 관리자이거나, 어드민 권한을 받은 계정이면 관리자 기능을 쓸 수 있다. */
async function findAccount(code: string): Promise<Account | null> {
  if (!code) return null;
  const admin = await findAdmin(code);
  if (admin) {
    return {
      name: admin.name ?? '',
      code: admin.code,
      isAdmin: true,
      isOwner: Boolean(admin.is_owner),
    };
  }
  const trainee = await findTraineeByCode(code);
  if (!trainee) return null;
  return {
    name: trainee.nickname ?? '',
    code: trainee.code ?? '',
    isAdmin: Boolean(trainee.is_admin),
    isOwner: false,
  };
}

function percent(value: number, total: number): number {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

type StoredQuizAnswer = { questionId?: string; selectedIndex?: number; isCorrect?: boolean };
type StoredPracticalAnswer = { key?: string; selectedIndex?: number; isCorrect?: boolean };

/**
 * 출제 오류로 정답을 고치면, 이미 제출된 응시 기록은 제출 당시 정답으로
 * 채점되어 있어 점수가 어긋난다. 저장된 기록을 현재 정답표로 다시 채점한다.
 */
async function recalcAllScores(): Promise<{ quizUpdated: number; practicalUpdated: number }> {
  const { data: questionData, error: questionError } = await db
    .from('questions')
    .select('id, answer_index');
  if (questionError) throw questionError;

  const answerIndexById = new Map<string, number>();
  ((questionData ?? []) as Array<{ id: string; answer_index: number | null }>).forEach((row) => {
    answerIndexById.set(row.id, intOr(row.answer_index, -1));
  });

  const { data: subjectData } = await db.from('subjects').select('id, level');
  const levelBySubject = new Map<string, string>();
  ((subjectData ?? []) as Array<{ id: string; level: string | null }>).forEach((row) => {
    levelBySubject.set(row.id, row.level === 'advanced' ? 'advanced' : 'basic');
  });

  let quizUpdated = 0;
  const { data: quizData, error: quizError } = await db
    .from('quiz_attempts')
    .select('id, answers, score');
  if (quizError) throw quizError;

  for (const row of (quizData ?? []) as Array<{
    id: string;
    answers: StoredQuizAnswer[] | null;
    score: number | null;
  }>) {
    const answers = Array.isArray(row.answers) ? row.answers : [];
    let changed = false;

    const nextAnswers = answers.map((answer) => {
      const questionId = text(answer.questionId, 80);
      const correctIndex = answerIndexById.get(questionId);
      // 삭제된 문제는 정답을 확인할 수 없으므로 제출 당시 판정을 그대로 둔다.
      if (!questionId || correctIndex === undefined) return answer;
      const isCorrect = intOr(answer.selectedIndex, -1) === correctIndex;
      if (Boolean(answer.isCorrect) === isCorrect) return answer;
      changed = true;
      return { ...answer, isCorrect };
    });

    if (!changed) continue;

    const score = nextAnswers.filter((answer) => answer.isCorrect === true).length;
    const { error } = await db
      .from('quiz_attempts')
      .update({ answers: nextAnswers, score })
      .eq('id', row.id);
    if (error) throw error;
    quizUpdated += 1;
  }

  let practicalUpdated = 0;
  const { data: practicalData, error: practicalError } = await db
    .from('practical_attempts')
    .select('id, answers, score, total, basic_score, advanced_score, passed');
  if (practicalError) throw practicalError;

  for (const row of (practicalData ?? []) as Array<{
    id: string;
    answers: StoredPracticalAnswer[] | null;
    score: number | null;
    total: number | null;
    basic_score: number | null;
    advanced_score: number | null;
    passed: boolean | null;
  }>) {
    const answers = Array.isArray(row.answers) ? row.answers : [];
    let changed = false;

    const nextAnswers = answers.map((answer) => {
      const key = text(answer.key, 200);
      const parts = key.split('::');
      const questionId = parts.length > 1 ? parts[1] : key;
      const correctIndex = answerIndexById.get(questionId);
      if (correctIndex === undefined) return answer;
      const isCorrect = intOr(answer.selectedIndex, -1) === correctIndex;
      if (Boolean(answer.isCorrect) === isCorrect) return answer;
      changed = true;
      return { ...answer, isCorrect };
    });

    if (!changed) continue;

    let basicScore = 0;
    let advancedScore = 0;
    nextAnswers.forEach((answer) => {
      if (answer.isCorrect !== true) return;
      const subjectId = text(answer.key, 200).split('::')[0] ?? '';
      if (levelBySubject.get(subjectId) === 'advanced') advancedScore += 1;
      else basicScore += 1;
    });

    const score = basicScore + advancedScore;
    const total = intOr(row.total, 0);
    const passed = total > 0 && score / total >= 0.6;

    const { error } = await db
      .from('practical_attempts')
      .update({
        answers: nextAnswers,
        score,
        basic_score: basicScore,
        advanced_score: advancedScore,
        passed,
      })
      .eq('id', row.id);
    if (error) throw error;
    practicalUpdated += 1;
  }

  return { quizUpdated, practicalUpdated };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return json({ error: 'POST 요청만 사용할 수 있어요.' }, 405);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ error: '요청 형식이 올바르지 않아요.' }, 400);
  }

  const action = text(body.action, 40);
  const code = text(body.code, 40);

  try {
    if (action === 'verify') {
      const account = await findAccount(code);
      return json({
        isAdmin: Boolean(account?.isAdmin),
        name: account?.name ?? '',
        code: account?.code ?? '',
      });
    }

    // 등록된 계정만 로그인할 수 있고, 어드민 권한이 있으면 관리자 메뉴를 함께 연다.
    // 저장된 쿠코드 표기를 함께 돌려줘서, 이후 응시 기록이 항상 같은 값으로 쌓이게 한다.
    if (action === 'login') {
      const account = await findAccount(code);
      if (!account) return json({ allowed: false, isAdmin: false, nickname: '', code: '' });
      return json({
        allowed: true,
        isAdmin: account.isAdmin,
        nickname: account.name,
        code: account.code,
      });
    }

    // 문제 신고는 응시자 누구나 보낼 수 있으므로 관리자 확인 전에 처리한다.
    if (action === 'report-question') {
      const input = (body.report ?? {}) as Record<string, unknown>;
      const questionId = text(input.questionId, 80);
      const subjectId = text(input.subjectId, 80);
      const rawReason = text(input.reason, 20);
      const allowedReasons = ['typo', 'answer', 'image', 'etc'];
      const reason = allowedReasons.includes(rawReason) ? rawReason : 'etc';
      const detail = text(input.detail, 1000);

      if (!questionId) return json({ error: '신고할 문제를 찾을 수 없어요.' }, 400);
      if (reason === 'etc' && !detail) {
        return json({ error: '기타 사유는 내용을 조금 더 적어 주세요.' }, 400);
      }

      // 같은 사람이 같은 문제를 짧은 시간에 여러 번 보내는 경우를 막는다.
      const reporterCode = text(input.code, 40);
      if (reporterCode) {
        const since = new Date(Date.now() - 60 * 1000).toISOString();
        const { data: recent } = await db
          .from('question_reports')
          .select('id')
          .eq('question_id', questionId)
          .eq('reporter_code', reporterCode)
          .gte('created_at', since)
          .limit(1);
        if (((recent ?? []) as Array<{ id?: string }>).length > 0) {
          return json({ ok: true, duplicated: true });
        }
      }

      const { error } = await db.from('question_reports').insert({
        question_id: questionId,
        subject_id: subjectId || null,
        reason,
        detail,
        reporter_nickname: text(input.nickname, 40),
        reporter_code: reporterCode,
      });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    const account = await findAccount(code);
    if (!account || !account.isAdmin) {
      return json({ error: '관리자 권한이 없는 쿠코드예요.' }, 403);
    }

    // 다른 서버로 옮기거나 보관할 수 있도록 현재 데이터를 통째로 내보낸다.
    // 과정 -> 세부 업무 -> 회원 -> 문제 -> 기록 순서로 담아서, 그대로 옮겨도 순서가 어긋나지 않는다.
    if (action === 'export-backup') {
      const tables = [
        'courses',
        'subjects',
        'admins',
        'trainees',
        'questions',
        'quiz_attempts',
        'practical_attempts',
        'question_reports',
      ];
      const result: Record<string, unknown[]> = {};

      for (const table of tables) {
        const { data: rows, error: rowsError } = await db.from(table).select('*');
        if (rowsError) return json({ error: rowsError.message }, 400);
        result[table] = (rows ?? []) as unknown[];
      }

      let imagePaths: string[] = [];
      try {
        const { data: files } = await db.storage
          .from(IMAGE_BUCKET)
          .list('questions', { limit: 1000 });
        imagePaths = ((files ?? []) as Array<{ name?: string }>)
          .map((file) => (file.name ? `questions/${file.name}` : ''))
          .filter((path) => path.length > 0);
      } catch {
        // 사진 목록을 못 읽어도 문제·회원 데이터는 그대로 내보낸다.
        imagePaths = [];
      }

      return json({
        ok: true,
        exportedAt: new Date().toISOString(),
        tables: result,
        imagePaths,
      });
    }

    // 정답을 고친 뒤 기존 응시 기록의 점수를 한 번에 다시 계산할 때 쓴다.
    if (action === 'recalc-scores') {
      const result = await recalcAllScores();
      return json({ ok: true, ...result });
    }

    if (action === 'resolve-report') {
      const id = text(body.id, 60);
      const target = text(body.status, 20) === 'open' ? 'open' : 'resolved';
      if (!id) return json({ error: '처리할 신고를 찾을 수 없어요.' }, 400);
      const { error } = await db
        .from('question_reports')
        .update({
          status: target,
          resolved_at: target === 'resolved' ? new Date().toISOString() : null,
        })
        .eq('id', id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    if (action === 'delete-report') {
      const id = text(body.id, 60);
      if (!id) return json({ error: '삭제할 신고를 찾을 수 없어요.' }, 400);
      const { error } = await db.from('question_reports').delete().eq('id', id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    if (action === 'list-reports') {
      const { data: reportData, error: reportError } = await db
        .from('question_reports')
        .select('id, question_id, subject_id, reason, detail, reporter_nickname, reporter_code, status, created_at, resolved_at')
        .order('created_at', { ascending: false })
        .limit(300);
      if (reportError) return json({ error: reportError.message }, 400);

      type ReportRow = {
        id: string;
        question_id: string;
        subject_id: string | null;
        reason: string;
        detail: string | null;
        reporter_nickname: string | null;
        reporter_code: string | null;
        status: string;
        created_at: string;
        resolved_at: string | null;
      };
      const reports = (reportData ?? []) as ReportRow[];

      const questionIds = Array.from(new Set(reports.map((row) => row.question_id)));
      const questionMap = new Map<string, { question: string; choices: string[]; answerIndex: number; explanation: string }>();
      if (questionIds.length > 0) {
        const { data: questionData } = await db
          .from('questions')
          .select('id, question, choices, answer_index, explanation')
          .in('id', questionIds);
        ((questionData ?? []) as Array<{
          id: string;
          question: string | null;
          choices: unknown;
          answer_index: number | null;
          explanation: string | null;
        }>).forEach((row) => {
          questionMap.set(row.id, {
            question: row.question ?? '',
            choices: Array.isArray(row.choices)
              ? (row.choices as unknown[]).map((choice) => String(choice ?? ''))
              : [],
            answerIndex: intOr(row.answer_index, -1),
            explanation: row.explanation ?? '',
          });
        });
      }

      const subjectIds = Array.from(
        new Set(reports.map((row) => row.subject_id).filter((id): id is string => Boolean(id))),
      );
      const subjectMap = new Map<string, { title: string; category: string }>();
      if (subjectIds.length > 0) {
        const { data: subjectData } = await db
          .from('subjects')
          .select('id, title, short_title, category')
          .in('id', subjectIds);
        ((subjectData ?? []) as Array<{
          id: string;
          title: string | null;
          short_title: string | null;
          category: string | null;
        }>).forEach((row) => {
          subjectMap.set(row.id, {
            title: row.short_title ?? row.title ?? row.id,
            category: row.category ?? '',
          });
        });
      }

      return json({
        ok: true,
        reports: reports.map((row) => {
          const question = questionMap.get(row.question_id);
          const subject = row.subject_id ? subjectMap.get(row.subject_id) : undefined;
          return {
            id: row.id,
            questionId: row.question_id,
            subjectId: row.subject_id ?? '',
            subjectTitle: subject?.title ?? '',
            subjectCategory: subject?.category ?? '',
            reason: row.reason,
            detail: row.detail ?? '',
            reporterNickname: row.reporter_nickname ?? '',
            reporterCode: row.reporter_code ?? '',
            status: row.status === 'resolved' ? 'resolved' : 'open',
            createdAt: row.created_at,
            resolvedAt: row.resolved_at ?? '',
            questionText: question?.question ?? '(삭제된 문제)',
            choices: question?.choices ?? [],
            answerIndex: question?.answerIndex ?? -1,
            explanation: question?.explanation ?? '',
            questionExists: Boolean(question),
          };
        }),
      });
    }

    if (action === 'upload-image') {
      const contentType = text(body.contentType, 60) || 'image/jpeg';
      const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
      if (!allowed.includes(contentType)) {
        return json({ error: '사진 파일(jpg, png, webp, gif)만 올릴 수 있어요.' }, 400);
      }

      const base64 = typeof body.data === 'string' ? body.data : '';
      if (!base64) return json({ error: '올릴 이미지가 없어요.' }, 400);
      if (base64.length > 9_000_000) {
        return json({ error: '이미지 용량이 너무 커요. 더 작은 사진으로 올려 주세요.' }, 400);
      }

      let bytes: Uint8Array;
      try {
        const binary = atob(base64);
        bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
      } catch {
        return json({ error: '이미지를 읽지 못했어요.' }, 400);
      }

      const ext =
        contentType === 'image/png'
          ? 'png'
          : contentType === 'image/webp'
            ? 'webp'
            : contentType === 'image/gif'
              ? 'gif'
              : 'jpg';
      const path = `questions/${crypto.randomUUID()}.${ext}`;

      let upload = await db.storage
        .from(IMAGE_BUCKET)
        .upload(path, bytes, { contentType, upsert: false });

      if (upload.error) {
        // 보관함이 아직 없으면 만들어 두고 한 번 더 시도한다.
        try {
          await db.storage.createBucket(IMAGE_BUCKET, { public: true });
        } catch {
          // 이미 있으면 무시하고 다시 올려 본다.
        }
        upload = await db.storage
          .from(IMAGE_BUCKET)
          .upload(path, bytes, { contentType, upsert: false });
      }

      if (upload.error) return json({ error: upload.error.message }, 400);
      return json({ ok: true, path });
    }

    if (action === 'save-question') {
      const input = (body.question ?? {}) as Record<string, unknown>;
      const subjectId = text(input.subjectId, 60);
      const questionText = text(input.question, 1000);
      const choices = Array.isArray(input.choices)
        ? input.choices.map((choice) => text(choice, 400)).filter((choice) => choice.length > 0)
        : [];
      const answerIndex = intOr(input.answerIndex, -1);
      const explanation = text(input.explanation, 2000);
      const imagePath = text(input.imagePath, 1000);

      if (!subjectId) return json({ error: '세부 업무를 선택해 주세요.' }, 400);
      if (!questionText) return json({ error: '문제 내용을 입력해 주세요.' }, 400);
      if (choices.length < 2) return json({ error: '보기를 2개 이상 입력해 주세요.' }, 400);
      if (answerIndex < 0 || answerIndex >= choices.length) {
        return json({ error: '정답 번호가 올바르지 않아요.' }, 400);
      }

      const record = {
        subject_id: subjectId,
        question: questionText,
        choices,
        answer_index: answerIndex,
        explanation,
        image_path: imagePath ? imagePath : null,
        updated_at: new Date().toISOString(),
      };

      const id = text(input.id, 60);
      if (id) {
        // 수정할 때는 원래 순서를 그대로 유지한다. (0번으로 덮어써서 순서가 겹치는 문제 방지)
        let order = sortOrderOrNull(input.sortOrder);
        const { data: current } = await db
          .from('questions')
          .select('sort_order, answer_index')
          .eq('id', id)
          .maybeSingle();

        const currentRow = current as
          | { sort_order?: number | null; answer_index?: number | null }
          | null;

        if (order === null) order = intOr(currentRow?.sort_order, 0);
        // 정답이 바뀌면 이미 본 응시자의 점수도 함께 바로잡아야 하므로 이전 정답을 기억한다.
        const previousAnswer = currentRow ? intOr(currentRow.answer_index, -1) : -1;

        let updateResult = await db
          .from('questions')
          .update({ ...record, sort_order: order })
          .eq('id', id);
        if (updateResult.error?.code === '23505') {
          updateResult = await db
            .from('questions')
            .update({ ...record, sort_order: await nextSortOrder(subjectId) })
            .eq('id', id);
        }
        if (updateResult.error) {
          return json({ error: updateResult.error.message }, 400);
        }

        let recalculated: { quizUpdated: number; practicalUpdated: number } | null = null;
        if (currentRow && previousAnswer !== answerIndex) {
          try {
            recalculated = await recalcAllScores();
          } catch {
            // 점수 재계산에 실패해도 문제 수정 자체는 그대로 완료한다.
          }
        }

        return json({ ok: true, id, recalculated });
      }

      // 새 문제는 순서를 넘겨받지 않으면 그 세부 업무의 맨 뒤에 붙인다.
      let insertOrder = sortOrderOrNull(input.sortOrder);
      if (insertOrder === null) insertOrder = await nextSortOrder(subjectId);

      let insertResult = await db
        .from('questions')
        .insert({ ...record, sort_order: insertOrder })
        .select('id')
        .maybeSingle();
      if (insertResult.error?.code === '23505') {
        insertResult = await db
          .from('questions')
          .insert({ ...record, sort_order: await nextSortOrder(subjectId) })
          .select('id')
          .maybeSingle();
      }
      if (insertResult.error) return json({ error: insertResult.error.message }, 400);
      return json({
        ok: true,
        id: (insertResult.data as { id?: string } | null)?.id ?? '',
      });
    }

    if (action === 'delete-question') {
      const id = text(body.id, 60);
      if (!id) return json({ error: '삭제할 문제를 찾을 수 없어요.' }, 400);
      const { error } = await db.from('questions').delete().eq('id', id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    if (action === 'save-subject') {
      const input = (body.subject ?? {}) as Record<string, unknown>;
      const title = text(input.title, 200);
      if (!title) return json({ error: '세부 업무 이름을 입력해 주세요.' }, 400);
      const level = text(input.level, 20) === 'advanced' ? 'advanced' : 'basic';

      const record = {
        title,
        short_title: text(input.shortTitle, 60) || title.slice(0, 12),
        category: text(input.category, 40) || '공통',
        level,
        icon: text(input.icon, 60) || 'ri-book-open-line',
        description: text(input.description, 400),
        badge: text(input.badge, 20) || (level === 'advanced' ? '심화' : '기본'),
        image: text(input.image, 1000),
        image_alt: text(input.imageAlt, 200) || `${title} 안내 이미지`,
        estimated_minutes: Math.max(1, intOr(input.estimatedMinutes, 3)),
        sort_order: intOr(input.sortOrder, 0),
      };

      const id = text(input.id, 60);
      if (id) {
        const { error } = await db.from('subjects').update(record).eq('id', id);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true, id });
      }

      const newId = crypto.randomUUID();
      const { error } = await db.from('subjects').insert({ id: newId, ...record });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true, id: newId });
    }

    if (action === 'member-stats') {
      const id = text(body.id, 60);
      if (!id) return json({ error: '확인할 계정을 찾을 수 없어요.' }, 400);

      const { data: traineeData, error: traineeError } = await db
        .from('trainees')
        .select('id, nickname, code, is_admin, created_at')
        .eq('id', id)
        .maybeSingle();
      if (traineeError) return json({ error: traineeError.message }, 400);

      const trainee = (traineeData ?? null) as TraineeRow | null;
      if (!trainee) return json({ error: '해당 계정을 찾을 수 없어요.' }, 404);

      const { data: subjectData } = await db
        .from('subjects')
        .select('id, title, short_title, category, sort_order')
        .order('sort_order', { ascending: true });
      const subjectRows = (subjectData ?? []) as Array<{
        id: string;
        title: string | null;
        short_title: string | null;
        category: string | null;
        sort_order: number | null;
      }>;

      const { data: questionData } = await db
        .from('questions')
        .select('id, subject_id, question, choices, answer_index, explanation, image_path, sort_order');
      const questionRows = (questionData ?? []) as Array<{
        id: string;
        subject_id: string;
        question: string | null;
        choices: unknown;
        answer_index: number | null;
        explanation: string | null;
        image_path: string | null;
        sort_order: number | null;
      }>;

      const { data: attemptData, error: attemptError } = await db
        .from('quiz_attempts')
        .select('id, subject_id, score, total, answers, created_at')
        .eq('code', trainee.code ?? '')
        .order('created_at', { ascending: true });
      if (attemptError) return json({ error: attemptError.message }, 400);

      type AttemptRow = {
        id: string;
        subject_id: string;
        score: number;
        total: number;
        answers:
          | Array<{ questionId?: string; isCorrect?: boolean; selectedIndex?: number }>
          | null;
        created_at: string;
      };
      const attempts = (attemptData ?? []) as AttemptRow[];

      // 실전 테스트는 별도 표에 쌓이므로 최신순으로 함께 읽어 온다.
      type PracticalRow = {
        id: string;
        score: number | null;
        total: number | null;
        basic_score: number | null;
        basic_total: number | null;
        advanced_score: number | null;
        advanced_total: number | null;
        passed: boolean | null;
        created_at: string;
      };
      const { data: practicalData, error: practicalError } = await db
        .from('practical_attempts')
        .select(
          'id, score, total, basic_score, basic_total, advanced_score, advanced_total, passed, created_at',
        )
        .eq('code', trainee.code ?? '')
        .order('created_at', { ascending: false });
      if (practicalError) return json({ error: practicalError.message }, 400);

      const practicalRows = (practicalData ?? []) as PracticalRow[];
      const practicalRates = practicalRows.map((row) =>
        percent(intOr(row.score, 0), intOr(row.total, 0)),
      );
      // 기록 전체를 최신순으로 읽어 두었으므로, 맨 뒤가 가장 처음 응시한 결과다.
      const firstPractical = practicalRows[practicalRows.length - 1] ?? null;
      const firstRate = firstPractical
        ? percent(intOr(firstPractical.score, 0), intOr(firstPractical.total, 0))
        : null;
      const lastRate = practicalRates.length > 0 ? practicalRates[0] : null;
      const practicalSummary = {
        attemptCount: practicalRows.length,
        passedCount: practicalRows.filter((row) => Boolean(row.passed)).length,
        bestScore: practicalRates.length > 0 ? Math.max(...practicalRates) : 0,
        lastScore: lastRate,
        lastAt: practicalRows[0]?.created_at ?? '',
        firstScore: firstRate,
        firstAt: firstPractical?.created_at ?? '',
        growth: firstRate !== null && lastRate !== null ? lastRate - firstRate : 0,
      };

      const questionSubject = new Map<string, string>();
      const currentAnswerById = new Map<string, number>();
      questionRows.forEach((row) => {
        questionSubject.set(row.id, row.subject_id);
        currentAnswerById.set(row.id, intOr(row.answer_index, -1));
      });

      // 저장된 점수 대신 현재 정답표로 다시 채점한 점수를 쓴다.
      // (출제 오류로 정답이 수정된 경우에도 표시가 어긋나지 않는다)
      const effectiveScore = (attempt: AttemptRow): number => {
        const answers = Array.isArray(attempt.answers) ? attempt.answers : [];
        if (answers.length === 0) return intOr(attempt.score, 0);
        return answers.filter((answer) => {
          const questionId = text(answer?.questionId, 80);
          const correctIndex = currentAnswerById.get(questionId);
          if (correctIndex === undefined) return Boolean(answer?.isCorrect);
          return intOr(answer?.selectedIndex, -1) === correctIndex;
        }).length;
      };

      // 같은 문제를 여러 번 풀었다면 가장 최근 결과로 집계한다.
      const latest = new Map<
        string,
        { isCorrect: boolean; subjectId: string; selectedIndex: number; answeredAt: string }
      >();
      attempts.forEach((attempt) => {
        const answers = Array.isArray(attempt.answers) ? attempt.answers : [];
        answers.forEach((answer) => {
          const questionId = text(answer?.questionId, 80);
          if (!questionId) return;
          const selectedIndex = intOr(answer?.selectedIndex, -1);
          const correctIndex = currentAnswerById.get(questionId);
          // 저장된 판정 대신 현재 정답표로 다시 판정해, 정답이 수정된 문제도 바로 반영한다.
          const isCorrect =
            correctIndex === undefined ? Boolean(answer?.isCorrect) : selectedIndex === correctIndex;
          latest.set(questionId, {
            isCorrect,
            subjectId: questionSubject.get(questionId) ?? attempt.subject_id,
            selectedIndex,
            answeredAt: attempt.created_at,
          });
        });
      });

      let answeredQuestions = 0;
      let correctQuestions = 0;
      latest.forEach((value) => {
        answeredQuestions += 1;
        if (value.isCorrect) correctQuestions += 1;
      });

      const subjectsStat = subjectRows.map((subject) => {
        let answeredCount = 0;
        let correctCount = 0;
        latest.forEach((value) => {
          if (value.subjectId !== subject.id) return;
          answeredCount += 1;
          if (value.isCorrect) correctCount += 1;
        });

        const subjectAttempts = attempts.filter((row) => row.subject_id === subject.id);
        const last = subjectAttempts[subjectAttempts.length - 1];

        return {
          id: subject.id,
          title: subject.title ?? subject.id,
          shortTitle: subject.short_title ?? subject.title ?? subject.id,
          category: subject.category ?? '',
          questionCount: questionRows.filter((row) => row.subject_id === subject.id).length,
          answeredCount,
          correctCount,
          accuracy: percent(correctCount, answeredCount),
          attemptCount: subjectAttempts.length,
          lastScore: last ? effectiveScore(last) : null,
          lastTotal: last ? last.total : null,
          lastAt: last ? last.created_at : '',
        };
      });

      const totalScore = attempts.reduce((sum, row) => sum + effectiveScore(row), 0);
      const totalAsked = attempts.reduce((sum, row) => sum + row.total, 0);
      const lastAttempt = attempts[attempts.length - 1];

      const weakCandidates = subjectsStat
        .filter((row) => row.answeredCount > 0)
        .sort((a, b) => a.accuracy - b.accuracy || b.answeredCount - a.answeredCount);

      // 틀린 문제는 가장 최근 응시 결과를 기준으로 모은다.
      const questionById = new Map(questionRows.map((row) => [row.id, row]));
      const subjectTitleById = new Map(
        subjectRows.map((subject) => [
          subject.id,
          subject.short_title ?? subject.title ?? subject.id,
        ]),
      );

      const wrongItems = Array.from(latest.entries())
        .filter(([, value]) => !value.isCorrect)
        .map(([questionId, value]) => {
          const row = questionById.get(questionId);
          if (!row) return null;
          return {
            questionId,
            subjectId: value.subjectId,
            subjectTitle: subjectTitleById.get(value.subjectId) ?? '',
            question: row.question ?? '',
            choices: Array.isArray(row.choices)
              ? (row.choices as unknown[]).map((choice) => String(choice ?? ''))
              : [],
            answerIndex: intOr(row.answer_index, -1),
            selectedIndex: value.selectedIndex,
            explanation: row.explanation ?? '',
            imagePath: row.image_path ?? '',
            answeredAt: value.answeredAt,
            sortOrder: intOr(row.sort_order, 0),
            subjectOrder: subjectRows.findIndex((subject) => subject.id === value.subjectId),
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
        .sort((a, b) => a.subjectOrder - b.subjectOrder || a.sortOrder - b.sortOrder)
        .slice(0, 100);

      const signedImages: Record<string, string> = {};
      const imagePaths = wrongItems
        .map((item) => item.imagePath)
        .filter((path) => Boolean(path) && !/^https?:\/\//i.test(path));
      if (imagePaths.length > 0) {
        try {
          const { data: signedData } = await db.storage
            .from(IMAGE_BUCKET)
            .createSignedUrls(imagePaths, 3600);
          ((signedData ?? []) as Array<{ path?: string; signedUrl?: string }>).forEach((item) => {
            if (item.path && item.signedUrl) signedImages[item.path] = item.signedUrl;
          });
        } catch {
          // 이미지 주소를 만들지 못해도 글 목록은 그대로 보여 준다.
        }
      }

      const wrongAnswers = wrongItems.map((item) => ({
        questionId: item.questionId,
        subjectId: item.subjectId,
        subjectTitle: item.subjectTitle,
        question: item.question,
        choices: item.choices,
        answerIndex: item.answerIndex,
        selectedIndex: item.selectedIndex,
        explanation: item.explanation,
        imageUrl: item.imagePath
          ? /^https?:\/\//i.test(item.imagePath)
            ? item.imagePath
            : (signedImages[item.imagePath] ?? '')
          : '',
        answeredAt: item.answeredAt,
      }));

      return json({
        ok: true,
        member: {
          id: trainee.id,
          nickname: trainee.nickname ?? '',
          code: trainee.code ?? '',
          isAdmin: Boolean(trainee.is_admin),
          createdAt: trainee.created_at ?? '',
        },
        summary: {
          totalQuestions: questionRows.length,
          answeredQuestions,
          correctQuestions,
          accuracy: percent(correctQuestions, answeredQuestions),
          progress: percent(answeredQuestions, questionRows.length),
          attemptCount: attempts.length,
          averageScore: percent(totalScore, totalAsked),
          lastAt: lastAttempt ? lastAttempt.created_at : '',
        },
        subjects: subjectsStat,
        weakSubject: weakCandidates[0] ?? null,
        recent: attempts
          .slice(-10)
          .reverse()
          .map((row) => ({
            id: row.id,
            subjectId: row.subject_id,
            subjectTitle:
              subjectRows.find((subject) => subject.id === row.subject_id)?.short_title ??
              row.subject_id,
            score: effectiveScore(row),
            total: row.total,
            createdAt: row.created_at,
          })),
        wrongAnswers,
        practicalSummary,
        practical: practicalRows.slice(0, 30).map((row) => ({
          id: row.id,
          score: intOr(row.score, 0),
          total: intOr(row.total, 0),
          basicScore: intOr(row.basic_score, 0),
          basicTotal: intOr(row.basic_total, 0),
          advancedScore: intOr(row.advanced_score, 0),
          advancedTotal: intOr(row.advanced_total, 0),
          passed: Boolean(row.passed),
          createdAt: row.created_at,
        })),
      });
    }

    // 실전 테스트 기록 한 건을 펼쳐 오답 문항과 해설을 확인할 때 쓴다.
    if (action === 'practical-attempt') {
      const attemptId = text(body.id, 60);
      const memberCode = text(body.memberCode, 40);
      if (!attemptId) return json({ error: '확인할 실전 테스트 기록을 찾을 수 없어요.' }, 400);

      const { data: attemptData, error: attemptError } = await db
        .from('practical_attempts')
        .select(
          'id, code, nickname, score, total, basic_score, basic_total, advanced_score, advanced_total, passed, answers, created_at',
        )
        .eq('id', attemptId)
        .maybeSingle();
      if (attemptError) return json({ error: attemptError.message }, 400);

      const attempt = (attemptData ?? null) as
        | {
            id: string;
            code: string | null;
            nickname: string | null;
            score: number | null;
            total: number | null;
            basic_score: number | null;
            basic_total: number | null;
            advanced_score: number | null;
            advanced_total: number | null;
            passed: boolean | null;
            answers: StoredPracticalAnswer[] | null;
            created_at: string;
          }
        | null;

      if (!attempt) return json({ error: '해당 실전 테스트 기록을 찾을 수 없어요.' }, 404);
      if (
        memberCode &&
        (attempt.code ?? '').trim().toLowerCase() !== memberCode.trim().toLowerCase()
      ) {
        return json({ error: '다른 회원의 기록은 열람할 수 없어요.' }, 403);
      }

      const stored = Array.isArray(attempt.answers) ? attempt.answers : [];
      // 저장된 키는 "세부업무ID::문제ID" 형태다. 문제 ID는 두 번째 구간부터 끝까지다.
      const entries = stored.map((answer) => {
        const key = text(answer?.key, 400);
        const split = key.indexOf('::');
        return {
          subjectId: split >= 0 ? key.slice(0, split) : '',
          questionId: split >= 0 ? key.slice(split + 2) : key,
          selectedIndex: intOr(answer?.selectedIndex, -1),
          storedCorrect: answer?.isCorrect === true,
        };
      });

      const questionIds = Array.from(
        new Set(entries.map((entry) => entry.questionId).filter((value) => Boolean(value))),
      );
      type PracticalQuestionRow = {
        id: string;
        subject_id: string;
        question: string | null;
        choices: unknown;
        answer_index: number | null;
        explanation: string | null;
        image_path: string | null;
      };
      const questionById = new Map<string, PracticalQuestionRow>();
      if (questionIds.length > 0) {
        const { data: questionData } = await db
          .from('questions')
          .select('id, subject_id, question, choices, answer_index, explanation, image_path')
          .in('id', questionIds);
        ((questionData ?? []) as PracticalQuestionRow[]).forEach((row) => {
          questionById.set(row.id, row);
        });
      }

      const subjectIds = Array.from(
        new Set([
          ...entries.map((entry) => entry.subjectId),
          ...Array.from(questionById.values()).map((row) => row.subject_id),
        ]),
      ).filter((value) => Boolean(value));

      const subjectTitleById = new Map<string, string>();
      if (subjectIds.length > 0) {
        const { data: subjectData } = await db
          .from('subjects')
          .select('id, title, short_title')
          .in('id', subjectIds);
        ((subjectData ?? []) as Array<{
          id: string;
          title: string | null;
          short_title: string | null;
        }>).forEach((row) => {
          subjectTitleById.set(row.id, row.short_title ?? row.title ?? row.id);
        });
      }

      const wrongItems = entries
        .map((entry) => {
          const row = questionById.get(entry.questionId);
          if (!row) return null;
          const answerIndex = intOr(row.answer_index, -1);
          // 저장된 판정 대신 현재 정답표로 다시 판정해, 정답이 수정된 문제도 바로 반영한다.
          const isCorrect =
            answerIndex >= 0 ? entry.selectedIndex === answerIndex : entry.storedCorrect;
          if (isCorrect) return null;
          return {
            questionId: row.id,
            subjectId: row.subject_id || entry.subjectId,
            subjectTitle: subjectTitleById.get(row.subject_id || entry.subjectId) ?? '',
            question: row.question ?? '',
            choices: Array.isArray(row.choices)
              ? (row.choices as unknown[]).map((choice) => String(choice ?? ''))
              : [],
            answerIndex,
            selectedIndex: entry.selectedIndex,
            explanation: row.explanation ?? '',
            imagePath: row.image_path ?? '',
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

      // 문제 사진은 비공개 보관함에 있으므로 열람용 주소를 새로 만든다.
      const signedImages: Record<string, string> = {};
      const imagePaths = Array.from(
        new Set(
          wrongItems
            .map((item) => item.imagePath)
            .filter((path) => Boolean(path) && !/^https?:\/\//i.test(path)),
        ),
      );
      if (imagePaths.length > 0) {
        try {
          const { data: signedData } = await db.storage
            .from(IMAGE_BUCKET)
            .createSignedUrls(imagePaths, 3600);
          ((signedData ?? []) as Array<{ path?: string; signedUrl?: string }>).forEach((item) => {
            if (item.path && item.signedUrl) signedImages[item.path] = item.signedUrl;
          });
        } catch {
          // 이미지 주소를 만들지 못해도 글 목록은 그대로 보여 준다.
        }
      }

      return json({
        ok: true,
        attempt: {
          id: attempt.id,
          score: intOr(attempt.score, 0),
          total: intOr(attempt.total, 0),
          basicScore: intOr(attempt.basic_score, 0),
          basicTotal: intOr(attempt.basic_total, 0),
          advancedScore: intOr(attempt.advanced_score, 0),
          advancedTotal: intOr(attempt.advanced_total, 0),
          passed: Boolean(attempt.passed),
          createdAt: attempt.created_at,
        },
        wrongAnswers: wrongItems.map((item) => ({
          questionId: item.questionId,
          subjectId: item.subjectId,
          subjectTitle: item.subjectTitle,
          question: item.question,
          choices: item.choices,
          answerIndex: item.answerIndex,
          selectedIndex: item.selectedIndex,
          explanation: item.explanation,
          imageUrl: item.imagePath
            ? /^https?:\/\//i.test(item.imagePath)
              ? item.imagePath
              : (signedImages[item.imagePath] ?? '')
            : '',
          answeredAt: attempt.created_at,
        })),
      });
    }

    if (action === 'list-trainees') {
      const { data, error } = await db
        .from('trainees')
        .select('id, nickname, code, is_admin, created_at')
        .order('created_at', { ascending: false });
      if (error) return json({ error: error.message }, 400);

      const { data: attempts } = await db.from('quiz_attempts').select('trainee_id');
      const counts = new Map<string, number>();
      ((attempts ?? []) as Array<{ trainee_id: string | null }>).forEach((row) => {
        if (!row.trainee_id) return;
        counts.set(row.trainee_id, (counts.get(row.trainee_id) ?? 0) + 1);
      });

      // 실전 테스트 기록은 쿠코드 기준으로 묶어서 목록에 요약해 준다.
      const { data: practicalData } = await db
        .from('practical_attempts')
        .select('code, score, total, passed, created_at')
        .order('created_at', { ascending: false });
      const practicalByCode = new Map<
        string,
        { count: number; passed: number; best: number; lastAt: string }
      >();
      ((practicalData ?? []) as Array<{
        code: string | null;
        score: number | null;
        total: number | null;
        passed: boolean | null;
        created_at: string;
      }>).forEach((row) => {
        const key = (row.code ?? '').trim().toUpperCase();
        if (!key) return;
        const current = practicalByCode.get(key) ?? {
          count: 0,
          passed: 0,
          best: 0,
          lastAt: '',
        };
        current.count += 1;
        if (row.passed) current.passed += 1;
        current.best = Math.max(current.best, percent(intOr(row.score, 0), intOr(row.total, 0)));
        if (!current.lastAt) current.lastAt = row.created_at;
        practicalByCode.set(key, current);
      });

      const trainees = ((data ?? []) as TraineeRow[]).map((row) => ({
        id: row.id,
        nickname: row.nickname ?? '',
        code: row.code ?? '',
        is_admin: Boolean(row.is_admin),
        created_at: row.created_at ?? '',
        attempt_count: counts.get(row.id) ?? 0,
        practical_count: practicalByCode.get((row.code ?? '').trim().toUpperCase())?.count ?? 0,
        practical_passed: practicalByCode.get((row.code ?? '').trim().toUpperCase())?.passed ?? 0,
        practical_best: practicalByCode.get((row.code ?? '').trim().toUpperCase())?.best ?? 0,
      }));

      return json({ ok: true, trainees });
    }

    if (action === 'save-trainee') {
      const input = (body.trainee ?? {}) as Record<string, unknown>;
      const nickname = text(input.nickname, 40);
      // 등록되는 쿠코드는 항상 대문자로 통일한다.
      const traineeCode = text(input.code, 40).toUpperCase();
      const id = text(input.id, 60);
      const isAdmin = input.isAdmin === true || input.isAdmin === 'true';

      if (nickname.length < 1) return json({ error: '관리자 이름을 입력해 주세요.' }, 400);
      if (traineeCode.length < 2) {
        return json({ error: '쿠코드를 2자 이상 입력해 주세요.' }, 400);
      }
      if (await findAdmin(traineeCode)) {
        return json({ error: '관리자 쿠코드는 회원으로 등록할 수 없어요.' }, 400);
      }

      const { data: existing, error: findError } = await db
        .from('trainees')
        .select('id')
        .ilike('code', codePattern(traineeCode))
        .limit(1);
      if (findError) return json({ error: findError.message }, 400);

      const existingId = ((existing ?? [])[0] as { id?: string } | undefined)?.id ?? '';
      if (existingId && existingId !== id) {
        return json({ error: '이미 등록된 쿠코드예요. 다른 쿠코드를 사용해 주세요.' }, 400);
      }

      if (id) {
        const { error } = await db
          .from('trainees')
          .update({ nickname, code: traineeCode, is_admin: isAdmin })
          .eq('id', id);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true, id });
      }

      const { data, error } = await db
        .from('trainees')
        .insert({ nickname, code: traineeCode, is_admin: isAdmin })
        .select('id')
        .maybeSingle();
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true, id: (data as { id?: string } | null)?.id ?? '' });
    }

    if (action === 'delete-trainee') {
      const id = text(body.id, 60);
      if (!id) return json({ error: '삭제할 회원을 찾을 수 없어요.' }, 400);
      const { error } = await db.from('trainees').delete().eq('id', id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    if (action === 'save-course') {
      const input = (body.course ?? {}) as Record<string, unknown>;
      const name = text(input.name, 40);
      if (!name) return json({ error: '과정 이름을 입력해 주세요.' }, 400);

      const record = {
        name,
        icon: text(input.icon, 60) || 'ri-folder-3-line',
        description: text(input.description, 400),
        has_advanced: input.hasAdvanced === true || input.hasAdvanced === 'true',
        sort_order: intOr(input.sortOrder, 0),
        updated_at: new Date().toISOString(),
      };

      const id = text(input.id, 60);
      if (id) {
        const { data: current, error: findError } = await db
          .from('courses')
          .select('id, name')
          .eq('id', id)
          .maybeSingle();
        if (findError) return json({ error: findError.message }, 400);
        if (!current) return json({ error: '수정할 과정을 찾을 수 없어요.' }, 404);

        const previousName = (current as { name?: string }).name ?? '';

        const { error } = await db.from('courses').update(record).eq('id', id);
        if (error) {
          if (error.code === '23505') {
            return json({ error: '같은 이름의 과정이 이미 있어요.' }, 400);
          }
          return json({ error: error.message }, 400);
        }

        // 과정 이름이 바뀌면 그 과정에 속한 세부 업무의 분류도 함께 옮겨 준다.
        if (previousName && previousName !== name) {
          const { error: moveError } = await db
            .from('subjects')
            .update({ category: name })
            .eq('category', previousName);
          if (moveError) return json({ error: moveError.message }, 400);
        }

        return json({ ok: true, id });
      }

      const newId = `course-${crypto.randomUUID()}`;
      const { error } = await db.from('courses').insert({ id: newId, ...record });
      if (error) {
        if (error.code === '23505') {
          return json({ error: '같은 이름의 과정이 이미 있어요.' }, 400);
        }
        return json({ error: error.message }, 400);
      }
      return json({ ok: true, id: newId });
    }

    if (action === 'delete-course') {
      const id = text(body.id, 60);
      if (!id) return json({ error: '삭제할 과정을 찾을 수 없어요.' }, 400);

      const { data: current, error: findError } = await db
        .from('courses')
        .select('name')
        .eq('id', id)
        .maybeSingle();
      if (findError) return json({ error: findError.message }, 400);
      if (!current) return json({ error: '이미 삭제된 과정이에요.' }, 404);

      const courseName = (current as { name?: string }).name ?? '';
      const { count, error: countError } = await db
        .from('subjects')
        .select('id', { count: 'exact', head: true })
        .eq('category', courseName);
      if (countError) return json({ error: countError.message }, 400);
      if ((count ?? 0) > 0) {
        return json(
          { error: '세부 업무가 남아 있는 과정은 삭제할 수 없어요. 세부 업무를 먼저 정리해 주세요.' },
          400,
        );
      }

      const { error } = await db.from('courses').delete().eq('id', id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    if (action === 'delete-subject') {
      const id = text(body.id, 60);
      if (!id) return json({ error: '삭제할 세부 업무를 찾을 수 없어요.' }, 400);

      const { count, error: countError } = await db
        .from('questions')
        .select('id', { count: 'exact', head: true })
        .eq('subject_id', id);
      if (countError) return json({ error: countError.message }, 400);
      if ((count ?? 0) > 0) {
        return json({ error: '문제가 남아 있는 세부 업무는 삭제할 수 없어요. 문제를 먼저 정리해 주세요.' }, 400);
      }

      const { error } = await db.from('subjects').delete().eq('id', id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    return json({ error: '알 수 없는 요청이에요.' }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했어요.';
    return json({ error: message }, 500);
  }
});
