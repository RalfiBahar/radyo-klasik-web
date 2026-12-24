import Link from "next/link";
import { LuArrowUpRight, LuMail } from "react-icons/lu";
import Artwork from "../components/Artwork";
import { Play } from "../components/RadioPlayer";

export const metadata = { title: "About" };

export default function About() {
  return (
    <section className="hero about">
      <div className="hero-copy">
        <p className="eyebrow">About Radyo Klasik</p>
        <h1>Classical music for everyone.</h1>
        <p>A father and son, one radio station. We share our favourite performances around the clock and meet listeners in the studio chat on Sunday mornings.</p>
        <div className="actions">
          <Play item="live" label="Listen live" />
          <Link href="/recordings">Archive <LuArrowUpRight /></Link>
        </div>
        <a className="contact" href="mailto:radyoklasik01@gmail.com"><LuMail />radyoklasik01@gmail.com</a>
      </div>
      <div className="hero-image"><Artwork /></div>
    </section>
  );
}
