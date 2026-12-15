import { useState } from "react";
import { css } from "@styled-system/css";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { UpdateDialog } from "@/components/update-dialog/update-dialog";
import { Toaster } from "@/components/ui/sonner";
import { DashboardPage } from "@/pages/dashboard/dashboard-page";
import { HistoryPage } from "@/pages/history/history-page";
import { OscPage } from "@/pages/osc/osc-page";
import { SettingsPage } from "@/pages/settings/settings-page";
import { useAppUpdater } from "@/hooks/use-app-updater";
import { useAutoConnect } from "@/hooks/use-auto-connect";
import { useFakeHeartRate } from "@/hooks/use-fake-heart-rate";
import { useHeartRateEvents } from "@/hooks/use-heart-rate-events";
import { useOscSender } from "@/hooks/use-osc-sender";
import { useStatusToast } from "@/hooks/use-status-toast";

function App() {
  useHeartRateEvents();
  useFakeHeartRate();
  useOscSender();
  useAutoConnect();
  // 接続状態の通知はページを跨いで一元化したいため、App直下で1度だけ購読する。
  useStatusToast();
  const { installUpdate, restartApp, dismissUpdate } = useAppUpdater();

  const [page, setPage] = useState("dashboard");

  return (
    <div
      className={css({
        display: "flex",
        h: "100vh",
        flexDirection: "column",
        bg: "bg.canvas",
        color: "fg.DEFAULT",
      })}
    >
      {/* 更新通知はモーダルで前面に出して見落としを防ぐ。 */}
      <UpdateDialog onInstall={installUpdate} onRestart={restartApp} onDismiss={dismissUpdate} />
      <div className={css({ display: "flex", minH: "0", flex: "1" })}>
        <AppSidebar activeItem={page} onNavigate={setPage} />
        <main className={css({ minW: "0", flex: "1", overflowY: "auto", p: "6" })}>
          {page === "dashboard" && <DashboardPage />}
          {page === "history" && <HistoryPage />}
          {page === "osc" && <OscPage />}
          {page === "settings" && <SettingsPage />}
        </main>
      </div>
      <Toaster />
    </div>
  );
}

export default App;
