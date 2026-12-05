import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchConcept,
  fetchHealth,
  requestSolution,
  startSession,
  submitTutorMessage,
} from '../services/api.js';

export const WELCOME_MESSAGE =
  "Welcome to ThinkStep AI. Explain how you would locate the target using Binary Search. I'll guide you based on your reasoning.";

function createWelcomeMessages() {
  return [
    {
      id: 'welcome-0',
      role: 'mentor',
      kind: 'welcome',
      content: WELCOME_MESSAGE,
      turnNumber: 0,
      hintNumber: null,
      providerMode: 'system',
    },
  ];
}

function classifyErrorForUi(error) {
  const code = error?.code || 'UNKNOWN_ERROR';
  const status = error?.status || 0;

  if (code === 'SESSION_EXPIRED' || status === 410) {
    return {
      code,
      title: 'Session Expired',
      message: error.message || 'Your tutoring session expired. Start a new run to continue.',
      canStartNewRun: true,
      canRetryLoad: false,
    };
  }
  if (code === 'SESSION_COMPLETED') {
    return {
      code,
      title: 'Session Completed',
      message: error.message || 'This session has ended. Start a new run to practice again.',
      canStartNewRun: true,
      canRetryLoad: false,
    };
  }
  if (code === 'RATE_LIMIT_EXCEEDED' || status === 429) {
    return {
      code,
      title: 'Rate Limit Reached',
      message: 'Too many requests sent in a short time. Wait a moment before submitting again.',
      canStartNewRun: false,
      canRetryLoad: false,
    };
  }
  if (code === 'AI_NOT_CONFIGURED' || status === 503) {
    return {
      code,
      title: 'AI Provider Not Configured',
      message: error.message || 'The backend Gemini API key is not configured for production.',
      canStartNewRun: false,
      canRetryLoad: false,
    };
  }
  if (code === 'SESSION_BUSY' || status === 409) {
    return {
      code,
      title: 'Request In Progress',
      message: 'Your previous turn is still being evaluated. Please wait for it to finish.',
      canStartNewRun: false,
      canRetryLoad: false,
    };
  }
  if (error?.isNetworkError || error?.isTimeout) {
    return {
      code,
      title: 'Backend Connection Issue',
      message:
        'Could not reach the backend. If hosted on Render, the server may be waking from a cold start. Please do not auto-resend; check server status or try again manually.',
      canStartNewRun: false,
      canRetryLoad: true,
    };
  }
  return {
    code,
    title: 'Request Failed',
    message: error?.message || 'An unexpected error occurred.',
    canStartNewRun: false,
    canRetryLoad: false,
  };
}

export function useTutorSession() {
  const [concept, setConcept] = useState(null);
  const [health, setHealth] = useState(null);
  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState(createWelcomeMessages);
  const [draftInput, setDraftInput] = useState('');
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isSlowBoot, setIsSlowBoot] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bootError, setBootError] = useState(null);
  const [actionError, setActionError] = useState(null);

  const messageCounterRef = useRef(1);
  const inFlightRef = useRef(false);

  const nextId = (prefix) => {
    messageCounterRef.current += 1;
    return `${prefix}-${messageCounterRef.current}`;
  };

  const bootstrap = useCallback(async () => {
    setIsBootstrapping(true);
    setIsSlowBoot(false);
    setBootError(null);
    setActionError(null);

    const slowTimer = setTimeout(() => {
      setIsSlowBoot(true);
    }, 3500);

    try {
      const [conceptRes, sessionRes, healthRes] = await Promise.all([
        fetchConcept(),
        startSession(),
        fetchHealth().catch(() => null),
      ]);

      setConcept(conceptRes.concept);
      setSession(sessionRes);
      if (healthRes) {
        setHealth(healthRes);
      }
      setMessages(createWelcomeMessages());
      setDraftInput('');
    } catch (error) {
      setBootError(classifyErrorForUi(error));
    } finally {
      clearTimeout(slowTimer);
      setIsBootstrapping(false);
      setIsSlowBoot(false);
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const resetSession = useCallback(async () => {
    if (inFlightRef.current) {
      return;
    }
    inFlightRef.current = true;
    setIsResetting(true);
    setActionError(null);

    try {
      const freshSession = await startSession();
      setSession(freshSession);
      setMessages(createWelcomeMessages());
      setDraftInput('');
    } catch (error) {
      setActionError(classifyErrorForUi(error));
    } finally {
      setIsResetting(false);
      inFlightRef.current = false;
    }
  }, []);

  const submitMessage = useCallback(
    async (rawText) => {
      if (inFlightRef.current || !session || session.status !== 'ACTIVE' || session.turnCount >= 3) {
        return false;
      }

      const messageText = typeof rawText === 'string' ? rawText : '';
      inFlightRef.current = true;
      setIsSubmitting(true);
      setActionError(null);

      try {
        const response = await submitTutorMessage({
          sessionId: session.sessionId,
          message: messageText,
        });

        const isEmptyInput = messageText.trim().length === 0;
        const hintNumber =
          response.responseType === 'hint' ? response.hintCount : null;

        setMessages((prev) => [
          ...prev,
          {
            id: nextId('learner'),
            role: 'learner',
            kind: 'learner',
            content: isEmptyInput ? '(Submitted empty response)' : messageText,
            isEmpty: isEmptyInput,
            turnNumber: response.turnCount,
          },
          {
            id: nextId('mentor'),
            role: 'mentor',
            kind: response.responseType,
            content: response.message,
            turnNumber: response.turnCount,
            hintNumber,
            providerMode: response.providerMode,
          },
        ]);

        setSession(response);
        setDraftInput('');
        return true;
      } catch (error) {
        setActionError(classifyErrorForUi(error));
        return false;
      } finally {
        setIsSubmitting(false);
        inFlightRef.current = false;
      }
    },
    [session]
  );

  const revealSolution = useCallback(async () => {
    if (inFlightRef.current || !session || session.status !== 'ACTIVE' || session.turnCount >= 3) {
      return false;
    }

    inFlightRef.current = true;
    setIsSubmitting(true);
    setActionError(null);

    try {
      const response = await requestSolution({ sessionId: session.sessionId });

      setMessages((prev) => [
        ...prev,
        {
          id: nextId('learner'),
          role: 'learner',
          kind: 'solution_request',
          content: 'Requested worked solution',
          turnNumber: response.turnCount,
        },
        {
          id: nextId('mentor'),
          role: 'mentor',
          kind: 'solution',
          content: response.message,
          turnNumber: response.turnCount,
          hintNumber: null,
          providerMode: response.providerMode,
        },
      ]);

      setSession(response);
      return true;
    } catch (error) {
      setActionError(classifyErrorForUi(error));
      return false;
    } finally {
      setIsSubmitting(false);
      inFlightRef.current = false;
    }
  }, [session]);

  const dismissActionError = useCallback(() => {
    setActionError(null);
  }, []);

  return {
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
  };
}
