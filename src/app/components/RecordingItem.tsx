// components/RecordingItem.tsx

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { formatTime } from "../helpers/formatTime";

interface RecordingItemProps {
  recording: {
    album: string;
    artist: string;
    artwork: string;
    date: string;
    duration: number;
    filename: string;
    id: string;
    play_count: number;
    size: number;
    stream: string;
    title: string;
  };
}

const RecordingItem: React.FC<RecordingItemProps> = ({ recording }) => {
  const ARTWORK_URI = recording.artwork ? `${process.env.NEXT_PUBLIC_API_URL}/${recording.artwork}` : "/album.png";

  return (
    <Link href={`/recordings/${recording.id}`} passHref>
      <div className="m-2 p-2 bg-white rounded shadow-md hover:shadow-lg transition-shadow duration-200 flex items-center">
        <div className="relative w-12 h-12 mr-4">
          <Image
            src={ARTWORK_URI}
            alt={recording.title}
            fill
            sizes="48px"
            className="rounded object-cover"
          />
        </div>
        <div className="flex flex-col justify-center text-left">
          <p className="text-lg font-bold">{recording.title}</p>
          <p className="text-sm text-gray-600">{recording.artist}</p>
          <p className="text-xs text-gray-500">
            {formatTime(recording.duration)}
          </p>
        </div>
      </div>
    </Link>
  );
};

export default RecordingItem;
