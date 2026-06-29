import React, { createContext, useContext, useState, type ReactNode } from "react";

interface GlobalBusyContextType {
  isBusy: boolean;
  busyLabel: string;
  setBusy: (busy: boolean, label?: string) => void;
}

const GlobalBusyContext = createContext<GlobalBusyContextType | undefined>(undefined);

export function GlobalBusyProvider({ children }: { children: ReactNode }) {
  const [isBusy, setIsBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState("");

  const handleSetBusy = (busy: boolean, label = "") => {
    setIsBusy(busy);
    setBusyLabel(label);
  };

  return (
    <GlobalBusyContext.Provider value={{ isBusy, busyLabel, setBusy: handleSetBusy }}>
      {children}
    </GlobalBusyContext.Provider>
  );
}

export function useGlobalBusy() {
  const context = useContext(GlobalBusyContext);
  if (!context) {
    throw new Error("useGlobalBusy must be used within a GlobalBusyProvider");
  }
  return context;
}
