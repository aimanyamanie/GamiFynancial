import { CONTROL_FIRST_JOB } from "./trial-control.mjs";
import type { Movement, TrialEvent, TrialState } from "./trial-protocol.mjs";

export const STORY_BUILD = "cashflow-ab-v3";
export type Condition = "A" | "B";
export type StoryEvent = Omit<
  TrialEvent,
  | "event_sequence"
  | "event_time_utc"
  | "elapsed_ms"
  | "visible_elapsed_ms"
  | "event_id"
> & { event_id?: string };
export const INITIAL_KINGDOM = {
  health: 70,
  cash: 50,
  savings: 40,
  debt: 25,
  investment: 30,
  business: 30,
  risk: 30,
  mood: 60,
  opportunity: 50,
};
export const STAGES = ["payday", "routine", "emergency", "recovery"] as const;
export function initialStory(condition: Condition): TrialState {
  return {
    stage: condition === "A" ? "arc-first-job-c1" : "payday",
    screen: "decision",
    cash: condition === "B" ? 1000 : null,
    reserves: condition === "B" ? 0 : null,
    debt: condition === "B" ? 0 : null,
    choices: [],
    pending_effects: [],
    receipts: [],
    payments: [],
    ...(condition === "A" ? { kingdom_stats: { ...INITIAL_KINGDOM } } : {}),
  };
}
export function controlCard(stage: string) {
  const card = CONTROL_FIRST_JOB.find((c) => c.id === stage);
  if (!card) throw new Error("invalid_control_stage");
  return { ...card, ...card.ageBandOverrides?.["18-20"] };
}
export function debtTotal(s: TrialState) {
  return s.payments
    .filter((p) => p.status === "pending")
    .reduce((n, p) => n + p.amount, 0);
}
export function storyCard(condition: Condition, s: TrialState) {
  if (condition === "A") {
    const c = controlCard(s.stage);
    return {
      title: `Decision ${c.arcStep}`,
      text: c.cardText,
      options: [
        {
          id: "left",
          label: c.leftLabel,
          detail: c.leftConsequencePreview
            ? `Score change: ${c.leftConsequencePreview}`
            : "",
        },
        {
          id: "right",
          label: c.rightLabel,
          detail: c.rightConsequencePreview
            ? `Score change: ${c.rightConsequencePreview}`
            : "",
        },
      ],
    };
  }
  const shortfall = Math.max(0, 350 - s.cash! - s.reserves!);
  switch (s.stage) {
    case "payday":
      return {
        title: "Day 0 · Payday",
        text: "Your first paycheck from the campus café just landed: 1,000 coins. Friends are planning a weekend trip, and you want new headphones. You also sold your old phone for 200 coins, but that money only arrives on day 14. How much do you save for emergencies?",
        options: [
          {
            id: "reserve400",
            label: "Save 400 · spend 200",
            detail: "Headphones, no trip.",
          },
          {
            id: "reserve100",
            label: "Save 100 · spend 500",
            detail: "Headphones and the trip.",
          },
        ],
      };
    case "routine":
      return {
        title: "Day 7 · Monthly bills",
        text: "Your bus pass and phone plan are due: 300 coins. Pay now from your wallet, or put it on a no-fee card and pay it back by day 90.",
        options: [
          {
            id: "pay_now",
            label: "Pay 300 now",
            detail: "Nothing left to pay later.",
          },
          {
            id: "defer",
            label: "Put 300 on the card",
            detail: "Cash stays in your wallet, but you owe 300 by day 90.",
          },
        ],
      };
    case "emergency":
      return {
        title: "Day 10 · Surprise!",
        text: "Your laptop screen cracks two days before a big deadline. The repair costs 350 coins, today. Your phone money has not arrived yet. Borrowing costs a one-time 10% fee, and you pay it all back by day 90.",
        options: [
          {
            id: "use_buffer",
            label: "Pay with my wallet, then savings",
            detail: `Wallet first, then savings.${shortfall ? ` Borrow the missing ${shortfall} (fee ${shortfall / 10}).` : " No borrowing needed."}`,
          },
          {
            id: "borrow",
            label: "Borrow the full 350",
            detail: "Keep your cash. You owe 350 plus a 35-coin fee.",
          },
        ],
      };
    case "recovery":
      return {
        title: "Day 14 · Back on track",
        text: `Your 200 coins from the phone sale arrive. ${
          s.receipts.some((r) => r.id === "loan_advance")
            ? "The 10% borrowing fee is now added to what you owe."
            : "You did not borrow, so there is no fee."
        } ${
          s.debt ? `You owe ${s.debt} in total by day 90.` : "You owe nothing."
        } What do you do with your wallet cash?`,
        options: [
          {
            id: "rebuild",
            label: "Put 100 back into savings",
            detail: s.debt
              ? "Rebuild your safety net. What you owe is still due by day 90."
              : "Rebuild your safety net.",
          },
          {
            id: "repay",
            label: s.debt
              ? `Repay ${Math.min(s.cash!, s.debt!)} now`
              : "Keep cash available",
            detail: s.debt
              ? "Pay down what you owe from your wallet. Savings stay untouched."
              : "Keep it in your wallet for upcoming needs.",
          },
        ],
      };
    default:
      throw new Error("invalid_story_stage");
  }
}

