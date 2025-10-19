import { clsx, type ClassValue } from "clsx";
import React, { createContext, useContext, useState } from 'react';
import { twMerge } from "tailwind-merge";
import { AttendanceState, Student } from '../utils/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export type Student = {
  id: string;
  name: string;
  present: boolean | undefined;
  course?: string;
  department?: string;
  assignedBatches?: string[];
};

type AttendanceState = {
  batch1: Student[];
  batch2: Student[];
  batch3: Student[];
  setBatch1: React.Dispatch<React.SetStateAction<Student[]>>;
  setBatch2: React.Dispatch<React.SetStateAction<Student[]>>;
  setBatch3: React.Dispatch<React.SetStateAction<Student[]>>;
};

const AttendanceContext = createContext<AttendanceState | undefined>(undefined);

export const AttendanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const defaultBatch1 = Array.from({ length: 20 }).map((_, i) => ({
    name: `Student ${i + 1}`,
    id: `20241152${(i + 10).toString().padStart(2, '0')}`,
    present: undefined,
  }));
  const defaultBatch2 = Array.from({ length: 20 }).map((_, i) => ({
    name: `Student ${i + 1}`,
    id: `20241152${(i + 10).toString().padStart(2, '0')}`,
    present: undefined,
  }));
  const defaultBatch3 = Array.from({ length: 20 }).map((_, i) => ({
    name: `Student ${i + 1}`,
    id: `20241153${(i + 10).toString().padStart(2, '0')}`,
    present: undefined,
  }));

  const [batch1, setBatch1] = useState<Student[]>(defaultBatch1);
  const [batch2, setBatch2] = useState<Student[]>(defaultBatch2);
  const [batch3, setBatch3] = useState<Student[]>(defaultBatch3);

  return (
    <AttendanceContext.Provider value={{ batch1, batch2, batch3, setBatch1, setBatch2, setBatch3 }}>
      {children}
    </AttendanceContext.Provider>
  );
};

export function useAttendance() {
  const context = useContext(AttendanceContext);
  if (!context) {
    throw new Error('useAttendance must be used within an AttendanceProvider');
  }
  return context;
} 