import { Link } from 'react-router-dom';
import { buttonStyles } from '@/components/base/Button';
import type { Subject } from '@/mocks/subjects';

type HeroBannerProps = {
  completedCount: number;
  totalCount: number;
  averageScore: number;
  nextSubject?: Subject;
};

export default function HeroBanner({
  completedCount,
  totalCount,
  averageScore,
  nextSubject,
}: HeroBannerProps) {
  const progress = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
  const allDone = completedCount === totalCount && totalCount > 0;

  return (
    <section className="relative rounded-lg overflow-hidden bg-background-200 border border-background-300 animate-fade-up">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-32 h-[340px] w-[340px] rounded-full bg-accent-500/10 blur-[90px]"
      ></div>
      <div className="p-4 md:p-10 relative z-10">
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-background-50 text-primary-600 text-[11.5px] md:text-[16.5px] font-label font-bold border border-primary-200">
          <i className="ri-award-line"></i> 신규 관리자 OJT
        </span>
        <h1 className="mt-2.5 md:mt-3 font-heading text-[22px] md:text-[45px] font-black leading-[1.35] md:leading-[1.3] text-foreground-950">
          세부 업무별 평가를 확인해 보세요
        </h1>
        <p className="mt-2 text-[13px] md:text-[21px] text-foreground-700 leading-[1.7] md:leading-relaxed">
          과정마다 기본·심화 세부 업무가 있고, 세부 업무별 문제로 구성됩니다. 제출하면
          바로 채점되고 틀린 문제는 오답노트에 자동으로 저장됩니다.
        </p>

        <div className="mt-4 md:mt-5 flex flex-wrap items-center gap-x-4 md:gap-x-6 gap-y-2.5 md:gap-y-3">
          <div>
            <p className="text-[11.5px] md:text-[16.5px] text-foreground-600 font-label">진행률</p>
            <p className="font-heading text-[19px] md:text-[27px] font-black text-foreground-950">
              {completedCount}
              <span className="text-foreground-500 text-[13px] md:text-[21px] font-bold"> / {totalCount}개 세부 업무</span>
            </p>
          </div>
          <div className="w-px h-7 md:h-8 bg-primary-200"></div>
          <div>
            <p className="text-[11.5px] md:text-[16.5px] text-foreground-600 font-label">평균 점수</p>
            <p className="font-heading text-[19px] md:text-[27px] font-black text-primary-600">
              {averageScore}
              <span className="text-[13px] md:text-[21px] font-bold">점</span>
            </p>
          </div>
          <div className="flex-1 min-w-[220px] max-w-xl">
            <div className="h-2 rounded-full bg-background-50 border border-primary-100 overflow-hidden">
              <div
                className="h-full bg-primary-500 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="mt-4 md:mt-5 flex flex-wrap items-center gap-2">
          <Link
            to={nextSubject ? `/quiz/${nextSubject.id}` : '/wrong-notes'}
            className={buttonStyles('primary', 'md')}
          >
            <i className={allDone ? 'ri-file-edit-line text-[24px]' : 'ri-play-fill text-[24px]'}></i>
            {allDone ? '오답 복습하기' : nextSubject ? '이어서 응시하기' : '평가 시작하기'}
          </Link>
          <Link to="/wrong-notes" className={buttonStyles('outline', 'md')}>
            <i className="ri-search-eye-line text-[24px]"></i>
            오답노트
          </Link>
        </div>
      </div>
    </section>
  );
}