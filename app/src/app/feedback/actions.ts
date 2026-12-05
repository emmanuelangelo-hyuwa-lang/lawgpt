"use server";

import { revalidatePath } from "next/cache";
import { decideFeedback, feedbackMessage, recordCorrection, recordAnswer } from "@/lib/reviewer-memory";

type Receipt = Awaited<ReturnType<typeof recordCorrection>>;
export type SubmissionState = { error: string } | { receipt: Receipt } | null;

export async function submitCorrection(
  application: Parameters<typeof recordCorrection>[0], runId: string, _previous: SubmissionState, form: FormData,
): Promise<SubmissionState> {
  try {
    const receipt = await recordCorrection(application, runId, form);
    revalidatePath("/feedback");
    return { receipt };
  } catch (error) {
    return { error: feedbackMessage(error) };
  }
}

export async function recordDecision(ref: string, _previous: string, form: FormData) {
  try {
    decideFeedback(ref, form);
    revalidatePath("/feedback");
    return "";
  } catch (error) {
    return feedbackMessage(error);
  }
}

export async function submitAnswer(requirementId: string, runId: string, _previous: { id?: string; error?: string }, form: FormData): Promise<{ id?: string; error?: string }> {
  try {
    const id = await recordAnswer(requirementId, runId, form);
    revalidatePath("/feedback");
    return { id };
  } catch (error) {
    return { error: feedbackMessage(error) };
  }
}
