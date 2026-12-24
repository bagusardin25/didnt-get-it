export type Status = "lost" | "got-it";

/** Minutes since midnight on this phone's clock. */
export type ClockMinutes = number;

export interface Lecture {
  title: string;
  /** Course and day, for the line above a heading. */
  label: string;
  /** How this lecture is named inside the exam list. */
  heading: string;
  start: ClockMinutes;
  end: ClockMinutes;
}

export interface Explanation {
  id: string;
  text: string;
  photo?: string;
  voice?: string;
  voiceSeconds?: number;
  mine: boolean;
  /** Classmates in the demo class are simulated, and the UI says so. */
  simulated?: boolean;
}

/** Taps that landed close together, so probably about the same thing. */
export interface Moment {
  id: string;
  at: ClockMinutes;
  /** Everyone who tapped here, including you when `mine` is true. */
  count: number;
  mine: boolean;
  status: Status;
  /** A few words someone who was lost chose to add. */
  words?: string;
  board?: "island" | "fuel" | "debt" | "shortage";
  photo?: string;
  /** Ids of your own taps here. */
  taps: string[];
  /** Still on this phone only, waiting for signal. */
  pending?: boolean;
  explanations: Explanation[];
}

export interface NewExplanation {
  text: string;
  photo?: string;
  voice?: string;
  voiceSeconds?: number;
}

export interface TapResult {
  tapId: string;
  at: ClockMinutes;
}

export interface DayView {
  lecture: Lecture;
  moments: Moment[];
}

export interface ClassApi {
  today(): Promise<DayView>;
  /** Lectures on the last day anyone tapped, newest first. Never empty. */
  latest(): Promise<DayView[]>;
  /** Resolves once the tap is safe on this phone. Sending may take longer. */
  tap(at: ClockMinutes): Promise<TapResult>;
  addPhoto(moment: Moment, photo: string): Promise<void>;
  undo(moment: Moment): Promise<void>;
  getMoment(id: string): Promise<Moment | null>;
  setWords(momentId: string, words: string): Promise<void>;
  explain(momentId: string, input: NewExplanation): Promise<void>;
  setStatus(momentId: string, status: Status): Promise<void>;
  report(explanationId: string): Promise<void>;
  stillLost(): Promise<DayView[]>;
  subscribe(listener: () => void): () => void;
}
