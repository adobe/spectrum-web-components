// -*- mode: Bluespec; -*-
/**
 * Hover warm-up and cooldown protocol of gen2 `HoverController` together with
 * the Tooltip single-open singleton.
 *
 * Code: gen2/packages/core/controllers/hover-controller/src/hover-controller.ts
 *       gen2/packages/core/components/tooltip/Tooltip.base.ts
 *
 * The spec is the contract: when the code changes, change this model in the
 * same diff and keep `yarn test:formal` green. The ITF replay test
 * (`gen2/packages/swc/components/tooltip/test/tooltip-hover-model.test.ts`)
 * checks that the real components follow the same transitions.
 *
 * Abstractions:
 * - Timers fire in any order (no clock). This over-approximates timing, so a
 *   reachable state of the code is reachable here; the F2 trace below is
 *   realizable with the shipped delays (300 ms cooldown, 1500 ms warm-up).
 * - Focus comes from the keyboard only (`hadPointerdown` is false).
 * - `disabled`, `manual`, Escape, and trigger changes are out of scope.
 *
 * Known bug F2 (see the agent-reliability audit): the cooldown timer lives in
 * one slot shared by every tooltip in the document, so entering another
 * trigger cancels a pending close. `QuiescentImpliesClosed` fails for the
 * shipped protocol (`hoverShipped`) and holds when each tooltip owns its
 * cooldown (`hoverPerInstance`, the fix the audit recommends).
 */
module hover {
  /** true: the shipped shared cooldown slot (F2). false: one slot per tooltip. */
  const SHARED_COOLDOWN_SLOT: bool

  type Zone = Nowhere | OnTrigger(str) | OnBubble(str)

  /** Two tooltips: A opens at once (`delay="0"`), B warms up (default delay). */
  pure val TIPS = Set("A", "B")
  pure val ZERO_DELAY = Set("A")

  // Tooltip state.
  var open: str -> bool
  /** `openTooltip`, the module singleton ("" when null). */
  var singleton: str

  // HoverController state, per instance.
  var warmup: str -> bool
  var hasFocusOpen: str -> bool
  var bridgeWired: str -> bool

  // HoverController state shared per document (`Symbol.for` warm state).
  var isWarm: bool
  /** Armed cooldown timers per owner. A timer closes its owner when it fires. */
  var cooldowns: str -> int
  /**
   * The cooldown handles that `clearCooldownTimer()` can still cancel: the
   * owner of the timer in each slot ("" for none). Shipped: one slot "doc".
   */
  var slot: str -> str

  // Environment.
  var pointer: Zone
  /** The trigger that has keyboard focus ("" for none). */
  var focus: str

  /** The last action, for ITF replay. */
  var lastAction: str
  var lastTip: str

  pure def slotKey(t: str): str = if (SHARED_COOLDOWN_SLOT) "doc" else t

  // ── helpers ────────────────────────────────────────────────────────────

  /** clearCooldownTimer() run by tooltip `t`. */
  def clearedCooldowns(t: str): str -> int = {
    val owner = slot.get(slotKey(t))
    if (owner == "") cooldowns
    else cooldowns.set(owner, cooldowns.get(owner) - 1)
  }

  def clearedSlot(t: str): str -> str = slot.set(slotKey(t), "")

  /**
   * Tooltip `updated()` after `t.open` turns true: closes the other open
   * tooltip and claims the singleton. Returns the new `open` map.
   */
  def opened(o: str -> bool, t: str): str -> bool =
    if (singleton != "" and singleton != t) o.set(singleton, false).set(t, true)
    else o.set(t, true)

  def closedSingleton(t: str): str =
    if (singleton == t) "" else singleton

  action unchangedEnv = all { pointer' = pointer, focus' = focus }

  // ── init ───────────────────────────────────────────────────────────────

  action init = all {
    open' = TIPS.mapBy(_ => false),
    singleton' = "",
    warmup' = TIPS.mapBy(_ => false),
    hasFocusOpen' = TIPS.mapBy(_ => false),
    bridgeWired' = TIPS.mapBy(_ => false),
    isWarm' = false,
    cooldowns' = TIPS.mapBy(_ => 0),
    slot' = Set("doc").union(TIPS).mapBy(_ => ""),
    pointer' = Nowhere,
    focus' = "",
    lastAction' = "init",
    lastTip' = "",
  }

  // ── pointer on the trigger ─────────────────────────────────────────────

