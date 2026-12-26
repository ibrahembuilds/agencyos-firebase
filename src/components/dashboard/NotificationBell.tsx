import { useMutation } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Bell, Check, CheckSquare, Inbox, MessageSquare, X, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { IconButton } from "@/components/app/IconButton";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useRemove, useUpdate } from "@/data/crud";
import { useNotifications } from "@/data/queries";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon | undefined> = {
  task: CheckSquare,
  comment: MessageSquare,
};

export function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { data: notifications = [] } = useNotifications();
  const update = useUpdate("notifications");
  const remove = useRemove("notifications");
  const markAllRead = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("read", false);
      if (error) throw error;
    },
  });

  const unread = notifications.filter((notification) => !notification.read).length;

  const openNotification = ({ id, read, link }: (typeof notifications)[number]) => {
    if (!read) update.mutate({ id, read: true });
    if (link) {
      setOpen(false);
      void navigate(link);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        >
          <Bell className="text-muted-foreground" />
          {unread > 0 && (
            <span
              aria-hidden
              className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[0.625rem] font-medium text-destructive-foreground"
            >
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Notifications" className="w-80 p-0">
        <div className="flex h-12 items-center justify-between border-b border-border px-3">
          <h2 className="font-semibold text-foreground">Notifications</h2>
          {unread > 0 && (
            <Button variant="ghost" size="sm" onClick={() => markAllRead.mutate()}>
              <Check /> Mark all read
            </Button>
          )}
        </div>
        {notifications.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">No notifications yet</p>
        ) : (
          <ul className="max-h-80 divide-y divide-border overflow-y-auto">
            {notifications.map((notification) => {
              const Icon = ICONS[notification.type ?? ""] ?? Inbox;
              return (
                <li
                  key={notification.id}
                  className={cn("flex items-start", !notification.read && "bg-primary/5")}
                >
                  <button
                    type="button"
                    onClick={() => openNotification(notification)}
                    className="flex min-w-0 flex-1 gap-3 p-3 text-left transition-colors hover:bg-muted/60"
                  >
                    <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-foreground">
                        {notification.title}
                        {!notification.read && <span className="sr-only"> (unread)</span>}
                      </span>
                      <span className="line-clamp-2 text-xs text-muted-foreground">
                        {notification.message}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(notification.created_at), {
                          addSuffix: true,
                        })}
                      </span>
                    </span>
                  </button>
                  <IconButton
                    label="Delete notification"
                    icon={X}
                    onClick={() => remove.mutate(notification.id)}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
