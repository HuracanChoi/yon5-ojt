import { Link } from 'react-router-dom';
import { buttonStyles } from '@/components/base/Button';
import { PRACTICAL_PASS_SCORE } from '@/lib/practical';
import type { PracticalRecord } from '@/lib/practicalApi';
import { formatCompletedAt } from '@/lib/quizStore';

type PracticalSummaryCardProps = {
  records: PracticalRecord[];
  loading: boolean;
  error: string;
  onRetry: () => void;
};

function rate(record: PracticalRecord): number {
  return record.total > 0 ? Math.round((record.score / record.total) * 100) : 0;
}

export default function PracticalSummaryCard({
  records,
  loading,
  error,
  onRetry,
}: PracticalSummaryCardProps) {
  const latest = records[0] ?? null;
  const best = records.reduce((max, record) => Math.max(max, rate(record)), 0);
  const passedCount = records.filter((record) => rate(record) >= PRACTICAL_PASS_SCORE).length;
  const latestPercent = latest ? rate(latest) : 0;

  return (
    <section className="mt-7 md:mt-10 bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-2 md:gap-2.5 flex-1 min-w-0">
          <span className="w-9 h-9 md:w-10 md:h-10 rounded-md bg-primary-50 border border-primary-100 text-primary-600 flex items-center justify-center shrink-0">
            <i className="ri-timer-flash-line text-[20px] md:text-[25px]"></i>
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-[18px] md:text-[27px] font-black text-foreground-950">
              실전 테스트
            </h2>
            <p className="mt-0.5 text-[12.5px] md:text-[18px] text-foreground-500 break-keep">
              무작위 25문항으로 전체 과정을 한 번에 점검합니다.
            </p>
          </div>
        </div>
        <Link to="/practical" className={buttonStyles('primary', 'sm', 'self-start sm:self-auto')}>
          <i className="ri-play-fill text-[19px] md:text-[23px]"></i>
          테스트 시작
        </Link>
      </div>

      {loading ? (
        <div className="mt-3 py-6 flex items-center justify-center gap-2 text-foreground-500">
          <i className="ri-loader-4-line text-[22px] animate-spin"></i>
          <span className="text-[13px] md:text-[17px]">기록을 불러오는 중입니다…</span>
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
      ) : latest ? (
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 md:gap-3">
          <div className="rounded-md bg-background-100 border border-background-200 px-3 py-2.5">
            <p className="text-[11.5px] md:text-[15.5px] text-foreground-500">최근 점수</p>
            <p className="mt-0.5 font-heading text-[20px] md:text-[27px] font-black text-foreground-950 leading-none">
              {latestPercent}
              <span className="text-[12px] md:text-[16px] font-bold text-foreground-500">점</span>
              <span
                className={[
                  'ml-1.5 align-middle text-[11px] md:text-[14.5px] font-label font-bold',
                  latestPercent >= PRACTICAL_PASS_SCORE ? 'text-secondary-900' : 'text-primary-600',
                ].join(' ')}
              >
                {latestPercent >= PRACTICAL_PASS_SCORE ? '합격' : '재응시'}
              </span>
            </p>
            <p className="mt-1 text-[11px] md:text-[14.5px] text-foreground-500">
              {formatCompletedAt(latest.createdAt)}
            </p>
          </div>
          <div className="rounded-md bg-secondary-50 border border-secondary-200 px-3 py-2.5">
            <p className="text-[11.5px] md:text-[15.5px] text-secondary-900">최고 점수</p>
            <p className="mt-0.5 font-heading text-[20px] md:text-[27px] font-black text-foreground-950 leading-none">
              {best}
              <span className="text-[12px] md:text-[16px] font-bold text-foreground-500">점</span>
            </p>
            <p className="mt-1 text-[11px] md:text-[14.5px] text-foreground-500">지금까지 기록</p>
          </div>
          <div className="rounded-md bg-accent-50 border border-accent-200 px-3 py-2.5">
            <p className="text-[11.5px] md:text-[15.5px] text-accent-900">응시 횟수</p>
            <p className="mt-0.5 font-heading text-[20px] md:text-[27px] font-black text-foreground-950 leading-none">
              {records.length}
              <span className="text-[12px] md:text-[16px] font-bold text-foreground-500">회</span>
            </p>
            <p className="mt-1 text-[11px] md:text-[14.5px] text-foreground-500">합격 {passedCount}회</p>
          </div>
          <div className="rounded-md bg-background-100 border border-background-200 px-3 py-2.5">
            <p className="text-[11.5px] md:text-[15.5px] text-foreground-500">최근 정답</p>
            <p className="mt-0.5 font-heading text-[20px] md:text-[27px] font-black text-foreground-950 leading-none">
              {latest ? latest.score : 0}
              <span className="text-[12px] md:text-[16px] font-bold text-foreground-500">
                /{latest ? latest.total : 0}
              </span>
            </p>
            <p className="mt-1 text-[11px] md:text-[14.5px] text-foreground-500">문항 기준</p>
          </div>
        </div>
      ) : (
        <div className="mt-3 rounded-md border border-dashed border-background-300 px-4 py-6 text-center">
          <i className="ri-file-chart-line text-[24px] md:text-[28px] text-foreground-400"></i>
          <p className="mt-1.5 text-[13px] md:text-[18px] font-bold text-foreground-800">
            아직 실전 테스트 기록이 없어요
          </p>
          <p className="mt-0.5 text-[12px] md:text-[16.5px] text-foreground-500">
            모든 과정을 마친 뒤 실전 테스트로 마무리 점검을 해 보세요.
          </p>
        </div>
      )}
    </section>
  );
}