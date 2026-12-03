defmodule Thereish.Rooms.ShutdownTest do
  @moduledoc """
  The Room shutting down Steward work for a Page it has left (ticket 271).

  Asserted at the Room seam: the public give/retry/reset calls, the snapshot a
  Seat sees, and which of the tasks the Steward started for the Page are still
  alive afterwards. A task is identified only as a pid under
  `Thereish.Steward.Tasks` that appeared for this Page, never by reaching into
  the Room's state.
  """
  use Thereish.DataCase, async: false

  import Thereish.RoomFixtures

  alias Thereish.Foley.ScoreQueue
  alias Thereish.Rooms
  alias Thereish.Rooms.Server

  defmodule HeldSteward do
    alias Thereish.Steward.Fake

    def author(request, opts), do: hold(:author, fn -> Fake.author(request, opts) end)

    def vamp(gives, opts) do
      Process.flag(:trap_exit, true)
      hold(:vamp, fn -> Fake.vamp(gives, opts) end)
    end

    def title_track(gives, opts), do: hold(:title, fn -> Fake.title_track(gives, opts) end)

    def draw(give, colour, opts) do
      Process.flag(:trap_exit, true)
      hold(:mask, fn -> Fake.draw(give, colour, opts) end)
    end

    defdelegate score(gives, opts), to: Fake

    defp hold(job, work) do
      recipient = Application.fetch_env!(:thereish, :steward)[:held_recipient]
      send(recipient, {:held, job, self()})

      receive do
        :finish -> work.()
      end
    end
  end

  @held 3_000

  setup tags do
    Thereish.Rooms.RateLimit.reset()
    ScoreQueue.reset()

    if durations = tags[:author_escalation], do: author_escalation(durations)
    room = open_two_seat_room()

    steward = Application.fetch_env!(:thereish, :steward)
    on_exit(fn -> Application.put_env(:thereish, :steward, steward) end)
    on_exit(fn -> ScoreQueue.reset() end)

    # Held work outlives its role deadlines in these tests, so the only thing
    # that can stop it before it lands is the Room shutting it down.
    far = [deadline_ms: 30_000, timeout_ms: 30_000]

    steward
    |> update_in([:roles, :foley, :jobs, :vamp], &Keyword.merge(&1, far))
    |> update_in([:roles, :foley, :jobs, :music], &Keyword.merge(&1, far))
    |> update_in([:roles, :scribe, :jobs, :title], &Keyword.merge(&1, far))
    |> then(&Application.put_env(:thereish, :steward, &1))

    room
  end

  # Holds every kind of Steward work for a Page open, so what is still running
  # can be told apart by whether its pid is alive.
  defp hold_all_work do
    steward(
      author_delay_ms: @held,
      vamp_delay_ms: @held,
      music_delay_ms: @held,
      title_delay_ms: @held,
      draw_delay_ms: @held
    )
  end

  defp alive(pids), do: Enum.filter(pids, &Process.alive?/1)

  defp await_author_failure(slug, seat_id) do
    eventually(fn ->
      view = Rooms.snapshot(slug, seat_id)
      view.author_failure && view
    end)
  end

  for reason <- [:normal, :kill] do
    @tag author_escalation: [still_writing: 10_000, deadline: 20_000]
    test "Room exit (#{reason}) retires its work while another Room and the restart can finish",
         first do
      hold_steward_calls()

      other = open_two_seat_room()
      first_work = hold_page(first, "deep canyon", "echoing wind")
      other_work = hold_page(other, "winter lake", "northern stars")

      # Let the unheld score finish its cache write before killing the Room,
      # so the crash does not also take down the test's shared connection.
      eventually(fn -> Rooms.snapshot(first.slug, first.mara.id).track end)
      room_pid = GenServer.whereis(Server.via(first.slug))

      case unquote(reason) do
        :normal -> GenServer.stop(room_pid, :normal)
        :kill -> Process.exit(room_pid, :kill)
      end

      for {_job, pid, monitor} <- first_work do
        assert_receive {:DOWN, ^monitor, :process, ^pid, _reason}, 1_000
      end

      assert Enum.all?(other_work, fn {_job, pid, _monitor} -> Process.alive?(pid) end)

      eventually(fn ->
        pid = GenServer.whereis(Server.via(first.slug))
        is_pid(pid) and pid != room_pid
      end)

      fresh_work = hold_page(first, "harbour", "lantern")

      for {room, work, title} <- [
            {other, other_work, "Winter Lake · Northern Stars"},
            {first, fresh_work, "Harbour · Lantern"}
          ] do
        for {_job, pid, monitor} <- work do
          send(pid, :finish)
          assert_receive {:DOWN, ^monitor, :process, ^pid, :normal}, 1_000
        end

        eventually(fn ->
          view = Rooms.snapshot(room.slug, room.mara.id)

          view.phase == :bridging and match?(%Thereish.Mask{}, view.your_mask) and
            view.track != nil and view.track.title == title
        end)
      end
    end
  end

  test "a Room crash retires a Mask worker that traps exits", ctx do
    hold_steward_calls()

    assert :ok = Rooms.give(ctx.slug, ctx.mara.id, "deep canyon")
    assert_receive {:held, :mask, worker}, 1_000
    on_exit(fn -> Process.exit(worker, :kill) end)

    worker_ref = Process.monitor(worker)
    room = GenServer.whereis(Server.via(ctx.slug))
    room_ref = Process.monitor(room)
    Process.exit(room, :kill)

    assert_receive {:DOWN, ^room_ref, :process, ^room, :killed}, 1_000
    assert_receive {:DOWN, ^worker_ref, :process, ^worker, :killed}, 1_000
  end

  @tag author_escalation: [still_writing: 10_000, deadline: 20_000]
  test "New Gives waits for a Vamp worker that traps exits to stop", ctx do
    steward(author_mode: :unavailable)
    hold_steward_calls()
    work = hold_page(ctx, "deep canyon", "echoing wind")
    {:author, author, _monitor} = List.keyfind(work, :author, 0)
    {:vamp, vamp, monitor} = List.keyfind(work, :vamp, 0)

    send(author, :finish)
    await_author_failure(ctx.slug, ctx.mara.id)
    assert Process.alive?(vamp)

    assert :ok = Rooms.reset_gives(ctx.slug, ctx.mara.id)
    refute Process.alive?(vamp)
    assert_receive {:DOWN, ^monitor, :process, ^vamp, :killed}, 1_000
  end

  test "a refused Mask task start leaves the Room live", ctx do
    room = GenServer.whereis(Server.via(ctx.slug))
    assert :ok = Supervisor.terminate_child(Thereish.Supervisor, Thereish.Steward.Tasks)
    {:ok, limited} = Task.Supervisor.start_link(name: Thereish.Steward.Tasks, max_children: 0)

    try do
      assert :ok = Rooms.give(ctx.slug, ctx.mara.id, "deep canyon")
      assert GenServer.whereis(Server.via(ctx.slug)) == room
      assert Rooms.snapshot(ctx.slug, ctx.mara.id).phase == :giving
    after
      Supervisor.stop(limited)
      assert {:ok, _} = Supervisor.restart_child(Thereish.Supervisor, Thereish.Steward.Tasks)
    end
  end

  test "a Registry partition crash leaves one Room process for the Code", %{slug: slug} do
    registry = Thereish.Rooms.Registry
    {:ok, ^slug, original} = Rooms.ensure_started(slug)
    [{_, partition, _, _}] = Supervisor.which_children(registry)
    original_ref = Process.monitor(original)
    partition_ref = Process.monitor(partition)

    Process.exit(partition, :kill)

    assert_receive {:DOWN, ^partition_ref, :process, ^partition, :killed}, 1_000

    eventually(fn ->
      case Supervisor.which_children(registry) do
        [{_, pid, _, _}] when is_pid(pid) and pid != partition -> true
        _ -> false
      end
    end)

    assert_receive {:DOWN, ^original_ref, :process, ^original, :killed}, 1_000

    replacement =
      eventually(fn ->
        pid = GenServer.whereis(Server.via(slug))
        if is_pid(pid) and pid != original, do: pid
      end)

    assert {:ok, ^slug, ^replacement} = Rooms.ensure_started(slug)
  end

  defp hold_steward_calls do
    config = Application.fetch_env!(:thereish, :steward)

    Application.put_env(
      :thereish,
      :steward,
      Keyword.merge(config, adapter: HeldSteward, held_recipient: self())
    )

    config
  end

  defp open_two_seat_room do
    slug = open_room(seat_limit: 2)
    {:ok, mara} = Rooms.join(slug, "Mara", device_token())
    {:ok, jacob} = Rooms.join(slug, "Jacob", device_token())
    %{slug: slug, mara: mara, jacob: jacob}
  end

  defp hold_page(room, first_give, second_give) do
    assert :ok = Rooms.give(room.slug, room.mara.id, first_give)
    assert :ok = Rooms.give(room.slug, room.jacob.id, second_give)

    for job <- [:author, :vamp, :title, :mask, :mask] do
      assert_receive {:held, ^job, pid}, 1_000
      on_exit(fn -> Process.exit(pid, :kill) end)
      {job, pid, Process.monitor(pid)}
    end
  end

  test "at the Author deadline the Author work stops and that Page's score keeps running, then New Gives stops the rest",
       ctx do
    author_escalation(still_writing: 25, deadline: 80)
    hold_all_work()
    # The score lands after the Author deadline but long before the rest of
    # the held work would, so its landing names the score itself as the
    # Foley that kept going.
    steward(music_delay_ms: 500)

    before = steward_pids()
    :ok = Rooms.give(ctx.slug, ctx.mara.id, "deep canyon")
    mask_work = new_steward_pids(before, 1)

    before_page = steward_pids()
    :ok = Rooms.give(ctx.slug, ctx.jacob.id, "echoing wind")
    # Jacob's Mask, the Author, the Vamp, the title and the score at least.
    page_work = new_steward_pids(before_page, 5)

    assert alive(mask_work) != []
    assert alive(page_work) != []

    failed = await_author_failure(ctx.slug, ctx.mara.id)
    assert failed.author_failure == "timed out"

    room_pid = GenServer.whereis(Thereish.Rooms.Server.via(ctx.slug))
    assert Process.alive?(room_pid)

    # The Author's work is gone by its deadline, while some work for this same
    # Page - its Foley and score - is still running.
    eventually(fn -> length(alive(page_work)) < MapSet.size(page_work) end)
    assert alive(page_work) != []

    # The score itself kept going: this Page's Track lands while its Vamp,
    # title and Mask work are still held.
    landed =
      eventually(
        fn ->
          view = Rooms.snapshot(ctx.slug, ctx.mara.id)
          view.track != nil && view
        end,
        "the Page's score never landed after the Author deadline",
        2_000
      )

    assert landed.track.path =~ "canyon"

    assert :ok = Rooms.reset_gives(ctx.slug, ctx.mara.id)

    await_gone(page_work)
    await_gone(mask_work)
    assert Process.alive?(room_pid)
    assert Rooms.snapshot(ctx.slug, ctx.mara.id).phase == :giving
  end

  test "Try again stops the previous Page's Author, Vamp, title and score work and the new Page's work is the work running",
       ctx do
    hold_all_work()
    # The first Author ask fails at once, leaving its Page's Foley held.
    steward(author_mode: :unavailable, author_delay_ms: 0)

    config = hold_steward_calls()
    :ok = Rooms.give(ctx.slug, ctx.mara.id, "deep canyon")
    assert_receive {:held, :mask, mask_worker}, 1_000
    on_exit(fn -> Process.exit(mask_worker, :kill) end)

    # Only Mara's draw stays held, so the work captured for the Page itself
    # carries no second Mask draw for this same giving.
    Application.put_env(:thereish, :steward, config)
    steward(draw_delay_ms: 0)

    before_page = steward_pids()
    :ok = Rooms.give(ctx.slug, ctx.jacob.id, "echoing wind")
    old_page_work = new_steward_pids(before_page, 3)

    await_author_failure(ctx.slug, ctx.mara.id)
    # The old Page's Vamp, title and score are still held open.
    assert alive(old_page_work) != []

    steward(
      author_mode: :ok,
      author_delay_ms: @held,
      vamp_delay_ms: @held,
      music_delay_ms: @held,
      title_delay_ms: @held
    )

    before_retry = steward_pids()
    assert :ok = Rooms.retry_author(ctx.slug, ctx.mara.id)
    new_page_work = new_steward_pids(before_retry, 4)

    # The replaced Page's Foley and score no longer run; its Mask draws, which
    # belong to the same Gives, still do.
    assert Process.alive?(mask_worker)
    await_gone(old_page_work)
    assert alive(new_page_work) != []
    assert Rooms.snapshot(ctx.slug, ctx.mara.id).phase == :writing
  end

  test "leaving a Page for different Gives stops the left Page's work and the new Page's score is the one that runs",
       ctx do
    hold_all_work()
    steward(author_mode: :unavailable, author_delay_ms: 0)

    before = steward_pids()
    :ok = Rooms.give(ctx.slug, ctx.mara.id, "deep canyon")
    :ok = Rooms.give(ctx.slug, ctx.jacob.id, "echoing wind")
    old_work = new_steward_pids(before, 5)

    await_author_failure(ctx.slug, ctx.mara.id)
    assert alive(old_work) != []

    assert :ok = Rooms.reset_gives(ctx.slug, ctx.mara.id)
    await_gone(old_work)

    # A score of its own: different Gives, Foley held open so it is running,
    # the Author answering at once so the Page is written while it runs.
    steward(
      author_mode: :ok,
      author_delay_ms: 0,
      vamp_delay_ms: @held,
      music_delay_ms: @held,
      title_delay_ms: @held,
      draw_delay_ms: @held
    )

    before_new = steward_pids()
    :ok = Rooms.give(ctx.slug, ctx.mara.id, "harbour")
    :ok = Rooms.give(ctx.slug, ctx.jacob.id, "lantern")
    new_work = new_steward_pids(before_new, 5)

    assert alive(new_work) != []
    await_gone(old_work)
    assert Rooms.snapshot(ctx.slug, ctx.mara.id).phase in [:writing, :bridging]

    # The score that lands is the new Page's own, for its different Gives -
    # and so is the Page the Author writes from them. (Try again itself
    # re-asks from the same Gives, so different Gives are reached, as here,
    # through New Gives.)
    eventually(
      fn ->
        view = Rooms.snapshot(ctx.slug, ctx.mara.id)
        view.phase == :bridging && view.track != nil && view
      end,
      "the new Page's score never landed",
      6_000
    )

    assert Rooms.snapshot(ctx.slug, ctx.mara.id).track.path =~ "harbour-lantern"
  end
end
