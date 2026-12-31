defmodule Thereish.Party.Place do
  @moduledoc """
  Where one process sits at a Table, and how much it may still say.

  The limits are counted here, in the process that is speaking, so a phone that
  floods holds up itself and not the Table.
  """

  alias Thereish.Party

  @enforce_keys [:table, :who, :left, :at]
  defstruct [:table, :who, :left, :at]

  @type t :: %__MODULE__{
          table: pid(),
          who: :tv | String.t(),
          left: float(),
          at: integer()
        }

  @doc "The calling process's place at `table`. It is told if the Table goes."
  def new(table, who) do
    Process.monitor(table)
    %__MODULE__{table: table, who: who, left: per_second(who) / 1, at: now()}
  end

  @doc """
  Counts one message, unless it is too big or one too many this second, and gives
  it back written out as JSON.

  Written out, a drawing is one binary that every process on its way shares.
  Left as Elixir terms it would be copied into each of them, at many times the
  size.
  """
  def allow(%__MODULE__{} = place, msg) do
    now = now()
    per_second = per_second(place.who)
    left = min(per_second / 1, place.left + (now - place.at) * per_second / 1000)
    place = %{place | left: left, at: now}

    if left < 1, do: {{:error, :too_fast}, place}, else: write(msg, %{place | left: left - 1})
  end

  defp write(msg, place) do
    json = Jason.encode!(msg)

    if byte_size(json) > bytes(place.who),
      do: {{:error, :too_big}, place},
      else: {:ok, Jason.Fragment.new(json), place}
  end

  defp per_second(:tv), do: Party.limit(:tv_messages_per_second)
  defp per_second(_id), do: Party.limit(:phone_messages_per_second)

  defp bytes(:tv), do: Party.limit(:tv_message_bytes)
  defp bytes(_id), do: Party.limit(:phone_message_bytes)

  defp now, do: System.monotonic_time(:millisecond)
end
