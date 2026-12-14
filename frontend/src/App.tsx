import { AuthProvider, useAuth } from "./auth/AuthContext";
import { AuthScreen } from "./components/AuthScreen";
import { TaskBoard } from "./components/TaskBoard";
import "./styles.css";

function AppContent() {
  const { email, ready } = useAuth();
  if (!ready) {
    return (
      <main className="loading-screen">
        <span className="brand-mark">r</span>
        <p>Preparando seu espaço...</p>
      </main>
    );
  }
  return email ? <TaskBoard /> : <AuthScreen />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
