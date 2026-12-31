defmodule Thereish.Party do
  @moduledoc """
  The relay between a TV running the party pack and the phones at its Table.

  The games run on the TV (ADR-0027). This passes messages and knows no rules:
  what a phone says goes to the TV and to nobody else, and what the TV says to
  one phone goes to that phone and to nobody else.

  A process takes a place at a Table with `open/2`, as the TV, or `sit/2`, as a
  phone, and speaks from it with `say/2` or `tell/3`. From then on it hears:

    * `{:party, "up", %{from: id, msg: msg}}` - the TV, from a phone
    * `{:party, "seat", %{id: id, online: boolean}}` - the TV, as phones come and go
    * `{:party, "down", %{msg: msg}}` - a phone, from the TV
    * `{:party, "tv", %{online: boolean}}` - a phone, as the TV comes and goes
    * `{:party, :replaced}` - someone newer holds this place, so it is over
    * `{:DOWN, _, :process, _, _}` - the Table itself is gone

  A `msg` arrives as JSON already written out (a `Jason.Fragment`), ready to go
  into a larger message and not to be read here.

  Leaving is dying: a place is given up when the process holding it ends.

  Nothing here is stored, and nothing a player types is logged.
  """

  alias Thereish.Party.{Openings, Place, Table}
  alias Thereish.Rooms.Code

  @registry Thereish.Party.Registry
  @supervisor Thereish.Party.Supervisor

  # HOST is the TV's own topic. PASS and LOOK are addresses inside the page
  # (main.js), so a phone given either would never reach a Table.
  @spoken_for ~w(host pass look)

  # As long as a TV keeps its saved game (host.js): a key is good for as long as
  # there is something to come back to.
  @key_seconds 12 * 60 * 60

  @doc false
  def child_spec(_opts) do
    children = [
      {Registry, keys: :unique, name: @registry},
      {DynamicSupervisor, strategy: :one_for_one, name: @supervisor},
      Openings
    ]

    %{
      id: __MODULE__,
      start: {Supervisor, :start_link, [children, [strategy: :rest_for_one]]},
      type: :supervisor
    }
  end

  @doc """
  Makes the calling process the TV of a Table.

  `claim` is what the TV sent, trusted for nothing. With the `"code"` and
  `"key"` of a Table that is still there, the TV gets that Table back and
  replaces whoever was its TV. With a genuine key to a Table that has gone,
  because it expired or a deploy ended it, a new Table opens under the same Code
  if nobody else has it, so phones that still hold the Code find their game
  again. Anything else opens a new Table under a drawn Code.
  """
  @spec open(term(), term()) ::
          {:ok, Place.t(), %{code: String.t(), key: String.t()}}
          | {:error, :rate_limited | :busy}
  def open(claim, address) do
    {code, key} = read(claim)

    with :none <- take_back(code, key),
         :ok <- room_for_another(),
         :ok <- Openings.hit(address) do
      with :none <- reopen(code, key), do: open_new(50)
    end
  end

  @doc "Makes the calling process a phone at the Table known by `code`."
  @spec sit(term(), term()) :: {:ok, Place.t()} | {:error, :no_table | :full | :bad_id}
  def sit(code, id) do
    with :ok <- check_id(id),
         {:ok, table} <- find(Code.normalise(code)),
         :ok <- Table.sit(table, id) do
      {:ok, Place.new(table, id)}
    end
  end

  @doc """
  A phone says `msg` to its TV.

  A message that is too big or comes too fast is dropped and the reason given.
  Either way the place comes back, and the next message is spoken from that one.
  """
  @spec say(Place.t(), term()) :: {:ok | {:error, atom()}, Place.t()}
  def say(%Place{who: id} = place, msg) when is_binary(id) do
    with {:ok, msg, place} <- Place.allow(place, msg) do
      {Table.up(place.table, id, msg), place}
    end
  end

  def say(place, _msg), do: {{:error, :not_yours}, place}

  @doc "The TV tells the phone `id`, and only that phone, `msg`. Limited as `say/2` is."
  @spec tell(Place.t(), String.t(), term()) :: {:ok | {:error, atom()}, Place.t()}
  def tell(%Place{who: :tv} = place, id, msg) do
    with {:ok, msg, place} <- Place.allow(place, msg) do
      {Table.down(place.table, id, msg), place}
    end
  end

  def tell(place, _id, _msg), do: {{:error, :not_yours}, place}

  @doc "One of the party's limits, from configuration."
  def limit(name), do: Application.fetch_env!(:thereish, :party) |> Keyword.fetch!(name)

  defp read(%{"code" => code, "key" => key}) when is_binary(key), do: {Code.normalise(code), key}
  defp read(_claim), do: {nil, nil}

  defp check_id(id) when is_binary(id) do
    if Regex.match?(~r/\A[A-Za-z0-9_-]{8,64}\z/, id), do: :ok, else: {:error, :bad_id}
  end

  defp check_id(_id), do: {:error, :bad_id}

  defp find(nil), do: {:error, :no_table}

  defp find(code) do
    case Registry.lookup(@registry, code) do
      [{table, _}] -> {:ok, table}
      [] -> {:error, :no_table}
    end
  end

  defp take_back(code, key) do
    with {:ok, table} <- find(code),
         :ok <- Table.take(table, key) do
      seated(table, code, key)
    else
      _no_table_or_wrong_key -> :none
    end
  end

  defp reopen(code, key) do
    if genuine?(code, key), do: start(code, key), else: :none
  end

  defp open_new(0), do: {:error, :busy}

  defp open_new(tries) do
    code = Code.draw()

    with :none <- if(code in @spoken_for, do: :none, else: start(code, mint(code))) do
      open_new(tries - 1)
    end
  end

  defp start(code, key) do
    name = {:via, Registry, {@registry, code}}

    case DynamicSupervisor.start_child(@supervisor, {Table, name: name, key: key, tv: self()}) do
      {:ok, table} -> seated(table, code, key)
      {:error, {:already_started, _table}} -> :none
    end
  end

  defp seated(table, code, key), do: {:ok, Place.new(table, :tv), %{code: code, key: key}}

  defp room_for_another do
    if Registry.count(@registry) < limit(:tables), do: :ok, else: {:error, :busy}
  end

  # The key is random and signed for its Code. The random part makes it this
  # Table's and no other's; the signature is how a server that has forgotten the
  # Table still knows the TV was given that Code, and did not just ask for it.
  defp mint(code) do
    Phoenix.Token.sign(ThereishWeb.Endpoint, "party key", {code, :crypto.strong_rand_bytes(16)})
  end

  defp genuine?(nil, _key), do: false

  defp genuine?(code, key) do
    match?(
      {:ok, {^code, _random}},
      Phoenix.Token.verify(ThereishWeb.Endpoint, "party key", key, max_age: @key_seconds)
    )
  end
end
