defmodule Thereish.Foley.ScoreQueueTest do
  use Thereish.DataCase, async: false

  @moduletag :capture_log

  alias Thereish.Foley.ScoreQueue

  setup do
    ScoreQueue.reset()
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

  defp hold_scores(ms) do
    fake_config = Application.get_env(:thereish, :steward, [])[:fake] || []

    Application.put_env(
      :thereish,
      :steward,
      Keyword.put(
        Application.get_env(:thereish, :steward, []),
        :fake,
        Keyword.merge(fake_config, music_delay_ms: ms)
      )
    )

    on_exit(fn ->
      Application.put_env(
        :thereish,
        :steward,
        Keyword.put(Application.get_env(:thereish, :steward, []), :fake, fake_config)
      )
    end)
  end

  test "cancelling a queued Page drops its job and the job behind it still runs" do
    hold_scores(150)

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
    hold_scores(600)

    page_ref1 = make_ref()
    page_ref2 = make_ref()

    before = MapSet.new(Task.Supervisor.children(Thereish.Steward.Tasks))
    ScoreQueue.enqueue(self(), page_ref1, ["held", "score"])

    running =
      Enum.reduce_while(1..200, MapSet.new(), fn _, _ ->
        pids =
          MapSet.difference(
            MapSet.new(Task.Supervisor.children(Thereish.Steward.Tasks)),
            before
          )

        if MapSet.size(pids) >= 1, do: {:halt, pids}, else: Process.sleep(5) && {:cont, pids}
      end)

    assert running != MapSet.new()
    assert Enum.all?(running, &Process.alive?/1)

    ScoreQueue.enqueue(self(), page_ref2, ["next", "score"])
    assert :ok = ScoreQueue.cancel(page_ref1)

    # The held job's work is not running any more.
    Enum.each(running, fn pid ->
      deadline = System.monotonic_time(:millisecond) + 1_000

      wait_dead = fn wait_dead ->
        cond do
          not Process.alive?(pid) -> :ok
          System.monotonic_time(:millisecond) > deadline -> flunk("cancelled job still running")
          true -> Process.sleep(5) && wait_dead.(wait_dead)
        end
      end

      wait_dead.(wait_dead)
    end)

    # Nothing is delivered for the dropped Page, and cancelling it again is fine.
    assert :ok = ScoreQueue.cancel(page_ref1)
    refute_receive {:scored, ^page_ref1, _}, 100

    # The next job started at the cancel, so it lands one held score later -
    # well before it would have landed behind the dropped job as well.
    assert_receive {:scored, ^page_ref2, {:ok, _track}}, 900
    refute_receive {:scored, ^page_ref1, _}, 100
  end

  test "cancelling one Room's Page does not drop another Room's queued job" do
    hold_scores(150)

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
