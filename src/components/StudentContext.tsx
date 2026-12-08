"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { SAMPLE_STUDENT_PRESETS } from "@/lib/data/seedCohort";
import type {
  InterviewEvaluationResult,
  ReadinessResult,
  StudentDriveMatch,
  StudentProfileInput,
} from "@/lib/types";

interface InterviewHistoryItem {
  id: string;
  prompt: string;
  evaluation: InterviewEvaluationResult;
  createdAt: string;
}

interface StudentContextValue {
  hydrated: boolean;
  profile: StudentProfileInput;
  setProfile: React.Dispatch<React.SetStateAction<StudentProfileInput>>;
  readiness: ReadinessResult | null;
  setReadiness: React.Dispatch<React.SetStateAction<ReadinessResult | null>>;
  driveMatches: StudentDriveMatch[];
  setDriveMatches: React.Dispatch<React.SetStateAction<StudentDriveMatch[]>>;
  completedTaskIds: string[];
  toggleTaskCompletion: (taskId: string) => void;
  applySkillsToProfile: (skillIds: string[]) => void;
  weeklyHours: number;
  setWeeklyHours: React.Dispatch<React.SetStateAction<number>>;
  interviewHistory: InterviewHistoryItem[];
  addInterviewAttempt: (item: InterviewHistoryItem) => void;
  askedQuestionIds: string[];
  recordAskedQuestion: (questionId: string) => void;
  resetAskedQuestions: () => void;
  loadPreset: (presetKey: keyof typeof SAMPLE_STUDENT_PRESETS) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
}

const StudentContext = createContext<StudentContextValue | null>(null);

const STORAGE_KEY = "campuspulse_state_v1";

export function StudentProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<StudentProfileInput>(
    SAMPLE_STUDENT_PRESETS.fullstack_developing
  );
  const [readiness, setReadiness] = useState<ReadinessResult | null>(null);
  const [driveMatches, setDriveMatches] = useState<StudentDriveMatch[]>([]);
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>([]);
  const [weeklyHours, setWeeklyHours] = useState<number>(10);
  const [interviewHistory, setInterviewHistory] = useState<InterviewHistoryItem[]>([]);
  const [askedQuestionIds, setAskedQuestionIds] = useState<string[]>([]);
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState<boolean>(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.profile && typeof parsed.profile === "object") {
          setProfile({
            ...SAMPLE_STUDENT_PRESETS.fullstack_developing,
            ...parsed.profile,
            resumeText:
              typeof parsed.profile.resumeText === "string"
                ? parsed.profile.resumeText
                : SAMPLE_STUDENT_PRESETS.fullstack_developing.resumeText,
          });
        }
        if (Array.isArray(parsed.completedTaskIds)) setCompletedTaskIds(parsed.completedTaskIds);
        if (typeof parsed.weeklyHours === "number") setWeeklyHours(parsed.weeklyHours);
        if (Array.isArray(parsed.interviewHistory)) setInterviewHistory(parsed.interviewHistory);
        if (Array.isArray(parsed.askedQuestionIds)) setAskedQuestionIds(parsed.askedQuestionIds);
        if (typeof parsed.darkMode === "boolean") setDarkMode(parsed.darkMode);
      }
    } catch {
      // Ignore corrupt localStorage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle("dark", darkMode);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          profile,
          completedTaskIds,
          weeklyHours,
          interviewHistory,
          askedQuestionIds,
          darkMode,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [profile, completedTaskIds, weeklyHours, interviewHistory, askedQuestionIds, darkMode, hydrated]);

  const toggleTaskCompletion = (taskId: string) => {
    setCompletedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const applySkillsToProfile = (skillIds: string[]) => {
    if (skillIds.length === 0) return;
    setProfile((prev) => ({
      ...prev,
      manualSkillIds: Array.from(new Set([...(prev.manualSkillIds ?? []), ...skillIds])),
    }));
  };

  const addInterviewAttempt = (item: InterviewHistoryItem) => {
    const nextHistory = [item, ...interviewHistory].slice(0, 15);
    const avg = Math.round(
      nextHistory.reduce((acc, cur) => acc + cur.evaluation.totalScore, 0) / nextHistory.length
    );
    setInterviewHistory(nextHistory);
    setProfile((p) => ({ ...p, mockInterviewAvg: avg }));
  };

  const recordAskedQuestion = useCallback((questionId: string) => {
    setAskedQuestionIds((prev) =>
      prev.includes(questionId) ? prev : [...prev, questionId].slice(-100)
    );
  }, []);

  const resetAskedQuestions = useCallback(() => setAskedQuestionIds([]), []);

  const loadPreset = (presetKey: keyof typeof SAMPLE_STUDENT_PRESETS) => {
    const preset = SAMPLE_STUDENT_PRESETS[presetKey];
    if (preset) {
      setProfile({ ...preset });
      setCompletedTaskIds([]);
    }
  };

  const toggleDarkMode = () => setDarkMode((d) => !d);

  return (
    <StudentContext.Provider
      value={{
        hydrated,
        profile,
        setProfile,
        readiness,
        setReadiness,
        driveMatches,
        setDriveMatches,
        completedTaskIds,
        toggleTaskCompletion,
        applySkillsToProfile,
        weeklyHours,
        setWeeklyHours,
        interviewHistory,
        addInterviewAttempt,
        askedQuestionIds,
        recordAskedQuestion,
        resetAskedQuestions,
        loadPreset,
        darkMode,
        toggleDarkMode,
      }}
    >
      {children}
    </StudentContext.Provider>
  );
}

export function useStudentContext() {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error("useStudentContext must be used inside StudentProvider");
  return ctx;
}
