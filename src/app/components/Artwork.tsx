"use client";
import Image from "next/image";
import { useState } from "react";
import type { Recording } from "../types";

export function cover(recording: Recording) {
  return recording.artwork ? `${process.env.NEXT_PUBLIC_API_URL}/${recording.artwork.replace(/^\/+/, "")}` : null;
}

export default function Artwork({ src, small = false }: { src?: string | null; small?: boolean }) {
  const [failed, setFailed] = useState("");
  const hasArt = src && src !== failed;
  return (
    <div className={small ? "thumb" : "pressing"} aria-hidden="true">
      {!small && <div className="disc"><span /></div>}
      <div className={"sleeve" + (hasArt ? "" : " house-art")}>
        {hasArt ? (
          <Image unoptimized src={src} alt="" fill sizes={small ? "64px" : "340px"} onError={() => setFailed(src)} />
        ) : <Image src="/logo.svg" width={190} height={65} alt="" />}
      </div>
    </div>
  );
}
