import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export interface SettingsContextType {
  // Currency settings
  currency: "USD" | "IDR" | "CAD";
  setCurrency: (currency: "USD" | "IDR" | "CAD") => void;
  
  // Default application status
  defaultApplicationStatus: "not_started" | "applied" | "interview" | "accepted" | "rejected";
  setDefaultApplicationStatus: (status: "not_started" | "applied" | "interview" | "accepted" | "rejected") => void;
  
  // Compact view toggle
  compactView: boolean;
  setCompactView: (compact: boolean) => void;
  
  // Company sorting preference
  companySortBy: "tier" | "pay-high" | "pay-low" | "market" | "alphabetical";
  setCompanySortBy: (sortBy: "tier" | "pay-high" | "pay-low" | "market" | "alphabetical") => void;
  
  // Currency conversion utilities
  formatCurrency: (amount: number) => string;
  convertCurrency: (usdAmount: number) => number;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

// Currency conversion rates (approximate, for display purposes)
const EXCHANGE_RATES = {
  USD: 1,
  IDR: 15200, // 1 USD = ~15,200 IDR
  CAD: 1.32   // 1 USD = ~1.32 CAD
};

const CURRENCY_SYMBOLS = {
  USD: "$",
  IDR: "Rp ",
  CAD: "C$"
};

interface SettingsProviderProps {
  children: ReactNode;
}

export function SettingsProvider({ children }: SettingsProviderProps) {
  // Load settings from localStorage or use defaults
  const [currency, setCurrencyState] = useState<"USD" | "IDR" | "CAD">(() => {
    const saved = localStorage.getItem("teachtracker-currency");
    return (saved as "USD" | "IDR" | "CAD") || "USD";
  });

  const [defaultApplicationStatus, setDefaultApplicationStatusState] = useState<"not_started" | "applied" | "interview" | "accepted" | "rejected">(() => {
    const saved = localStorage.getItem("teachtracker-default-status");
    return (saved as "not_started" | "applied" | "interview" | "accepted" | "rejected") || "applied";
  });

  const [compactView, setCompactViewState] = useState<boolean>(() => {
    const saved = localStorage.getItem("teachtracker-compact-view");
    return saved ? JSON.parse(saved) : false;
  });

  const [companySortBy, setCompanySortByState] = useState<"tier" | "pay-high" | "pay-low" | "market" | "alphabetical">(() => {
    const saved = localStorage.getItem("teachtracker-sort-by");
    return (saved as "tier" | "pay-high" | "pay-low" | "market" | "alphabetical") || "tier";
  });

  // Wrapper functions that save to localStorage
  const setCurrency = (newCurrency: "USD" | "IDR" | "CAD") => {
    setCurrencyState(newCurrency);
    localStorage.setItem("teachtracker-currency", newCurrency);
  };

  const setDefaultApplicationStatus = (status: "not_started" | "applied" | "interview" | "accepted" | "rejected") => {
    setDefaultApplicationStatusState(status);
    localStorage.setItem("teachtracker-default-status", status);
  };

  const setCompactView = (compact: boolean) => {
    setCompactViewState(compact);
    localStorage.setItem("teachtracker-compact-view", JSON.stringify(compact));
  };

  const setCompanySortBy = (sortBy: "tier" | "pay-high" | "pay-low" | "market" | "alphabetical") => {
    setCompanySortByState(sortBy);
    localStorage.setItem("teachtracker-sort-by", sortBy);
  };

  // Currency utility functions
  const convertCurrency = (usdAmount: number): number => {
    const rate = EXCHANGE_RATES[currency];
    return usdAmount * rate;
  };

  const formatCurrency = (amount: number): string => {
    const convertedAmount = convertCurrency(amount);
    const symbol = CURRENCY_SYMBOLS[currency];
    
    if (currency === "IDR") {
      // Format IDR with thousands separators and no decimals
      return symbol + Math.round(convertedAmount).toLocaleString("id-ID");
    } else {
      // Format USD and CAD with two decimal places
      return symbol + convertedAmount.toFixed(2);
    }
  };

  const value: SettingsContextType = {
    currency,
    setCurrency,
    defaultApplicationStatus,
    setDefaultApplicationStatus,
    compactView,
    setCompactView,
    companySortBy,
    setCompanySortBy,
    formatCurrency,
    convertCurrency
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}