  /** handlePointerEnterTrigger (`hover-controller.ts`). */
  action enterTrigger(t: str): bool = all {
    pointer == Nowhere,
    pointer' = OnTrigger(t),
    focus' = focus,
    lastAction' = "enterTrigger",
    lastTip' = t,
    if (hasFocusOpen.get(t)) all {
      open' = open, singleton' = singleton, warmup' = warmup,
      hasFocusOpen' = hasFocusOpen, bridgeWired' = bridgeWired,
      isWarm' = isWarm, cooldowns' = cooldowns, slot' = slot,
    } else if (ZERO_DELAY.contains(t) or isWarm) all {
      // showWithBridge()
      open' = opened(open, t),
      singleton' = t,
      warmup' = warmup,
      hasFocusOpen' = hasFocusOpen,
      bridgeWired' = bridgeWired.set(t, true),
      isWarm' = isWarm,
      cooldowns' = clearedCooldowns(t),
      slot' = clearedSlot(t),
    } else all {
      open' = open,
      singleton' = singleton,
      warmup' = warmup.set(t, true),
      hasFocusOpen' = hasFocusOpen,
      bridgeWired' = bridgeWired,
      isWarm' = isWarm,
      cooldowns' = clearedCooldowns(t),
      slot' = clearedSlot(t),
    },
  }

  /** startCooldown(): arms a timer and overwrites the slot without clearing it. */
  def armedCooldowns(t: str): str -> int = cooldowns.set(t, cooldowns.get(t) + 1)
  def armedSlot(t: str): str -> str = slot.set(slotKey(t), t)

  /** handlePointerLeaveTrigger. */
  action leaveTrigger(t: str): bool = all {
    pointer == OnTrigger(t),
    pointer' = Nowhere,
    focus' = focus,
    lastAction' = "leaveTrigger",
    lastTip' = t,
    warmup' = warmup.set(t, false),
    open' = open, singleton' = singleton, hasFocusOpen' = hasFocusOpen,
    bridgeWired' = bridgeWired, isWarm' = isWarm,
    if (hasFocusOpen.get(t)) all { cooldowns' = cooldowns, slot' = slot }
    else all { cooldowns' = armedCooldowns(t), slot' = armedSlot(t) },
  }

  // ── pointer on the bubble (WCAG 1.4.13 bridge) ─────────────────────────

  /** handlePointerEnterHost: only a visible bubble with the bridge wired. */
  action enterBubble(t: str): bool = all {
    pointer == Nowhere,
    open.get(t),
    bridgeWired.get(t),
    pointer' = OnBubble(t),
    focus' = focus,
    lastAction' = "enterBubble",
    lastTip' = t,
    open' = open, singleton' = singleton, warmup' = warmup,
    hasFocusOpen' = hasFocusOpen, bridgeWired' = bridgeWired, isWarm' = isWarm,
    if (hasFocusOpen.get(t)) all { cooldowns' = cooldowns, slot' = slot }
    else all { cooldowns' = clearedCooldowns(t), slot' = clearedSlot(t) },
  }

  /** handlePointerLeaveHost. */
  action leaveBubble(t: str): bool = all {
    pointer == OnBubble(t),
    pointer' = Nowhere,
    focus' = focus,
    lastAction' = "leaveBubble",
    lastTip' = t,
    open' = open, singleton' = singleton, warmup' = warmup,
    hasFocusOpen' = hasFocusOpen, bridgeWired' = bridgeWired, isWarm' = isWarm,
    if (hasFocusOpen.get(t)) all { cooldowns' = cooldowns, slot' = slot }
    else all { cooldowns' = armedCooldowns(t), slot' = armedSlot(t) },
  }

  // ── keyboard focus ─────────────────────────────────────────────────────

  /** handleFocusin: opens at once and holds the tooltip open. */
  action focusIn(t: str): bool = all {
    focus == "",
    focus' = t,
    pointer' = pointer,
    lastAction' = "focusIn",
    lastTip' = t,
    hasFocusOpen' = hasFocusOpen.set(t, true),
    warmup' = warmup.set(t, false),
    cooldowns' = clearedCooldowns(t),
    slot' = clearedSlot(t),
    open' = opened(open, t),
    singleton' = t,
    bridgeWired' = bridgeWired.set(t, true),
    isWarm' = isWarm,
  }

  /** handleFocusout: closes at once. */
  action focusOut(t: str): bool = all {
    focus == t,
    focus' = "",
    pointer' = pointer,
    lastAction' = "focusOut",
    lastTip' = t,
    hasFocusOpen' = hasFocusOpen.set(t, false),
    warmup' = warmup.set(t, false),
    open' = open.set(t, false),
    singleton' = closedSingleton(t),
    bridgeWired' = bridgeWired.set(t, false),
    isWarm' = isWarm, cooldowns' = cooldowns, slot' = slot,
  }

  // ── timers ─────────────────────────────────────────────────────────────

  /** The warm-up timer callback. */
  action fireWarmup(t: str): bool = all {
    warmup.get(t),
    warmup' = warmup.set(t, false),
    isWarm' = true,
    open' = opened(open, t),
    singleton' = t,
    bridgeWired' = bridgeWired.set(t, true),
    hasFocusOpen' = hasFocusOpen, cooldowns' = cooldowns, slot' = slot,
    unchangedEnv,
    lastAction' = "fireWarmup",
    lastTip' = t,
  }

