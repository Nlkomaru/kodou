import {
  Activity,
  Battery,
  ChartColumn,
  ChevronRight,
  Radio,
  Settings,
  Wifi,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { css, cx } from "@styled-system/css";
import { Button } from "@/components/ui/button";
import kodouLogo from "@/assets/kodou-logo.svg";

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

export interface SidebarProps {
  /** Connection status label text (日本語). */
  status: string;
  /** Navigation items. Defaults to the four standard views. */
  items?: SidebarNavItem[];
  /** Id of the currently active navigation item. */
  activeItem: string;
  /** Called with the item id when a navigation item is clicked. */
  onNavigate?: (id: string) => void;
  /** Battery level label. */
  battery?: string;
  /** Sensor contact label. */
  sensorContact?: string;
  /** Energy expended label. */
  energy?: string;
}

const DEFAULT_ITEMS: SidebarNavItem[] = [
  { id: "dashboard", label: "ダッシュボード", icon: Activity },
  { id: "history", label: "履歴", icon: ChartColumn },
  { id: "osc", label: "OSC送信", icon: Radio },
  { id: "settings", label: "設定", icon: Settings },
];

const rootClass = css({
  display: "flex",
  h: "full",
  w: "sidebar",
  flexShrink: 0,
  flexDirection: "column",
  justifyContent: "space-between",
  borderRightWidth: "thin",
  borderRightStyle: "solid",
  borderRightColor: "border.subtle",
  bg: "bg.sidebar",
  px: "4",
  py: "6",
});

const statusBaseClass = css({
  display: "flex",
  h: "40px",
  w: "full",
  alignItems: "center",
  gap: "3",
  rounded: "item",
  borderWidth: "thin",
  borderStyle: "solid",
  px: "4",
  py: "2",
});

const statusConnectedClass = css({
  bg: "status.connected.bg",
  borderColor: "status.connected.border",
  color: "status.connected.fg",
});

const statusWarningClass = css({
  bg: "status.warning.bg",
  borderColor: "status.warning.border",
  color: "status.warning.fg",
});

const statusIdleClass = css({
  bg: "bg.subtle",
  borderColor: "border.subtle",
  color: "fg.secondary",
});

const statusDotBaseClass = css({
  w: "8px",
  h: "8px",
  rounded: "pill",
  flexShrink: 0,
});

const navButtonBaseClass = css({
  h: "auto",
  w: "full",
  justifyContent: "flex-start",
  gap: "3",
  px: "4",
  py: "2.5",
  rounded: "item",
  fontSize: "sm",
  fontWeight: "medium",
  borderWidth: "thin",
  borderStyle: "solid",
});

const navButtonActiveClass = css({
  bg: "brand.surface",
  color: "brand.fg",
  borderColor: "brand.border",
  _hover: {
    bg: "brand.surface",
  },
});

const navButtonInactiveClass = css({
  bg: "transparent",
  color: "fg.secondary",
  borderColor: "transparent",
  _hover: {
    bg: "bg.subtle",
    color: "fg.DEFAULT",
  },
});

export function Sidebar({
  status,
  items = DEFAULT_ITEMS,
  activeItem,
  onNavigate,
  battery = "未取得",
  sensorContact = "不明",
  energy = "未取得",
}: SidebarProps) {
  const isConnected = status === "接続済み" || status.startsWith("デモ");
  const isTransitional = status.includes("中");

  const statusToneClass = isConnected
    ? statusConnectedClass
    : isTransitional
      ? statusWarningClass
      : statusIdleClass;

  const dotClass = isConnected
    ? css({ bg: "status.connected.dot" })
    : isTransitional
      ? css({
          bg: "status.warning.dot",
          animation: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        })
      : css({ bg: "fg.subtle" });

  return (
    <div className={rootClass}>
      <div className={css({ display: "flex", flexDirection: "column", gap: "4" })}>
        {/* Logo: 下のナビゲーションと同じ px-4 の内側余白に揃える。 */}
        <div className={css({ display: "flex", alignItems: "center", gap: "3", px: "2" })}>
          <img
            src={kodouLogo}
            alt="Kodou"
            className={css({ w: "40px", h: "40px", rounded: "item", flexShrink: 0 })}
          />
          <div className={css({ display: "flex", flexDirection: "column" })}>
            <span
              className={css({
                fontFamily: "display",
                fontSize: "2xl",
                fontWeight: "bold",
                lineHeight: "tight",
                letterSpacing: "tight",
                color: "fg.DEFAULT",
              })}
            >
              Kodou
            </span>
            <span className={css({ fontSize: "xs", color: "fg.muted" })}>
              Heart rate monitor
            </span>
          </div>
        </div>

        {/* Status: ナビゲーション項目と横幅・左端を揃えるため、外側の余白は付けない。 */}
        <div className={cx(statusBaseClass, statusToneClass)}>
          <span className={cx(statusDotBaseClass, dotClass)} aria-hidden="true" />
          <span className={css({ fontSize: "sm", fontWeight: "medium" })}>{status}</span>
        </div>

        {/* Navigation */}
        <nav className={css({ display: "flex", flexDirection: "column", gap: "1" })}>
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeItem;
            return (
              <Button
                key={item.id}
                type="button"
                variant="ghost"
                onClick={() => onNavigate?.(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={cx(
                  navButtonBaseClass,
                  isActive ? navButtonActiveClass : navButtonInactiveClass,
                )}
              >
                <Icon className={css({ w: "16px", h: "16px" })} aria-hidden="true" />
                <span className={css({ flex: "1", textAlign: "left" })}>{item.label}</span>
                {isActive && (
                  <ChevronRight className={css({ w: "14px", h: "14px" })} aria-hidden="true" />
                )}
              </Button>
            );
          })}
        </nav>
      </div>

      {/* Bottom stats */}
      <div
        className={css({
          display: "flex",
          w: "full",
          flexDirection: "column",
          gap: "2",
          borderTopWidth: "thin",
          borderTopStyle: "solid",
          borderTopColor: "border.subtle",
          px: "2",
          pt: "3.5",
        })}
      >
        <StatRow icon={Battery} label="バッテリー" value={battery} />
        <StatRow icon={Wifi} label="センサー接触" value={sensorContact} />
        <StatRow icon={Zap} label="消費エネルギー" value={energy} />
      </div>
    </div>
  );
}

function StatRow({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className={css({ display: "flex", w: "full", alignItems: "center", justifyContent: "space-between" })}>
      <div className={css({ display: "flex", alignItems: "center", gap: "2" })}>
        <Icon className={css({ w: "14px", h: "14px", color: "fg.muted" })} aria-hidden="true" />
        <span className={css({ fontSize: "xs", color: "fg.secondary" })}>{label}</span>
      </div>
      <span
        className={css({
          fontFamily: "mono",
          fontSize: "xs",
          fontWeight: "medium",
          color: "fg.DEFAULT",
          fontVariantNumeric: "tabular-nums",
        })}
      >
        {value}
      </span>
    </div>
  );
}
