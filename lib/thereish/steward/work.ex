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

  @typep deadline :: {pos_integer(), reference()} | nil
  @typep invocation :: %{key: key(), task: Task.t(), deadline: deadline()}
  @opaque t :: %__MODULE__{watcher: pid(), running: %{reference() => invocation()}}

  @pending 0
  @expired 1
  @returned 2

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
  The deadline stops the worker and reports a timeout even if the owner is busy.
  """
  @spec start(t(), key(), (-> term()), (term() -> term()), keyword()) :: t()
  def start(%__MODULE__{watcher: watcher} = work, key, call, to_message, opts \\ []) do
    work = retire(work, &(&1 == key))
    deadline = deadline(opts[:deadline_ms])

    task =
      Task.Supervisor.async_nolink(Thereish.Steward.Tasks, fn ->
        register_with_watcher(watcher)

        result =
          answer(fn ->
            if on_start = opts[:on_start], do: on_start.()
            within_deadline(deadline, call)
          end)

        if expired?(deadline), do: Process.exit(self(), :kill)
        to_message.(result)
      end)

    invocation = %{key: key, task: task, deadline: deadline}
    %{work | running: Map.put(work.running, task.ref, invocation)}
  end

  defp deadline(ms) when is_integer(ms) and ms > 0, do: {ms, :atomics.new(1, [])}
  defp deadline(_ms), do: nil

  defp expired?({_ms, status}), do: :atomics.get(status, 1) == @expired
  defp expired?(nil), do: false

  defp within_deadline(nil, call), do: call.()

  defp within_deadline({deadline_ms, status}, call) do
    worker = self()
    expires_at = System.monotonic_time(:millisecond) + deadline_ms

    # The deadline watcher and the worker record which happened first before
    # killing or replying. The owner reads that state if the worker goes down.
    watcher =
      spawn(fn ->
        ref = Process.monitor(worker)
        remaining_ms = max(expires_at - System.monotonic_time(:millisecond), 0)

        receive do
          :returned -> :ok
          {:DOWN, ^ref, :process, ^worker, _reason} -> :ok
        after
          remaining_ms ->
            if :atomics.compare_exchange(status, 1, @pending, @expired) == :ok do
              Process.exit(worker, :kill)
            end
        end
      end)

    try do
      call.()
    after
      result = if System.monotonic_time(:millisecond) < expires_at, do: @returned, else: @expired
      :atomics.compare_exchange(status, 1, @pending, result)
      send(watcher, :returned)
    end
  end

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
      Map.split_with(work.running, fn {_ref, %{key: key}} -> matches?.(key) end)

    Enum.each(retired, fn {_ref, %{task: task}} -> Task.shutdown(task, :brutal_kill) end)
    %{work | running: running}
  end

  @doc "Accepts a command or reports an exit only for a still-current invocation, once."
  @spec handle_info(t(), term()) ::
          {:completed, term(), t()} | {:failed, term(), t()} | {:ignored, t()} | :unhandled
  def handle_info(work, {ref, command}) when is_reference(ref) do
    case Map.pop(work.running, ref) do
      {nil, _running} ->
        {:ignored, work}

      {_invocation, running} ->
        Process.demonitor(ref, [:flush])
        {:completed, command, %{work | running: running}}
    end
  end

  def handle_info(work, {:DOWN, ref, :process, _pid, reason}) do
    case Map.pop(work.running, ref) do
      {nil, _running} ->
        {:ignored, work}

      {%{deadline: deadline}, running} ->
        reason = if expired?(deadline), do: :timeout, else: reason
        {:failed, reason, %{work | running: running}}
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