  /**
   * The cooldown timer callback: nulls the slot unconditionally, resets the
   * warm state, and closes its owner (`callHidePopover`).
   */
  action fireCooldown(t: str): bool = all {
    cooldowns.get(t) > 0,
    cooldowns' = cooldowns.set(t, cooldowns.get(t) - 1),
    slot' = slot.set(slotKey(t), ""),
    isWarm' = false,
    open' = open.set(t, false),
    singleton' = closedSingleton(t),
    bridgeWired' = bridgeWired.set(t, false),
    warmup' = warmup, hasFocusOpen' = hasFocusOpen,
    unchangedEnv,
    lastAction' = "fireCooldown",
    lastTip' = t,
  }

  action step = {
    nondet t = TIPS.oneOf()
    any {
      enterTrigger(t), leaveTrigger(t),
      enterBubble(t), leaveBubble(t),
      focusIn(t), focusOut(t),
      fireWarmup(t), fireCooldown(t),
    }
  }

  // ── invariants ─────────────────────────────────────────────────────────

  /** At rest: no pointer in a hover zone, no focus, and no pending timer. */
  val Quiescent =
    pointer == Nowhere and focus == "" and
    TIPS.forall(t => not(warmup.get(t)) and cooldowns.get(t) == 0)

  /**
   * WCAG 1.4.13 and the hover contract: once the user has left every trigger
   * and bubble and every timer has run, no tooltip is open.
   * Known violation in `hoverShipped` (F2).
   */
  val QuiescentImpliesClosed = Quiescent implies TIPS.forall(t => not(open.get(t)))

  /**
   * What the shipped protocol does guarantee: only a tooltip that opens
   * without a warm-up (`delay="0"`) can be left open at rest, because opening
   * any tooltip closes the other.
   */
  val QuiescentOpenOnlyZeroDelay =
    Quiescent implies TIPS.forall(t => open.get(t) implies ZERO_DELAY.contains(t))

  /** The single-open singleton: at most one tooltip is open. */
  val OneTooltipOpen = TIPS.filter(t => open.get(t)).size() <= 1

  /** The singleton names the open tooltip, if any. */
  val SingletonMatchesOpen =
    TIPS.forall(t => open.get(t) iff singleton == t)

  /** A tooltip held open by focus is open, unless another one took over. */
  val CooldownCountsNonNegative = TIPS.forall(t => cooldowns.get(t) >= 0)

  /** The invariants that hold for the shipped protocol. */
  val ShippedInvariants = and {
    QuiescentOpenOnlyZeroDelay,
    OneTooltipOpen,
    SingletonMatchesOpen,
    CooldownCountsNonNegative,
  }

  /** Every invariant, for the fixed protocol. */
  val AllInvariants = and { ShippedInvariants, QuiescentImpliesClosed }

  // ── tests (`quint test`) ───────────────────────────────────────────────

  /** The F2 trace from the audit: hover A, leave, hover B, leave early. */
  action f2Prefix =
    init
      .then(enterTrigger("A"))
      .then(leaveTrigger("A"))
      .then(enterTrigger("B"))
      .then(leaveTrigger("B"))
      .then(fireCooldown("B"))

  /** The bridge: moving from the trigger to the bubble keeps it open. */
  run bridgeKeepsOpenTest =
    init
      .then(enterTrigger("A"))
      .then(leaveTrigger("A"))
      .then(enterBubble("A"))
      .then(all { assert(open.get("A")), assert(cooldowns.get("A") == 0), init })

  /** Leaving the bubble closes the tooltip once the cooldown fires. */
  run leaveBubbleClosesTest =
    init
      .then(enterTrigger("A"))
      .then(leaveTrigger("A"))
      .then(enterBubble("A"))
      .then(leaveBubble("A"))
      .then(fireCooldown("A"))
      .then(all { assert(not(open.get("A"))), assert(Quiescent), init })

  /** Focus holds a tooltip open while the pointer comes and goes. */
  run focusHoldsOpenTest =
    init
      .then(focusIn("B"))
      .then(enterTrigger("B"))
      .then(leaveTrigger("B"))
      .then(all { assert(open.get("B")), assert(cooldowns.get("B") == 0), init })
}

/** The shipped protocol: one shared cooldown slot per document (F2). */
module hoverShipped {
  import hover(SHARED_COOLDOWN_SLOT = true).*

  /** Known bug F2: entering B cancelled A's close, so A stays open at rest. */
  run f2KnownBugTest =
    f2Prefix.then(all {
      assert(Quiescent),
      assert(open.get("A")),
      assert(not(QuiescentImpliesClosed)),
      init,
    })
}

/** The fix from the audit: each tooltip owns its cooldown handle. */
module hoverPerInstance {
  import hover(SHARED_COOLDOWN_SLOT = false).*

  /** With one cooldown per tooltip, A's close survives B's hover. */
  run f2FixedTest =
    f2Prefix
      .then(fireCooldown("A"))
      .then(all { assert(Quiescent), assert(QuiescentImpliesClosed), init })
}
