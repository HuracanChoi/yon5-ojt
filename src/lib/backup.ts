import type { BackupPayload } from '@/lib/adminApi';

/**
 * 새 데이터베이스에 그대로 넣을 수 있는 순서.
 * 과정 -> 세부 업무 -> 회원 -> 문제 -> 기록 순으로 넣어야 참조가 깨지지 않는다.
 */
const TABLE_ORDER = [
  'courses',
  'subjects',
  'admins',
  'trainees',
  'questions',
  'quiz_attempts',
  'practical_attempts',
  'question_reports',
] as const;

const TABLE_LABEL: Record<string, string> = {
  courses: '과정',
  subjects: '세부 업무',
  admins: '관리자',
  trainees: '회원',
  questions: '문제',
  quiz_attempts: '풀이 기록',
  practical_attempts: '실전 테스트 기록',
  question_reports: '문제 신고',
};

/** 작은따옴표를 두 번 써서 SQL 문자열 안에 안전하게 넣는다. */
function escapeLiteral(value: string): string {
  return value.replace(/'/g, "''");
}

function rowCount(tables: Record<string, unknown[]>, table: string): number {
  const rows = tables[table];
  return Array.isArray(rows) ? rows.length : 0;
}

/** 지금 데이터를 새 데이터베이스에 그대로 넣을 수 있는 SQL 문으로 만든다. */
export function buildDataSql(payload: BackupPayload): string {
  const createdAt = new Date(payload.exportedAt);
  const stamp = Number.isNaN(createdAt.getTime())
    ? payload.exportedAt
    : createdAt.toLocaleString('ko-KR');

  const lines: string[] = [
    '-- =============================================================',
    '-- OJT 퀴즈 사이트 / 데이터 이전 파일',
    `-- 만든 시각: ${stamp}`,
    '--',
    '-- 실행 방법',
    '--   1) 0001_schema.sql 을 먼저 실행해 표를 만들어 주세요.',
    '--   2) 그 다음 이 파일을 실행하면 회원·문제·점수가 그대로 들어갑니다.',
    '--   3) 비어 있는 새 데이터베이스에서만 실행하세요.',
    '--      같은 데이터가 이미 있으면 중복 오류가 납니다.',
    '-- =============================================================',
    '',
    'begin;',
    '',
  ];

  TABLE_ORDER.forEach((table) => {
    if (rowCount(payload.tables, table) === 0) return;
    const rows = payload.tables[table] ?? [];
    const literal = escapeLiteral(JSON.stringify(rows));
    lines.push(`-- ${TABLE_LABEL[table] ?? table}: ${rows.length}건`);
    lines.push(
      `INSERT INTO public.${table} SELECT * FROM json_populate_recordset(null::public.${table}, '${literal}');`,
    );
    lines.push('');
  });

  lines.push('commit;', '');

  if (payload.imagePaths.length > 0) {
    lines.push(
      '-- 문제 사진은 데이터베이스가 아니라 보관함(스토리지)에 있습니다.',
      `-- 아래 ${payload.imagePaths.length}개 파일을 새 보관함의 같은 경로로 옮겨 주세요.`,
      ...payload.imagePaths.map((path) => `--   ${path}`),
      '',
    );
  }

  return lines.join('\n');
}

/** 사람이 읽거나 다른 시스템으로 옮길 때 쓰는 원본 형태. */
export function buildJsonBackup(payload: BackupPayload): string {
  return JSON.stringify(
    {
      exportedAt: payload.exportedAt,
      counts: TABLE_ORDER.reduce<Record<string, number>>((acc, table) => {
        acc[table] = rowCount(payload.tables, table);
        return acc;
      }, {}),
      imagePaths: payload.imagePaths,
      tables: payload.tables,
    },
    null,
    2,
  );
}

function dateStamp(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function backupFileName(extension: 'sql' | 'json'): string {
  return `ojt-backup-${dateStamp()}.${extension}`;
}

/** 브라우저에서 파일로 저장한다. */
export function downloadTextFile(fileName: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** 백업 내용을 사람이 읽기 좋은 한 줄 요약으로 만든다. */
export function summarizeBackup(payload: BackupPayload): string {
  const parts = TABLE_ORDER.filter((table) => rowCount(payload.tables, table) > 0).map(
    (table) => `${TABLE_LABEL[table] ?? table} ${rowCount(payload.tables, table)}건`,
  );
  if (parts.length === 0) return '내보낼 데이터가 없습니다.';
  return parts.join(' · ');
}