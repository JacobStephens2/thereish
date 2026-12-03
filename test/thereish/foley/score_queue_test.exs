defmodule Thereish.Foley.ScoreQueueTest do
  use Thereish.DataCase, async: false

  @moduletag :capture_log

  import Thereish.RoomFixtures, only: [await_gone: 1, new_steward_pids: 2, steward_pids: 0]
  import Thereish.StewardFixtures, only: [fake: 1]

  alias Thereish.Foley.ScoreQueue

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
    test_pid = self()
    {room, room_monitor} = spawn_monitor(fn -> forward_room_scores(test_pid) end)
    on_exit(fn -> Process.exit(room, :kill) end)

    active_ref = make_ref()
    waiting_ref = make_ref()
    live_ref = make_ref()

    assert :ok =
             ScoreQueue.enqueue(room, active_ref, ["held", "score"],
               on_start: fn ->
                 send(test_pid, {:active, self()})
                 Process.sleep(:infinity)
               end
             )

    assert_receive {:active, worker}, 1_000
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

  defp forward_room_scores(test_pid) do
    receive do
      {:scored, page_ref, result} ->
        send(test_pid, {:room_score, page_ref, result})
        forward_room_scores(test_pid)
    end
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

  test "a stale completion cannot finish a new score for the same Page ref" do
    test_pid = self()
    queue = Process.whereis(ScoreQueue)
    page_ref = make_ref()

    on_start = fn ->
      send(test_pid, {:scoring, self()})
      receive do: (:finish -> :ok)
    end

    assert :ok = ScoreQueue.enqueue(self(), page_ref, ["old", "score"], on_start: on_start)
    assert_receive {:scoring, old_worker}, 1_000
    :erlang.trace(old_worker, true, [:send])
    send(old_worker, :finish)

    assert_receive {:trace, ^old_worker, :send, {ref, {:ok, _}} = completion, _recipient}
                   when is_reference(ref),
                   1_000

    assert_receive {:scored, ^page_ref, {:ok, _track}}, 1_000

    assert :ok = ScoreQueue.enqueue(self(), page_ref, ["new", "score"], on_start: on_start)
    assert_receive {:scoring, new_worker}, 1_000

    send(queue, completion)
    assert :ok = ScoreQueue.cancel(make_ref())
    refute_received {:scored, ^page_ref, _}

    send(new_worker, :finish)
    assert_receive {:scored, ^page_ref, {:ok, %{path: "/media/tracks/fake-new-score.mp3"}}}, 1_000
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
    fake(music_delay_ms: 600)

    page_ref1 = make_ref()
    page_ref2 = make_ref()

    before = steward_pids()
    ScoreQueue.enqueue(self(), page_ref1, ["held", "score"])
    running = new_steward_pids(before, 1)

    assert Enum.all?(running, &Process.alive?/1)

    ScoreQueue.enqueue(self(), page_ref2, ["next", "score"])
    assert :ok = ScoreQueue.cancel(page_ref1)

    # The held job's work is not running any more.
    await_gone(running)

    # Nothing is delivered for the dropped Page, and cancelling it again is fine.
    assert :ok = ScoreQueue.cancel(page_ref1)
    refute_receive {:scored, ^page_ref1, _}, 100

    # The next job started at the cancel, so it lands one held score later -
    # well before it would have landed behind the dropped job as well.
    assert_receive {:scored, ^page_ref2, {:ok, _track}}, 900
    refute_receive {:scored, ^page_ref1, _}, 100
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
end
