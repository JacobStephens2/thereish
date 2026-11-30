defmodule Thereish.Foley.ScoreQueue do
  @moduledoc """
  Application-wide single-worker queue for Foley score requests.

  Mureka allows at most one concurrent job per key. Score requests go through
  this queue so that at most one score job runs at any time across all Rooms.
  A Page has at most one score in flight; duplicate enqueue requests for the same
  Page reference while in-flight or queued are ignored.

  A Room that has left a Page drops its job through `cancel/1`, queued or in
  progress: nothing is delivered for it, and the next job starts at once. A
  Page reference names one Page in one Room, so a drop touches no other
  Room's job.
  """

  use GenServer

  alias Thereish.Steward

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

  An in-progress job is killed and the next job starts. Nothing is delivered
  for the dropped Page. A reference with no job is already dropped.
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
    {:ok, %{queue: :queue.new(), current_job: nil, in_flight: MapSet.new()}}
  end

  @impl true
  def handle_call({:cancel, page_ref}, _from, state) do
    cond do
      state.current_job != nil and state.current_job.page_ref == page_ref ->
        {:reply, :ok, cancel_current_job(state)}

      MapSet.member?(state.in_flight, page_ref) ->
        {:reply, :ok, prune_queue(state, fn job -> job.page_ref != page_ref end)}

      true ->
        {:reply, :ok, state}
    end
  end

  @impl true
  def handle_call(:reset, _from, state) do
    if state.current_job do
      stop_task(state.current_job)
      stand_down_room(state.current_job)
    end

    # Queued jobs hold no task: only their Room monitors need standing down.
    Enum.each(:queue.to_list(state.queue), &stand_down_room/1)

    {:reply, :ok, %{queue: :queue.new(), current_job: nil, in_flight: MapSet.new()}}
  end

  @impl true
  def handle_call({:enqueue, room, page_ref, gives, opts}, _from, state) do
    if MapSet.member?(state.in_flight, page_ref) or not room_alive?(room) do
      {:reply, :ok, state}
    else
      room_ref = monitor_room(room)
      job = %{room: room, room_ref: room_ref, page_ref: page_ref, gives: gives, opts: opts}
      in_flight = MapSet.put(state.in_flight, page_ref)

      state =
        if state.current_job == nil do
          start_job(job, %{state | in_flight: in_flight})
        else
          %{state | queue: :queue.in(job, state.queue), in_flight: in_flight}
        end

      {:reply, :ok, state}
    end
  end

  @impl true
  def handle_info({ref, result}, %{current_job: %{task: %Task{ref: ref}}} = state) do
    Process.demonitor(ref, [:flush])
    {:noreply, finish_current_job(state, result)}
  end

  def handle_info(
        {:DOWN, ref, :process, _pid, reason},
        %{current_job: %{task: %Task{ref: ref}}} = state
      ) do
    {:noreply, finish_current_job(state, {:error, reason})}
  end

  def handle_info({:DOWN, ref, :process, _pid, _reason}, state) do
    {:noreply,
     prune_queue(state, fn job -> job.room_ref != ref and room_alive?(job.room) end, ref)}
  end

  def handle_info(_msg, state), do: {:noreply, state}

  # The cancelled job's monitors are stood down before it is killed, so
  # neither its result nor its exit is ever taken for an answer; the next job
  # then starts as it does after a finish, without the finish's delivery.
  defp cancel_current_job(state) do
    job = state.current_job
    stop_task(job)
    stand_down_room(job)

    state = %{state | current_job: nil, in_flight: MapSet.delete(state.in_flight, job.page_ref)}
    maybe_start_next_job(state)
  end

  # Drops every queued job `keep?` refuses: its Room monitor is stood down
  # (unless `already_down` is that monitor, which has already fired) and its
  # Page is no longer in flight.
  defp prune_queue(state, keep?, already_down \\ nil) do
    {remaining, dropped} =
      state.queue
      |> :queue.to_list()
      |> Enum.split_with(keep?)

    Enum.each(dropped, fn job ->
      if job[:room_ref] && job.room_ref != already_down do
        Process.demonitor(job.room_ref, [:flush])
      end
    end)

    in_flight =
      Enum.reduce(dropped, state.in_flight, fn job, acc -> MapSet.delete(acc, job.page_ref) end)

    %{state | queue: :queue.from_list(remaining), in_flight: in_flight}
  end

  defp stop_task(%{task: %Task{} = task}) do
    Process.demonitor(task.ref, [:flush])
    Process.exit(task.pid, :kill)
  end

  defp stop_task(_job), do: :ok

  defp stand_down_room(%{room_ref: room_ref}) when not is_nil(room_ref) do
    Process.demonitor(room_ref, [:flush])
  end

  defp stand_down_room(_job), do: :ok

  defp finish_current_job(state, result) do
    stand_down_room(state.current_job)

    if room_alive?(state.current_job.room) do
      send(state.current_job.room, {:scored, state.current_job.page_ref, result})
    end

    in_flight = MapSet.delete(state.in_flight, state.current_job.page_ref)
    state = %{state | current_job: nil, in_flight: in_flight}
    maybe_start_next_job(state)
  end

  defp start_job(job, state) do
    task =
      Task.Supervisor.async_nolink(Thereish.Steward.Tasks, fn ->
        if on_start = Keyword.get(job.opts, :on_start) do
          on_start.()
        end

        Steward.score(job.gives, job.opts)
      end)

    %{state | current_job: Map.put(job, :task, task)}
  end

  defp maybe_start_next_job(state) do
    case :queue.out(state.queue) do
      {{:value, next_job}, remaining} ->
        state = %{state | queue: remaining}

        if room_alive?(next_job.room) do
          start_job(next_job, state)
        else
          stand_down_room(next_job)
          in_flight = MapSet.delete(state.in_flight, next_job.page_ref)
          maybe_start_next_job(%{state | in_flight: in_flight})
        end

      {:empty, _} ->
        state
    end
  end

  defp monitor_room(pid) when is_pid(pid), do: Process.monitor(pid)
  defp monitor_room(atom) when is_atom(atom), do: Process.monitor(atom)
  defp monitor_room(_), do: nil

  defp room_alive?(pid) when is_pid(pid), do: Process.alive?(pid)
  defp room_alive?(atom) when is_atom(atom), do: Process.whereis(atom) != nil
  defp room_alive?(_), do: true
end
