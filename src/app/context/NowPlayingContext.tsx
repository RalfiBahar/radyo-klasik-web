"use client";
import React, { createContext, useContext, useState, useEffect } from "react";

export interface NowPlaying {
  album: string;
  artist: string;
  title: string;
  thumb: string;
}

interface NowPlayingContextProps {
  nowPlaying: NowPlaying | null;
  isPlaying: boolean;
  setIsPlaying: (isPlaying: boolean) => void;
  resetTrack: () => void;
}

const NowPlayingContext = createContext<NowPlayingContextProps | undefined>(
  undefined
);

export const NowPlayingProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const resetTrack = () => {
    setIsPlaying(false);
  };

  useEffect(() => {
    const fetchNowPlaying = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/playout/nowplaying`
        );
        const data = await response.json();
        // The self-hosted API returns all-null fields during off-air silence;
        // treat that as "nothing playing" so the station tagline shows.
        setNowPlaying(data && data.title ? data : null);
      } catch (error) {
        console.error("Error fetching now playing info:", error);
      }
    };

    fetchNowPlaying();
    const interval = setInterval(fetchNowPlaying, 30000);

    return () => clearInterval(interval);
  }, []);

  return (
    <NowPlayingContext.Provider
      value={{ nowPlaying, isPlaying, setIsPlaying, resetTrack }}
    >
      {children}
    </NowPlayingContext.Provider>
  );
};

export const useNowPlayingContext = () => {
  const context = useContext(NowPlayingContext);
  if (context === undefined) {
    throw new Error(
      "useNowPlayingContext must be used within a NowPlayingProvider"
    );
  }
  return context;
};
