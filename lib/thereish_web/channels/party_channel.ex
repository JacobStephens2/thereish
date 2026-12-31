defmodule ThereishWeb.PartyChannel do
  @moduledoc """
  `Thereish.Party` over a socket. A TV joins `party:host`, a phone joins
  `party:<code>`, and everything else is passed on as it came.

  Joins and messages are kept out of the log: they hold keys, phones' ids and
  what people typed.
  """
  use Phoenix.Channel, log_join: false, log_handle_in: false

  use Phoenix.VerifiedRoutes,
    endpoint: ThereishWeb.Endpoint,
    router: ThereishWeb.Router,
    statics: ThereishWeb.static_paths()

  alias Phoenix.Socket.Broadcast
  alias Thereish.Party
  alias Thereish.Rooms.Code

  @impl true
  def join("party:host", claim, socket) do
    case Party.open(claim, socket.assigns.address) do
      {:ok, place, table} ->
        code = Code.shout(table.code)
        reply = %{code: code, key: table.key, url: url(~p"/party") <> "#" <> code}
        {:ok, reply, assign(socket, :place, place)}

      {:error, reason} ->
        refuse(reason)
    end
  end

  def join("party:" <> code, %{"id" => id}, socket) do
    case Party.sit(code, id) do
      {:ok, place} -> {:ok, assign(socket, :place, place)}
      {:error, reason} -> refuse(reason)
    end
  end

  def join(_topic, _params, _socket), do: refuse(:bad_id)

  @impl true
  def handle_in("up", %{"msg" => msg}, socket) do
    socket.assigns.place |> Party.say(msg) |> spoken(socket)
  end

  def handle_in("down", %{"to" => id, "msg" => msg}, socket) do
    socket.assigns.place |> Party.tell(id, msg) |> spoken(socket)
  end

  def handle_in(_event, _payload, socket) do
    {:reply, {:error, %{reason: "unknown"}}, socket}
  end

  @impl true
  def handle_info({:party, :replaced}, socket), do: {:stop, {:shutdown, :replaced}, socket}

  def handle_info({:party, event, payload}, socket) do
    push(socket, event, payload)
    {:noreply, socket}
  end

  # The Table is gone. Dropping the line rather than closing the channel is what
  # makes the client come back and ask again; a closed channel stays closed.
  def handle_info({:DOWN, _ref, :process, _table, _reason}, socket) do
    send(socket.transport_pid, %Broadcast{event: "disconnect"})
    {:noreply, socket}
  end

  def handle_info(_other, socket), do: {:noreply, socket}

  # Only a refusal is answered, so a pointer sending fourteen times a second
  # does not get fourteen replies.
  defp spoken({:ok, place}, socket) do
    socket = assign(socket, :place, place)
    if swollen?(), do: {:noreply, shrink(socket), :hibernate}, else: {:noreply, socket}
  end

  defp spoken({{:error, reason}, place}, socket) do
    {:reply, {:error, %{reason: to_string(reason)}}, assign(socket, :place, place)}
  end

  # Reading one drawing leaves megabytes of garbage here and in the socket's own
  # process, and a phone that then goes quiet would hold on to it all evening.
  defp swollen?, do: self() |> Process.info(:memory) |> elem(1) > 200_000

  defp shrink(socket) do
    send(socket.transport_pid, :garbage_collect)
    socket
  end

  defp refuse(reason), do: {:error, %{reason: to_string(reason)}}
end
