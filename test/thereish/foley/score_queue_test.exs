defmodule Thereish.Foley.ScoreQueueTest do
  use Thereish.DataCase, async: false

  @moduletag :capture_log

  import Thereish.RoomFixtures, only: [eventually: 1]
  import Thereish.StewardFixtures, only: [fake: 1]

  alias Thereish.Foley.ScoreQueue

  defmodule HeldScoreAdapter do
    def score(["held", "score"], opts) do
      Process.flag(:trap_exit, true)
      send(Keyword.fetch!(opts, :test_pid), {:scoring, self()})
      Process.sleep(:infinity)
    end

    def score(gives, opts), do: Thereish.Steward.Fake.score(gives, opts)
  end

  setup do
    ScoreQueue.reset()
    on_exit(fn -> ScoreQueue.reset() end)
    :ok
  end

  test "enqueues a score request and delivers {:scored, page_ref, result} to the room" do
    page_ref = make_ref()
    gives = ["river", "stone"]

    assert :ok = ScoreQueue.enqueue(self(), page_ref, gives)

    assert_receive {:scored, ^page_ref, {:ok, track}}, 1_000
    assert is_binary(track.path)
  end

  test "runs score requests one at a time sequentially" do
    fake_config = Application.get_env(:thereish, :steward, [])[:fake] || []

    Application.put_env(
      :thereish,
      :steward,
      Keyword.put(
        Application.get_env(:thereish, :steward, []),
        :fake,
        Keyword.merge(fake_config, music_delay_ms: 100)
      )
    )

    on_exit(fn ->
      Application.put_env(
        :thereish,
        :steward,
        Keyword.put(Application.get_env(:thereish, :steward, []), :fake, fake_config)
      )
    end)

    page_ref1 = make_ref()
    page_ref2 = make_ref()

    ScoreQueue.enqueue(self(), page_ref1, ["first", "score"])
    ScoreQueue.enqueue(self(), page_ref2, ["second", "score"])

    # First score completes
    assert_receive {:scored, ^page_ref1, {:ok, _track1}}, 500
    # Second score has NOT completed yet at this exact moment
    refute_received {:scored, ^page_ref2, _}

    # Second score completes after its own delay
    assert_receive {:scored, ^page_ref2, {:ok, _track2}}, 500
  end

  test "a Page has at most one score in flight (duplicate enqueue is ignored)" do
    fake_config = Application.get_env(:thereish, :steward, [])[:fake] || []

    Application.put_env(
      :thereish,
      :steward,
      Keyword.put(
        Application.get_env(:thereish, :steward, []),
        :fake,
        Keyword.merge(fake_config, music_delay_ms: 100)
      )
    )

    on_exit(fn ->
      Application.put_env(
        :thereish,
        :steward,
        Keyword.put(Application.get_env(:thereish, :steward, []), :fake, fake_config)
      )
    end)

    page_ref = make_ref()

    assert :ok = ScoreQueue.enqueue(self(), page_ref, ["summer", "camp"])
    assert :ok = ScoreQueue.enqueue(self(), page_ref, ["summer", "camp"])

    assert_receive {:scored, ^page_ref, {:ok, _track}}, 500
    # Must not receive a second message for the same page_ref
    refute_receive {:scored, ^page_ref, _}, 300
  end

  test "when a score fails, delivers error to room and proceeds with next queued job" do
    fake_config = Application.get_env(:thereish, :steward, [])[:fake] || []

    Application.put_env(
      :thereish,
      :steward,
      Keyword.put(
        Application.get_env(:thereish, :steward, []),
        :fake,
        Keyword.merge(fake_config, music_mode: :unavailable)
      )
    )

    page_ref1 = make_ref()
    page_ref2 = make_ref()

    ScoreQueue.enqueue(self(), page_ref1, ["failing", "gives"])

    assert_receive {:scored, ^page_ref1, {:error, :music_unavailable}}, 1_000

    # Reset fake to ok so next job can succeed
    Application.put_env(
      :thereish,
      :steward,
      Keyword.put(Application.get_env(:thereish, :steward, []), :fake, fake_config)
    )

    ScoreQueue.enqueue(self(), page_ref2, ["working", "gives"])
    assert_receive {:scored, ^page_ref2, {:ok, _track}}, 1_000
  end

  test "prunes queued score jobs when a room process exits" do
    fake_config = Application.get_env(:thereish, :steward, [])[:fake] || []

    Application.put_env(
      :thereish,
      :steward,
      Keyword.put(
        Application.get_env(:thereish, :steward, []),
        :fake,
        Keyword.merge(fake_config, music_delay_ms: 100)
      )
    )

    on_exit(fn ->
      Application.put_env(
        :thereish,
        :steward,
        Keyword.put(Application.get_env(:thereish, :steward, []), :fake, fake_config)
      )
    end)

    # Job 1 in flight with self()
    job1_ref = make_ref()
    ScoreQueue.enqueue(self(), job1_ref, ["first", "job"])

    # Dead room enqueued behind Job 1
    dead_room = spawn(fn -> receive do: (_ -> :ok) end)
    ScoreQueue.enqueue(dead_room, make_ref(), ["dead", "room"])
    # Kill dead_room while it waits in queue
    Process.exit(dead_room, :kill)

    # Job 3 enqueued behind dead room
    job3_ref = make_ref()
    ScoreQueue.enqueue(self(), job3_ref, ["third", "job"])

    # First job completes
    assert_receive {:scored, ^job1_ref, {:ok, _track}}, 500

    # Third job runs immediately after job 1 completes, because dead_room was pruned
    assert_receive {:scored, ^job3_ref, {:ok, _track}}, 500
  end

  test "a Room exit stops its active score before the next Room starts and drops its waiting scores" do
    hold_adapter()
    test_pid = self()
    {room, room_monitor} = spawn_monitor(fn -> forward_room_scores(test_pid) end)
    on_exit(fn -> Process.exit(room, :kill) end)

    active_ref = make_ref()
    waiting_ref = make_ref()
    live_ref = make_ref()

    worker = enqueue_held_score(room, active_ref)
    worker_monitor = Process.monitor(worker)

    assert :ok =
             ScoreQueue.enqueue(room, waiting_ref, ["dropped", "score"],
               on_start: fn -> send(test_pid, :waiting_started) end
             )

    assert :ok =
             ScoreQueue.enqueue(self(), live_ref, ["next", "score"],
               on_start: fn -> send(test_pid, {:next_started, Process.alive?(worker)}) end
             )

    Process.exit(room, :kill)
    assert_receive {:DOWN, ^room_monitor, :process, ^room, :killed}
    assert_receive {:DOWN, ^worker_monitor, :process, ^worker, :killed}, 1_000
    assert_receive {:next_started, false}, 1_000
    assert_receive {:scored, ^live_ref, {:ok, _track}}, 1_000

    # The dead Room's waiting Page ref is no longer in flight.
    assert :ok = ScoreQueue.enqueue(self(), waiting_ref, ["new", "score"])
    assert_receive {:scored, ^waiting_ref, {:ok, _track}}, 1_000
    refute_received :waiting_started
    refute_received {:room_score, _page_ref, _result}
  end

  test "an unexpected score worker exit reports failure and starts the next score" do
    test_pid = self()
    failed_ref = make_ref()
    next_ref = make_ref()

    assert :ok =
             ScoreQueue.enqueue(self(), failed_ref, ["failed", "score"],
               on_start: fn ->
                 send(test_pid, {:scoring, self()})
                 Process.sleep(:infinity)
               end
             )

    assert_receive {:scoring, worker}, 1_000
    assert :ok = ScoreQueue.enqueue(self(), next_ref, ["next", "score"])
    Process.exit(worker, :kill)

    assert_receive {:scored, ^failed_ref, {:error, :killed}}, 1_000
    assert_receive {:scored, ^next_ref, {:ok, _track}}, 1_000
  end

  test "a score that cannot start reports failure and releases its Page ref" do
    queue = Process.whereis(ScoreQueue)
    page_ref = make_ref()

    assert :ok = Supervisor.terminate_child(Thereish.Supervisor, Thereish.Steward.Tasks)

    try do
      assert :ok = ScoreQueue.enqueue(self(), page_ref, ["failed", "start"])
      assert_receive {:scored, ^page_ref, {:error, {:noproc, _call}}}, 1_000
    after
      assert {:ok, _} = Supervisor.restart_child(Thereish.Supervisor, Thereish.Steward.Tasks)
    end

    assert Process.whereis(ScoreQueue) == queue
    assert :ok = ScoreQueue.enqueue(self(), page_ref, ["new", "score"])
    assert_receive {:scored, ^page_ref, {:ok, _track}}, 1_000
  end

  test "a Page ref can be admitted again after its active score is cancelled" do
    hold_adapter()
    page_ref = make_ref()

    enqueue_held_score(self(), page_ref)

    assert :ok = ScoreQueue.cancel(page_ref)
    refute_received {:scored, ^page_ref, _}
    assert :ok = ScoreQueue.enqueue(self(), page_ref, ["new", "score"])
    assert_receive {:scored, ^page_ref, {:ok, %{path: "/media/tracks/fake-new-score.mp3"}}}, 1_000
  end

  test "a waiting Room's exit prunes all its scores in one queue scan" do
    hold_adapter()
    active_ref = make_ref()
    enqueue_held_score(self(), active_ref)

    room = spawn(fn -> Process.sleep(:infinity) end)
    on_exit(fn -> Process.exit(room, :kill) end)

    waiting = for _ <- 1..8, do: make_ref()
    for ref <- waiting, do: assert(:ok = ScoreQueue.enqueue(room, ref, ["waiting"]))

    pruning = {ScoreQueue, :prune_queue, 2}
    assert :erlang.trace_pattern(pruning, true, [:call_count]) == 1

    try do
      Process.exit(room, :kill)
      eventually(fn -> MapSet.size(:sys.get_state(ScoreQueue).in_flight) == 1 end)
      assert :erlang.trace_info(pruning, :call_count) == {:call_count, 1}
    after
      :erlang.trace_pattern(pruning, false, [:call_count])
    end
  end

  test "a completion queued behind cancellation cannot release the next score" do
    test_pid = self()
    page_ref = make_ref()
    next_ref = make_ref()

    assert :ok =
             ScoreQueue.enqueue(self(), page_ref, ["cancelled", "score"],
               on_start: fn ->
                 send(test_pid, {:starting, self()})
                 receive do: (:finish_score -> :ok)
               end
             )

    assert_receive {:starting, worker}, 1_000
    on_exit(fn -> Process.exit(worker, :kill) end)
    monitor = Process.monitor(worker)

    assert :ok = ScoreQueue.enqueue(self(), next_ref, ["next", "score"])
    assert :ok = :sys.suspend(ScoreQueue)
    cancel = Task.async(fn -> ScoreQueue.cancel(page_ref) end)

    try do
      eventually(fn ->
        {:messages, messages} = Process.info(Process.whereis(ScoreQueue), :messages)
        Enum.any?(messages, &match?({:"$gen_call", _, {:cancel, ^page_ref}}, &1))
      end)

      send(worker, :finish_score)
      assert_receive {:DOWN, ^monitor, :process, ^worker, :normal}, 1_000

      eventually(fn ->
        {:messages, messages} = Process.info(Process.whereis(ScoreQueue), :messages)
        Enum.any?(messages, &match?({:steward_work, _, {:completed, {:ok, _track}}}, &1))
      end)
    after
      :ok = :sys.resume(ScoreQueue)
    end

    assert :ok = Task.await(cancel)

    assert_receive {:scored, ^next_ref, {:ok, %{path: "/media/tracks/fake-next-score.mp3"}}},
                   1_000

    refute_received {:scored, ^page_ref, _}
  end

  test "a score deadline stops the adapter while the queue is suspended" do
    hold_adapter(250)
    test_pid = self()
    held_ref = make_ref()
    next_ref = make_ref()

    assert :ok =
             ScoreQueue.enqueue(self(), held_ref, ["held", "score"],
               test_pid: self(),
               on_start: fn ->
                 send(test_pid, {:before_score, self()})
                 receive do: (:start_score -> :ok)
               end
             )

    assert_receive {:before_score, starter}, 1_000
    assert :ok = ScoreQueue.enqueue(self(), next_ref, ["next", "score"])
    assert :ok = :sys.suspend(ScoreQueue)

    try do
      send(starter, :start_score)
      assert_receive {:scoring, adapter}, 1_000
      on_exit(fn -> Process.exit(adapter, :kill) end)
      monitor = Process.monitor(adapter)
      assert_receive {:DOWN, ^monitor, :process, ^adapter, :killed}, 1_000
    after
      :ok = :sys.resume(ScoreQueue)
    end

    assert_receive {:scored, ^held_ref, {:error, :timeout}}, 1_000
    assert_receive {:scored, ^next_ref, {:ok, _track}}, 1_000
  end

  test "cancelling a queued Page drops its job and the job behind it still runs" do
    fake(music_delay_ms: 150)

    page_ref1 = make_ref()
    page_ref2 = make_ref()
    page_ref3 = make_ref()

    ScoreQueue.enqueue(self(), page_ref1, ["first", "score"])
    ScoreQueue.enqueue(self(), page_ref2, ["dropped", "score"])
    ScoreQueue.enqueue(self(), page_ref3, ["third", "score"])

    assert :ok = ScoreQueue.cancel(page_ref2)

    assert_receive {:scored, ^page_ref1, {:ok, _track}}, 1_000
    assert_receive {:scored, ^page_ref3, {:ok, _track}}, 1_000
    refute_receive {:scored, ^page_ref2, _}, 300
  end

  test "cancelling the Page in progress kills its job, delivers nothing for it, and starts the next job" do
    hold_adapter()
    test_pid = self()
    page_ref1 = make_ref()
    page_ref2 = make_ref()

    worker = enqueue_held_score(self(), page_ref1)
    monitor = Process.monitor(worker)

    assert :ok =
             ScoreQueue.enqueue(self(), page_ref2, ["next", "score"],
               on_start: fn -> send(test_pid, {:next_started, Process.alive?(worker)}) end
             )

    assert :ok = ScoreQueue.cancel(page_ref1)
    assert :ok = ScoreQueue.cancel(page_ref1)

    assert_receive {:DOWN, ^monitor, :process, ^worker, :killed}, 1_000
    assert_receive {:next_started, false}, 1_000
    assert_receive {:scored, ^page_ref2, {:ok, _track}}, 1_000
    refute_received {:scored, ^page_ref1, _}
  end

  test "cancelling one Room's Page does not drop another Room's queued job" do
    fake(music_delay_ms: 150)

    test_pid = self()

    other_room =
      spawn(fn ->
        receive do
          {:scored, ref, result} -> send(test_pid, {:other_scored, ref, result})
        end
      end)

    page_ref1 = make_ref()
    page_ref2 = make_ref()
    other_ref = make_ref()

    ScoreQueue.enqueue(self(), page_ref1, ["first", "score"])
    ScoreQueue.enqueue(self(), page_ref2, ["dropped", "score"])
    ScoreQueue.enqueue(other_room, other_ref, ["other", "score"])

    assert :ok = ScoreQueue.cancel(page_ref2)

    assert_receive {:scored, ^page_ref1, {:ok, _track}}, 1_000
    assert_receive {:other_scored, ^other_ref, {:ok, _track}}, 1_000
    refute_receive {:scored, ^page_ref2, _}, 300
  end

  defp hold_adapter(deadline_ms \\ 30_000) do
    original = Application.fetch_env!(:thereish, :steward)
    on_exit(fn -> Application.put_env(:thereish, :steward, original) end)

    config =
      original
      |> Keyword.put(:adapter, HeldScoreAdapter)
      |> put_in([:roles, :foley, :jobs, :music, :deadline_ms], deadline_ms)

    Application.put_env(:thereish, :steward, config)
  end

  defp enqueue_held_score(room, page_ref) do
    assert :ok = ScoreQueue.enqueue(room, page_ref, ["held", "score"], test_pid: self())
    assert_receive {:scoring, worker}, 1_000
    on_exit(fn -> Process.exit(worker, :kill) end)
    worker
  end

  defp forward_room_scores(test_pid) do
    receive do
      {:scored, page_ref, result} ->
        send(test_pid, {:room_score, page_ref, result})
        forward_room_scores(test_pid)
    end
  end
end
