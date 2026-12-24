"use client";

import React from "react";
import Image from "next/image";

interface AlbumImageProps {
  src: string | undefined;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
}

const AlbumImage: React.FC<AlbumImageProps> = ({
  src,
  alt,
  width = 300,
  height = 300,
  className = "",
}) => {
  if (!src) {
    return (
      <div className={`m-8 flex justify-center ${className}`}>
        <div
          className="grid aspect-square max-w-full place-items-center rounded-full shadow-xl"
          style={{
            width,
            background: "repeating-radial-gradient(circle, #191919 0 2px, #292929 2px 3px)",
          }}
        >
          <div className="grid aspect-square w-[44%] place-items-center rounded-full bg-white p-[6%]">
            <Image src="/logo.svg" alt="Radyo Klasik" width={110} height={44} priority />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className={`m-8 mt-8 ${className}`}>
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        style={{ borderRadius: 10 }}
        priority
      />
    </div>
  );
};

export default AlbumImage;
