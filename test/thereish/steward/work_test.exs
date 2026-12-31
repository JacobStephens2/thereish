defmodule Thereish.Steward.WorkTest do
  use ExUnit.Case, async: true

  alias Thereish.Steward.Work

  test "reply delivers a returned answer as one completed command" do
    work = Work.new()
    request = make_ref()

    assert :ok =
             Work.reply(work, {:voice, request}, fn -> {:ok, :audio} end, &{:spoken, request, &1})

    assert_receive {:steward_work, ref, {:completed, {:spoken, ^request, {:ok, :audio}}}}
    assert is_reference(ref)
    refute_receive {:steward_work, _, _}
  end

  test "reply preserves adapter errors, raises, throws and caught exits" do
    work = Work.new()

    for {call, reason} <- [
          {fn -> {:error, :unavailable} end, :unavailable},
          {fn -> raise "offline" end, RuntimeError.exception("offline")},
          {fn -> throw(:refused) end, {:throw, :refused}},
          {fn -> exit(:shutdown) end, {:exit, :shutdown}}
        ] do
      request = make_ref()
      assert :ok = Work.reply(work, {:voice, request}, call, &{:spoken, request, &1})
      assert_receive {:steward_work, _, {:completed, {:spoken, ^request, {:error, ^reason}}}}
    end

    refute_receive {:steward_work, _, _}
  end

  test "reply completes once with the exit of a worker killed before answering" do
    work = Work.new()
    owner = self()
    request = make_ref()

    call = fn ->
      send(owner, {:speaking, self()})
      Process.sleep(:infinity)
    end

    assert :ok = Work.reply(work, {:voice, request}, call, &{:spoken, request, &1})
    assert_receive {:speaking, worker}
    monitor = Process.monitor(worker)
    Process.exit(worker, :kill)
    assert_receive {:DOWN, ^monitor, :process, ^worker, :killed}

    assert_receive {:steward_work, _,
                    {:completed, {:spoken, ^request, {:error, {:exit, :killed}}}}}

    refute_receive {:steward_work, _, _}
  end

  test "replacing a key waits for its previous worker and only the replacement answers" do
    work = Work.new()
    key = {{:giving, make_ref()}, "seat"}
    {old_ref, old_worker, old_monitor} = hold(work, key)

    assert {:ok, new_ref} = Work.start(work, key, fn -> :new end, &{:landed, &1})
    refute Process.alive?(old_worker)
    assert_receive {:DOWN, ^old_monitor, :process, ^old_worker, :killed}
    assert_receive {:steward_work, ^new_ref, {:completed, {:landed, :new}}}
    refute_received {:steward_work, ^old_ref, _}
  end

  test "canceling a scope retires each held item and allows the scope to be reused" do
    work = Work.new()
    scope = {:page, make_ref()}
    title = hold(work, {scope, :title})
    vamp = hold(work, {scope, :vamp})

    assert :ok = Work.cancel(work, scope)
    assert :ok = Work.cancel(work, scope)

    for {ref, worker, monitor} <- [title, vamp] do
      refute Process.alive?(worker)
      assert_receive {:DOWN, ^monitor, :process, ^worker, :killed}
      refute_received {:steward_work, ^ref, _}
    end

    assert {:ok, ref} = Work.start(work, {scope, :title}, fn -> :replacement end, &{:landed, &1})
    assert_receive {:steward_work, ^ref, {:completed, {:landed, :replacement}}}
  end

  test "the Work process linked to the owner monitors and retires its workers" do
    recipient = self()

    owner =
      spawn(fn ->
        work = Work.new()
        {_ref, worker, _monitor} = hold(work, {:page, :score})
        send(recipient, {:started, work, worker})
        Process.sleep(:infinity)
      end)

    on_exit(fn -> Process.exit(owner, :kill) end)
    assert_receive {:started, work, worker}
    on_exit(fn -> Process.exit(worker, :kill) end)
    monitor = Process.monitor(worker)
    work_monitor = Process.monitor(work)

    assert {:links, links} = Process.info(owner, :links)
    assert work in links
    assert {:monitored_by, monitors} = Process.info(worker, :monitored_by)
    assert work in monitors

    Process.exit(owner, :kill)
    assert_receive {:DOWN, ^monitor, :process, ^worker, :killed}
    assert_receive {:DOWN, ^work_monitor, :process, ^work, _reason}
  end

  defp hold(work, key) do
    recipient = self()

    assert {:ok, ref} =
             Work.start(
               work,
               key,
               fn ->
                 Process.flag(:trap_exit, true)
                 send(recipient, {:held, self()})
                 Process.sleep(:infinity)
               end,
               &{:landed, &1}
             )

    assert_receive {:held, worker}
    {ref, worker, Process.monitor(worker)}
  end
end
