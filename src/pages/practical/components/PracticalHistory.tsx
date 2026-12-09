import { Link } from 'react-router-dom';
import { PRACTICAL_PASS_SCORE } from '@/lib/practical';
import type { PracticalRecord } from '@/lib/practicalApi';
import { formatCompletedAt } from '@/lib/quizStore';

type PracticalHistoryProps = {
  records: PracticalRecord[];
  loading: boolean;
  error: string;
  onRetry: () => void;
};

function rate(record: PracticalRecord): number {
  return record.total > 0 ? Math.round((record.score / record.total) * 100) : 0;
}

export default function PracticalHistory({
  records,
  loading,
  error,
  onRetry,
}: PracticalHistoryProps) {
  const best = records.reduce((max, record) => Math.max(max, rate(record)), 0);
  const passedCount = records.filter((record) => rate(record) >= PRACTICAL_PASS_SCORE).length;

  return (
    <section className="mt-5 md:mt-6 bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-2 md:gap-2.5 flex-1 min-w-0">
          <span className="w-9 h-9 md:w-10 md:h-10 rounded-md bg-primary-50 border border-primary-100 text-primary-600 flex items-center justify-center shrink-0">
            <i className="ri-history-line text-[20px] md:text-[25px]"></i>
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-[17px] md:text-[23px] font-black text-foreground-950">
              내 실전 테스트 기록
            </h2>
            <p className="mt-0.5 text-[12.5px] md:text-[16.5px] text-foreground-500 break-keep">
              응시한 기록은 서버에 저장되어 다른 기기에서도 그대로 확인됩니다.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="px-2 py-1 rounded bg-background-100 border border-background-200 text-[11.5px] md:text-[15.5px] font-label font-bold text-foreground-600 whitespace-nowrap">
            응시 {records.length}회
          </span>
          <span className="px-2 py-1 rounded bg-secondary-100 border border-secondary-200 text-[11.5px] md:text-[15.5px] font-label font-bold text-secondary-900 whitespace-nowrap">
            합격 {passedCount}회
          </span>
          <span className="px-2 py-1 rounded bg-accent-100 border border-accent-200 text-[11.5px] md:text-[15.5px] font-label font-bold text-accent-900 whitespace-nowrap">
            최고 {best}점
          </span>
        </div>
      </div>

      {loading ? (
        <div className="mt-3 py-8 flex flex-col items-center gap-2 text-foreground-500">
          <i className="ri-loader-4-line text-[26px] animate-spin"></i>
          <p className="text-[13px] md:text-[17px]">기록을 불러오는 중입니다…</p>
        </div>
      ) : error ? (
        <div className="mt-3 rounded-md bg-primary-50 border border-primary-200 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2">
          <p className="flex-1 text-[12.5px] md:text-[17px] text-primary-700">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="self-start sm:self-auto inline-flex items-center gap-1 h-8 px-3 rounded-md border border-primary-300 bg-background-50 text-[12.5px] md:text-[16.5px] font-label font-bold text-primary-700 hover:bg-primary-100 transition-colors whitespace-nowrap cursor-pointer"
          >
            <i className="ri-refresh-line"></i> 다시 시도
          </button>
        </div>
      ) : records.length === 0 ? (
        <div className="mt-3 rounded-md border border-dashed border-background-300 px-4 py-7 text-center">
          <i className="ri-file-chart-line text-[24px] md:text-[28px] text-foreground-400"></i>
          <p className="mt-1.5 text-[13px] md:text-[17.5px] font-bold text-foreground-800">
            아직 서버에 남은 실전 테스트 기록이 없어요
          </p>
          <p className="mt-0.5 text-[12px] md:text-[16px] text-foreground-500">
            테스트를 제출하면 이곳에 기록이 쌓입니다.
          </p>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-background-200">
          {records.slice(0, 6).map((record) => {
            const percent = rate(record);
            const passed = percent >= PRACTICAL_PASS_SCORE;
            const basicPercent =
              record.basicTotal === 0
                ? 0
                : Math.round((record.basicScore / record.basicTotal) * 100);
            const advancedPercent =
              record.advancedTotal === 0
                ? 0
                : Math.round((record.advancedScore / record.advancedTotal) * 100);
            return (
              <li key={record.id} className="py-2.5 md:py-3 flex items-center gap-2.5 flex-wrap">
                <span className="text-[12.5px] md:text-[16.5px] text-foreground-500 whitespace-nowrap">
                  {formatCompletedAt(record.createdAt)}
                </span>
                <span
                  className={[
                    'px-1.5 py-0.5 rounded text-[11.5px] md:text-[15px] font-label font-bold border whitespace-nowrap',
                    passed
                      ? 'bg-secondary-100 border-secondary-200 text-secondary-900'
                      : 'bg-accent-100 border-accent-200 text-accent-900',
                  ].join(' ')}
                >
                  {passed ? '합격' : '재응시 권장'}
                </span>
                <span className="flex-1 min-w-0 text-[12px] md:text-[16px] text-foreground-500 truncate">
                  기본 {record.basicScore}/{record.basicTotal} · 심화 {record.advancedScore}/
                  {record.advancedTotal} ({basicPercent}% · {advancedPercent}%)
                </span>
                <span className="text-[13px] md:text-[17.5px] font-label font-bold text-foreground-900 whitespace-nowrap">
                  {record.score}/{record.total} · {percent}점
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !error && records.length > 0 ? (
        <div className="mt-3 pt-3 border-t border-background-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <p className="text-[12px] md:text-[16px] text-foreground-600 break-keep">
            실전 테스트에서 틀린 문제를 해설과 함께 다시 볼 수 있어요.
          </p>
          <Link
            to="/wrong-notes?source=practical"
            className="self-start sm:self-auto inline-flex items-center gap-1.5 h-8 md:h-9 px-3 md:px-3.5 rounded-md bg-primary-500 text-background-50 text-[12.5px] md:text-[16.5px] font-label font-bold hover:bg-primary-600 transition-colors whitespace-nowrap cursor-pointer"
          >
            <i className="ri-file-edit-line text-[15px] md:text-[19px]"></i> 오답노트 바로 가기
          </Link>
        </div>
      ) : null}
    </section>
  );
}