/** Version B: wallet, savings and amount owed right after a choice (money arriving later is not counted). */
export function previewAfter(previous: TrialState, choiceId: string) {
  const { state } = chooseStory("B", previous, choiceId, "preview");
  const arrived = state.receipts
    .filter(
      (r) =>
        r.id === "online_sale" &&
        r.status === "received" &&
        !previous.receipts.some((p) => p.id === r.id && p.status === "received"),
    )
    .reduce((n, r) => n + r.amount, 0);
  return { cash: state.cash! - arrived, reserves: state.reserves!, debt: state.debt! };
}

export function beginStory(condition: Condition) {
  const state = initialStory(condition);
  return {
    state,
    events: [
      { event_type: "decision_view", turn_id: state.stage },
    ] as StoryEvent[],
  };
}
export function continueStory(condition: Condition, previous: TrialState) {
  if (previous.screen !== "feedback") throw new Error("not_awaiting_continue");
  const state = structuredClone(previous);
  state.screen = "decision";
  const events: StoryEvent[] = [
    { event_type: "decision_view", turn_id: state.stage },
  ];
  if (state.stage === "emergency" || state.stage === "arc-first-job-c3")
    events.push({ event_type: "emergency_reached", turn_id: state.stage });
  return { state, events };
}
export function chooseStory(
  condition: Condition,
  previous: TrialState,
  choiceId: string,
  eventId: string,
) {
  if (
    previous.screen !== "decision" ||
    !storyCard(condition, previous).options.some((o) => o.id === choiceId)
  )
    throw new Error("invalid_story_choice");
  const state = structuredClone(previous);
  const turn = state.stage;
  const events: StoryEvent[] = [
    {
      event_type: "choice_selected",
      event_id: eventId,
      turn_id: turn,
      choice_id: choiceId,
    },
  ];
  state.choices.push({ turn_id: turn, choice_id: choiceId, event_id: eventId });
  if (condition === "A") {
    const card = controlCard(turn);
    const delta = choiceId === "left" ? card.leftOutcome : card.rightOutcome;
    for (const [key, value] of Object.entries(delta))
      state.kingdom_stats![key] = Math.max(
        0,
        Math.min(100, Math.round(state.kingdom_stats![key] + value)),
      );
    events.push({
      event_type: "consequence_applied",
      cause_id: eventId,
      turn_id: turn,
      state_delta_json: { kingdom_stats: delta },
    });
    // cashflow-ab-v3: every player sees all three authored cards. The original arc's
    // "end" branches are not applied, so exposure is comparable with version B; card
    // wording, choices and score changes are unchanged.
    if (card.arcStep === 3) {
      state.screen = "summary";
      state.stage = "complete";
      events.push({ event_type: "session_end", end_reason: "completed" });
    } else {
      state.stage = `arc-first-job-c${card.arcStep! + 1}`;
      state.screen = "feedback";
    }
    return { state, events };
  }
  const effect = (cause: string, apply: () => void) => {
    const before = structuredClone(state);
    apply();
    state.debt = debtTotal(state);
    events.push({
      event_type: "consequence_applied",
      cause_id: cause,
      turn_id: turn,
      cash_before: before.cash,
      cash_after: state.cash,
      reserves_before: before.reserves,
      reserves_after: state.reserves,
      debt_before: before.debt,
      debt_after: state.debt,
      state_delta_json: {
        receipts_before: before.receipts,
        receipts_after: structuredClone(state.receipts),
        payments_before: before.payments,
        payments_after: structuredClone(state.payments),
      },
    });
  };
  const payment = (
    id: string,
    amount: number,
    status: Movement["status"],
    due: Movement["due_stage"],
    cause = eventId,
  ) =>
    state.payments.push({
      id,
      amount,
      status,
      due_stage: due,
      cause_id: cause,
    });
  if (turn === "payday") {
    effect(eventId, () => {
      state.reserves = choiceId === "reserve400" ? 400 : 100;
      const spend = choiceId === "reserve400" ? 200 : 500;
      state.cash! -= state.reserves! + spend;
      payment("discretionary", spend, "paid", "payday");
      state.receipts.push({
        id: "online_sale",
        amount: 200,
        due_stage: "recovery",
        status: "pending",
        cause_id: eventId,
      });
      state.pending_effects.push({
        id: "sale_receipt",
        cause_id: eventId,
        due_stage: "recovery",
        applied: false,
      });
    });
  } else if (turn === "routine") {
    // Record the obligation first; settlement is a distinct, causally linked event.
    effect(eventId, () =>
      payment(
        "routine_bill",
        300,
        "pending",
        choiceId === "defer" ? "after_story" : "routine",
      ),
    );
    if (choiceId === "pay_now")
      effect(eventId, () => {
        state.cash! -= 300;
        state.payments.find((p) => p.id === "routine_bill")!.status = "paid";
      });
  } else if (turn === "emergency") {
    const borrowed =
      choiceId === "borrow"
        ? 350
        : Math.max(0, 350 - state.cash! - state.reserves!);
    effect(eventId, () => {
      if (borrowed) {
        state.cash! += borrowed;
        state.receipts.push({
          id: "loan_advance",
          amount: borrowed,
          due_stage: "emergency",
          status: "received",
          cause_id: eventId,
        });
        payment("emergency_principal", borrowed, "pending", "after_story");
        state.pending_effects.push({
          id: "borrowing_fee",
          cause_id: eventId,
          due_stage: "recovery",
          applied: false,
        });
      }
      payment("repair", 350, "pending", "emergency");
    });
    effect(eventId, () => {
      const fromReserve = Math.max(0, 350 - state.cash!);
      state.reserves! -= fromReserve;
      state.cash! += fromReserve;
      state.cash! -= 350;
      state.payments.find((p) => p.id === "repair")!.status = "paid";
    });
    // Day 14 begins after the repair. Each scheduled effect is settled once.
    for (const pending of state.pending_effects.filter((p) => !p.applied)) {
      effect(pending.cause_id, () => {
        pending.applied = true;
        if (pending.id === "sale_receipt") {
          const receipt = state.receipts.find((r) => r.id === "online_sale")!;
          receipt.status = "received";
          state.cash! += receipt.amount;
        } else if (pending.id === "borrowing_fee") {
          payment(
            "borrowing_fee",
            borrowed / 10,
            "pending",
            "after_story",
            pending.cause_id,
          );
        }
      });
    }
  } else if (turn === "recovery") {
    if (choiceId === "rebuild")
      effect(eventId, () => {
        state.cash! -= 100;
        state.reserves! += 100;
      });
    else {
      for (const id of [
        "emergency_principal",
        "borrowing_fee",
        "routine_bill",
      ]) {
        const p = state.payments.find(
          (p) => p.id === id && p.status === "pending",
        );
        if (!p || state.cash! <= 0) continue;
        const paid = Math.min(p.amount, state.cash!);
        effect(p.cause_id, () => {
          state.cash! -= paid;
          if (paid === p.amount) p.status = "paid";
          else {
            p.amount -= paid;
            payment(`${id}_partial`, paid, "paid", "recovery", p.cause_id);
          }
        });
      }
      // A cash-retention choice still needs an accepted consequence record.
      if (events.length === 1) effect(eventId, () => {});
    }
  }
  if (state.cash! < 0 || state.reserves! < 0 || state.debt! < 0)
    throw new Error("negative_balance");
  if (turn === "recovery") {
    state.stage = "complete";
    state.screen = "summary";
    events.push({ event_type: "session_end", end_reason: "completed" });
  } else {
    state.stage = STAGES[STAGES.indexOf(turn as (typeof STAGES)[number]) + 1];
    state.screen = "feedback";
  }
  return { state, events };
}

