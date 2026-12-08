import { useState } from 'react';
import { fetchBackup } from '@/lib/adminApi';
import {
  backupFileName,
  buildDataSql,
  buildJsonBackup,
  downloadTextFile,
  summarizeBackup,
} from '@/lib/backup';
import { getSession } from '@/lib/quizStore';

type Kind = 'sql' | 'json';

export default function BackupPanel() {
  const [busy, setBusy] = useState<Kind | ''>('');
  const [done, setDone] = useState('');
  const [error, setError] = useState('');

  const handleDownload = async (kind: Kind) => {
    const session = getSession();
    if (!session?.code) {
      setError('다시 로그인한 뒤 시도해 주세요.');
      return;
    }

    setBusy(kind);
    setDone('');
    setError('');
    try {
      const payload = await fetchBackup(session.code);
      if (kind === 'sql') {
        downloadTextFile(
          backupFileName('sql'),
          buildDataSql(payload),
          'application/sql;charset=utf-8',
        );
      } else {
        downloadTextFile(
          backupFileName('json'),
          buildJsonBackup(payload),
          'application/json;charset=utf-8',
        );
      }
      setDone(`${summarizeBackup(payload)} — 파일을 내려받았습니다.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '백업 파일을 만들지 못했어요.');
    } finally {
      setBusy('');
    }
  };

  return (
    <section className="mt-4 bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
      <div className="flex flex-col sm:flex-row sm:items-start gap-3">
        <span className="w-11 h-11 rounded-lg bg-secondary-100 text-secondary-700 flex items-center justify-center shrink-0">
          <i className="ri-database-2-line text-[26px]"></i>
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-[22px] font-black text-foreground-950">데이터 백업</h2>
          <p className="mt-1 text-[17.5px] leading-relaxed text-foreground-600">
            지금 등록된 회원·문제·점수 기록을 파일 하나로 내려받습니다. 다른 서버로 옮길 때
            <span className="font-label font-bold text-foreground-800"> 이전용 SQL 파일</span>을,
            보관·확인용으로는{' '}
            <span className="font-label font-bold text-foreground-800">JSON 파일</span>을 쓰세요.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={() => handleDownload('sql')}
          disabled={busy !== ''}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-primary-500 text-background-50 font-label font-bold text-[17.5px] whitespace-nowrap cursor-pointer hover:bg-primary-600 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <i className={busy === 'sql' ? 'ri-loader-4-line text-[21px] animate-spin' : 'ri-file-code-line text-[21px]'}></i>
          {busy === 'sql' ? '만드는 중...' : '이전용 SQL 내려받기'}
        </button>
        <button
          type="button"
          onClick={() => handleDownload('json')}
          disabled={busy !== ''}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-secondary-500 text-background-50 font-label font-bold text-[17.5px] whitespace-nowrap cursor-pointer hover:bg-secondary-600 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <i className={busy === 'json' ? 'ri-loader-4-line text-[21px] animate-spin' : 'ri-file-text-line text-[21px]'}></i>
          {busy === 'json' ? '만드는 중...' : 'JSON 백업 내려받기'}
        </button>
      </div>

      {done ? (
        <p className="mt-3 flex items-start gap-1.5 text-[17px] text-primary-700">
          <i className="ri-checkbox-circle-line text-[20px] shrink-0"></i>
          <span className="min-w-0 break-keep">{done}</span>
        </p>
      ) : null}

      {error ? (
        <p className="mt-3 flex items-start gap-1.5 text-[17px] text-accent-800">
          <i className="ri-error-warning-line text-[20px] shrink-0"></i>
          <span className="min-w-0 break-keep">{error}</span>
        </p>
      ) : null}

      <p className="mt-3 pt-3 border-t border-background-200 text-[16.5px] leading-relaxed text-foreground-500">
        <i className="ri-information-line mr-1"></i>
        사진 파일은 데이터베이스가 아니라 별도 보관함에 있어서, 백업 파일에 담기지 않습니다. 파일 끝에
        적힌 사진 목록을 참고해 함께 옮겨 주세요.
      </p>
    </section>
  );
}