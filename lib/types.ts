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
  /** How many people got it because of this one. */
  helped: number;
  helpedMe: boolean;
  /** Classmates in the demo class are simulated, and the UI says so. */
  simulated?: boolean;
}

/** What lost someone, in their own words. */
export interface Question {
  id: string;
  text: string;
  mine: boolean;
  /** Asked after an explanation, about what is still unclear. */
  followUp?: boolean;
}

/** Taps that landed close together, so probably about the same thing. */
export interface Moment {
  id: string;
  at: ClockMinutes;
  /** The day it happened, for lists that mix days. */
  when?: string;
  /** Everyone who tapped here, including you when `mine` is true. */
  count: number;
  /** How many of them get it by now. */
  got: number;
  mine: boolean;
  status: Status;
  /** Oldest first. The first one that isn't a follow-up is the headline. */
  questions: Question[];
  board?: "island" | "fuel" | "debt" | "shortage" | "floor";
  /** The board as people photographed it, mine first and then the earliest. */
  photos: string[];
  myPhoto?: string;
  /** Ids of your own taps here. */
  taps: string[];
  /** Nobody has explained it, or someone asked again since. */
  open: boolean;
  /** Something here changed for you since you last looked. */
  fresh?: boolean;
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

export interface TodayView extends DayView {
  /** Phones that have opened this class, including this one. */
  people: number;
}

export interface DayLink {
  day: string;
  label: string;
  count: number;
}

export interface AfterView {
  /** The day being shown. */
  day: string;
  /** Lectures on that day, newest first. Never empty. */
  lectures: DayView[];
  /** Every day anyone tapped, newest first. */
  days: DayLink[];
  /** Open spots of others, from any day, most people first. */
  waiting: Moment[];
  /** People who got it because of you. */
  helped: number;
  people: number;
}

export interface ExamView {
  lost: DayView[];
  done: Moment[];
  /** Where the rest of the class got stuck most. */
  hardest: Moment[];
}

export interface News {
  explained: number;
  thanks: number;
  waiting: number;
}

export interface ClassApi {
  today(): Promise<TodayView>;
  /** Without a day, the last day anyone tapped. */
  after(day?: string): Promise<AfterView>;
  exam(): Promise<ExamView>;
  news(): Promise<News>;
  /** Resolves once the tap is safe on this phone. Sending may take longer. */
  tap(at: ClockMinutes): Promise<TapResult>;
  addPhoto(moment: Moment, photo: string): Promise<void>;
  /** "I didn't get this either", without having tapped in class. */
  join(momentId: string): Promise<void>;
  /** Takes back my tap, or my "me too". */
  undo(moment: Moment): Promise<void>;
  getMoment(id: string): Promise<Moment | null>;
  /** Says, or changes, what lost me, or what is still unclear after an explanation. */
  ask(momentId: string, words: string, followUp?: boolean): Promise<void>;
  explain(momentId: string, input: NewExplanation): Promise<void>;
  removeExplanation(explanationId: string): Promise<void>;
  /** `helpedBy` is the explanation that did it, so its author hears about it. */
  setStatus(momentId: string, status: Status, helpedBy?: string): Promise<void>;
  /** I have looked, so it is no longer news. */
  seen(momentId: string): Promise<void>;
  report(explanationId: string): Promise<void>;
  reportQuestion(questionId: string): Promise<void>;
  /** After an action, its promise waits until every listener shows the change. */
  subscribe(listener: () => unknown): () => void;
}
