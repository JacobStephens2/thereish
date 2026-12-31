defmodule Thereish.Steward.Work do
  @moduledoc """
  Owns the Steward workers for one Room or score queue. A scope groups work
  that must be retired together. The owner receives one `message/0` on worker
  exit unless it cancelled the scope or replaced the key. Owner exit retires
  all outstanding workers.

  `start/5` returns admission to the caller and reports a worker lost before
  answering as `{:failed, reason}`. `reply/4` delivers a completed command
  even for a refused start or a lost worker.
  """

  use GenServer

  @type t :: pid()
  @type scope :: term()
  @type key :: {scope(), term()}
  @type message :: {:steward_work, reference(), {:completed, term()} | {:failed, term()}}
  @typep command_builder :: (term() -> term())
  @typep bound :: (term(), (-> term()) -> term())

  @pending 0
  @expired 1
  @returned 2

  @doc "Starts a work process linked to and monitoring the caller."
  @spec new() :: t()
  def new do
    {:ok, work} = GenServer.start(__MODULE__, {self(), Process.get(:"$callers", [])})
    work
  end

  @impl true
  def init({owner, callers}) do
    Process.flag(:trap_exit, true)
    Process.put(:"$callers", [owner | callers])
    # The monitor owns cleanup for every owner exit, including a normal stop.
    Process.link(owner)
    {:ok, %{owner: owner, owner_ref: Process.monitor(owner), running: %{}}}
  end

  @doc """
  Starts a worker, retiring any previous invocation with the same key.

  A call that takes one argument receives a function to run its adapter with
  a deadline. If the deadline kills the worker, `to_message` receives
  `{:error, :timeout}`. An optional `:on_timeout` prepares a different command
  from the elapsed time.
  """
  @spec start(t(), key(), (-> term()) | (bound() -> term()), command_builder(), keyword()) ::
          {:ok, reference()} | {:error, term()}
  def start(work, key, call, to_message, opts \\ [])

  def start(work, key, call, to_message, opts) when is_function(call, 0) do
    start(work, key, fn _bound -> call.() end, to_message, opts)
  end

  def start(work, key, call, to_message, opts) do
    GenServer.call(work, {:start, key, call, to_message, opts[:on_timeout]}, :infinity)
  end

  @doc """
  Dispatches a call and acknowledges it with `:ok`. The owner receives
  `{:steward_work, ref, {:completed, command}}` with a private delivery ref.

  Work runs the total, side-effect-free command builder on the returned answer,
  `{:error, exception}` for a raise or `{:error, {kind, reason}}` for a throw
  or exit. A refused start supplies `{:error, reason}`; a worker that exits
  without an answer supplies `{:error, {:exit, reason}}`.
  """
  @spec reply(t(), key(), (-> term()), command_builder()) :: :ok
  def reply(work, key, call, to_message) do
    GenServer.call(work, {:reply, key, call, to_message}, :infinity)
  end

  @doc "Retires all workers in the scope and waits for them to exit."
  @spec cancel(t(), scope()) :: :ok
  def cancel(work, scope), do: GenServer.call(work, {:cancel, scope}, :infinity)

  @doc false
  def await(deadline_ms, call) do
    work = new()

    try do
      case start(
             work,
             {:call, :call},
             fn bound -> bound.(deadline_ms, call) end,
             &Function.identity/1
           ) do
        {:ok, ref} ->
          receive do
            {:steward_work, ^ref, {:completed, answer}} -> answer
            {:steward_work, ^ref, {:failed, reason}} -> {:error, {:exit, reason}}
          end

        {:error, error} when is_exception(error) ->
          raise error

        {:error, reason} ->
          exit(reason)
      end
    after
      GenServer.stop(work)
    end
  end

  @impl true
  def handle_call({:start, key, call, to_message, on_timeout}, _from, state) do
    run = fn status ->
      bound = fn deadline_ms, adapter_call ->
        within_deadline(deadline_ms, status, adapter_call)
      end

      to_message.(answer(fn -> call.(bound) end))
    end

    timeout = on_timeout || fn _elapsed -> to_message.({:error, :timeout}) end
    {admission, state} = launch(state, key, run, {:start, timeout})
    {:reply, admission, state}
  end

  def handle_call({:reply, key, call, to_message}, _from, state) do
    {admission, state} = launch(state, key, fn _status -> answer(call) end, {:reply, to_message})

    case admission do
      {:ok, _ref} ->
        :ok

      {:error, _reason} = error ->
        send(state.owner, {:steward_work, make_ref(), {:completed, to_message.(error)}})
    end

    {:reply, :ok, state}
  end

  def handle_call({:cancel, scope}, _from, state) do
    {:reply, :ok, retire(state, fn {group, _item} -> group == scope end)}
  end

  defp launch(state, key, run, delivery) do
    state = retire(state, &(&1 == key))
    status = :atomics.new(1, [])
    started_at = System.monotonic_time(:millisecond)

    case start_task(fn -> run.(status) end) do
      {:ok, task} ->
        invocation = %{
          key: key,
          task: task,
          status: status,
          result: nil,
          delivery: delivery,
          started_at: started_at
        }

        {{:ok, task.ref}, put_in(state.running[task.ref], invocation)}

      {:error, _reason} = error ->
        {error, state}
    end
  end

  defp start_task(call) do
    {:ok, Task.Supervisor.async(Thereish.Steward.Tasks, call)}
  rescue
    error -> {:error, error}
  catch
    :exit, reason -> {:error, reason}
  end

  @impl true
  def handle_info({:DOWN, ref, :process, _pid, _reason}, %{owner_ref: ref} = state) do
    {:stop, :normal, state}
  end

  def handle_info({ref, result}, state) when is_map_key(state.running, ref) do
    # The worker returns a command for start/5 or the raw answer for reply/4.
    # A completed call releases its scope only once its worker has exited.
    {:noreply, put_in(state.running[ref].result, {:completed, result})}
  end

  def handle_info({:DOWN, ref, :process, _pid, reason}, state) do
    case Map.pop(state.running, ref) do
      {nil, _running} ->
        {:noreply, state}

      {invocation, running} ->
        send(state.owner, {:steward_work, ref, completion(invocation, reason)})
        {:noreply, %{state | running: running}}
    end
  end

  def handle_info(_message, state), do: {:noreply, state}

  defp completion(%{delivery: {:reply, to_message}, result: result}, reason) do
    answer =
      case result do
        {:completed, answer} -> answer
        nil -> {:error, {:exit, reason}}
      end

    {:completed, to_message.(answer)}
  end

  defp completion(%{delivery: {:start, on_timeout}} = invocation, reason) do
    cond do
      :atomics.get(invocation.status, 1) == @expired ->
        elapsed = System.monotonic_time(:millisecond) - invocation.started_at
        {:completed, on_timeout.(elapsed)}

      invocation.result ->
        invocation.result

      true ->
        {:failed, reason}
    end
  rescue
    error -> {:failed, error}
  catch
    kind, reason -> {:failed, {kind, reason}}
  end

  @impl true
  def terminate(_reason, state), do: retire(state, fn _key -> true end)

  defp retire(state, matches?) do
    {retired, running} =
      Map.split_with(state.running, fn {_ref, %{key: key}} -> matches?.(key) end)

    Enum.each(retired, fn {_ref, %{task: task}} -> Task.shutdown(task, :brutal_kill) end)
    %{state | running: running}
  end

  defp within_deadline(deadline_ms, status, call)
       when is_integer(deadline_ms) and deadline_ms > 0 do
    worker = self()
    expires_at = System.monotonic_time(:millisecond) + deadline_ms

    # The worker and its deadline watcher agree which happened first before
    # either can kill or return. The Work process reads that state on exit.
    deadline_watcher =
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
      send(deadline_watcher, :returned)
      if :atomics.get(status, 1) == @expired, do: Process.exit(self(), :kill)
    end
  end

  defp within_deadline(_deadline_ms, _status, call), do: call.()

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
