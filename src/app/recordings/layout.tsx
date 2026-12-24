import { RecordingsProvider } from "../context/RecordingsContext";

export default function ArchiveLayout({ children }: { children: React.ReactNode }) {
  return <RecordingsProvider>{children}</RecordingsProvider>;
}
