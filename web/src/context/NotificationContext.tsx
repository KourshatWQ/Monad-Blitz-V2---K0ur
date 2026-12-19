"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import type { Hash } from "viem";
import type { TxNotification } from "@/types/ciro";

interface NotificationContextValue {
  notifications: TxNotification[];
  pushTxNotification: (title: string, hash: Hash, description?: string) => void;
  dismissNotification: (id: string) => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<TxNotification[]>([]);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushTxNotification = useCallback((title: string, hash: Hash, description?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setNotifications((prev) => [{ id, title, description, hash, timestamp: Date.now() }, ...prev].slice(0, 5));
  }, []);

  return (
    <NotificationContext.Provider value={{ notifications, pushTxNotification, dismissNotification }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used within NotificationProvider");
  }
  return ctx;
}
