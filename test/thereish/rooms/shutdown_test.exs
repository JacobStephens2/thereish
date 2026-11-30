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

  @held 3_000

  setup do
    Thereish.Rooms.RateLimit.reset()
    ScoreQueue.reset()

    slug = open_room()
    {:ok, mara} = Rooms.join(slug, "Mara", device_token())
    {:ok, jacob} = Rooms.join(slug, "Jacob", device_token())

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

    %{slug: slug, mara: mara, jacob: jacob}
  end

  # Holds every kind of Steward work for a Page open, so what is still running
  # can be told apart by whether its pid is alive.
  defp hold_all_work do
    set_fake(
      author_delay_ms: @held,
      vamp_delay_ms: @held,
      music_delay_ms: @held,
      title_delay_ms: @held,
      draw_delay_ms: @held
    )
  end

  defp set_fake(opts) do
    steward = Application.fetch_env!(:thereish, :steward)
    fake = Keyword.merge(Keyword.fetch!(steward, :fake), opts)
    Application.put_env(:thereish, :steward, Keyword.put(steward, :fake, fake))
  end

  defp steward_pids, do: MapSet.new(Task.Supervisor.children(Thereish.Steward.Tasks))

  # The pids that appeared since `before`, once at least `count` have appeared.
  defp new_pids(before, count) do
    eventually(fn ->
      pids = MapSet.difference(steward_pids(), before)
      MapSet.size(pids) >= count && pids
    end)
  end

  defp alive(pids), do: Enum.filter(pids, &Process.alive?/1)

  defp assert_dead(pids) do
    eventually(
      fn -> alive(pids) == [] end,
      "work for the left Page was still running: #{inspect(alive(pids))}"
    )
  end

  defp await_author_failure(slug, seat_id) do
    eventually(fn ->
      view = Rooms.snapshot(slug, seat_id)
      view.author_failure && view
    end)
  end

  test "at the Author deadline the Author work stops and that Page's score keeps running, then New Gives stops the rest",
       ctx do
    author_escalation(still_writing: 25, deadline: 80)
    hold_all_work()

    before = steward_pids()
    :ok = Rooms.give(ctx.slug, ctx.mara.id, "deep canyon")
    mask_work = new_pids(before, 1)

    before_page = steward_pids()
    :ok = Rooms.give(ctx.slug, ctx.jacob.id, "echoing wind")
    # Jacob's Mask, the Author, the Vamp, the title and the score at least.
    page_work = new_pids(before_page, 5)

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

    assert :ok = Rooms.reset_gives(ctx.slug, ctx.mara.id)

    assert_dead(page_work)
    assert_dead(mask_work)
    assert Process.alive?(room_pid)
    assert Rooms.snapshot(ctx.slug, ctx.mara.id).phase == :giving
  end

  test "Try again stops the previous Page's Author, Vamp, title and score work and the new Page's work is the work running",
       ctx do
    hold_all_work()
    # The first Author ask fails at once, leaving its Page's Foley held.
    set_fake(author_mode: :unavailable, author_delay_ms: 0)

    before = steward_pids()
    :ok = Rooms.give(ctx.slug, ctx.mara.id, "deep canyon")
    mask_work = new_pids(before, 1)

    # Only Mara's draw stays held, so the work captured for the Page itself
    # carries no second Mask draw for this same giving.
    set_fake(draw_delay_ms: 0)

    before_page = steward_pids()
    :ok = Rooms.give(ctx.slug, ctx.jacob.id, "echoing wind")
    old_page_work = new_pids(before_page, 4)

    await_author_failure(ctx.slug, ctx.mara.id)
    # The old Page's Vamp, title and score are still held open.
    assert alive(old_page_work) != []

    set_fake(
      author_mode: :ok,
      author_delay_ms: @held,
      vamp_delay_ms: @held,
      music_delay_ms: @held,
      title_delay_ms: @held
    )

    before_retry = steward_pids()
    assert :ok = Rooms.retry_author(ctx.slug, ctx.mara.id)
    new_page_work = new_pids(before_retry, 4)

    # The replaced Page's Foley and score no longer run; its Mask draws, which
    # belong to the same Gives, still do.
    assert_dead(old_page_work)
    assert alive(mask_work) != []
    assert alive(new_page_work) != []
    assert Rooms.snapshot(ctx.slug, ctx.mara.id).phase == :writing
  end

  test "New Gives onto different Gives stops the left Page's Mask draws and score, and the new Page has a score of its own",
       ctx do
    hold_all_work()
    set_fake(author_mode: :unavailable, author_delay_ms: 0)

    before = steward_pids()
    :ok = Rooms.give(ctx.slug, ctx.mara.id, "deep canyon")
    :ok = Rooms.give(ctx.slug, ctx.jacob.id, "echoing wind")
    old_work = new_pids(before, 5)

    await_author_failure(ctx.slug, ctx.mara.id)
    assert alive(old_work) != []

    assert :ok = Rooms.reset_gives(ctx.slug, ctx.mara.id)
    assert_dead(old_work)

    # A score of its own: different Gives, held open so it is running.
    set_fake(
      author_mode: :ok,
      author_delay_ms: @held,
      vamp_delay_ms: @held,
      music_delay_ms: @held,
      title_delay_ms: @held,
      draw_delay_ms: @held
    )

    before_new = steward_pids()
    :ok = Rooms.give(ctx.slug, ctx.mara.id, "harbour")
    :ok = Rooms.give(ctx.slug, ctx.jacob.id, "lantern")
    new_work = new_pids(before_new, 5)

    assert alive(new_work) != []
    assert_dead(old_work)
    assert Rooms.snapshot(ctx.slug, ctx.mara.id).phase == :writing
  end
end
