defmodule ThereishWeb.PartyController do
  @moduledoc """
  `/party`, the short address of the party pack.

  The page is plain files that load each other by relative path, so it has to be
  read from inside its own folder. A browser carries the `#CODE` across the
  redirect by itself.
  """
  use ThereishWeb, :controller

  # Not `~p`: in production that would name the digested copy of the page, which
  # browsers are told to keep forever.
  def show(conn, _params), do: redirect(conn, to: "/party/index.html")
end
