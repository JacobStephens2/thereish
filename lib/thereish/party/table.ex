defmodule Thereish.Party.Table do
  @moduledoc """
  One Table: who its TV is, which phones are at it, and who hears what.

  A phone's id is a secret between that phone, this process and the TV. A
  message goes only to the processes the id or the TV stands for, and there is
  no way here to send to everyone.

  The Table outlives its TV for a while, because a TV refreshes, loses the wifi
  or is switched off at the wall. When nobody has come back for it in that time
  it ends, and its Code is free again.
  """
  use GenServer, restart: :temporary

  alias Thereish.Party

  # A phone that loses its line comes back on a new one before the server
  # notices the old one is dead. More than a few at once is not that.
  @lines_per_phone 4

  def start_link(opts) do
    GenServer.start_link(__MODULE__, Keyword.take(opts, [:key, :tv]),
      name: Keyword.fetch!(opts, :name),
      hibernate_after: 15_000
    )
  end

  @doc "Makes the caller this Table's TV, if `key` is the Table's own."
  def take(table, key), do: ask(table, {:take, key})

  @doc "Seats the caller as the phone `id`."
  def sit(table, id), do: ask(table, {:sit, id})

  def up(table, id, msg), do: GenServer.cast(table, {:up, self(), id, msg})
  def down(table, id, msg), do: GenServer.cast(table, {:down, self(), id, msg})

  # A Table can end between being found and being asked.
  defp ask(table, request) do
    GenServer.call(table, request)
  catch
    :exit, _gone -> {:error, :no_table}
  end

  @impl true
  def init(key: key, tv: tv) do
    # `gone` is the phones that left while there was no TV to be told.
    {:ok, %{key: key, tv: tv, phones: %{}, gone: MapSet.new(), closing: nil}, {:continue, :watch}}
  end

  @impl true
  def handle_continue(:watch, state) do
    Process.monitor(state.tv)
    {:noreply, state}
  end

  @impl true
  def handle_call({:take, key}, {tv, _tag}, state) do
    if Plug.Crypto.secure_compare(key, state.key) do
      Process.monitor(tv)
      hear(state.tv, :replaced)
      for id <- state.gone, do: hear(tv, "seat", %{id: id, online: false})
      for {id, _lines} <- state.phones, do: hear(tv, "seat", %{id: id, online: true})
      state = %{state | tv: tv, gone: MapSet.new(), closing: nil}
      tell_phones(state)
      {:reply, :ok, state}
    else
      {:reply, {:error, :wrong_key}, state}
    end
  end

  def handle_call({:sit, id}, {phone, _tag}, state) do
    lines = Map.get(state.phones, id, [])

    if lines == [] and map_size(state.phones) >= Party.limit(:phones_per_table) do
      {:reply, {:error, :full}, state}
    else
      Process.monitor(phone)
      {lines, stale} = Enum.split([phone | lines], @lines_per_phone)
      for line <- stale, do: hear(line, :replaced)
      if tl(lines) == [], do: hear(state.tv, "seat", %{id: id, online: true})
      if state.tv == nil, do: hear(phone, "tv", %{online: false})
      gone = MapSet.delete(state.gone, id)
      {:reply, :ok, %{state | phones: Map.put(state.phones, id, lines), gone: gone}}
    end
  end

  @impl true
  def handle_cast({:up, phone, id, msg}, state) do
    if phone in Map.get(state.phones, id, []), do: hear(state.tv, "up", %{from: id, msg: msg})
    {:noreply, state}
  end

  def handle_cast({:down, tv, id, msg}, %{tv: tv} = state) do
    for phone <- Map.get(state.phones, id, []), do: hear(phone, "down", %{msg: msg})
    {:noreply, state}
  end

  # A TV that has been replaced may still have been talking.
  def handle_cast(_other, state), do: {:noreply, state}

  @impl true
  def handle_info({:DOWN, _ref, :process, tv, _reason}, %{tv: tv} = state) do
    closing = make_ref()
    Process.send_after(self(), {:close, closing}, Party.limit(:keep_table_ms))
    state = %{state | tv: nil, closing: closing}
    tell_phones(state)
    {:noreply, state}
  end

  def handle_info({:DOWN, _ref, :process, pid, _reason}, state) do
    case Enum.find(state.phones, fn {_id, lines} -> pid in lines end) do
      {id, [^pid]} -> {:noreply, stand_up(state, id)}
      {id, lines} -> {:noreply, put_in(state.phones[id], List.delete(lines, pid))}
      nil -> {:noreply, state}
    end
  end

  def handle_info({:close, closing}, %{closing: closing} = state), do: {:stop, :normal, state}
  def handle_info(_other, state), do: {:noreply, state}

  # A crash report prints the last message and the state, and those hold what
  # people typed, the key and the phones' ids. It also prints the arguments of a
  # call that matched no clause, which is why every callback here has a last
  # clause that takes anything.
  @impl true
  def format_status(status) do
    Map.new(status, fn
      {:log, _events} -> {:log, []}
      {:reason, reason} -> {:reason, reason}
      {what, _value} -> {what, :not_logged}
    end)
  end

  defp stand_up(state, id) do
    hear(state.tv, "seat", %{id: id, online: false})
    gone = if state.tv, do: state.gone, else: MapSet.put(state.gone, id)
    %{state | phones: Map.delete(state.phones, id), gone: gone}
  end

  defp tell_phones(state) do
    for {_id, lines} <- state.phones, phone <- lines do
      hear(phone, "tv", %{online: state.tv != nil})
    end
  end

  defp hear(nil, _), do: :ok
  defp hear(pid, :replaced), do: send(pid, {:party, :replaced})

  defp hear(nil, _event, _payload), do: :ok
  defp hear(pid, event, payload), do: send(pid, {:party, event, payload})
end
