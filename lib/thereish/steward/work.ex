defmodule Thereish.Steward.Work do
  @moduledoc """
  Owns asynchronous Steward work grouped by the scope that can cancel it.

  The owner keeps one work set, traps exits, and passes task messages to
  `handle_info/2` before applying any completed command. Workers are linked so
  a crash takes them down with the owner. The owner calls `close/1` on orderly
  termination, since links alone ignore a normal exit.
  """

  defstruct running: %{}

  @type scope :: term()
  @type key :: {scope(), term()}
  @opaque t :: %__MODULE__{running: %{reference() => {key(), Task.t()}}}

  @doc "Returns an empty work set for the calling process."
  @spec new() :: t()
  def new, do: %__MODULE__{}

  @doc "Starts a new invocation, retiring any previous invocation with the same key."
  @spec start(t(), key(), (-> term()), (term() -> term())) :: t()
  def start(work, key, call, to_message) do
    work = retire(work, &(&1 == key))
    task = Task.Supervisor.async(Thereish.Steward.Tasks, fn -> to_message.(answer(call)) end)
    %{work | running: Map.put(work.running, task.ref, {key, task})}
  end

  @doc "Retires every invocation in the given scope, discarding any queued results."
  @spec cancel(t(), scope()) :: t()
  def cancel(work, scope), do: retire(work, fn {group, _name} -> group == scope end)

  @doc "Retires all work when its owner terminates."
  @spec close(t()) :: t()
  def close(work), do: retire(work, fn _key -> true end)

  defp retire(work, matches?) do
    {retired, running} =
      Map.split_with(work.running, fn {_ref, {key, _task}} -> matches?.(key) end)

    Enum.each(retired, fn {_ref, {_key, task}} -> Task.shutdown(task, :brutal_kill) end)
    %{work | running: running}
  end

  @doc "Accepts a command only from a still-current invocation, once."
  @spec handle_info(t(), term()) :: {:completed, term(), t()} | {:ignored, t()} | :unhandled
  def handle_info(work, {ref, command}) when is_reference(ref) do
    case Map.pop(work.running, ref) do
      {nil, _running} ->
        {:ignored, work}

      {{_key, _task}, running} ->
        Process.demonitor(ref, [:flush])
        {:completed, command, %{work | running: running}}
    end
  end

  def handle_info(work, {:DOWN, ref, :process, _pid, _reason}) do
    {:ignored, %{work | running: Map.delete(work.running, ref)}}
  end

  # A linked exit is also covered by the task's monitor.
  def handle_info(work, {:EXIT, _pid, _reason}), do: {:ignored, work}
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
