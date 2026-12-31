defmodule ThereishWeb.PartySocket do
  @moduledoc """
  The line a TV or a phone of the party pack opens. It carries no account and no
  session: a TV proves itself with its Table's key and a phone with its own id.
  """
  use Phoenix.Socket

  alias ThereishWeb.Plugs.ForwardedAddress

  channel "party:*", ThereishWeb.PartyChannel

  @impl true
  def connect(_params, socket, %{peer_data: peer, x_headers: headers}) do
    {:ok, assign(socket, :address, ForwardedAddress.address(peer.address, headers))}
  end

  @impl true
  def id(_socket), do: nil
end
