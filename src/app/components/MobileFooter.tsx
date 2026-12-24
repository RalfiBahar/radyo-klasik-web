import React from "react";
import { ChatModal, Modal } from ".";
import Image from "next/image";
import { useWindowSize } from "../hooks/useWindowSize";
import Link from "next/link";
import useAnnouncement from "../hooks/useAnnouncement";
import { useNowPlayingContext } from "../context/NowPlayingContext";

const MobileFooter: React.FC = ({}) => {
  const { width, height } = useWindowSize();
  const size = Math.min((width || 390) * 0.1, 44);
  const { announcement, loading, error } = useAnnouncement();
  const { resetTrack } = useNowPlayingContext();

  return (
    <footer
      className="bg-[#EEEEEE] rounded-t-3xl w-full fixed bottom-0 flex items-center justify-evenly z-50"
      style={{ height: `${Math.min(height * 0.15, 110)}px` }}
    >
      <Link href="/recordings" onClick={resetTrack} className="flex flex-col items-center">
        <Image src="/archive.svg" alt="" width={size} height={size} />
        Archive
      </Link>

      <Modal
        src="/announce.svg"
        width={size}
        height={size}
        label="Announcements"
        title="Announcements"
        content={announcement || "No announcements found."}
      />

      <ChatModal onFooter={true} />
    </footer>
  );
};

export default MobileFooter;
