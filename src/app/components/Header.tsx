import Image from "next/image";
import Link from "next/link";
import { Modal } from ".";

const Header = () => {
  return (
    <header className="bg-white flex justify-between items-center px-4 py-4 md:px-[8vw]">
      <div className="flex items-center w-1/2 h-full">
        <Image
          src="/logo.svg"
          alt="Logo"
          width={100}
          height={50}
          className="md:w-[170px] md:h-[60px] lg:w-[170px] lg:h-[60px]"
          style={{
            objectFit: "contain",
            objectPosition: "left",
          }}
        />
      </div>
      <div className="flex items-center justify-center md:space-x-4">
        <div className="flex flex-col text-center md:text-right">
          <Link
            href="/"
            className="text-lg md:text-2xl lg:text-3xl"
          >
            www.radyoklasik.online
          </Link>
          <Link
            href="/"
            className="text-sm md:text-lg"
          >
            {/* HERKES İÇİN KLASİK MÜZİK */}
            CLASSICAL MUSIC FOR EVERYONE
          </Link>
        </div>
        <Modal />
      </div>
    </header>
  );
};

export default Header;