export function feedback(condition: Condition, state: TrialState): string[] {
  const last = state.choices.at(-1);
  if (!last) return [];
  if (condition === "A") {
    if (state.screen === "summary")
      // End-of-story review: every decision with Magnus's reaction and the lesson.
      return state.choices.map((ch, i) => {
        const c = controlCard(ch.turn_id);
        const left = ch.choice_id === "left";
        return `Decision ${i + 1} · ${left ? c.leftLabel : c.rightLabel}: ${
          (left ? c.leftAdvisorReaction : c.rightAdvisorReaction) ?? ""
        } ${c.shortLesson}`;
      });
    const c = controlCard(last.turn_id);
    return [
      (last.choice_id === "left"
        ? c.leftAdvisorReaction
        : c.rightAdvisorReaction) ?? "",
      c.shortLesson,
    ];
  }
  const notes: string[] = [];
  const payday = state.choices.find((c) => c.turn_id === "payday");
  if (payday)
    notes.push(
      payday.choice_id === "reserve400"
        ? "Payday: your wallet went from 1,000 to 400 because you moved 400 into savings and spent 200 on headphones. You skipped the trip, but built a bigger safety net."
        : "Payday: your wallet went from 1,000 to 400 because you moved 100 into savings and spent 500 on headphones and the trip. You enjoyed the trip, but your safety net was 300 smaller.",
    );
  const routine = state.choices.find((c) => c.turn_id === "routine");
  if (routine)
    notes.push(
      routine.choice_id === "defer"
        ? "Bills: putting the 300 on the card kept cash in your wallet, but added 300 to what you owe."
        : "Bills: paying the 300 straight away left 100 in your wallet, with nothing left to pay later.",
    );
  const shock = state.choices.find((c) => c.turn_id === "emergency");
  if (shock) {
    const loan =
      state.receipts.find((r) => r.id === "loan_advance")?.amount ?? 0;
    notes.push(
      shock.choice_id === "borrow"
        ? `Repair: you borrowed all 350 and kept your wallet and savings. Borrowing cost you a 35-coin fee.`
        : loan
          ? `Repair: your wallet and savings were not enough, so you borrowed ${loan} and paid a ${loan / 10}-coin fee. How much you saved and spent earlier decided this.`
          : "Repair: your wallet and savings covered the full 350, so you did not need to borrow or pay a fee.",
    );
    notes.push(
      "The 200 from your phone sale could not help with the repair: it only arrived on day 14.",
    );
  }
  if (last.turn_id === "recovery")
    notes.push(
      last.choice_id === "rebuild"
        ? state.debt
          ? `Day 14: you put 100 back into savings, rebuilding your safety net. You still owe ${state.debt} coins, due by day 90.`
          : "Day 14: you put 100 back into savings, rebuilding your safety net."
        : (() => {
            const repaid = state.payments
              .filter(
                (p) =>
                  p.status === "paid" &&
                  (p.due_stage === "after_story" || p.id.endsWith("_partial")),
              )
              .reduce((n, p) => n + p.amount, 0);
            if (!repaid) return "Day 14: you kept your cash in your wallet. You owe nothing.";
            return state.debt
              ? `Day 14: you paid back ${repaid} coins and kept your savings. You still owe ${state.debt} coins.`
              : `Day 14: you paid back the ${repaid} coins you owed. You now owe nothing.`;
          })(),
    );
  return notes;
}

// Validate client batches against this same deterministic engine on the server.
export function expectedStoryBatch(
  condition: Condition,
  previous: TrialState | null,
  events: StoryEvent[],
) {
  if (!previous) {
    if (events[0]?.event_type !== "decision_view")
      throw new Error("story_not_started");
    return beginStory(condition);
  }
  const choice = events.find((e) => e.event_type === "choice_selected");
  if (choice)
    return chooseStory(
      condition,
      previous,
      choice.choice_id!,
      choice.event_id!,
    );
  if (events.some((e) => e.event_type === "decision_view"))
    return continueStory(condition, previous);
  if (
    events.some(
      (e) =>
        ["consequence_applied", "emergency_reached"].includes(e.event_type) ||
        ["completed", "authored_early_exit"].includes(e.end_reason ?? ""),
    )
  )
    throw new Error("invalid_story_transition");
  return { state: previous, events };
}
