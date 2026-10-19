"use client";

import { useActionState } from "react";
import { ACTION_IDLE, type ActionState } from "@/lib/action-result";

type FormAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function useActionForm(action: FormAction, initial: ActionState = ACTION_IDLE) {
  const [state, formAction, pending] = useActionState(action, initial);
  return { state, formAction, pending };
}
