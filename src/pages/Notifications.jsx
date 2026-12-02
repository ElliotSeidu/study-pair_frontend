import { useState, useEffect } from "react";
import { Bell as BellIcon, X, Smartphone, Check, Send, CircleAlert } from "lucide-react";
import AppLayout from "../components/layout/AppLayout";
import NotificationItem from "../components/NotificationItem";
import SessionDetailsModal from "../components/SessionDetailsModal";
import EmptyState from "../components/ui/EmptyState";
import PageHeader from "../components/ui/PageHeader";
import { getNotifications, markNotificationAsRead, clearAllNotifications } from "../lib/store";
import { getNotificationPermission, requestNotificationPermission, sendDeviceNotification } from "../lib/notifications";
import { useTutorMode } from "../context/TutorModeContext";

export default function Notifications() {
  const [notifications, setNotifications] = useState(() => getNotifications());
  const [selectedSession, setSelectedSession] = useState(null);
  const [permission, setPermission] = useState(() => getNotificationPermission());
  const [testSent, setTestSent] = useState(false);
  const { isTutorMode } = useTutorMode();
  const visibleNotifications = notifications.filter((n) => n.audience !== "tutor" || isTutorMode);

  useEffect(() => {
    const handleStoreUpdate = (e) => {
      if (!e.detail || e.detail.key === "studypair_notifications_v2") setNotifications(getNotifications());
    };
    window.addEventListener("studypair_store_updated", handleStoreUpdate);
    return () => window.removeEventListener("studypair_store_updated", handleStoreUpdate);
  }, []);

  const handleMarkRead = (id) => setNotifications(markNotificationAsRead(id));
  const handleClearAll = () => setNotifications(clearAllNotifications());

  const handleEnableDeviceNotifications = async () => {
    const res = await requestNotificationPermission();
    setPermission(res);
    if (res === "granted") {
      await sendDeviceNotification("StudyPair Notifications Enabled", {
        body: "You will now receive alerts for tutoring requests and accepted sessions.",
      });
    }
  };

  const handleSendTestNotification = async () => {
    setTestSent(true);
    const sent = await sendDeviceNotification("StudyPair Test Alert", {
      body: "Device notification test succeeded! You are ready to receive real-time study updates.",
    });
    setTimeout(() => setTestSent(false), 3000);
    if (!sent && permission !== "granted") await handleEnableDeviceNotifications();
  };

  return (
    <AppLayout>
      <div className="animate-fade-up">
        <PageHeader
          title="Notifications"
          subtitle="Stay updated with your session requests, acceptances and schedules."
          actions={
            visibleNotifications.length > 0 && (
              <button type="button" onClick={handleClearAll} className="btn btn-secondary">
                <X aria-hidden="true" /> Clear all
              </button>
            )
          }
        />

        <section aria-labelledby="device-notif" className="card mb-6 flex max-w-3xl flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft text-xl text-brand-ink">
              <Smartphone aria-hidden="true" />
            </span>
            <div>
              <h2 id="device-notif" className="font-bold">Device notifications</h2>
              <p className="text-sm text-ink-2">
                {permission === "granted"
                  ? "Device notifications are active. You'll receive alerts even when the browser is closed."
                  : permission === "denied"
                    ? "Notifications are blocked by your browser settings. Enable them in site settings."
                    : "Enable system notifications to get instant updates on your phone or computer."}
              </p>
            </div>
          </div>

          {permission === "granted" ? (
            <button type="button" onClick={handleSendTestNotification} className="btn btn-secondary shrink-0">
              {testSent ? <Check aria-hidden="true" /> : <Send aria-hidden="true" />}
              {testSent ? "Alert sent" : "Send test"}
            </button>
          ) : permission === "denied" ? (
            <span className="pill pill-declined shrink-0"><CircleAlert aria-hidden="true" /> Blocked in browser</span>
          ) : (
            <button type="button" onClick={handleEnableDeviceNotifications} className="btn btn-primary shrink-0">Enable notifications</button>
          )}
        </section>

        {visibleNotifications.length > 0 ? (
          <ul className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-3">
            {visibleNotifications.map((n) => (
              <li key={n.id}>
                <NotificationItem notification={n} onRead={handleMarkRead} onViewDetails={setSelectedSession} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={BellIcon} title="You're all caught up" body="New request updates and reminders will show up here." action={{ label: isTutorMode ? "View incoming requests" : "Find a tutor", to: isTutorMode ? "/app/tutor/requests" : "/app/tutors" }} />
        )}
      </div>

      <SessionDetailsModal isOpen={!!selectedSession} session={selectedSession} onClose={() => setSelectedSession(null)} />
    </AppLayout>
  );
}
