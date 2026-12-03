defmodule Thereish.Steward.Work do
  @moduledoc """
  Owns asynchronous Steward work grouped by the scope that can cancel it.

  The owner keeps one work set and passes task messages to `handle_info/2`
  before applying any completed command. A separate watcher monitors the
  owner and kills its outstanding workers on any exit, including a normal
  stop or a crash that bypasses termination callbacks.
  """

  @enforce_keys [:watcher]
  defstruct [:watcher, running: %{}]

  @type scope :: term()
  @type key :: {scope(), term()}
  @opaque t :: %__MODULE__{watcher: pid(), running: %{reference() => {key(), Task.t()}}}

  @doc "Returns an empty work set for the calling process."
  @spec new() :: t()
  def new do
    owner = self()

    watcher =
      spawn(fn ->
        Process.flag(:trap_exit, true)
        watch_owner(Process.monitor(owner))
      end)

    %__MODULE__{watcher: watcher}
  end

  @doc """
  Starts a new invocation, retiring any previous invocation with the same key.

  An optional `:on_start` callback runs before the call's `:deadline_ms` starts.
  At the deadline the owner receives a message to stop the worker and report a timeout.
  """
  @spec start(t(), key(), (-> term()), (term() -> term()), keyword()) :: t()
  def start(%__MODULE__{watcher: watcher} = work, key, call, to_message, opts \\ []) do
    work = retire(work, &(&1 == key))
    owner = self()

    task =
      Task.Supervisor.async_nolink(Thereish.Steward.Tasks, fn ->
        register_with_watcher(watcher)

        result =
          answer(fn ->
            if on_start = opts[:on_start], do: on_start.()
            within_deadline(owner, opts[:deadline_ms], call)
          end)

        to_message.(result)
      end)

    %{work | running: Map.put(work.running, task.ref, {key, task})}
  end

  defp within_deadline(owner, deadline_ms, call)
       when is_integer(deadline_ms) and deadline_ms > 0 do
    worker = self()

    # Keep the adapter in the worker that cancel waits for. The deadline
    # watcher exits when the call returns or the worker is killed.
    deadline =
      spawn(fn ->
        ref = Process.monitor(worker)

        receive do
          :returned -> :ok
          {:DOWN, ^ref, :process, ^worker, _reason} -> :ok
        after
          deadline_ms -> send(owner, {:steward_deadline, worker})
        end
      end)

    try do
      call.()
    after
      send(deadline, :returned)
    end
  end

  defp within_deadline(_owner, _deadline_ms, call), do: call.()

  # Wait for registration before calling the adapter. Once the watcher sees
  # the owner exit, it either already knows this worker or never lets it start.
  defp register_with_watcher(watcher) do
    ref = Process.monitor(watcher)
    send(watcher, {:watch, self(), ref})

    receive do
      {:watched, ^ref} -> Process.demonitor(ref, [:flush])
      {:DOWN, ^ref, :process, ^watcher, _reason} -> exit(:shutdown)
    end
  end

  defp watch_owner(owner_ref) do
    receive do
      {:DOWN, ^owner_ref, :process, _owner, _reason} ->
        # The watcher links only to registered workers. The links remove
        # finished workers automatically. Kill also reaches a worker that
        # traps exits while calling an adapter.
        {:links, workers} = Process.info(self(), :links)
        Enum.each(workers, &Process.exit(&1, :kill))

      {:watch, worker, ref} ->
        Process.link(worker)
        send(worker, {:watched, ref})
        watch_owner(owner_ref)

      {:EXIT, _worker, _reason} ->
        watch_owner(owner_ref)
    end
  end

  @doc "Waits for the scope's workers to stop and discards any queued results."
  @spec cancel(t(), scope()) :: t()
  def cancel(work, scope), do: retire(work, fn {group, _name} -> group == scope end)

  defp retire(work, matches?) do
    {retired, running} =
      Map.split_with(work.running, fn {_ref, {key, _task}} -> matches?.(key) end)

    Enum.each(retired, fn {_ref, {_key, task}} -> Task.shutdown(task, :brutal_kill) end)
    %{work | running: running}
  end

  @doc "Accepts a command or reports an exit only for a still-current invocation, once."
  @spec handle_info(t(), term()) ::
          {:completed, term(), t()} | {:failed, term(), t()} | {:ignored, t()} | :unhandled
  def handle_info(work, {ref, command}) when is_reference(ref) do
    case Map.pop(work.running, ref) do
      {nil, _running} ->
        {:ignored, work}

      {{_key, _task}, running} ->
        Process.demonitor(ref, [:flush])
        {:completed, command, %{work | running: running}}
    end
  end

  def handle_info(work, {:DOWN, ref, :process, _pid, reason}) do
    case Map.pop(work.running, ref) do
      {nil, _running} -> {:ignored, work}
      {{_key, _task}, running} -> {:failed, reason, %{work | running: running}}
    end
  end

  def handle_info(work, {:steward_deadline, worker}) do
    case Enum.find(work.running, fn {_ref, {_key, task}} -> task.pid == worker end) do
      {ref, {_key, task}} ->
        remaining = %{work | running: Map.delete(work.running, ref)}

        case Task.shutdown(task, :brutal_kill) do
          {:ok, command} -> {:completed, command, remaining}
          _ -> {:failed, :timeout, remaining}
        end

      nil ->
        {:ignored, work}
    end
  end

  def handle_info(_work, _message), do: :unhandled

  @doc false
  def answer_later(call, to_message) do
    caller = self()

    Task.Supervisor.start_child(Thereish.Steward.Tasks, fn ->
      send(caller, to_message.(answer(call)))
    end)
  end

  defp answer(call) do
    call.()
  rescue
    error -> {:error, error}
  catch
    kind, reason -> {:error, {kind, reason}}
  end
end
