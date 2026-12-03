defmodule Thereish.Steward.WorkTest do
  use ExUnit.Case, async: true

  alias Thereish.Steward.Work

  test "a queued result from replaced work cannot complete the new invocation under the same key" do
    key = {{:giving, make_ref()}, "seat"}
    to_message = &{:landed, &1}

    work = Work.start(Work.new(), key, fn -> :old end, to_message)
    assert_receive {old_ref, {:landed, :old}} = old_completion when is_reference(old_ref)

    work = Work.start(work, key, fn -> :new end, to_message)
    assert {:ignored, work} = Work.handle_info(work, old_completion)

    assert_receive {new_ref, {:landed, :new}} = new_completion when is_reference(new_ref)
    assert new_ref != old_ref
    assert {:completed, {:landed, :new}, work} = Work.handle_info(work, new_completion)
    assert {:ignored, _work} = Work.handle_info(work, new_completion)
  end

  test "canceling a scope discards an already queued completion and kills held work in that scope" do
    owner = self()
    scope = {:page, make_ref()}
    to_message = &{:landed, &1}

    work = Work.start(Work.new(), {scope, :title}, fn -> :title end, to_message)
    assert_receive {ref, {:landed, :title}} = completion when is_reference(ref)

    work =
      Work.start(
        work,
        {scope, :vamp},
        fn ->
          send(owner, {:held, self()})
          Process.sleep(:infinity)
        end,
        to_message
      )

    assert_receive {:held, pid}
    monitor = Process.monitor(pid)

    work = Work.cancel(work, scope)

    assert_receive {:DOWN, ^monitor, :process, ^pid, :killed}

    work = Work.start(work, {scope, :title}, fn -> :replacement end, to_message)
    assert {:ignored, work} = Work.handle_info(work, completion)

    assert_receive {new_ref, {:landed, :replacement}} = new_completion when is_reference(new_ref)
    assert {:completed, {:landed, :replacement}, _work} = Work.handle_info(work, new_completion)
  end
end
