import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";

type Notice = { text: string; error?: boolean };
const Notifications = createContext<(notice: Notice) => void>(() => {});

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice>();
  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(
      () => setNotice(undefined),
      notice.error ? 8000 : 4000,
    );
    return () => window.clearTimeout(id);
  }, [notice]);
  return (
    <Notifications.Provider value={setNotice}>
      {children}
      {notice && (
        <div className="toast" role={notice.error ? "alert" : "status"}>
          {notice.error ? <CircleAlert size={18} /> : <CircleCheck size={18} />}
          <span>{notice.text}</span>
          <button
            aria-label="Dispensar notificação"
            onClick={() => setNotice(undefined)}
          >
            <X size={17} />
          </button>
        </div>
      )}
    </Notifications.Provider>
  );
}

export function useNotifications(error = "", success = "") {
  const notify = useContext(Notifications);
  useEffect(() => {
    if (error) notify({ text: error, error: true });
  }, [error, notify]);
  useEffect(() => {
    if (success) notify({ text: success });
  }, [success, notify]);
  return notify;
}
