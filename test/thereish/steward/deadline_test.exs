defmodule Thereish.Steward.DeadlineTest do
  @moduledoc """
  Author, Vamp, title and score calls end at the role deadline they already
  have, the way an assay does (ticket 271): the held call is killed and the
  Steward answers a timeout failure - for a title, its standing fallback -
  instead of leaving the caller and the provider request running.
  """
  use Thereish.DataCase, async: false

  @moduletag :capture_log

  alias Thereish.Steward

  @held 3_000

  setup do
    steward = Application.fetch_env!(:thereish, :steward)
    on_exit(fn -> Application.put_env(:thereish, :steward, steward) end)
    %{steward_before: MapSet.new(Task.Supervisor.children(Thereish.Steward.Tasks))}
  end

  defp set_fake(opts) do
    steward = Application.fetch_env!(:thereish, :steward)
    fake = Keyword.merge(Keyword.fetch!(steward, :fake), opts)
    Application.put_env(:thereish, :steward, Keyword.put(steward, :fake, fake))
  end

  defp put_role(path, opts) do
    steward = Application.fetch_env!(:thereish, :steward)
    updated = update_in(steward, [:roles] ++ path, &Keyword.merge(&1, opts))
    Application.put_env(:thereish, :steward, updated)
  end

  # Work this test started, not work another test left held: only the pids
  # that appeared since setup count.
  defp assert_no_steward_work(before) do
    deadline = System.monotonic_time(:millisecond) + 1_000

    Stream.repeatedly(fn ->
      Task.Supervisor.children(Thereish.Steward.Tasks)
      |> MapSet.new()
      |> MapSet.difference(before)
    end)
    |> Enum.reduce_while(nil, fn children, _ ->
      cond do
        MapSet.size(children) == 0 -> {:halt, :ok}
        System.monotonic_time(:millisecond) > deadline -> {:halt, {:still_running, children}}
        true -> Process.sleep(5) && {:cont, nil}
      end
    end)
    |> case do
      :ok -> :ok
      {:still_running, children} -> flunk("a killed call kept running: #{inspect(children)}")
    end
  end

  defp timed(fun) do
    started = System.monotonic_time(:millisecond)
    result = fun.()
    {result, System.monotonic_time(:millisecond) - started}
  end

  test "an Author call held past its role deadline is killed and answers a timeout", ctx do
    put_role([:author], deadline_ms: 50, timeout_ms: 50)
    put_role([:author, :jobs, :flash], deadline_ms: 50, timeout_ms: 50)
    set_fake(author_delay_ms: @held, author_mode: :ok)

    assert {{:error, :timeout}, elapsed} =
             timed(fn ->
               Steward.author(%{gives: [%{name: "Mara", text: "canyon"}], count: 2})
             end)

    assert elapsed < 1_000
    assert_no_steward_work(ctx.steward_before)
  end

  test "a Vamp call held past its deadline is killed and answers a timeout", ctx do
    put_role([:foley, :jobs, :vamp], deadline_ms: 50, timeout_ms: 50)
    set_fake(vamp_delay_ms: @held, vamp_mode: :ok)

    assert {{:error, :timeout}, elapsed} = timed(fn -> Steward.vamp(["canyon", "wind"]) end)
    assert elapsed < 1_000
    assert_no_steward_work(ctx.steward_before)
  end

  test "a score call held past its role deadline is killed and answers a timeout", ctx do
    put_role([:foley, :jobs, :music], deadline_ms: 50, timeout_ms: 50)
    set_fake(music_delay_ms: @held, music_mode: :ok)

    assert {{:error, :timeout}, elapsed} = timed(fn -> Steward.score(["canyon", "wind"]) end)
    assert elapsed < 1_000
    assert_no_steward_work(ctx.steward_before)
  end

  test "a title call held past its deadline is killed and the standing fallback title answers",
       ctx do
    put_role([:scribe, :jobs, :title], deadline_ms: 50, timeout_ms: 50)
    set_fake(title_delay_ms: @held, title_mode: :ok, title_text: "A Held Title")

    assert {{:ok, %{title: title}}, elapsed} =
             timed(fn -> Steward.title_track(["summer camp", "viking beaches"]) end)

    assert title == Thereish.Steward.Title.fallback(["summer camp", "viking beaches"])
    assert elapsed < 1_000
    assert_no_steward_work(ctx.steward_before)
  end

  test "a call that answers inside its deadline is answered as it was", ctx do
    set_fake(author_delay_ms: 0, author_mode: :ok, vamp_delay_ms: 0, music_delay_ms: 0)

    assert {:ok, %{bookends: [_, _]}} =
             Steward.author(%{gives: [%{name: "Mara", text: "canyon"}], count: 2})

    assert {:ok, %{path: _}} = Steward.vamp(["canyon", "wind"])
    assert {:ok, %{path: _}} = Steward.score(["canyon", "wind"])
    assert_no_steward_work(ctx.steward_before)
  end

  test "a call that raises inside its deadline still reaches its caller as its Room task reports it",
       ctx do
    set_fake(author_mode: :raise, author_delay_ms: 0)

    assert_raise RuntimeError, "this Author is having a moment", fn ->
      Steward.author(%{gives: [%{name: "Mara", text: "canyon"}], count: 2})
    end

    assert_no_steward_work(ctx.steward_before)
  end
end
