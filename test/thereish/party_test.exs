defmodule Thereish.PartyTest do
  @moduledoc """
  The relay, with a process standing in for each screen. Everything a screen
  hears arrives here as `{name, message}`.
  """
  use ExUnit.Case, async: false

  import ExUnit.CaptureLog

  alias Thereish.Party
  alias Thereish.Rooms.Code

  defmodule Screen do
    @moduledoc false
    use GenServer

    def start(name), do: GenServer.start(__MODULE__, {name, self()})
    def run(screen, fun), do: GenServer.call(screen, {:run, fun})

    @impl true
    def init({name, test}), do: {:ok, %{name: name, test: test, place: nil}}

    @impl true
    def handle_call({:run, fun}, _from, state) do
      case fun.(state.place) do
        {:ok, %Party.Place{} = place, table} -> {:reply, table, %{state | place: place}}
        {:ok, %Party.Place{} = place} -> {:reply, :ok, %{state | place: place}}
        {result, %Party.Place{} = place} -> {:reply, result, %{state | place: place}}
        refused -> {:reply, refused, state}
      end
    end

    @impl true
    def handle_info({:DOWN, _, :process, _, _}, state) do
      send(state.test, {state.name, :table_gone})
      {:noreply, state}
    end

    def handle_info({:party, :replaced}, state) do
      send(state.test, {state.name, :replaced})
      {:noreply, state}
    end

    def handle_info({:party, event, payload}, state) do
      payload = payload |> Jason.encode!() |> Jason.decode!(keys: &String.to_atom/1)
      send(state.test, {state.name, event, payload})
      {:noreply, state}
    end
  end

  setup do
    Party.Openings.reset()
    limits = Application.fetch_env!(:thereish, :party)
    on_exit(fn -> Application.put_env(:thereish, :party, limits) end)
    %{limits: limits}
  end

  defp limit(changes) do
    limits = Application.fetch_env!(:thereish, :party)
    Application.put_env(:thereish, :party, Keyword.merge(limits, changes))
  end

  defp screen(name) do
    {:ok, screen} = Screen.start(name)
    on_exit(fn -> Process.exit(screen, :kill) end)
    screen
  end

  defp open(screen, claim \\ %{}, address \\ {203, 0, 113, 5}) do
    Screen.run(screen, fn _ -> Party.open(claim, address) end)
  end

  defp sit(screen, code, id), do: Screen.run(screen, fn _ -> Party.sit(code, id) end)
  defp say(screen, msg), do: Screen.run(screen, &Party.say(&1, msg))
  defp tell(screen, id, msg), do: Screen.run(screen, &Party.tell(&1, id, msg))

  defp switch_off(screen) do
    ref = Process.monitor(screen)
    Process.exit(screen, :kill)
    assert_receive {:DOWN, ^ref, _, _, _}
  end

  defp claim(%{code: code, key: key}), do: %{"code" => code, "key" => key}

  defp end_table(code) do
    [{table, _}] = Registry.lookup(Thereish.Party.Registry, code)
    ref = Process.monitor(table)
    Process.exit(table, :kill)
    assert_receive {:DOWN, ^ref, _, _, _}
    wait_until(fn -> Registry.lookup(Thereish.Party.Registry, code) == [] end)
  end

  defp wait_until(fun, tries \\ 100) do
    cond do
      fun.() -> :ok
      tries == 0 -> flunk("it never happened")
      true -> Process.sleep(5) && wait_until(fun, tries - 1)
    end
  end

  describe "a Table" do
    test "opens under a word and passes what is said between a phone and the TV" do
      tv = screen(:tv)
      phone = screen(:ana)
      table = open(tv)

      assert table.code in Code.words()
      assert byte_size(table.key) >= 32
      assert :ok = sit(phone, String.upcase(table.code), "ana-secret")
      assert_receive {:tv, "seat", %{id: "ana-secret", online: true}}

      assert :ok = say(phone, %{"t" => "hello"})
      assert_receive {:tv, "up", %{from: "ana-secret", msg: %{t: "hello"}}}

      assert :ok = tell(tv, "ana-secret", %{"t" => "view"})
      assert_receive {:ana, "down", %{msg: %{t: "view"}}}
    end

    test "never lets one phone hear another, nor speak as the TV" do
      tv = screen(:tv)
      [ana, ben] = [screen(:ana), screen(:ben)]
      table = open(tv)
      sit(ana, table.code, "ana-secret")
      sit(ben, table.code, "ben-secret")

      tell(tv, "ana-secret", "only for ana")
      say(ana, "only for the tv")
      assert_receive {:ana, "down", %{msg: "only for ana"}}
      assert_receive {:tv, "up", %{msg: "only for the tv"}}

      assert {:error, :not_yours} = tell(ben, "ana-secret", "from ben")
      assert {:error, :not_yours} = say(tv, "as a phone")
      refute_receive {:ben, _, _}, 50
      refute_receive {:ana, _, _}, 1
    end

    test "keeps to itself: a phone at one Table is unknown to the next" do
      [tv, other_tv, ana] = [screen(:tv), screen(:other_tv), screen(:ana)]
      table = open(tv)
      open(other_tv)
      sit(ana, table.code, "ana-secret")

      tell(other_tv, "ana-secret", "wrong table")
      refute_receive {:ana, _, _}, 50
      refute_received {:other_tv, _, _}
    end

    test "turns away a Code nobody has, an id that is not one, and a phone too many" do
      limit(phones_per_table: 2)
      tv = screen(:tv)
      table = open(tv)

      assert {:error, :no_table} = sit(screen(:p), "zzzz", "long-enough")
      assert {:error, :no_table} = sit(screen(:p), "not a code", "long-enough")

      for id <- ["short", String.duplicate("a", 65), "with spaces in", nil, 12_345_678] do
        assert {:error, :bad_id} = sit(screen(:p), table.code, id)
      end

      assert :ok = sit(screen(:one), table.code, "phone-one")
      assert :ok = sit(screen(:two), table.code, "phone-two")
      assert {:error, :full} = sit(screen(:three), table.code, "phone-three")
      assert :ok = sit(screen(:one_again), table.code, "phone-one")
    end

    test "says a phone has gone only when its last line has" do
      [tv, first, second] = [screen(:tv), screen(:first), screen(:second)]
      table = open(tv)
      sit(first, table.code, "ana-secret")
      assert_receive {:tv, "seat", %{online: true}}
      sit(second, table.code, "ana-secret")
      refute_receive {:tv, "seat", _}, 50

      tell(tv, "ana-secret", "both")
      assert_receive {:first, "down", _}
      assert_receive {:second, "down", _}

      switch_off(first)
      refute_receive {:tv, "seat", _}, 50
      switch_off(second)
      assert_receive {:tv, "seat", %{id: "ana-secret", online: false}}
    end

    test "drops the oldest line of a phone that keeps coming back" do
      table = open(screen(:tv))
      for n <- 1..5, do: assert(:ok = sit(screen(n), table.code, "ana-secret"))
      assert_receive {1, :replaced}
      refute_received {2, :replaced}
    end

    test "is never called after an address the page itself uses" do
      claim = fn code ->
        %{"code" => code, "key" => "made up"}
      end

      for word <- ~w(host pass look) do
        assert word in Code.words()
        refute open(screen(:tv), claim.(word)).code == word
      end
    end
  end

  describe "a TV that comes back" do
    test "gets its Table, and who is there and who left while it was away" do
      [tv, ana, ben] = [screen(:tv), screen(:ana), screen(:ben)]
      table = open(tv)
      sit(ana, table.code, "ana-secret")
      sit(ben, table.code, "ben-secret")

      switch_off(tv)
      assert_receive {:ana, "tv", %{online: false}}
      switch_off(ben)
      late = screen(:late)
      sit(late, table.code, "late-secret")
      assert_receive {:late, "tv", %{online: false}}

      assert ^table = open(screen(:tv_again), claim(table))
      assert_receive {:ana, "tv", %{online: true}}
      assert_receive {:tv_again, "seat", %{id: "ana-secret", online: true}}
      assert_receive {:tv_again, "seat", %{id: "late-secret", online: true}}
      assert_receive {:tv_again, "seat", %{id: "ben-secret", online: false}}
    end

    test "takes over from the line it had, which is told and no longer counts" do
      [tv, again, ana] = [screen(:tv), screen(:again), screen(:ana)]
      table = open(tv)
      sit(ana, table.code, "ana-secret")

      assert ^table = open(again, claim(table))
      assert_receive {:tv, :replaced}

      say(ana, "hello")
      assert_receive {:again, "up", %{msg: "hello"}}
      refute_received {:tv, "up", _}

      tell(tv, "ana-secret", "from the old one")
      refute_receive {:ana, "down", _}, 50

      switch_off(tv)
      refute_receive {:ana, "tv", %{online: false}}, 50
    end

    test "with a wrong key gets a new Table and leaves the other alone" do
      [tv, thief] = [screen(:tv), screen(:thief)]
      table = open(tv)
      another = open(screen(:another))

      for key <- ["", "guess", another.key] do
        got = open(thief, %{"code" => table.code, "key" => key})
        refute got.code == table.code
        refute got.key == table.key
      end

      refute_received {:tv, :replaced}
      assert ^table = open(screen(:tv_again), claim(table))
    end

    test "with nonsense gets a new Table" do
      for claim <- [nil, [], %{"code" => 7, "key" => 7}, %{"code" => "cane"}, %{"key" => "k"}] do
        assert %{code: _, key: _} = open(screen(:tv), claim)
      end
    end

    test "after a deploy forgot the Table finds the same Code, if it is free" do
      tv = screen(:tv)
      table = open(tv)
      end_table(table.code)
      assert_receive {:tv, :table_gone}

      assert ^table = open(screen(:again), claim(table))
      assert %{code: other} = open(screen(:thief), %{"code" => table.code, "key" => "guess"})
      refute other == table.code
    end
  end

  test "a Table nobody comes back to ends, and its Code is free" do
    limit(keep_table_ms: 300)
    [tv, ana] = [screen(:tv), screen(:ana)]
    table = open(tv)
    sit(ana, table.code, "ana-secret")

    switch_off(tv)
    again = screen(:again)
    assert ^table = open(again, claim(table))
    refute_receive {:ana, :table_gone}, 400

    switch_off(again)
    assert_receive {:ana, :table_gone}, 2_000
    wait_until(fn -> sit(screen(:p), table.code, "ana-secret") == {:error, :no_table} end)

    refute open(screen(:stranger), %{"code" => table.code, "key" => "guess"}).code == table.code
  end

  describe "limits" do
    test "a phone that sends too fast or too much is refused and can go on" do
      limit(phone_messages_per_second: 5, phone_message_bytes: 100)
      [tv, ana] = [screen(:tv), screen(:ana)]
      sit(ana, open(tv).code, "ana-secret")

      assert {:error, :too_big} = say(ana, String.duplicate("a", 101))
      results = for n <- 1..10, do: say(ana, n)
      assert {:error, :too_fast} in results
      # A busy machine takes long enough for a few more to be allowed.
      assert Enum.count(results, &(&1 == :ok)) in 4..8

      Process.sleep(250)
      assert :ok = say(ana, "later")
      assert_receive {:tv, "up", %{msg: "later"}}
    end

    test "a pointer and a drawing fit inside the real ones" do
      [tv, ana] = [screen(:tv), screen(:ana)]
      sit(ana, open(tv).code, "ana-secret")
      for n <- 1..30, do: assert(:ok = say(ana, %{"x" => n}))
      assert :ok = say(ana, String.duplicate("a", 60_000))
    end

    test "one address opens so many Tables an hour, and a returning TV is not counted" do
      limit(tables_per_address_per_hour: 2)
      table = open(screen(:one))
      open(screen(:two))
      assert {:error, :rate_limited} = open(screen(:three))
      assert ^table = open(screen(:one_again), claim(table))
      assert %{code: _} = open(screen(:elsewhere), %{}, {198, 51, 100, 4})
    end

    test "the hour slides" do
      limit(tables_per_address_per_hour: 1)
      assert :ok = Party.Openings.hit("a", 10_000)
      assert {:error, :rate_limited} = Party.Openings.hit("a", 13_599)
      assert :ok = Party.Openings.hit("a", 13_600)
    end

    test "the server holds so many Tables" do
      limit(tables: Registry.count(Thereish.Party.Registry) + 1)
      open(screen(:one))
      assert {:error, :busy} = open(screen(:two))
    end
  end

  test "a Table that crashes logs no key, no phone's id and nothing anyone typed" do
    [tv, ana] = [screen(:tv), screen(:ana)]
    table = open(tv)
    sit(ana, table.code, "ana-secret")
    [{pid, _}] = Registry.lookup(Thereish.Party.Registry, table.code)

    log =
      capture_log(fn ->
        :sys.terminate(pid, :boom)
        assert_receive {:tv, :table_gone}
      end)

    assert log =~ "terminating"
    refute log =~ "ana-secret"
    refute log =~ table.key

    # The message it was handling, had it been handling one.
    crash = %{message: {:"$gen_cast", {:up, ana, "ana-secret", "typed"}}, log: ["typed"]}
    refute inspect(Party.Table.format_status(crash)) =~ "typed"
  end
end
