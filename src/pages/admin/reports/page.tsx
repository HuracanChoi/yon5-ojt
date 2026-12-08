import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import AdminGuard from '@/components/feature/AdminGuard';
import Button from '@/components/base/Button';
import Toast from '@/components/base/Toast';
import { getSession } from '@/lib/quizStore';
import {
  deleteReport,
  fetchReports,
  reasonLabel,
  updateReportStatus,
  type QuestionReport,
} from '@/lib/reportApi';

type Filter = 'all' | 'open' | 'resolved';
type Notice = { message: string; tone: 'ok' | 'error' };

const optionLabels = ['①', '②', '③', '④'];

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  const hours = `${date.getHours()}`.padStart(2, '0');
  const minutes = `${date.getMinutes()}`.padStart(2, '0');
  return `${month}.${day} ${hours}:${minutes}`;
}

export default function AdminReportsPage() {
  const session = getSession();
  const code = session?.code ?? '';

  const [reports, setReports] = useState<QuestionReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filter, setFilter] = useState<Filter>('open');
  const [busyId, setBusyId] = useState('');
  const [confirmId, setConfirmId] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const list = await fetchReports(code);
      setReports(list);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : '신고 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      );
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const openCount = useMemo(
    () => reports.filter((report) => report.status === 'open').length,
    [reports],
  );
  const resolvedCount = reports.length - openCount;

  const filtered = useMemo(() => {
    if (filter === 'all') return reports;
    return reports.filter((report) => report.status === filter);
  }, [reports, filter]);

  const handleStatus = async (report: QuestionReport) => {
    if (busyId) return;
    setBusyId(report.id);
    try {
      const next = report.status === 'open' ? 'resolved' : 'open';
      await updateReportStatus(code, report.id, next);
      setReports((prev) =>
        prev.map((item) =>
          item.id === report.id
            ? {
                ...item,
                status: next,
                resolvedAt: next === 'resolved' ? new Date().toISOString() : '',
              }
            : item,
        ),
      );
      setNotice({
        message: next === 'resolved' ? '처리 완료로 표시했어요.' : '신고를 다시 열었어요.',
        tone: 'ok',
      });
    } catch (error) {
      setNotice({
        message: error instanceof Error ? error.message : '상태를 바꾸지 못했어요.',
        tone: 'error',
      });
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (report: QuestionReport) => {
    if (busyId) return;
    setBusyId(report.id);
    try {
      await deleteReport(code, report.id);
      setReports((prev) => prev.filter((item) => item.id !== report.id));
      setConfirmId('');
      setNotice({ message: '신고를 삭제했어요.', tone: 'ok' });
    } catch (error) {
      setNotice({
        message: error instanceof Error ? error.message : '신고를 삭제하지 못했어요.',
        tone: 'error',
      });
    } finally {
      setBusyId('');
    }
  };

  const filterTabs: Array<{ key: Filter; label: string; count: number }> = [
    { key: 'open', label: '미처리', count: openCount },
    { key: 'resolved', label: '처리 완료', count: resolvedCount },
    { key: 'all', label: '전체', count: reports.length },
  ];

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-10 py-4 md:py-7">
        <div className="flex items-center gap-2 text-[18px] text-foreground-500 flex-wrap">
          <Link to="/" className="hover:text-primary-600">
            홈
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <Link to="/admin" className="hover:text-primary-600">
            매니저
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <span className="text-foreground-700 font-label font-bold">문제 신고</span>
        </div>

        <div className="mt-2 bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <span className="w-10 h-10 rounded-md bg-accent-100 border border-accent-200 text-accent-800 flex items-center justify-center shrink-0">
                <i className="ri-flag-2-line text-[26px]"></i>
              </span>
              <div className="min-w-0">
                <h1 className="font-heading text-[24px] md:text-[30px] font-black text-foreground-950">
                  문제 신고
                </h1>
                <p className="mt-0.5 text-[15px] md:text-[17.5px] text-foreground-500">
                  응시자가 보낸 신고를 확인하고, 문제를 고친 뒤 처리 완료로 표시해 주세요. 정답을
                  수정하면 이미 본 응시자의 점수도 자동으로 다시 채점됩니다.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="inline-flex items-center gap-1 px-3 h-9 rounded-md bg-primary-50 border border-primary-200 text-[14px] md:text-[16.5px] font-label font-bold text-primary-700 whitespace-nowrap">
                <i className="ri-mail-unread-line text-[17px]"></i>
                미처리 {openCount}건
              </span>
              <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
                <i className="ri-refresh-line text-[18px]"></i>
                새로고침
              </Button>
            </div>
          </div>
        </div>

        <Toast notice={notice} />

        <div className="mt-3">
          <AdminGuard>
            <div className="flex items-center gap-1 px-1 py-1 rounded-full bg-background-50 border border-background-200 w-fit">
              {filterTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={[
                    'px-3.5 h-8 rounded-full text-[14px] md:text-[16.5px] font-label font-bold whitespace-nowrap transition-colors cursor-pointer',
                    filter === tab.key
                      ? 'bg-primary-500 text-white'
                      : 'text-foreground-600 hover:text-foreground-950',
                  ].join(' ')}
                >
                  {tab.label}
                  <span className={filter === tab.key ? 'text-white/80' : 'text-foreground-400'}>
                    {' '}
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {loading ? (
              <div className="mt-3 bg-background-50 border border-background-200 rounded-lg py-16 flex flex-col items-center gap-3 text-foreground-500">
                <i className="ri-loader-4-line text-[34px] animate-spin"></i>
                <p className="text-[17px] md:text-[19px]">신고 목록을 불러오는 중입니다…</p>
              </div>
            ) : loadError ? (
              <div className="mt-3 bg-primary-50 border border-primary-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2">
                <p className="flex-1 text-[15px] md:text-[17.5px] text-primary-700">{loadError}</p>
                <Button variant="outline" size="sm" onClick={() => void load()}>
                  <i className="ri-refresh-line text-[18px]"></i>
                  다시 시도
                </Button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="mt-3 bg-background-50 border border-background-200 rounded-lg py-16 px-4 text-center">
                <i className="ri-flag-2-line text-[38px] text-foreground-300"></i>
                <p className="mt-2 text-[17px] md:text-[20px] font-bold text-foreground-800">
                  {filter === 'open' ? '미처리 신고가 없어요' : '표시할 신고가 없어요'}
                </p>
                <p className="mt-1 text-[14.5px] md:text-[17px] text-foreground-500">
                  응시자가 문제를 신고하면 이곳에 모입니다.
                </p>
              </div>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {filtered.map((report) => {
                  const resolved = report.status === 'resolved';
                  return (
                    <li
                      key={report.id}
                      className="bg-background-50 border border-background-200 rounded-lg p-4 md:p-5"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={[
                            'px-2 py-0.5 rounded text-[12.5px] md:text-[15px] font-label font-bold border',
                            report.reason === 'answer'
                              ? 'bg-primary-50 text-primary-700 border-primary-200'
                              : report.reason === 'image'
                                ? 'bg-accent-100 text-accent-900 border-accent-200'
                                : 'bg-secondary-100 text-secondary-900 border-secondary-200',
                          ].join(' ')}
                        >
                          {reasonLabel(report.reason)}
                        </span>
                        {report.subjectTitle ? (
                          <span className="px-2 py-0.5 rounded bg-background-100 text-foreground-700 text-[12.5px] md:text-[15px] font-label font-bold border border-background-200">
                            {report.subjectCategory ? `${report.subjectCategory} · ` : ''}
                            {report.subjectTitle}
                          </span>
                        ) : null}
                        <span
                          className={[
                            'px-2 py-0.5 rounded text-[12.5px] md:text-[15px] font-label font-bold border',
                            resolved
                              ? 'bg-secondary-100 text-secondary-900 border-secondary-200'
                              : 'bg-background-50 text-foreground-600 border-background-300',
                          ].join(' ')}
                        >
                          {resolved ? '처리 완료' : '미처리'}
                        </span>
                        <span className="ml-auto text-[12.5px] md:text-[15px] text-foreground-500 whitespace-nowrap">
                          {formatDate(report.createdAt)}
                        </span>
                      </div>

                      <p className="mt-2 text-[16px] md:text-[18.5px] font-bold text-foreground-950 leading-relaxed whitespace-pre-line break-words">
                        {report.questionText}
                      </p>

                      {report.choices.length > 0 ? (
                        <ul className="mt-1.5 space-y-1">
                          {report.choices.map((choice, index) => {
                            const correct = index === report.answerIndex;
                            return (
                              <li
                                key={`${report.id}-${index}`}
                                className={[
                                  'text-[14.5px] md:text-[16.5px] leading-relaxed rounded px-2 py-0.5 border',
                                  correct
                                    ? 'bg-accent-100 border-accent-200 text-accent-900 font-bold'
                                    : 'bg-background-100 border-background-200 text-foreground-700',
                                ].join(' ')}
                              >
                                <span className="mr-1">{optionLabels[index]}</span>
                                {choice}
                                {correct ? <i className="ri-check-line ml-1 text-accent-700"></i> : null}
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="mt-1.5 inline-flex items-center gap-1 text-[14px] md:text-[16px] text-foreground-500">
                          <i className="ri-error-warning-line"></i> 문제가 삭제되어 내용을 찾을 수 없어요.
                        </p>
                      )}

                      {report.detail ? (
                        <p className="mt-2 text-[14.5px] md:text-[17px] leading-relaxed text-foreground-700 bg-background-100 border border-background-200 rounded-md px-3 py-2 whitespace-pre-line break-words">
                          <span className="font-label font-bold text-foreground-900">신고 내용 </span>
                          {report.detail}
                        </p>
                      ) : null}

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-1.5 text-[13px] md:text-[15.5px] text-foreground-500">
                          <i className="ri-user-line"></i>
                          {report.reporterNickname || '알 수 없음'}
                          {report.reporterCode ? ` (${report.reporterCode})` : ''}
                        </p>

                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busyId === report.id}
                            onClick={() => void handleStatus(report)}
                          >
                            <i
                              className={
                                resolved
                                  ? 'ri-arrow-go-back-line text-[17px]'
                                  : 'ri-check-double-line text-[17px]'
                              }
                            ></i>
                            {resolved ? '다시 열기' : '처리 완료'}
                          </Button>

                          {confirmId === report.id ? (
                            <>
                              <Button
                                size="sm"
                                disabled={busyId === report.id}
                                onClick={() => void handleDelete(report)}
                              >
                                삭제
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => setConfirmId('')}>
                                취소
                              </Button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmId(report.id)}
                              className="w-8 h-8 rounded-md border border-background-200 text-foreground-500 hover:text-primary-600 hover:border-primary-300 transition-colors cursor-pointer"
                              aria-label="신고 삭제"
                            >
                              <i className="ri-delete-bin-line text-[20px]"></i>
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </AdminGuard>
        </div>
      </main>
    </div>
  );
}