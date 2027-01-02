defmodule ThereishWeb.PartyChannelTest do
  @moduledoc "The messages the browser side in priv/static/party/net/phoenix.js expects."
  use ExUnit.Case, async: false

  import Phoenix.ChannelTest

  alias ThereishWeb.PartySocket

  @endpoint ThereishWeb.Endpoint
  @hop {127, 0, 0, 1}

  setup do
    Thereish.Party.Openings.reset()
    limits = Application.fetch_env!(:thereish, :party)
    on_exit(fn -> Application.put_env(:thereish, :party, limits) end)
    # A refused or replaced channel ends, and is linked to whoever joined it.
    Process.flag(:trap_exit, true)
    :ok
  end

  defp line(browser \\ "203.0.113.5") do
    info = %{peer_data: %{address: @hop}, x_headers: [{"x-forwarded-for", browser}]}
    {:ok, socket} = connect(PartySocket, %{}, connect_info: info)
    socket
  end

  defp tv(claim \\ %{}), do: line() |> subscribe_and_join("party:host", claim)

  defp phone(code, id),
    do: line() |> subscribe_and_join("party:" <> String.downcase(code), %{"id" => id})

  test "a TV and a phone meet" do
    {:ok, table, tv} = tv()
    assert table.code == String.upcase(table.code)
    assert table.url == ThereishWeb.Endpoint.url() <> "/party#" <> table.code

    {:ok, _, phone} = phone(table.code, "ana-secret")
    assert_push "seat", %{id: "ana-secret", online: true}

    push(phone, "up", %{"msg" => %{"t" => "hello"}})
    assert_push "up", %{from: "ana-secret", msg: msg}
    assert Jason.encode!(msg) == ~s({"t":"hello"})

    push(tv, "down", %{"to" => "ana-secret", "msg" => %{"t" => "view"}})
    assert_push "down", %{msg: msg}
    assert Jason.encode!(msg) == ~s({"t":"view"})

    leave(phone)
    assert_push "seat", %{id: "ana-secret", online: false}
  end

  test "a TV that refreshes keeps its Table and the old line closes for good" do
    {:ok, table, old} = tv()
    {:ok, _, _phone} = phone(table.code, "ana-secret")
    assert_push "seat", %{online: true}
    ref = Process.monitor(old.channel_pid)

    {:ok, again, _new} = tv(%{"code" => table.code, "key" => table.key})
    assert again == table
    assert_push "seat", %{id: "ana-secret", online: true}
    assert_push "tv", %{online: true}
    # A `:shutdown` reaches the browser as phx_close, which it does not retry:
    # two TVs with one key must not take turns replacing each other.
    assert_receive {:DOWN, ^ref, _, _, {:shutdown, :replaced}}
  end

  test "refusals carry a reason" do
    {:ok, table, tv} = tv()
    assert {:error, %{reason: "no_table"}} = phone("zzzz", "ana-secret")
    assert {:error, %{reason: "bad_id"}} = phone(table.code, "short")
    assert {:error, %{reason: "bad_id"}} = subscribe_and_join(line(), "party:zzzz", %{})

    ref = push(tv, "dance", %{})
    assert_reply ref, :error, %{reason: "unknown"}
    ref = push(tv, "down", %{"msg" => 1})
    assert_reply ref, :error, %{reason: "unknown"}
    assert Process.alive?(tv.channel_pid)
  end

  test "a phone over a limit is told so, and its line stays up" do
    limits = Application.fetch_env!(:thereish, :party)
    Application.put_env(:thereish, :party, Keyword.put(limits, :phone_messages_per_second, 3))
    {:ok, table, _tv} = tv()
    {:ok, _, phone} = phone(table.code, "ana-secret")

    refs = for n <- 1..6, do: push(phone, "up", %{"msg" => n})
    ref = List.last(refs)
    assert_reply ref, :error, %{reason: "too_fast"}
    assert Process.alive?(phone.channel_pid)
  end

  test "Tables are charged to the browser behind the proxy, not to the proxy" do
    limits = Application.fetch_env!(:thereish, :party)
    Application.put_env(:thereish, :party, Keyword.put(limits, :tables_per_address_per_hour, 1))

    assert {:ok, _, _} = tv()
    assert {:error, %{reason: "rate_limited"}} = tv()
    assert {:ok, _, _} = line("198.51.100.4") |> subscribe_and_join("party:host", %{})
  end

  test "when the Table is gone the line drops, so that the browser asks again" do
    {:ok, table, _tv} = tv()
    [{pid, _}] = Registry.lookup(Thereish.Party.Registry, String.downcase(table.code))
    Process.exit(pid, :kill)
    # The test process stands in for the transport.
    assert_receive %Phoenix.Socket.Broadcast{event: "disconnect"}
  end
end
