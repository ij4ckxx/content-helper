import { PLATFORM_INFO_MAP } from "@/constants/media";
import type { MediaPlatform, PlatformSupportLevel } from "@/types/media";

const SUPPORT_STYLES: Record<PlatformSupportLevel, string> = {
  reliable: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  partial: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
  limited: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
};

const SUPPORT_LABELS: Record<PlatformSupportLevel, string> = {
  reliable: "Works reliably",
  partial: "Best-effort",
  limited: "Public only",
};

export function PlatformBadge({
  platform,
  showSupport = false,
}: {
  platform: MediaPlatform;
  showSupport?: boolean;
}) {
  const info = PLATFORM_INFO_MAP[platform];

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${info.accentClass}`}
      >
        {info.label}
      </span>
      {showSupport ? (
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${SUPPORT_STYLES[info.support]}`}
        >
          {SUPPORT_LABELS[info.support]}
        </span>
      ) : null}
    </span>
  );
}
