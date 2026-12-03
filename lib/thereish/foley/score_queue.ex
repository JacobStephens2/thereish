defmodule Thereish.Foley.ScoreQueue do
  @moduledoc """
  Application-wide single-worker queue for Foley score requests.

  Scores run in arrival order across Rooms, with at most one score in flight
  per Page reference. Steward Work starts and retires the worker. A Room's
  exit drops all its scores, while `cancel/1` drops one Page's score.
  """

  use GenServer

  alias Thereish.Steward
  alias Thereish.Steward.Work

  def start_link(opts \\ []) do
    name = Keyword.get(opts, :name, __MODULE__)
    GenServer.start_link(__MODULE__, opts, name: name)
  end

  @doc """
  Enqueues a score request for `room` with `page_ref` and `gives`.
  Delivers `{:scored, page_ref, result}` to `room` when complete.
  """
  def enqueue(room, page_ref, gives, opts \\ []) do
    GenServer.call(__MODULE__, {:enqueue, room, page_ref, gives, opts})
  end

  @doc """
  Drops the score job for `page_ref`, whether it is queued or in progress.

  Nothing is delivered for the dropped Page. The next job starts once the
  cancelled worker has stopped. A reference with no job is already dropped.
  """
  @spec cancel(term()) :: :ok
  def cancel(page_ref) do
    GenServer.call(__MODULE__, {:cancel, page_ref})
  end

  @doc """
  Resets the queue and current job (used in tests).
  """
  def reset do
    GenServer.call(__MODULE__, :reset)
  end

  @impl true
  def init(_opts) do
    {:ok, empty_queue(Work.new())}
  end

  @impl true
  def handle_call({:cancel, page_ref}, _from, state) do
    cond do
      state.current_job != nil and state.current_job.page_ref == page_ref ->
        {:reply, :ok, state |> retire_current_job() |> maybe_start_next_job()}

      MapSet.member?(state.in_flight, page_ref) ->
        {:reply, :ok, prune_queue(state, fn job -> job.page_ref != page_ref end)}

      true ->
        {:reply, :ok, state}
    end
  end

  @impl true
  def handle_call(:reset, _from, state) do
    state = if state.current_job, do: retire_current_job(state), else: state
    Enum.each(:queue.to_list(state.queue), &Process.demonitor(&1.room_ref, [:flush]))

    {:reply, :ok, empty_queue(state.work)}
  end

  @impl true
  def handle_call({:enqueue, room, page_ref, gives, opts}, _from, state) do
    room = GenServer.whereis(room)

    if MapSet.member?(state.in_flight, page_ref) or is_nil(room) or not Process.alive?(room) do
      {:reply, :ok, state}
    else
      room_ref = Process.monitor(room)
      job = %{room: room, room_ref: room_ref, page_ref: page_ref, gives: gives, opts: opts}

      state = %{
        state
        | queue: :queue.in(job, state.queue),
          in_flight: MapSet.put(state.in_flight, page_ref)
      }

      {:reply, :ok, maybe_start_next_job(state)}
    end
  end

  @impl true
  def handle_info({:DOWN, ref, :process, room, _reason}, %{current_job: %{room_ref: ref}} = state) do
    state =
      state
      |> prune_queue(&(&1.room != room))
      |> retire_current_job()
      |> maybe_start_next_job()

    {:noreply, state}
  end

  def handle_info(message, state) do
    case Work.handle_info(state.work, message) do
      {:completed, result, work} ->
        {:noreply, finish_current_job(%{state | work: work}, result)}

      {:failed, reason, work} ->
        {:noreply, finish_current_job(%{state | work: work}, {:error, reason})}

      {:ignored, work} ->
        {:noreply, prune_down_monitor(%{state | work: work}, message)}

      :unhandled ->
        {:noreply, state}
    end
  end

  defp empty_queue(work) do
    %{work: work, queue: :queue.new(), current_job: nil, in_flight: MapSet.new()}
  end

  defp prune_down_monitor(state, {:DOWN, ref, :process, _pid, _reason}) do
    prune_queue(state, &(&1.room_ref != ref))
  end

  defp prune_down_monitor(state, _message), do: state

  defp retire_current_job(state) do
    work = Work.cancel(state.work, {:page, state.current_job.page_ref})
    clear_current_job(%{state | work: work})
  end

  defp prune_queue(state, keep?) do
    {remaining, dropped} =
      state.queue
      |> :queue.to_list()
      |> Enum.split_with(keep?)

    Enum.reduce(dropped, %{state | queue: :queue.from_list(remaining)}, &forget_job/2)
  end

  defp forget_job(job, state) do
    Process.demonitor(job.room_ref, [:flush])
    %{state | in_flight: MapSet.delete(state.in_flight, job.page_ref)}
  end

  defp clear_current_job(state) do
    forget_job(state.current_job, %{state | current_job: nil})
  end

  defp finish_current_job(state, result) do
    job = state.current_job

    if Process.alive?(job.room) do
      send(job.room, {:scored, job.page_ref, result})
    end

    state |> clear_current_job() |> maybe_start_next_job()
  end

  defp start_current_job(%{current_job: job} = state) do
    call = fn ->
      if on_start = Keyword.get(job.opts, :on_start) do
        on_start.()
      end

      Steward.score(job.gives, job.opts)
    end

    work = Work.start(state.work, {{:page, job.page_ref}, :score}, call, &Function.identity/1)
    %{state | work: work}
  rescue
    error -> finish_current_job(state, {:error, error})
  catch
    :exit, reason -> finish_current_job(state, {:error, reason})
  end

  defp maybe_start_next_job(%{current_job: nil} = state) do
    case :queue.out(state.queue) do
      {{:value, next_job}, remaining} ->
        state = %{state | queue: remaining}

        if Process.alive?(next_job.room) do
          start_current_job(%{state | current_job: next_job})
        else
          next_job |> forget_job(state) |> maybe_start_next_job()
        end

      {:empty, _} ->
        state
    end
  end

  defp maybe_start_next_job(state), do: state
end
