"use client";
import Image from "next/image";
import Link from "next/link";
import {
  Album,
  Announcements,
  ChatModal,
  Clock,
  Header,
  NowPlaying,
  Player,
} from "../components";
import { useNowPlayingContext } from "../context/NowPlayingContext";

export default function Home() {
  const { isPlaying, nowPlaying } = useNowPlayingContext();

  return (
    <div
      className="min-h-screen bg-[#68EAAC] flex flex-col"
      style={{
        backgroundImage: "url('./background.svg')",
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Header */}
      <Header />
      {/* Main Content */}
      <main className="flex-grow grid grid-cols-[1fr_1fr_auto] items-center gap-8 px-[8vw] py-8">
        <div className="flex flex-col min-w-0">
          <Announcements />
          <h2 className="border-2 border-black px-5 py-2 w-fit text-lg font-bold">
            ON AIR
          </h2>
          <p className="mt-5 text-3xl lg:text-5xl font-bold break-words">
            {nowPlaying?.title || "Radyo Klasik"}
          </p>
          <p className="mt-3 text-lg lg:text-xl break-words">
            {nowPlaying?.artist || "Classical music for everyone"}
          </p>
          {nowPlaying?.album && <p className="mt-1 break-words">{nowPlaying.album}</p>}
        </div>
        <Album src={nowPlaying?.thumb} alt={nowPlaying?.title || "Radyo Klasik"} />
        <div className="flex flex-col items-center gap-8">
          <ChatModal />
          <Link href="/recordings" className="flex flex-col items-center gap-1">
            <Image src="/archive.svg" alt="" width={46} height={46} />
            Archive
          </Link>
          <Clock />
        </div>
      </main>

      {/* Now Playing Section */}
      <footer className="bg-white py-4 px-[8vw] flex justify-between items-center">
        <div className="flex items-center">
          <Player className="mx-4" />
          <NowPlaying />
        </div>

        <div>
          <Image
            src={isPlaying ? "/soundwave.gif" : "/soundwave.png"}
            alt={isPlaying ? "Playing" : "Stopped"}
            unoptimized
            width={60}
            height={60}
          />
        </div>
      </footer>
    </div>
  );
}
