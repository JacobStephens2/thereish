defmodule Thereish.Party.Openings do
  @moduledoc """
  How many Tables each address has opened in the last hour.

  The same sliding hour as `Thereish.Rooms.RateLimit`, counted apart from it so
  that a night of the pack does not use up the Rooms an address may open. A TV
  coming back to its own Table opens nothing and is not counted. A restart
  forgets.
  """
  use GenServer

  alias Thereish.Party

  @hour 3600

  def start_link(_opts), do: GenServer.start_link(__MODULE__, %{}, name: __MODULE__)

  @doc "Counts an opening from `address`, or refuses it when the hour is full."
  @spec hit(term(), integer()) :: :ok | {:error, :rate_limited}
  def hit(address, now \\ System.system_time(:second)) do
    GenServer.call(__MODULE__, {:hit, address, now})
  end

  @doc "Forgets every opening (used in tests)."
  def reset, do: GenServer.call(__MODULE__, :reset)

  @impl true
  def init(openings), do: {:ok, openings}

  @impl true
  def handle_call(:reset, _from, _openings), do: {:reply, :ok, %{}}

  def handle_call({:hit, address, now}, _from, openings) do
    openings = forget_before(openings, now - @hour)
    times = Map.get(openings, address, [])

    if length(times) < Party.limit(:tables_per_address_per_hour) do
      {:reply, :ok, Map.put(openings, address, [now | times])}
    else
      {:reply, {:error, :rate_limited}, openings}
    end
  end

  defp forget_before(openings, cutoff) do
    for {address, times} <- openings,
        recent = Enum.filter(times, &(&1 > cutoff)),
        recent != [],
        into: %{},
        do: {address, recent}
  end
end
