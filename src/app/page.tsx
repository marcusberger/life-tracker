import { Dashboard } from "@/components/dashboard/dashboard";
import { activities, books, games, MOCK_TODAY, sessions, studyTopics } from "@/lib/mock-data";

export default function Home() {
  // TODO: substituir dados de exemplo por consultas ao Supabase
  return (
    <Dashboard
      today={MOCK_TODAY}
      sessions={sessions}
      books={books}
      games={games}
      studyTopics={studyTopics}
      activities={activities}
    />
  );
}
