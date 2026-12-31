"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { dateTime } from "@/lib/format";
import type { MlAutoLearnConfig, MlStatus, MlTrainStatus } from "@/lib/types";
import { useStore } from "@/components/store";
import { Button } from "@/components/ui";
import { ErrorNote, Pill, Select, Switch, errorMessage } from "@/components/admin/ui";

const POLL_INTERVAL_MS = 2500;
const AUTO_LEARN_INTERVALS = [6, 12, 24] as const;

const FEATURE_TITLES: Record<string, string> = {
  featured: "Sản phẩm nổi bật",
  similar: "Sản phẩm tương tự",
  bundles: "Thường mua kèm",
  personalized: "Dành riêng cho bạn",
  search: "Tìm kiếm thông minh",
};

const DEFAULT_AUTO_LEARN: MlAutoLearnConfig = {
  enabled: true,
  interval_hours: 12,
  last_checked_at: null,
  last_auto_trained_at: null,
};

function countCompleted(trainStatus: MlTrainStatus | null) {
  const entries = Object.values(trainStatus?.results ?? {});
  const total = entries.length;
  const done = entries.filter((r) => r.status === "success" || r.status === "error").length;
  const failed = entries.filter((r) => r.status === "error").length;
  return { total, done, failed };
}

export default function AdminMlClient() {
  const { toast } = useStore();
  const [status, setStatus] = useState<MlStatus | null>(null);
  const [autoLearn, setAutoLearn] = useState<MlAutoLearnConfig>(DEFAULT_AUTO_LEARN);
  const [trainStatus, setTrainStatus] = useState<MlTrainStatus | null>(null);

  const [statusError, setStatusError] = useState<string | null>(null);
  const [autoLearnError, setAutoLearnError] = useState<string | null>(null);
  const [trainError, setTrainError] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [savingAutoLearn, setSavingAutoLearn] = useState(false);

  const wasRunningRef = useRef(false);

  const refreshCore = useCallback(async () => {
    try {
      const data = await api.admin.mlStatus();
      setStatus(data);
      setStatusError(null);
      if (data.autoLearn) setAutoLearn(data.autoLearn);
      if (data.training) {
        setTrainStatus(data.training);
        wasRunningRef.current = Boolean(data.training.running);
      }
    } catch (err) {
      setStatus(null);
      setStatusError(errorMessage(err, "Không kiểm tra được trạng thái AI."));
    }
  }, []);

  const checkAll = useCallback(async () => {
    setLoading(true);
    await refreshCore();
    setLoading(false);
  }, [refreshCore]);

  useEffect(() => {
    queueMicrotask(() => void checkAll());
  }, [checkAll]);

  const isTraining = Boolean(trainStatus?.running);
  useEffect(() => {
    if (!isTraining) return;

    let active = true;
    const poll = async () => {
      try {
        const next = await api.admin.mlTrainStatus();
        if (!active) return;
        setTrainStatus(next);
        if (!next.running && wasRunningRef.current) {
          wasRunningRef.current = false;
          await refreshCore();
          const { failed } = countCompleted(next);
          toast(failed > 0 ? "Cập nhật xong (có mục lỗi)." : "Đã cập nhật gợi ý mới.");
        }
      } catch (err) {
        if (!active) return;
        setTrainError(errorMessage(err, "Không kiểm tra được tiến trình."));
      }
    };

    const timer = window.setInterval(() => void poll(), POLL_INTERVAL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isTraining, refreshCore, toast]);

  const triggerTrain = async () => {
    setTriggering(true);
    setTrainError(null);
    try {
      const next = await api.admin.mlTrain();
      setTrainStatus(next);
      wasRunningRef.current = Boolean(next.running);
      if (next.running) {
        toast("Đang cập nhật gợi ý…");
      } else {
        await refreshCore();
        toast("Đã cập nhật gợi ý.");
      }
    } catch (err) {
      if (err instanceof ApiError && err.httpStatus === 409) {
        toast("Hệ thống đang cập nhật.");
        try {
          const current = await api.admin.mlTrainStatus();
          setTrainStatus(current);
          wasRunningRef.current = Boolean(current.running);
        } catch {
          // bỏ qua
        }
      } else {
        setTrainError(errorMessage(err, "Không thể cập nhật gợi ý."));
      }
    } finally {
      setTriggering(false);
    }
  };

  const updateAutoLearn = async (patch: { enabled?: boolean; interval_hours?: number }) => {
    const previous = autoLearn;
    setAutoLearn((curr) => ({ ...curr, ...patch }));
    setSavingAutoLearn(true);
    setAutoLearnError(null);
    try {
      const updated = await api.admin.updateMlAutoLearn(patch);
      setAutoLearn(updated);
      toast(
        patch.enabled !== undefined
          ? updated.enabled
            ? `Đã bật tự động học (${updated.interval_hours} giờ).`
            : "Đã tắt tự động học."
          : `Chu kỳ tự động học: ${updated.interval_hours} giờ.`,
      );
    } catch (err) {
      setAutoLearn(previous);
      setAutoLearnError(errorMessage(err, "Không lưu được cài đặt."));
    } finally {
      setSavingAutoLearn(false);
    }
  };

  const { total: totalSteps, done: doneSteps, failed: failedSteps } = countCompleted(trainStatus);
  const currentFeatureName = trainStatus?.current_key
    ? FEATURE_TITLES[trainStatus.current_key] ?? trainStatus.current_key
    : null;
  const intervalOptions = AUTO_LEARN_INTERVALS.includes(
    autoLearn.interval_hours as (typeof AUTO_LEARN_INTERVALS)[number],
  )
    ? [...AUTO_LEARN_INTERVALS]
    : [...AUTO_LEARN_INTERVALS, autoLearn.interval_hours].sort((a, b) => a - b);

  return (
    <div className="min-w-0 space-y-6">
      {/* (1) Tự động học */}
      <section
        aria-label="Tự động học"
        className="space-y-4 rounded-card border border-line bg-bg p-4 sm:p-5"
      >
        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-semibold">Tự động học</h2>
            {loading ? (
              <Pill tone="neutral">Đang kiểm tra…</Pill>
            ) : status?.online ? (
              <Pill tone="ok">Đang hoạt động</Pill>
            ) : (
              <Pill tone="bad">Chế độ dự phòng</Pill>
            )}
            {status?.lastTrainedAt ? (
              <span className="text-xs text-muted">{dateTime(status.lastTrainedAt)}</span>
            ) : null}
          </div>

          <Button
            type="button"
            variant="primary"
            size="sm"
            className="w-full shrink-0 sm:w-auto"
            disabled={loading || isTraining || triggering || !status?.online}
            onClick={() => void triggerTrain()}
          >
            {isTraining || triggering ? "Đang cập nhật…" : "Cập nhật gợi ý ngay"}
          </Button>
        </div>

        <div className="flex flex-col gap-3 rounded-btn border border-line bg-subtle/50 p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4 sm:py-2.5">
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <Switch
              checked={autoLearn.enabled}
              disabled={loading || savingAutoLearn || !status?.online}
              label="Tự động học định kỳ"
              onChange={(next) => void updateAutoLearn({ enabled: next })}
            />
            <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
              <span className="text-sm font-medium text-ink">Tự động học định kỳ</span>
              {autoLearn.last_auto_trained_at ? (
                <span className="text-xs text-muted">
                  <span className="hidden sm:inline" aria-hidden="true">
                    ·{" "}
                  </span>
                  Gần nhất: {dateTime(autoLearn.last_auto_trained_at)}
                </span>
              ) : null}
            </div>
          </div>

          <div className="w-full sm:w-40 sm:shrink-0">
            <Select
              aria-label="Chu kỳ tự động học"
              value={String(autoLearn.interval_hours)}
              disabled={loading || savingAutoLearn || !status?.online || !autoLearn.enabled}
              onChange={(e) => void updateAutoLearn({ interval_hours: Number(e.target.value) })}
            >
              {intervalOptions.map((hours) => (
                <option key={hours} value={hours}>
                  Mỗi {hours} giờ
                </option>
              ))}
            </Select>
          </div>
        </div>

        {isTraining ? (
          <div
            role="status"
            aria-live="polite"
            className="space-y-2 rounded-btn border border-accent/30 bg-accent-soft/60 px-3.5 py-2.5 text-sm sm:px-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0 break-words font-medium text-accent">
                {currentFeatureName ? `Đang cập nhật: ${currentFeatureName}…` : "Đang cập nhật…"}
              </span>
              {totalSteps > 0 ? (
                <span className="shrink-0 text-xs font-medium text-accent tabular-nums">
                  {doneSteps}/{totalSteps}
                </span>
              ) : null}
            </div>
            {totalSteps > 0 ? (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-300"
                  style={{ width: `${Math.round((doneSteps / totalSteps) * 100)}%` }}
                />
              </div>
            ) : null}
          </div>
        ) : trainStatus?.finished_at && failedSteps > 0 ? (
          <p role="alert" className="text-sm text-danger">
            Cập nhật gần nhất có {failedSteps} mục lỗi.
          </p>
        ) : null}

        {trainStatus?.finished_at && !isTraining && totalSteps > 0 ? (
          <div className="rounded-card border border-line bg-bg">
            <h3 className="px-4 py-3 text-sm font-semibold text-ink">
              Kết quả cập nhật lúc {dateTime(trainStatus.finished_at)}
            </h3>
            <ul className="divide-y divide-line border-t border-line">
              {Object.entries(trainStatus.results).map(([key, result]) => (
                <li key={key} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                  <span>{FEATURE_TITLES[key] ?? key}</span>
                  {result.status === "success" ? (
                    <Pill tone="ok">Đã áp dụng</Pill>
                  ) : result.status === "error" ? (
                    <Pill tone="bad">Cần kiểm tra dữ liệu</Pill>
                  ) : (
                    <Pill tone="neutral">Chưa hoàn tất</Pill>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <ErrorNote message={autoLearnError} />
        <ErrorNote message={trainError} />
        <ErrorNote message={statusError} />
      </section>
    </div>
  );
}
