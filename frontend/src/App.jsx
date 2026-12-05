import { useEffect, useState } from 'react';
import { ErrorState } from './components/ErrorState.jsx';
import { Header } from './components/Header.jsx';
import { LoadingState } from './components/LoadingState.jsx';
import { PracticeWorkspace } from './components/PracticeWorkspace.jsx';
import { SessionProgress } from './components/SessionProgress.jsx';
import { TutorPanel } from './components/TutorPanel.jsx';
import { useTutorSession } from './hooks/useTutorSession.js';

function getInitialTheme() {
  if (typeof window === 'undefined') {
    return 'light';
  }
  try {
    return window.localStorage.getItem('thinkstep-theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const {
    concept,
    health,
    session,
    messages,
    draftInput,
    setDraftInput,
    isBootstrapping,
    isSlowBoot,
    isResetting,
    isSubmitting,
    bootError,
    actionError,
    bootstrap,
    resetSession,
    submitMessage,
    revealSolution,
    dismissActionError,
  } = useTutorSession();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('thinkstep-theme', theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  if (isBootstrapping) {
    return <LoadingState isSlowBoot={isSlowBoot} />;
  }

  if (bootError) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex flex-col">
        <Header
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          showReset={false}
          isResetting={false}
          isSubmitting={false}
          onResetSession={resetSession}
        />
        <main className="flex-1 flex items-center justify-center p-6">
          <ErrorState error={bootError} onRetryLoad={bootstrap} />
        </main>
      </div>
    );
  }

  const showHeaderReset =
    Boolean(session) && (session.turnCount > 0 || session.status === 'COMPLETED');

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100">
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        showReset={showHeaderReset}
        isResetting={isResetting}
        isSubmitting={isSubmitting}
        onResetSession={resetSession}
      />

      <SessionProgress session={session} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 sm:px-6 sm:py-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[45fr_55fr] lg:items-start">
          <PracticeWorkspace concept={concept} />

          <TutorPanel
            session={session}
            health={health}
            messages={messages}
            arrayValues={concept?.practiceProblem?.array || []}
            draftInput={draftInput}
            onChangeDraft={setDraftInput}
            onSubmitMessage={submitMessage}
            onShowSolution={revealSolution}
            onStartNewRun={resetSession}
            isSubmitting={isSubmitting}
            isResetting={isResetting}
            actionError={actionError}
            onDismissError={dismissActionError}
          />
        </div>
      </main>
    </div>
  );
}

export default App;
