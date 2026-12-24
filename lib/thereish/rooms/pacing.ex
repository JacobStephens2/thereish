defmodule Thereish.Rooms.Pacing do
  @moduledoc """
  The Room's rules about time: the Beat before a reveal, the hold after it,
  how long the Author and the Assayer are waited on, and when each part of a
  Page happened.

  It is a reducer in the shape of the Game. The Room tells it what
  happened and when, and gets back a new Pacing and a list of effects to
  perform. It reads no clock and no configuration: every call that depends on
  time is handed `now`, and the durations come in once, through `new/1`.

  It never stores the Page's Phase. The Room hands it the Game, and it reads
  the Phase through `Game.phase/1`, so the two cannot drift.

  ## Effects

    * `{:timer, name, token, ms}` — arm a timer that answers with
      `elapsed(pacing, name, token, now)` after `ms` milliseconds
    * `{:ask_author, ref, request, arm}` — ask the Author under this Arm and
      echo the ref and answer in `author_completed(pacing, ref, result)`
    * `{:ask_assayer, request_id, request}` — ask the Steward and echo the
      request identity and raw answer in `assayed(pacing, request_id, result)`
    * `{:prepare_verdict_voice, verdict}` — prepare Voice for an accepted
      Verdict before applying its Game event
    * `{:apply, events}` — apply these Game events, in order
    * `{:shutdown_author, ref}` — shut down this ask on deadline, Try again
      or New Gives. Play retires the Page's other work when the Page is left
    * `:broadcast` — what every screen says about the wait has changed

  ## When each part of a Page happened

  The Chronicle records when the Page opened, when each Give arrived, and when
  each Attempt started, went to the Assayer, was revealed and was advanced.
  Pacing writes each one down at the phase edge it names, in `moved/4`, and
  never writes the same one twice. `stamp/2` hands them to the closing Page's
  entry; new Gives and a turned Page forget them.

  A Page opens when it is on screen, not when the Room process booted. The
  difference is everyone typing their names, which is not the ten to fifteen
  minutes a Page is supposed to take, and it is this time the couch-night
  measurement reads.

  ## It owns time, and the rules do not

  The rules answer the last commit with one assay carrying every Bridge.
  Pacing starts the Beat and the Assayer's wait together. It accepts one
  answer carrying that wait's request identity, prepares Voice for a
  successful answer, and holds the Game event until the Beat is over.
  After the reveal is up, it holds advancement the same way: a
  shared deadline every screen reads, which a reconnect cannot restart and a
  second device cannot skip. That is the whole of the reveal's theatre, and it
  is why the Game itself can be driven in a test as a list of events with no
  clock in sight.

  The reveal's performance — the Bridges flipping one by one, the marker
  climbing the Rail, the number counting with it — runs inside that hold rather
  than on top of it. Pacing builds and retains the complete schedule on entry
  to the reveal. Its last endpoint determines the minimum positive hold;
  every screen consumes the same steps and elapsed time through the view.

  A Verdict is never waited on inline. The Room stays answerable while the
  Assayer thinks, because a phone asking what it missed must not be stuck
  behind a model. An Assayer that raises or exits is a Verdict the Game does not
  have, which is a rule it already knows: the Attempt goes ungraded and the call
  goes to the players.

  ## An Assayer that is slow, rather than absent

  Design law 10 gives the reveal a ceiling: visible activity through four
  seconds, a provisional reading at eight, and at ten the game states it has no
  Verdict. Pacing runs that ladder, because it is made of time. Each step moves
  what every screen says; the last one is not a step but the end of the wait —
  the Verdict still outstanding is recorded as absent even if the Beat is
  still open, and the call goes to the players. A Verdict that turns up after
  that is dropped: an Attempt is graded once (ADR-0010).

  The ladder is armed when the Assayer is asked and stood down when it answers,
  not when the reveal appears. Those differ by the Beat, and an Assayer that
  answered in 200 ms is not slow just because the theatre is still running.

  ## The Author's wait

  The first matching answer or deadline goes straight to the Game. Either
  clears the active rung and keeps the ref so Try again or New Gives can stop
  the work even if the deadline already asked for shutdown. A Page turn
  simply forgets the ask.

  ## Stale timers

  Every timer Pacing arms carries a token, and Pacing keeps the token of each
  wait it is still running. A timer that fires after its wait ended — a rung
  whose Assayer answered in the same instant, a Beat from a Page that moved on
  — carries a token Pacing no longer holds, and changes nothing. So the Room
  never cancels a timer. Pacing handles matching messages in receipt order.
  Giving reset and Page turn retire the wait and preserve the counter that
  allocates request identities and timer tokens.
  """

  alias Thereish.Chronicle.Entry
  alias Thereish.Chronicle.Timing
  alias Thereish.Game
  alias Thereish.Steward

  defstruct durations: nil,
            tokens: 0,
            assay: nil,
            author: nil,
            hold: nil,
            reveal_sequence: nil,
            opened_at: nil,
            times: %{gives: %{}, attempts: %{}}

  @typedoc "A moment, on the monotonic clock (`ms`) and the wall clock (`at`)."
  @type now :: %{ms: integer(), at: DateTime.t()}

  @typedoc """
  How long each wait lasts, in milliseconds. Each ladder's rungs count from the
  moment its wait began. The Author's list also carries `retries`, a count
  rather than a wait: how many times the Seats may together ask the Author
  again for one set of Gives, kept with the escalation times so Play can hand
  it to the Game. Pacing never reads it.
  """
  @type durations :: %{
          optional(:sequence) =>
            [
              stagger: non_neg_integer(),
              cap: non_neg_integer(),
              settle: non_neg_integer()
            ]
            | nil,
          beat: non_neg_integer(),
          hold: non_neg_integer(),
          assayer: [slow: pos_integer(), unavailable: pos_integer()],
          author:
            [still_writing: pos_integer(), deadline: pos_integer()]
            | [
                still_writing: pos_integer(),
                deadline: pos_integer(),
                retries: non_neg_integer()
              ]
        }

  @attempt_times [:started_at, :assaying_started_at, :revealed_at, :advanced_at]
  @unavailable {:verdict_unavailable, %{}}

  @type name :: :beat | :assayer | :author | :hold
  @type token :: non_neg_integer()

  @typedoc "The opaque identity echoed with the Steward's answer to one assay."
  @opaque assay_id :: token()
  @type assay_result :: {:ok, Steward.verdict()} | {:error, term()}
  @type author_result ::
          {:ok,
           %{
             required(:bookends) => [String.t()],
             optional(:from) => [String.t()] | nil,
             required(:meta) => map()
           }}
          | {:error, String.t()}
  @typep author_wait :: %{
           ref: reference(),
           rung: %{step: :writing | :still_writing, token: token()} | nil
         }

  @typep verdict_event :: {:verdict_received, Steward.verdict()} | {:verdict_unavailable, %{}}
  @typep assayer_rung :: %{request_id: assay_id(), step: :grading | :slow, token: token()}
  @typep assay_wait :: %{
           beat: token() | nil,
           progress: {:awaiting, assayer_rung()} | {:held, verdict_event()}
         }

  @type step :: %{
          optional(:index) => non_neg_integer(),
          role:
            :bridge_card
            | :bridge_name
            | :closeness_display
            | :rail
            | :call_pin
            | :climb
            | :band
            | :gap
            | :split_mark
            | :split_text
            | :meld_flash,
          delay: non_neg_integer(),
          duration: non_neg_integer()
        }
  @type sequence :: %{id: token(), duration: non_neg_integer(), steps: [step()]}

  @type t :: %__MODULE__{
          durations: durations(),
          tokens: token(),
          assay: assay_wait() | nil,
          author: author_wait() | nil,
          hold: %{revealed_ms: integer(), ms: non_neg_integer(), token: token() | nil} | nil,
          reveal_sequence: map() | nil,
          opened_at: DateTime.t() | nil,
          times: %{
            gives: %{String.t() => DateTime.t()},
            attempts: %{pos_integer() => %{atom() => DateTime.t()}}
          }
        }

  @typedoc """
  Something for the Room to do. Effects are descriptions: Pacing performs none
  of them.
  """
  @type effect ::
          {:timer, name(), token(), non_neg_integer()}
          | {:ask_author, reference(), map(), atom()}
          | {:ask_assayer, assay_id(), Steward.request()}
          | {:prepare_verdict_voice, Steward.verdict()}
          | {:apply, [Game.event()]}
          | {:shutdown_author, reference()}
          | :broadcast

  @typedoc "What every screen is told about the Room's waits."
  @type view :: %{
          assayer_step: :grading | :slow | nil,
          author_step: :writing | :still_writing | nil,
          can_advance?: boolean(),
          reveal_sequence: map() | nil
        }

  @doc "A Pacing waiting on nothing, with these durations."
  @spec new(durations()) :: t()
  def new(durations), do: %__MODULE__{durations: durations}

  @doc """
  The Game moved from `old_game` to `new_game` at `now`. Leaving waiting opens
  the Page, and each phase edge records the time it names. A reveal, closing
  or not, arms the hold; leaving the reveal clears it.
  """
  @spec moved(t(), Game.t(), Game.t(), now()) :: {t(), [effect()]}
  def moved(%__MODULE__{} = pacing, old_game, new_game, now) do
    old_phase = Game.phase(old_game)
    new_phase = Game.phase(new_game)

    pacing =
      pacing
      |> open_page(new_phase, now)
      |> record_times(old_game, new_game, {old_phase, new_phase}, now)

    cond do
      old_phase == :assaying and Game.reveal_phase?(new_phase) ->
        hold(pacing, new_game, now)

      Game.reveal_phase?(old_phase) and not Game.reveal_phase?(new_phase) ->
        {%{pacing | hold: nil, reveal_sequence: nil}, []}

      true ->
        {pacing, []}
    end
  end

  @doc "Starts the Beat, the assay and the first Assayer rung, in that order."
  @spec start_assay(t(), Steward.request()) :: {t(), [effect()]}
  def start_assay(%__MODULE__{} = pacing, request) do
    {pacing, beat} = mint(pacing)
    {pacing, request_id} = mint(pacing)
    {pacing, progress, rung} = assayer_rung(pacing, request_id, :grading)

    {%{pacing | assay: %{beat: beat, progress: progress}},
     [{:timer, :beat, beat, pacing.durations.beat}, {:ask_assayer, request_id, request}, rung]}
  end

  @doc """
  Consumes an answer only while its request is awaited and stands its ladder
  down. A success prepares Voice immediately. The Game event is held during
  the Beat and applied at once after it, including on Steward error.
  """
  @spec assayed(t(), assay_id(), assay_result()) :: {t(), [effect()]}
  def assayed(
        %__MODULE__{assay: %{beat: beat, progress: {:awaiting, %{request_id: request_id}}}} =
          pacing,
        request_id,
        result
      ) do
    {event, effects} = assay_outcome(result)

    if is_nil(beat) do
      {%{pacing | assay: nil}, effects ++ [{:apply, [event]}]}
    else
      {%{pacing | assay: %{beat: beat, progress: {:held, event}}}, effects}
    end
  end

  def assayed(%__MODULE__{} = pacing, _request_id, _result), do: {pacing, []}

  defp assay_outcome({:ok, verdict}),
    do: {{:verdict_received, verdict}, [{:prepare_verdict_voice, verdict}]}

  defp assay_outcome({:error, _reason}), do: {@unavailable, []}

  @doc "Arms the writing timer and asks the Author under a fresh ref, in that order."
  @spec start_author(t(), map(), atom()) :: {t(), [effect()]}
  def start_author(%__MODULE__{} = pacing, request, arm) do
    ref = make_ref()
    {pacing, timer} = author_rung(pacing, ref, :writing)
    {pacing, [timer, {:ask_author, ref, request, arm}]}
  end

  @doc "Applies the first answer for the active ask immediately, on either rung."
  @spec author_completed(t(), reference(), author_result()) :: {t(), [effect()]}
  def author_completed(%__MODULE__{author: %{ref: ref, rung: %{}} = author} = pacing, ref, result) do
    {%{pacing | author: %{author | rung: nil}}, [{:apply, [author_event(result)]}]}
  end

  def author_completed(%__MODULE__{} = pacing, _ref, _result), do: {pacing, []}

  defp author_event({:ok, result}) do
    {:page_written, %{bookends: result.bookends, from: result[:from], meta: result.meta}}
  end

  defp author_event({:error, reason}), do: {:author_failed, %{reason: reason}}

  @doc "Try again retires the Author ask and keeps the Page's times."
  @spec author_retried(t()) :: {t(), [effect()]}
  def author_retried(%__MODULE__{} = pacing), do: retire_author(pacing)

  @doc "New Gives retire the Author ask and Assayer wait and clear the Page's times."
  @spec gives_reset(t()) :: {t(), [effect()]}
  def gives_reset(%__MODULE__{} = pacing) do
    {pacing, effects} = retire_author(pacing)
    {forget_page(pacing), effects}
  end

  defp retire_author(%{author: nil} = pacing), do: {pacing, []}

  defp retire_author(%{author: %{ref: ref}} = pacing),
    do: {%{pacing | author: nil}, [{:shutdown_author, ref}]}

  @doc """
  A Page turn forgets the Author silently, retires the Assayer wait and
  clears the closed Page's times.
  """
  @spec page_turned(t()) :: t()
  def page_turned(%__MODULE__{} = pacing), do: forget_page(pacing)

  @doc """
  The closing Page's Chronicle Entry, with when each part of it happened:
  each Give's `arrived_at`, each Attempt's `started_at`, `assaying_started_at`,
  `revealed_at` and `advanced_at`, and the Entry's own `revealed_at` and
  `opened_at`. A time never recorded is `nil`.
  """
  @spec stamp(t(), Entry.t()) :: Entry.t()
  def stamp(%__MODULE__{times: times} = pacing, %Entry{} = entry) do
    gives =
      Enum.map(entry.gives, fn %Entry.Give{} = give ->
        %{give | arrived_at: Map.get(times.gives, give.seat_id)}
      end)

    attempts =
      Enum.map(entry.attempts, fn %Entry.Attempt{} = attempt ->
        recorded = Map.get(times.attempts, attempt.number, %{})

        struct!(attempt, Map.new(@attempt_times, &{&1, recorded[&1]}))
      end)

    %{
      entry
      | gives: gives,
        attempts: attempts,
        revealed_at: Timing.last_revealed(attempts),
        opened_at: pacing.opened_at
    }
  end

  @doc """
  A timer armed as `name` with `token` fired at `now`. A token Pacing no longer
  holds changes nothing.
  """
  @spec elapsed(t(), name(), token(), now()) :: {t(), [effect()]}
  def elapsed(%__MODULE__{assay: %{beat: token} = assay} = pacing, :beat, token, _now)
      when token != nil do
    case assay.progress do
      {:held, event} -> {%{pacing | assay: nil}, [{:apply, [event]}]}
      {:awaiting, _rung} -> {%{pacing | assay: %{assay | beat: nil}}, []}
    end
  end

  # Ten seconds is where the game stops waiting and says so. The Verdict is
  # recorded as absent, which the rules already answer by revealing without a
  # number and handing the ruling to the players.
  def elapsed(
        %__MODULE__{assay: %{progress: {:awaiting, %{step: :slow, token: token}}}} = pacing,
        :assayer,
        token,
        _now
      ) do
    {%{pacing | assay: nil}, [{:apply, [@unavailable]}]}
  end

  def elapsed(
        %__MODULE__{
          assay:
            %{progress: {:awaiting, %{request_id: request_id, step: :grading, token: token}}} =
              assay
        } = pacing,
        :assayer,
        token,
        _now
      ) do
    {pacing, progress, rung} = assayer_rung(pacing, request_id, :slow)
    {%{pacing | assay: %{assay | progress: progress}}, [rung, :broadcast]}
  end

  def elapsed(
        %__MODULE__{author: %{ref: ref, rung: %{token: token, step: :still_writing}}} = pacing,
        :author,
        token,
        _
      ) do
    {pacing, effects} = author_completed(pacing, ref, {:error, "timed out"})
    {pacing, effects ++ [{:shutdown_author, ref}]}
  end

  def elapsed(
        %__MODULE__{author: %{ref: ref, rung: %{token: token, step: :writing}}} = pacing,
        :author,
        token,
        _
      ) do
    {pacing, timer} = author_rung(pacing, ref, :still_writing)
    {pacing, [timer, :broadcast]}
  end

  # The deadline itself is the clock's to judge, in `may_advance/2`: this only
  # tells every screen to look again.
  def elapsed(%__MODULE__{hold: %{token: token} = hold} = pacing, :hold, token, _now)
      when token != nil do
    {%{pacing | hold: %{hold | token: nil}}, [:broadcast]}
  end

  def elapsed(%__MODULE__{} = pacing, _name, _token, _now), do: {pacing, []}

  @doc """
  Whether anyone may advance past the reveal at `now`: `:ok`, or
  `{:error, :reveal_held}` until the hold's deadline.
  """
  @spec may_advance(t(), now()) :: :ok | {:error, :reveal_held}
  def may_advance(%__MODULE__{hold: nil}, _now), do: :ok

  def may_advance(%__MODULE__{hold: hold}, now) do
    if now.ms - hold.revealed_ms >= hold.ms, do: :ok, else: {:error, :reveal_held}
  end

  @doc """
  What every screen is told about the waits in `game` at `now`. Nothing about
  the Assayer once it has answered: a Page still in its Beat is a Page whose
  grade is in.
  """
  @spec view(t(), Game.t(), now()) :: view()
  def view(%__MODULE__{} = pacing, game, now) do
    %{
      assayer_step: assayer_step(pacing.assay),
      author_step: author_step(pacing.author),
      can_advance?: Game.reveal_phase?(Game.phase(game)) and may_advance(pacing, now) == :ok,
      reveal_sequence: sequence_view(pacing.reveal_sequence, now)
    }
  end

  defp author_step(%{rung: %{step: step}}), do: step
  defp author_step(_author), do: nil

  defp assayer_step(%{progress: {:awaiting, %{step: step}}}), do: step
  defp assayer_step(_assay), do: nil

  defp sequence_view(nil, _now), do: nil

  defp sequence_view(sequence, now) do
    sequence
    |> Map.delete(:started_ms)
    |> Map.put(:elapsed, min(sequence.duration, max(0, now.ms - sequence.started_ms)))
  end

  defp forget_page(pacing) do
    %{
      pacing
      | assay: nil,
        author: nil,
        opened_at: nil,
        times: %{gives: %{}, attempts: %{}}
    }
  end

  defp open_page(%{opened_at: nil} = pacing, phase, now) when phase != :waiting do
    %{pacing | opened_at: now.at}
  end

  defp open_page(pacing, _phase, _now), do: pacing

  # Each edge names the times it records. A Give is recorded when its Seat
  # first appears among the Gives; coming back to giving from elsewhere starts
  # the Gives' times over.
  defp record_times(pacing, old_game, new_game, edge, now) do
    times = pacing.times

    gives =
      case edge do
        {old_phase, :giving} when old_phase != :giving -> %{}
        _edge -> times.gives
      end

    gives =
      (Map.keys(new_game.gives) -- Map.keys(old_game.gives))
      |> Enum.reduce(gives, &Map.put_new(&2, &1, now.at))

    attempts =
      case edge do
        {:bridging, :assaying} ->
          put_attempt(times.attempts, Game.attempt_number(new_game), :assaying_started_at, now)

        {:assaying, phase} when phase in [:reveal, :closed] ->
          put_attempt(times.attempts, Game.attempt_number(new_game), :revealed_at, now)

        {:reveal, :bridging} ->
          times.attempts
          |> put_attempt(Game.attempt_number(old_game), :advanced_at, now)
          |> put_attempt(Game.attempt_number(new_game), :started_at, now)

        {:writing, :bridging} ->
          put_attempt(times.attempts, Game.attempt_number(new_game), :started_at, now)

        _edge ->
          times.attempts
      end

    %{pacing | times: %{gives: gives, attempts: attempts}}
  end

  defp put_attempt(attempts, number, field, now) do
    Map.update(attempts, number, %{field => now.at}, &Map.put_new(&1, field, now.at))
  end

  # A hold of zero is no hold worth a timer, but the reveal's moment is still
  # kept, so `may_advance/2` judges it the same way either way. A hold the Room
  # has turned off stays off: the sequence is absorbed by a hold, never the
  # reason for one.
  defp hold(pacing, game, now) do
    {pacing, id} = mint(pacing)
    steps = reveal_steps(pacing.durations[:sequence] || [], Game.view(game, nil).reveal)
    duration = Enum.reduce(steps, 0, &max(&1.delay + &1.duration, &2))
    sequence = %{id: id, started_ms: now.ms, duration: duration, steps: steps}
    pacing = %{pacing | reveal_sequence: sequence}

    case pacing.durations.hold do
      ms when is_integer(ms) and ms > 0 ->
        ms = max(ms, duration)
        {pacing, token} = mint(pacing)

        {%{pacing | hold: %{revealed_ms: now.ms, ms: ms, token: token}},
         [{:timer, :hold, token, ms}]}

      _ms ->
        {%{pacing | hold: %{revealed_ms: now.ms, ms: 0, token: nil}}, []}
    end
  end

  # All timing policy lives here. Indices follow the public reveal's Bridge,
  # Call and Split-mark order; missing nodes on a quiet screen change nothing.
  defp reveal_steps(settings, reveal) do
    stagger = Keyword.get(settings, :stagger, 0)
    cap = Keyword.get(settings, :cap, 0)
    settle = Keyword.get(settings, :settle, 0)

    if stagger == 0 and cap == 0 and settle == 0 do
      []
    else
      count = length(reveal.bridges)
      stagger = min(stagger, cap / max(1, count))
      flip = stagger * count
      launch = flip + settle * 0.1
      climb = max(260, settle * 0.7)

      cards =
        reveal.bridges
        |> Enum.with_index()
        |> Enum.flat_map(fn {_bridge, i} ->
          [step(:bridge_card, i * stagger, 360, i), step(:bridge_name, i * stagger + 180, 220, i)]
        end)

      calls =
        reveal.calls
        |> Enum.with_index()
        |> Enum.map(fn {_call, i} -> step(:call_pin, flip + 120 * (i + 1), 240, i) end)

      grade =
        if reveal.closeness != nil do
          [
            step(:closeness_display, flip, max(160, settle * 0.25)),
            step(:climb, launch, climb),
            step(:band, launch + climb * 0.6, 240)
          ]
        else
          []
        end

      gap =
        if reveal.gap && reveal.gap > 0 && reveal.gap <= 15,
          do: [step(:gap, flip + settle * 0.8, max(140, settle * 0.2))],
          else: []

      split =
        if reveal.split do
          [
            step(:split_mark, launch + climb + 120, 240, 0),
            step(:split_mark, launch + climb + 240, 240, 1),
            step(:split_text, launch + climb + 360, 240)
          ]
        else
          []
        end

      meld = if reveal.melded?, do: [step(:meld_flash, launch + climb * 0.75, 420)], else: []

      cards ++
        [step(:rail, flip, max(160, settle * 0.25))] ++ calls ++ grade ++ gap ++ split ++ meld
    end
  end

  defp step(role, delay, duration),
    do: %{role: role, delay: round(delay), duration: round(duration)}

  defp step(role, delay, duration, index), do: Map.put(step(role, delay, duration), :index, index)

  defp assayer_rung(pacing, request_id, step) do
    {pacing, token} = mint(pacing)

    {pacing, {:awaiting, %{request_id: request_id, step: step, token: token}},
     {:timer, :assayer, token, rung_ms(pacing.durations, step)}}
  end

  defp author_rung(pacing, ref, step) do
    {pacing, token} = mint(pacing)
    author = %{ref: ref, rung: %{step: step, token: token}}

    {%{pacing | author: author}, {:timer, :author, token, rung_ms(pacing.durations, step)}}
  end

  # How long a ladder stands on `step` before its next rung. Rungs count from
  # the start of the wait, so after the first this is the gap between two.
  defp rung_ms(%{assayer: rungs}, :grading), do: rungs[:slow]
  defp rung_ms(%{assayer: rungs}, :slow), do: rungs[:unavailable] - rungs[:slow]
  defp rung_ms(%{author: rungs}, :writing), do: rungs[:still_writing]
  defp rung_ms(%{author: rungs}, :still_writing), do: rungs[:deadline] - rungs[:still_writing]

  defp mint(pacing), do: {%{pacing | tokens: pacing.tokens + 1}, pacing.tokens}
end
