"use client";
import React, { createContext, useContext, useState, ReactNode, useCallback } from "react";
import { fetchWithAuth } from "../helpers/token";
import { Recording } from "../types";

interface RecordingsContextType {
  recordings: Recording[];
  setRecordings: React.Dispatch<React.SetStateAction<Recording[]>>;
  recordingsLoaded: boolean;
  setRecordingsLoaded: React.Dispatch<React.SetStateAction<boolean>>;
  fetchRecordings: () => Promise<void>;
  loadFailed: boolean;
}

const RecordingsContext = createContext<RecordingsContextType | undefined>(
  undefined
);

export const RecordingsProvider = ({ children }: { children: ReactNode }) => {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [recordingsLoaded, setRecordingsLoaded] = useState<boolean>(false);

  const [loadFailed, setLoadFailed] = useState(false);

  const fetchRecordings = useCallback(async () => {
    setLoadFailed(false);
    try {
      const response = await fetchWithAuth(
        `${process.env.NEXT_PUBLIC_API_URL}/recording/recordings`, {}, 1
      );
      if (!response.ok) throw new Error("Archive unavailable");
      const data = await response.json();
      if (!Array.isArray(data.recordings)) throw new Error("Invalid archive");
      setRecordings(data.recordings);
    } catch {
      setLoadFailed(true);
    } finally {
      setRecordingsLoaded(true);
    }
  }, []);

  return (
    <RecordingsContext.Provider
      value={{
        recordings,
        setRecordings,
        fetchRecordings,
        recordingsLoaded,
        loadFailed,
        setRecordingsLoaded,
      }}
    >
      {children}
    </RecordingsContext.Provider>
  );
};

export const useRecordings = () => {
  const context = useContext(RecordingsContext);
  if (!context) {
    throw new Error("useRecordings must be used within a RecordingsProvider");
  }
  return context;
};
