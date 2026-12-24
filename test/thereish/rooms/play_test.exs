defmodule Thereish.Rooms.PlayTest do
  @moduledoc """
  The Room's play, driven command by command through `Play.apply/3` and
  asserted on the effects it answers and on the view, never on the six
  modules inside it. No process, no database and no waits: each ask a real
  Room would perform is answered here by the command that answers it.
  """
  use ExUnit.Case, async: true

  alias Thereish.Experiments.Assignment
  alias Thereish.Mask
  alias Thereish.Rooms.Play
  alias Thereish.Rooms.Room

  @now %{ms: 0, at: ~U[2026-10-04 20:00:00Z]}
  @durations %{
    beat: 2_500,
    hold: 0,
    assayer: [slow: 4_000, unavailable: 10_000],
    author: [still_writing: 5_000, deadline: 20_000]
  }
  @members [
    %{name: "Dusk", title: "Dusk", path: "/loops/dusk.mp3"},
    %{name: "Dawn", title: "Dawn", path: "/loops/dawn.mp3"}
  ]
  @seats [%{id: "mara", name: "Mara"}, %{id: "jacob", name: "Jacob"}]
  @three_seats @seats ++ [%{id: "ada", name: "Ada"}]
  @speaker "speaker-token"
  @track %{path: "/media/track.mp3", meta: %{provider: "fake"}}
  @assignment %Assignment{id: "assignment-1", experiment_id: "author_model", arm: :astra}

  # The Page's Assignment with the channel Experiment's Arm beside the
  # Author's, as `Experiments.assign/1` hands one out.
  defp channel(arm) do
    %{@assignment | also: [%Assignment{id: "assignment-2", experiment_id: "channel", arm: arm}]}
  end

  # A Room as full as its Seats, unless `room` says otherwise.
  defp new(opts \\ []) do
    seats = Keyword.get(opts, :seats, @seats)
    room = struct!(%Room{slug: "test", seat_limit: length(seats)}, Keyword.get(opts, :room, %{}))
    durations = Keyword.get(opts, :durations, @durations)
    Play.new(%{room: room, seats: seats}, %{members: @members, durations: durations, now: @now})
  end

  # Applies a command the Room's process would run, answering the asks that
  # a real Room answers with a follow-up command. `written` names the Chronicle
  # Page id each `{:write_chronicle, _}` comes back with. `now` sets the clock.
  defp run(play, command, opts \\ []) do
    {:ok, play, effects} = Play.apply(play, command, opts[:now] || @now)
    follow_up(play, effects, opts)
  end

  defp follow_up(play, effects, opts) do
    Enum.reduce(effects, {play, []}, fn effect, {play, acc} ->
      case answer(effect, opts) do
        nil ->
          {play, acc ++ [effect]}

        command ->
          {play, more} = run(play, command, opts)
          {play, acc ++ [effect | more]}
      end
    end)
  end

  defp answer({:open_page, request, assignment}, opts),
    do: {:page_opened, request, assignment || opts[:assignment] || @assignment, nil}

  defp answer({:look_up_track, page_ref, _gives}, _opts), do: {:track_looked_up, page_ref, nil}

  defp answer({:write_chronicle, _entry}, opts),
    do: opts[:written] && {:chronicle_written, opts[:written]}

  defp answer(_effect, _opts), do: nil

  defp find(effects, tag), do: Enum.find(effects, &(is_tuple(&1) and elem(&1, 0) == tag))
  defp tags(effects), do: Enum.map(effects, &if(is_tuple(&1), do: elem(&1, 0), else: &1))

  defp view(play, viewer \\ nil, token \\ nil, chronicle? \\ false),
    do: Play.view(play, viewer, token, %{now: @now, has_chronicle?: chronicle?})

  defp phase(play), do: view(play).phase

  defp writing(play, opts \\ []) do
    {play, given} = run(play, {:give, "mara", "deep canyon"}, opts)
    {play, opened} = run(play, {:give, "jacob", "echoing wind"}, opts)

    {play, opened} =
      if opts[:start_page], do: run(play, {:start_page, "mara"}, opts), else: {play, opened}

    {:draw_mask, "mara", giving, "deep canyon", _colour} = find(given, :draw_mask)
    {play, opened, giving}
  end

  # Both Gives in, the Author asked and answered. Answers the Play at the
  # Bookends, the Page ref its Foley was asked under and the giving ref its
  # Masks were drawn under.
  defp written(play, opts \\ []) do
    {play, opened, giving} = writing(play, opts)
    {:ask_author, ref, _request, _arm} = find(opened, :ask_author)
    {:start_vamp, page_ref, _gives} = find(opened, :start_vamp)

    {play, _} =
      run(
        play,
        {:author_completed, ref, {:ok, %{bookends: ["lighthouse", "picnic"], meta: %{}}}},
        opts
      )

    {play, page_ref, giving}
  end

  defp bridges(play, a, b, opts \\ []) do
    {play, _} = run(play, {:commit_bridge, "mara", a}, opts)
    run(play, {:commit_bridge, "jacob", b}, opts)
  end

  defp three_bridges(play, [mara, jacob, ada]) do
    {play, _} = bridges(play, mara, jacob)
    run(play, {:commit_bridge, "ada", ada})
  end

  defp verdict(closeness, quip \\ "a quip") do
    {:ok,
     %{closeness: closeness, reasoning: "r", quip: quip, furthest: ["cairn", "cairo"], meta: %{}}}
  end

  defp at(ms), do: %{ms: ms, at: DateTime.add(@now.at, ms, :millisecond)}

  defp assay_reply(effects, result) do
    {:ask_assayer, request_id, _request} = find(effects, :ask_assayer)
    {:assayed, request_id, result}
  end

  # The Verdict lands during the Beat and is applied when the Beat ends.
  defp assayed(play, bridged, closeness, opts) do
    assay_during_beat(play, bridged, verdict(closeness), opts)
  end

  defp assay_during_beat(play, bridged, result, opts) do
    {:timer, :beat, token, _ms} = find(bridged, :timer)
    {play, heard} = run(play, assay_reply(bridged, result), opts)
    {play, beat} = run(play, {:pacing, :beat, token}, opts)
    {play, heard ++ beat}
  end

  defp split_assayed(play, bridged, forward \\ 78) do
    {:ok, grade} = verdict(round((forward + 31) / 2))
    meta = %{forward: forward, reverse: 31, spread: forward - 31, reasoning_reverse: "Apart."}
    assay_during_beat(play, bridged, {:ok, %{grade | meta: meta}}, [])
  end

  # Both Gives in, the Author asked, and that ask failed.
  defp failed_write(play) do
    {play, opened, _giving} = writing(play)
    {:ask_author, ref, _request, _arm} = find(opened, :ask_author)
    {play, _} = run(play, {:author_completed, ref, {:error, "timed out"}})
    play
  end

  # Plays a written Page to a meld.
  defp meld(play, opts \\ []) do
    {play, bridged} = bridges(play, "cairn", "cairn", opts)
    assayed(play, bridged, 95, opts)
  end

  describe "joining" do
    test "a Seat the rules take is inserted before anything else is performed" do
      play = new(seats: [], room: %{seat_limit: 2})

      assert {:ok, play, [{:insert_seat, "mara", "Mara"} | rest]} =
               Play.apply(play, {:seat_joined, "mara", "Mara"}, @now)

      assert :broadcast in rest
      assert [%{id: "mara", name: "Mara"}] = view(play).seats
    end

    test "a full Room refuses the Seat and asks for no insert" do
      assert Play.apply(new(), {:seat_joined, "ada", "Ada"}, @now) == {:error, :room_full}
    end
  end

  describe "Room facts" do
    test "a changed fact is written first, then broadcast, then its effects are performed" do
      {play, _page_ref, _giving} = written(new())

      assert {:ok, play, [{:persist_room, %{speaker: @speaker}}, :broadcast | voiced]} =
               Play.apply(play, {:room_fact, {:claim_speaker, @speaker}}, @now)

      assert {:speak, request, _line} = find(voiced, :speak)
      assert is_reference(request)
      assert view(play, nil, @speaker).speaker?
    end

    test "a fact that changes nothing writes nothing and is not broadcast" do
      {play, _} = run(new(), {:room_fact, {:claim_speaker, @speaker}})

      assert {:ok, ^play, []} = Play.apply(play, {:room_fact, {:claim_speaker, @speaker}}, @now)
    end

    test "a fact that is not persisted is broadcast with no write" do
      assert {:ok, play, [:broadcast]} = Play.apply(new(), {:room_fact, :play_prologue}, @now)
      assert %{reading: _, text: _} = view(play).prologue
    end

    test "skipping the Prologue ends the take playing and is written" do
      {play, _} = run(new(), {:room_fact, :play_prologue})

      assert {:ok, play, [{:persist_room, %{prologue_skipped: true}}, :broadcast]} =
               Play.apply(play, {:room_fact, :skip_prologue}, @now)

      assert view(play).prologue == nil
      assert view(play).prologue_skipped
    end

    test "a music setting the Room does not have is refused" do
      assert Play.apply(new(), {:room_fact, {:set_music, "loud"}}, @now) ==
               {:error, :bad_music_setting}
    end

    test "the music setting reaches what the Room plays" do
      assert view(new()).playing.kind == "repertoire"

      {play, effects} = run(new(), {:room_fact, {:set_music, "off"}})
      assert [{:persist_room, %{music: "off"}}, :broadcast] = effects
      assert view(play).playing == nil
      assert view(play).music == "off"
    end

    test "Full table reaches the Game: the next Page opens on two Bookends" do
      play = new(seats: @three_seats)

      {play, effects} = run(play, {:room_fact, {:set, :full_table, false}})
      assert [{:persist_room, %{full_table: false}}, :broadcast] = effects

      {play, _} = run(play, {:give, "mara", "deep canyon"})
      {play, _} = run(play, {:give, "jacob", "echoing wind"})
      {_play, opened} = run(play, {:give, "ada", "quiet harbour"})

      assert {:open_page, %{count: 2}, nil} = find(opened, :open_page)
    end

    test "flipping Full table mid-Page leaves that Page's Bookends" do
      {play, _page_ref, _giving} = written(new())
      bookends = view(play).bookends

      {play, _} = run(play, {:room_fact, {:set, :full_table, false}})

      assert view(play).full_table == false
      assert view(play).phase == :bridging
      assert view(play).bookends == bookends
    end

    for {full_table, bookends, carried} <- [
          {true, ~w(lantern harbour summit ember grove spire), ~w(cairn beacon cairo)},
          {false, ~w(lantern harbour), ~w(cairn cairo)}
        ] do
      test "an ask with Full table #{full_table} sets the opening, carry and Entry after a flip" do
        full_table = unquote(full_table)
        bookends = unquote(bookends)
        carried = unquote(carried)
        play = new(seats: @three_seats, room: %{full_table: full_table})

        {play, _} = run(play, {:give, "mara", "deep canyon"})
        {play, _} = run(play, {:give, "jacob", "echoing wind"})
        {play, opened} = run(play, {:give, "ada", "quiet harbour"})
        assert {:ask_author, ref, %{count: count}, _arm} = find(opened, :ask_author)
        assert count == length(bookends)

        {play, flipped} = run(play, {:room_fact, {:toggle, :full_table}})
        assert [{:persist_room, %{full_table: enabled}}, :broadcast] = flipped
        assert enabled == not full_table
        assert view(play).full_table == enabled

        {play, _} =
          run(play, {:author_completed, ref, {:ok, %{bookends: bookends, meta: %{}}}})

        assert view(play).bookends == bookends

        {play, bridged} = three_bridges(play, ~w(cairn beacon cairo))
        {play, _} = assayed(play, bridged, 10, [])
        {play, _} = run(play, {:next_attempt, "mara"})
        assert view(play).bookends == carried
        assert view(play).full_table == enabled

        {play, bridged} = three_bridges(play, ~w(candle candle candle))
        {_play, closed} = assayed(play, bridged, 95, written: "page-1")

        assert {:write_chronicle, %{page: %{bookends: ^bookends, full_table: ^full_table}}} =
                 find(closed, :write_chronicle)
      end
    end
  end

  describe "the Speaker's Next and Never" do
    setup do
      {play, _} = run(new(), {:room_fact, {:claim_speaker, @speaker}})
      %{play: play}
    end

    test "are ignored from a device that does not hold the Speaker", %{play: play} do
      for press <- [:next, :never], token <- ["another-token", nil] do
        assert {:ok, ^play, []} = Play.apply(play, {press, token}, @now)
      end
    end

    test "Next draws another member and is broadcast", %{play: play} do
      playing = view(play, nil, @speaker).playing

      assert {:ok, play, effects} = Play.apply(play, {:next, @speaker}, @now)
      assert List.last(effects) == :broadcast
      refute view(play, nil, @speaker).playing.path == playing.path
    end

    test "Never records the member and is broadcast", %{play: play} do
      %{path: path} = view(play, nil, @speaker).playing

      assert {:ok, play, effects} = Play.apply(play, {:never, @speaker}, @now)
      assert {:record_never, ^path} = find(effects, :record_never)
      assert List.last(effects) == :broadcast
      refute view(play, nil, @speaker).playing.path == path
    end
  end

  describe "the view" do
    test "merges the Game's view, Pacing's waits, the Room facts and what is playing" do
      {play, _page_ref, _giving} = written(new(room: %{quips: false}))

      view = view(play, "mara", "a-token", true)

      assert view.phase == :bridging
      assert view.bookends == ["lighthouse", "picnic"]
      assert %{author_step: nil, assayer_step: nil, can_advance?: false} = view
      assert view.quips == false
      assert view.speaker? == false
      assert view.playing.kind == "repertoire"
      assert view.has_chronicle? == true
    end

    test "answers whether this device holds the Speaker, and never a device token" do
      {play, _} = run(new(), {:room_fact, {:claim_speaker, @speaker}})

      assert view(play, "mara", @speaker).speaker?
      refute view(play, "jacob", "another-token").speaker?
      assert view(play, nil, nil).speaker_claimed?

      for token <- [@speaker, "another-token", nil] do
        view = view(play, nil, token)

        for key <- [:speaker, :device_token, :voice, :house_loop_only],
            do: refute(Map.has_key?(view, key))

        refute Jason.encode!(view) =~ @speaker
      end
    end
  end

  describe "a whole Page" do
    test "Gives, the Author's answer, Bridges, the Beat, the Verdict, the close and its write" do
      play = new()
      assert phase(play) == :giving

      {play, given} = run(play, {:give, "mara", "deep canyon"})
      assert :broadcast in given
      assert {:draw_mask, "mara", _giving, "deep canyon", _colour} = find(given, :draw_mask)

      {play, opened} = run(play, {:give, "jacob", "echoing wind"})
      assert {:open_page, %{gives: [_, _]} = request, nil} = find(opened, :open_page)
      assert {:ask_author, ref, ^request, :astra} = find(opened, :ask_author)
      assert phase(play) == :writing

      {play, answered} =
        run(
          play,
          {:author_completed, ref, {:ok, %{bookends: ["lighthouse", "picnic"], meta: %{}}}}
        )

      assert :broadcast in answered
      assert view(play).bookends == ["lighthouse", "picnic"]

      {play, bridged} = bridges(play, "cairn", "cairn")
      assert {:ask_assayer, _request_id, %{bridges: _}} = find(bridged, :ask_assayer)
      assert phase(play) == :assaying

      # The Verdict is held for the Beat, then applied.
      {:timer, :beat, token, 2_500} = find(bridged, :timer)
      {play, heard} = run(play, assay_reply(bridged, verdict(95)))
      assert find(heard, :write_chronicle) == nil
      assert phase(play) == :assaying

      {play, closed} = run(play, {:pacing, :beat, token}, written: "page-1")
      assert phase(play) == :closed

      assert {:write_chronicle, entry} = find(closed, :write_chronicle)
      assert entry.assignment == @assignment
      assert entry.opened_at == @now.at
      assert entry.melded?

      # A Track landing after the close goes onto the written Page.
      {:start_vamp, page_ref, _gives} = find(opened, :start_vamp)
      {_play, late} = run(play, {:scored, page_ref, {:ok, @track}})
      assert {:write_page, "page-1", {:music, _meta}} = find(late, :write_page)
    end

    test "a score after a normal Page turn writes to its Chronicle Page and leaves the current Track playing" do
      {play, old_ref, _giving} = written(new())
      {play, _effects} = meld(play, written: "page-1")
      {play, _effects} = run(play, {:next_page, "mara", @members})
      {play, new_ref, _giving} = written(play)

      current_track = %{@track | path: "/media/second-track.mp3"}
      {play, _effects} = run(play, {:scored, new_ref, {:ok, current_track}})
      {play, late} = run(play, {:scored, old_ref, {:ok, @track}})

      assert {:write_page, "page-1", {:music, %{path: "/media/track.mp3"}}} =
               find(late, :write_page)

      assert %{kind: "track", path: "/media/second-track.mp3"} = view(play).playing
    end

    test "a refused command answers the Game's reason" do
      assert Play.apply(new(), {:commit_bridge, "mara", "cairn"}, @now) ==
               {:error, :not_bridging}
    end

    test "a superseded Author's answer changes nothing" do
      {play, _} = run(new(), {:give, "mara", "deep canyon"})
      {play, _} = run(play, {:give, "jacob", "echoing wind"})

      assert {:ok, ^play, []} =
               Play.apply(
                 play,
                 {:author_completed, make_ref(), {:ok, %{bookends: ["a", "b"]}}},
                 @now
               )
    end
  end

  describe "the Nudge, the Call and the Reaction (#200)" do
    test "a Nudge reaches the Game and asks the Room for nothing but a broadcast" do
      {play, _page_ref, _giving} = written(new())

      {play, nudged} = run(play, {:nudge, "mara", "beacon"})

      assert nudged == [:broadcast]
      assert [%{seat_id: "mara", word: "beacon", attempt: 1}] = view(play).nudges
      assert view(play, "mara").your_nudges_left == 0
    end

    test "the Assayer is never told a Nudge" do
      {play, _page_ref, _giving} = written(new())
      {play, _nudged} = run(play, {:nudge, "mara", "beacon"})
      {_play, bridged} = bridges(play, "cairn", "cairo")

      assert {:ask_assayer, _request_id, request} = find(bridged, :ask_assayer)
      refute inspect(request) =~ "beacon"
    end

    test "a Call reaches the Game inside the Beat and is refused outside it" do
      {play, _page_ref, _giving} = written(new())

      assert Play.apply(play, {:call, "mara", :close}, @now) == {:error, :call_window_closed}

      {play, _bridged} = bridges(play, "cairn", "cairo")
      {play, called} = run(play, {:call, "mara", "almost"})

      assert called == [:broadcast]
      assert [%{seat_id: "mara", band: :almost}] = view(play).calls
    end

    test "a Reaction reaches the Game at the reveal" do
      {play, _page_ref, _giving} = written(new())
      {play, bridged} = bridges(play, "cairn", "cairo")
      {play, _revealed} = assayed(play, bridged, 83, [])

      {play, reacted} = run(play, {:react, "mara", "ooh"})

      assert reacted == [:broadcast]
      assert [%{seat_id: "mara", reaction: :ooh}] = view(play).reactions
    end
  end

  describe "the Page's Assignment" do
    test "from the Page's opening reaches its Entry at the close and its Bookends tap's write" do
      {play, _page_ref, _giving} = written(new())

      {play, closed} = meld(play, written: "page-1")
      assert {:write_chronicle, %{assignment: @assignment}} = find(closed, :write_chronicle)

      {_play, tapped} = run(play, {:tap_bookends, "mara", "great"})

      assert {:write_page, "page-1", {:bookends_tap, %{label: "great", assignment: @assignment}}} =
               find(tapped, :write_page)
    end
  end

  describe "the channel Experiment's Arm" do
    test "turning Nudges off preserves this Page's allowance and chips, then takes effect" do
      {play, _page_ref, _giving} = written(new())
      {play, _} = run(play, {:nudge, "mara", "beacon"})
      {play, _} = run(play, {:room_fact, {:toggle, :nudges}})

      refute view(play).nudges_enabled?
      assert [%{word: "beacon"}] = view(play).nudges
      assert view(play, "jacob").may.nudge
      assert {:ok, _play, _effects} = Play.apply(play, {:nudge, "jacob", "signal"}, @now)

      {play, _} = meld(play, written: "page-1")
      {play, _} = run(play, {:next_page, "mara", @members})
      {play, _page_ref, _giving} = written(play)

      assert view(play).nudges == []
      assert Play.apply(play, {:nudge, "mara", "beacon"}, @now) == {:error, :nudges_off}

      {play, _} = run(play, {:room_fact, {:toggle, :nudges}})
      assert Play.apply(play, {:nudge, "mara", "beacon"}, @now) == {:error, :nudges_off}

      {play, _} = meld(play, written: "page-2")
      {play, _} = run(play, {:next_page, "mara", @members})
      {play, _page_ref, _giving} = written(play, assignment: channel(:nudge_on))

      assert view(play, "mara").your_nudges_left == 1
      assert view(play, "mara").may.nudge
    end

    test "retrying the Author keeps the Page's original Nudge budget" do
      {play, _} = run(new(), {:give, "mara", "deep canyon"})
      {play, opened} = run(play, {:give, "jacob", "echoing wind"})
      {:ask_author, ref, _request, _arm} = find(opened, :ask_author)

      {play, _} = run(play, {:author_completed, ref, {:error, :unavailable}})
      {play, _} = run(play, {:room_fact, {:toggle, :nudges}})
      {play, retried} = run(play, {:retry_author, "mara"})
      {:ask_author, retry_ref, _request, _arm} = find(retried, :ask_author)

      {play, _} =
        run(
          play,
          {:author_completed, retry_ref, {:ok, %{bookends: ["lighthouse", "picnic"], meta: %{}}}}
        )

      refute view(play).nudges_enabled?
      assert view(play, "mara").may.nudge
    end

    test "a Room with Nudges off gives its next Page no budget, even with an on Arm" do
      {play, _page_ref, _giving} =
        written(new(room: %{nudges: false}), assignment: channel(:nudge_on))

      assert view(play, "mara").your_nudges_left == 0
      refute view(play, "mara").may.nudge
      assert Play.apply(play, {:nudge, "mara", "beacon"}, @now) == {:error, :nudges_off}
    end

    test "on its off Arm leaves the Page with no Nudge to spend" do
      {play, _page_ref, _giving} = written(new(), assignment: channel(:nudge_off))

      assert view(play, "mara").your_nudges_left == 0
      refute view(play, "mara").may.nudge
      assert Play.apply(play, {:nudge, "mara", "beacon"}, @now) == {:error, :nudges_off}
    end

    test "on its on Arm leaves the configured budget alone" do
      {play, _page_ref, _giving} = written(new(), assignment: channel(:nudge_on))

      assert view(play, "mara").your_nudges_left == 1
      assert view(play, "mara").may.nudge
    end

    test "is not read off the Author's Arm, which says nothing about it" do
      {play, _page_ref, _giving} = written(new())

      assert view(play, "mara").your_nudges_left == 1
    end

    test "a Page the Experiment assigned nothing gets the configured budget back" do
      {play, _page_ref, _giving} = written(new(), assignment: channel(:nudge_off))
      refute view(play, "mara").may.nudge

      {play, _} = meld(play, assignment: channel(:nudge_off), written: "page-1")
      {play, _} = run(play, {:next_page, "mara", @members})

      # The Page after it is handed an Assignment with no channel Arm at all —
      # a lost row, or the default a rescue hands back — so it plays the
      # configured budget rather than inheriting the Arm before it.
      {play, _page_ref, _giving} = written(play)

      assert view(play, "mara").your_nudges_left == 1
      assert view(play, "mara").may.nudge
    end
  end

  describe "a turned Page" do
    for order <- [:before_current, :after_current] do
      test "old Bookends delivered #{order} cannot become the next Page's clip" do
        {play, _page_ref, _giving} = written(new())
        {play, claimed} = run(play, {:room_fact, {:claim_speaker, @speaker}})
        {:speak, old, "lighthouse. picnic"} = find(claimed, :speak)
        {play, _} = meld(play)
        {play, _} = run(play, {:next_page, "mara", @members}, written: "page-1")
        {play, _} = run(play, {:room_fact, {:release_speaker, @speaker}})
        {play, _page_ref, _giving} = written(play)
        {play, claimed} = run(play, {:room_fact, {:claim_speaker, @speaker}})
        {:speak, current, _line} = find(claimed, :speak)
        refute old == current

        if unquote(order) == :before_current do
          assert {:ok, ^play, [{:log, :warning, _}]} =
                   Play.apply(play, {:voice_spoken, old, {:ok, %{audio: "old"}}}, @now)

          assert {:error, :not_found} = Play.clip(play, 1, :bookends)
        end

        assert {play, [{:broadcast, {:bookends_ready, 1}}]} =
                 run(play, {:voice_spoken, current, {:ok, %{audio: "current"}}})

        if unquote(order) == :after_current do
          assert {:ok, ^play, [{:log, :warning, _}]} =
                   Play.apply(play, {:voice_spoken, old, {:ok, %{audio: "old"}}}, @now)
        end

        assert {:ok, "current", :mp3} = Play.clip(play, 1, "bookends")
        assert is_binary(Jason.encode!(view(play)))
      end
    end

    test "a Page whose Entry Pages held is still written, with what was held for it" do
      {play, _} = run(new(), {:room_fact, {:claim_speaker, @speaker}})
      {play, _page_ref, giving} = written(play)

      # With a Speaker, the Verdict is spoken, so the close waits for it.
      {play, closed} = meld(play)
      assert {:speak, request, _line} = find(closed, :speak)
      assert find(closed, :write_chronicle) == nil

      {play, tapped} = run(play, {:tap_bookends, "mara", "great"})
      assert find(tapped, :write_page) == nil

      {play, turned} = run(play, {:next_page, "mara", @members}, written: "page-1")

      # The held write lands first, and the tap it releases, before the turn
      # is broadcast.
      assert [:write_chronicle, :write_page | _] = tags(turned)

      assert {:write_page, "page-1", {:bookends_tap, %{label: "great"}}} =
               find(turned, :write_page)

      assert phase(play) == :giving

      # The turned Page's Gives still name it; the new Gives do not.
      {play, landed} =
        run(play, {:mask_landed, "mara", giving, %Mask{url: "/m.png", meta: %{}}})

      assert {:write_page, "page-1", {:mask, "mara", _mask}} = find(landed, :write_page)
      assert view(play, "mara").your_mask == nil

      {play, spoken} = run(play, {:voice_spoken, request, {:ok, %{audio: "late"}}})
      assert find(spoken, :write_chronicle) == nil

      {_play, given} = run(play, {:give, "mara", "harbour"})
      assert {:draw_mask, "mara", new_giving, _give, _colour} = find(given, :draw_mask)
      refute new_giving == giving
    end

    test "an unacknowledged turn releases no FIFO and cannot bind it to the next Page" do
      {play, _} = run(new(), {:room_fact, {:claim_speaker, @speaker}})
      {play, old_ref, giving} = written(play)
      {play, _} = meld(play)
      {play, _} = run(play, {:tap_bookends, "mara", "great"})

      {play, turned} = run(play, {:next_page, "mara", @members})
      assert [:write_chronicle | _] = tags(turned)
      assert find(turned, :write_page) == nil
      assert {:error, :page_open} = Play.apply(play, {:next_page, "mara", @members}, @now)

      {play, _} = run(play, {:room_fact, {:release_speaker, @speaker}})
      {play, _ref, _giving} = written(play)
      {play, closed} = meld(play, written: "page-2")
      assert {:write_chronicle, _} = find(closed, :write_chronicle)
      assert find(closed, :write_page) == nil

      {play, landed} = run(play, {:mask_landed, "mara", giving, %Mask{url: "/old", meta: %{}}})
      assert find(landed, :write_page) == nil
      {_play, scored} = run(play, {:scored, old_ref, {:ok, @track}})
      assert find(scored, :write_page) == nil
    end
  end

  describe "results that land while Pages holds the Entry" do
    for outcome <- [:ok, :error] do
      test "old Page completions cannot release Attempt 1's Entry before its current #{outcome}" do
        {play, _} = run(new(), {:room_fact, {:claim_speaker, @speaker}})
        {play, _page_ref, _giving} = written(play)
        {play, closed} = meld(play)
        {:speak, old, _line} = find(closed, :speak)

        {play, turned} = run(play, {:next_page, "mara", @members}, written: "page-1")
        assert [:write_chronicle | _] = tags(turned)
        {play, _page_ref, _giving} = written(play)
        {play, closed} = meld(play)
        {:speak, current, _line} = find(closed, :speak)
        refute old == current
        assert find(closed, :write_chronicle) == nil
        {play, tapped} = run(play, {:tap_bookends, "mara", "great"})
        assert find(tapped, :write_page) == nil

        old_failure = %{"provider" => "old-page", "failure" => "old failure"}

        for request <- [old, make_ref()],
            result <- [{:ok, %{audio: "old"}}, {:error, old_failure}] do
          assert {:ok, ^play, effects} =
                   Play.apply(play, {:voice_spoken, request, result}, @now)

          assert Enum.all?(effects, &match?({:log, _, _}, &1))
          assert {:error, :not_found} = Play.clip(play, 1, :verdict)
        end

        failure = %{"provider" => "current-page", "failure" => "current failure"}

        result =
          if unquote(outcome) == :ok,
            do: {:ok, %{audio: "current", meta: %{provider: "current-page"}}},
            else: {:error, failure}

        {play, completed} = run(play, {:voice_spoken, current, result}, written: "page-2")
        {:write_chronicle, entry} = find(completed, :write_chronicle)
        assert [%{number: 1, verdicts: [%{voice_meta: meta}]}] = entry.attempts
        assert meta["provider"] == "current-page"

        if unquote(outcome) == :ok do
          assert [:write_chronicle, :write_page, :broadcast] = tags(completed)
          assert List.last(completed) == {:broadcast, {:voice_ready, 1}}
          assert {:ok, "current", :mp3} = Play.clip(play, 1, :verdict)
        else
          assert [:log, :write_chronicle, :write_page] = tags(completed)
          assert meta == failure
        end

        assert {:write_page, "page-2", {:bookends_tap, %{label: "great"}}} =
                 find(completed, :write_page)

        for request <- [old, current],
            duplicate <- [{:ok, %{audio: "duplicate"}}, {:error, old_failure}] do
          assert {:ok, ^play, effects} =
                   Play.apply(play, {:voice_spoken, request, duplicate}, @now)

          assert Enum.all?(effects, &match?({:log, _, _}, &1))
        end
      end
    end

    test "an earlier Attempt's Verdict failure keeps its metadata without releasing the latest Entry" do
      {play, _} = run(new(), {:room_fact, {:claim_speaker, @speaker}})
      {play, _page_ref, _giving} = written(play)
      {play, bridged} = bridges(play, "cairn", "cairo")
      {play, revealed} = assayed(play, bridged, 10, [])
      {:speak, earlier, _line} = find(revealed, :speak)

      {play, _} = run(play, {:next_attempt, "mara"})
      {play, bridged} = bridges(play, "echo", "echo")
      {play, closed} = assayed(play, bridged, 95, [])
      {:speak, latest, _line} = find(closed, :speak)
      assert find(closed, :write_chronicle) == nil

      earlier_meta = %{"provider" => "earlier", "failure" => "timeout"}
      {play, effects} = run(play, {:voice_spoken, earlier, {:error, earlier_meta}})
      assert [{:log, :warning, _}] = effects
      assert {:error, :not_found} = Play.clip(play, 2, :verdict)

      {_play, completed} =
        run(play, {:voice_spoken, latest, {:ok, %{audio: "latest", meta: %{provider: "latest"}}}},
          written: "page-1"
        )

      assert [{:write_chronicle, entry}, {:broadcast, {:voice_ready, 2}}] = completed

      assert [
               %{number: 1, verdicts: [%{voice_meta: ^earlier_meta}]},
               %{number: 2, verdicts: [%{voice_meta: %{"provider" => "latest"}}]}
             ] = entry.attempts
    end

    test "a Bookends tap and a Track are written onto that Page, in the order they landed" do
      {play, _} = run(new(), {:room_fact, {:claim_speaker, @speaker}})
      {play, page_ref, _giving} = written(play)
      {play, closed} = meld(play)
      {:speak, request, _line} = find(closed, :speak)

      {play, tapped} = run(play, {:tap_bookends, "jacob", "flat"})
      {play, scored} = run(play, {:scored, page_ref, {:ok, @track}})
      assert find(tapped ++ scored, :write_page) == nil

      {_play, spoken} =
        run(play, {:voice_spoken, request, {:ok, %{audio: "mp3", meta: %{}}}}, written: "page-1")

      assert [
               {:write_chronicle, entry},
               {:write_page, "page-1", {:bookends_tap, %{label: "flat"}}},
               {:write_page, "page-1", {:music, %{path: "/media/track.mp3"}}},
               {:broadcast, {:voice_ready, 1}}
             ] = spoken

      assert [%{verdicts: [%{voice_meta: %{"provider" => _}}]}] = entry.attempts
    end

    test "a write that failed releases nothing: the results held for it stay held" do
      {play, _} = run(new(), {:room_fact, {:claim_speaker, @speaker}})
      {play, _page_ref, _giving} = written(play)
      {play, closed} = meld(play)
      {:speak, request, _line} = find(closed, :speak)
      {play, _} = run(play, {:tap_bookends, "jacob", "flat"})

      {_play, spoken} = run(play, {:voice_spoken, request, {:error, %{"failure" => "x"}}})
      assert {:write_chronicle, _entry} = find(spoken, :write_chronicle)
      assert find(spoken, :write_page) == nil
    end
  end

  describe "a reset of Gives" do
    test "after the Author has answered, it is refused and leaves that Page's music alone" do
      {play, page_ref, _giving} = written(new())

      assert {:error, :not_writing} = Play.apply(play, {:reset_gives, "mara"}, @now)

      {play, vamped} = run(play, {:vamped, page_ref, {:ok, %{path: "/media/vamp.mp3"}}})
      assert :broadcast in vamped
      assert view(play).vamp.path == "/media/vamp.mp3"
    end

    test "after the Author has answered, it leaves that Page's times alone" do
      {play, _page_ref, _giving} = written(new())
      later = %{ms: 60_000, at: DateTime.add(@now.at, 60)}

      assert {:error, :not_writing} = Play.apply(play, {:reset_gives, "jacob"}, later)

      {_play, closed} = meld(play, written: "page-1")
      {:write_chronicle, entry} = find(closed, :write_chronicle)
      assert entry.opened_at == @now.at
      assert length(entry.gives) == 2
      assert Enum.all?(entry.gives, &(&1.arrived_at == @now.at))
    end

    test "before the Author has failed, New Gives is refused and the Author is still waited on" do
      {play, _} = run(new(), {:give, "mara", "deep canyon"})
      {play, opened} = run(play, {:give, "jacob", "echoing wind"})
      {:ask_author, ref, _request, :astra} = find(opened, :ask_author)
      {:start_vamp, page_ref, _gives} = find(opened, :start_vamp)

      assert {:error, :not_failed} = Play.apply(play, {:reset_gives, "mara"}, @now)
      assert {:error, :not_failed} = Play.apply(play, {:reset_gives, "jacob"}, @now)

      assert phase(play) == :writing
      assert view(play, "mara").your_give == "deep canyon"
      assert view(play, "jacob").your_give == "echoing wind"
      assert view(play).gives_in == 2
      assert view(play).author_step == :writing
      refute view(play, "mara").may.reset_gives

      {play, _} =
        run(
          play,
          {:author_completed, ref, {:ok, %{bookends: ["lighthouse", "picnic"], meta: %{}}}}
        )

      assert phase(play) == :bridging
      assert view(play).bookends == ["lighthouse", "picnic"]

      {play, _vamped} = run(play, {:vamped, page_ref, {:ok, %{path: "/media/vamp.mp3"}}})
      assert view(play).vamp.path == "/media/vamp.mp3"
    end

    test "New Gives keep the Page's Assignment and ask under the latest Full table fact" do
      {play, _} = run(new(), {:give, "mara", "deep canyon"})
      {play, opened} = run(play, {:give, "jacob", "echoing wind"})
      assert {:ask_author, ref, %{count: 4}, _arm} = find(opened, :ask_author)
      {play, _} = run(play, {:author_completed, ref, {:error, "timed out"}})
      {play, _} = run(play, {:room_fact, {:set, :full_table, false}})
      {play, _} = run(play, {:reset_gives, "mara"})
      {play, _} = run(play, {:give, "mara", "harbour"})
      {_play, opened} = run(play, {:give, "jacob", "lantern"})

      assert {:open_page, %{count: 2}, @assignment} = find(opened, :open_page)
    end
  end

  describe "Try again for one set of Gives" do
    test "a deadline stops only its Author, then Try again starts before the old work stops" do
      {play, opened, giving} = writing(new())

      assert [
               {:open_page, request, nil},
               {:timer, :author, writing, 5_000},
               {:ask_author, ref, request, :astra} | _
             ] = opened

      {:start_vamp, page, _} = find(opened, :start_vamp)
      refute ref in [page, giving]

      assert {:error, :not_failed} = Play.apply(play, {:retry_author, "mara"}, @now)
      assert {:error, :not_failed} = Play.apply(play, {:reset_gives, "mara"}, @now)

      {play, [{:timer, :author, deadline, 15_000}, :broadcast]} =
        run(play, {:pacing, :author, writing}, now: at(5_000))

      assert view(play).author_step == :still_writing

      assert {:ok, play, [:broadcast, {:shutdown_author, ^ref}]} =
               Play.apply(play, {:pacing, :author, deadline}, at(20_000))

      assert view(play).author_failure == "timed out"
      assert view(play).author_step == nil
      assert {:ok, ^play, []} = Play.apply(play, {:pacing, :author, deadline}, at(20_001))

      {play, retried} = run(play, {:retry_author, "mara"}, now: at(21_000))

      assert [
               {:open_page, ^request, @assignment},
               {:timer, :author, fresh, 5_000},
               {:ask_author, retry, ^request, :astra} | _
             ] = retried

      {:start_vamp, new_page, _} = find(retried, :start_vamp)
      refute retry in [ref, page, giving, new_page]
      refute new_page == page
      assert Enum.take(retried, -2) == [{:shutdown_author, ref}, {:shutdown_page, page}]
      refute find(retried, :shutdown_giving)

      stale = {:author_completed, ref, {:ok, %{bookends: ~w(ice fire), meta: %{}}}}
      assert {:ok, ^play, []} = Play.apply(play, stale, at(21_001))
      assert {:ok, ^play, []} = Play.apply(play, {:pacing, :author, writing}, at(21_002))
      assert {:ok, ^play, []} = Play.apply(play, {:pacing, :author, deadline}, at(21_003))

      answer = {:author_completed, retry, {:ok, %{bookends: ~w(lantern picnic), meta: %{}}}}
      assert {:ok, written, [:broadcast]} = Play.apply(play, answer, at(22_000))
      assert view(written).bookends == ~w(lantern picnic)
      assert {:ok, ^written, []} = Play.apply(written, answer, at(22_001))
      assert {:ok, ^written, []} = Play.apply(written, {:pacing, :author, fresh}, at(26_000))
    end

    test "New Gives retire the last Author, newest Page first, then the giving" do
      {play, opened, giving} = writing(new())
      {:ask_author, ref, _, _} = find(opened, :ask_author)
      {:start_vamp, first, _} = find(opened, :start_vamp)
      {play, [:broadcast]} = run(play, {:author_completed, ref, {:error, "declined"}})
      assert view(play).author_failure == "declined"

      {play, retried} = run(play, {:retry_author, "jacob"})
      {:ask_author, retry, _, _} = find(retried, :ask_author)
      {:start_vamp, second, _} = find(retried, :start_vamp)
      assert Enum.take(retried, -2) == [{:shutdown_author, ref}, {:shutdown_page, first}]

      {play, _} = run(play, {:author_completed, retry, {:error, "declined again"}})
      assert {:error, :retries_spent} = Play.apply(play, {:retry_author, "mara"}, @now)

      assert {:ok, reset,
              [
                :broadcast,
                {:shutdown_author, ^retry},
                {:shutdown_page, ^second},
                {:shutdown_page, ^first},
                {:shutdown_giving, ^giving}
              ]} =
               Play.apply(play, {:reset_gives, "jacob"}, @now)

      assert phase(reset) == :giving
    end

    test "Try again takes the Room fact afresh and only its own answer writes the Page" do
      play = new(seats: @three_seats, room: %{seat_limit: 4})
      {play, _} = run(play, {:give, "mara", "deep canyon"})
      {play, _} = run(play, {:give, "jacob", "echoing wind"})
      {play, _} = run(play, {:give, "ada", "quiet harbour"})
      {play, started} = run(play, {:start_page, "mara"})
      assert {:ask_author, ref, %{count: 6, gives: gives}, _arm} = find(started, :ask_author)

      {play, _} = run(play, {:seat_joined, "wren", "Wren"})
      {play, _} = run(play, {:author_completed, ref, {:error, "timed out"}})
      {play, _} = run(play, {:room_fact, {:set, :full_table, false}})
      {play, retried} = run(play, {:retry_author, "mara"})

      assert {:ask_author, retry_ref, %{count: 2, gives: ^gives}, _arm} =
               find(retried, :ask_author)

      refute retry_ref == ref

      {play, _} = run(play, {:room_fact, {:set, :full_table, true}})

      stale =
        {:author_completed, ref,
         {:ok, %{bookends: ~w(lantern harbour summit ember grove spire), meta: %{}}}}

      assert {:ok, ^play, []} = Play.apply(play, stale, @now)
      assert phase(play) == :writing

      bookends = ~w(cliff wax)
      meta = %{model: "retry-author"}
      answer = %{bookends: bookends, from: ["Mara", "Jacob"], meta: meta}
      {play, _} = run(play, {:author_completed, retry_ref, {:ok, answer}})
      assert view(play).bookends == bookends
      assert view(play).full_table
      assert view(play, "wren").late?

      {play, bridged} = three_bridges(play, ~w(candle candle candle))
      {_play, closed} = assayed(play, bridged, 95, written: "page-1")
      assert {:write_chronicle, %{page: page}} = find(closed, :write_chronicle)
      assert %{bookends: ^bookends, full_table: false, meta: ^meta} = page
      assert Enum.map(page.origins, & &1.seat_id) == ["mara", "jacob"]
    end

    test "the first ask is shared, a later failure refuses another, and New Gives restores it" do
      play = failed_write(new())
      assert view(play, "mara").may.retry_author
      assert view(play, "jacob").may.retry_author
      assert view(play, "jacob").may.reset_gives

      {play, retried} = run(play, {:retry_author, "jacob"})
      assert {:ask_author, ref, request, :astra} = find(retried, :ask_author)

      assert Enum.map(request.gives, & &1.give) == ["deep canyon", "echoing wind"]
      assert view(play).author_failure == nil
      assert phase(play) == :writing

      {play, _} = run(play, {:author_completed, ref, {:error, "timed out"}})
      refute view(play, "mara").may.retry_author
      refute view(play, "jacob").may.retry_author
      assert view(play, "mara").may.reset_gives
      assert {:error, :retries_spent} = Play.apply(play, {:retry_author, "mara"}, @now)
      assert view(play).gives_in == 2
      assert view(play, "mara").your_give == "deep canyon"

      {play, _} = run(play, {:reset_gives, "mara"})
      assert phase(play) == :giving
      assert view(play).gives_in == 0

      play = failed_write(play)
      assert view(play, "jacob").may.retry_author
      {_play, again} = run(play, {:retry_author, "mara"})
      assert {:ask_author, _ref, _request, :astra} = find(again, :ask_author)
    end

    test "how many Try agains is the retry count kept with the Author's escalation times" do
      twice = %{@durations | author: Keyword.put(@durations.author, :retries, 2)}
      play = failed_write(new(durations: twice))

      {play, first} = run(play, {:retry_author, "mara"})
      {:ask_author, ref, _request, _arm} = find(first, :ask_author)
      {play, _} = run(play, {:author_completed, ref, {:error, "timed out"}})
      assert view(play, "jacob").may.retry_author

      {play, second} = run(play, {:retry_author, "jacob"})
      {:ask_author, ref, _request, _arm} = find(second, :ask_author)
      {play, _} = run(play, {:author_completed, ref, {:error, "timed out"}})
      refute view(play, "mara").may.retry_author
      assert {:error, :retries_spent} = Play.apply(play, {:retry_author, "jacob"}, @now)
      assert view(play, "mara").may.reset_gives

      none = %{@durations | author: Keyword.put(@durations.author, :retries, 0)}
      play = failed_write(new(durations: none))
      refute view(play, "mara").may.retry_author
      refute view(play, "jacob").may.retry_author
      assert view(play, "jacob").may.reset_gives
      assert {:error, :retries_spent} = Play.apply(play, {:retry_author, "mara"}, @now)
    end
  end

  describe "a Mask for the Gives in play" do
    test "is the Game's, so a late drawn Mask replaces the dot and every screen hears it" do
      {play, given} = run(new(), {:give, "mara", "candlelit cathedral"})
      {:draw_mask, "mara", giving, _give, _colour} = find(given, :draw_mask)

      {play, _} = run(play, {:mask_landed, "mara", giving, :dot})
      assert view(play, "mara").your_mask == :dot

      mask = %Mask{url: "/media/masks/late.png", meta: %{}}
      {play, landed} = run(play, {:mask_landed, "mara", giving, mask})

      assert :broadcast in landed
      assert view(play, "mara").your_mask == mask
      assert Enum.find(view(play, "mara").seats, &(&1.id == "mara")).mask == mask
    end
  end

  describe "a Mask for Gives already past" do
    setup do
      {play, _page_ref, giving} = written(new())
      {play, _} = meld(play, written: "page-1")
      {play, _} = run(play, {:next_page, "mara", @members})
      %{play: play, giving: giving}
    end

    test "is written onto its Page when it was drawn", %{play: play, giving: giving} do
      mask = %Mask{url: "/media/masks/late.png", meta: %{}}

      assert {play, [{:write_page, "page-1", {:mask, "jacob", ^mask}}, :broadcast]} =
               run(play, {:mask_landed, "jacob", giving, mask})

      assert view(play, "jacob").your_mask == nil
    end

    test "is dropped when it is the dot", %{play: play, giving: giving} do
      assert {:ok, ^play, []} = Play.apply(play, {:mask_landed, "jacob", giving, :dot}, @now)
    end
  end

  describe "the Assayer's wait" do
    test "an expired answer leaves the next Attempt waiting for its own Verdict" do
      {play, _} = run(new(), {:room_fact, {:claim_speaker, @speaker}})
      {play, _page_ref, _giving} = written(play)
      {play, first} = bridges(play, "cairn", "cairo")

      assert [
               {:timer, :beat, beat, 2_500},
               {:ask_assayer, request_id, %{bridges: ["cairn", "cairo"]}},
               {:timer, :assayer, grading, 4_000},
               :broadcast
             ] = first

      refute request_id in [beat, grading]

      {:ok, play, []} = Play.apply(play, {:pacing, :beat, beat}, at(2_500))

      {:ok, play, [{:timer, :assayer, slow, 6_000}, :broadcast]} =
        Play.apply(play, {:pacing, :assayer, grading}, at(4_000))

      {:ok, play, [:broadcast]} = Play.apply(play, {:pacing, :assayer, slow}, at(10_000))
      assert %{phase: :reveal, reveal: %{graded?: false}} = view(play)

      {play, _} = run(play, {:next_attempt, "mara"}, now: at(10_100))
      {play, second} = bridges(play, "echo", "echo", now: at(10_500))
      {:timer, :beat, second_beat, 2_500} = find(second, :timer)

      late_timers = [
        {:pacing, :beat, beat},
        {:pacing, :assayer, grading},
        {:pacing, :assayer, slow}
      ]

      play = assert_ignored(play, late_timers, at(12_000))

      {:ok, play, []} = Play.apply(play, {:pacing, :beat, second_beat}, at(13_000))
      waiting = view(play)
      assert %{phase: :assaying, attempt: %{number: 2}, assayer_step: :grading} = waiting

      expired = assay_reply(first, verdict(10, "An expired Quip"))
      {:ok, unchanged, effects} = Play.apply(play, expired, at(13_100))
      assert effects == []
      assert view(unchanged) == waiting

      current = assay_reply(second, verdict(95, "The current Quip"))

      assert {:ok, closed, [{:speak, speech, "meld. The current Quip"}, :broadcast]} =
               Play.apply(unchanged, current, at(13_200))

      assert %{phase: :closed, reveal: %{closeness: 95, quip: "The current Quip"}} = view(closed)

      {_play, effects} =
        run(
          closed,
          {:voice_spoken, speech, {:ok, %{audio: "current", meta: %{provider: "current"}}}},
          now: at(13_300)
        )

      assert [{:write_chronicle, entry}, {:broadcast, {:voice_ready, 2}}] = effects

      assert [
               %{number: 1, verdicts: [%{graded?: false, voice_meta: nil}]},
               %{number: 2, verdicts: [%{closeness: 95, voice_meta: %{"provider" => "current"}}]}
             ] = entry.attempts
    end

    test "an expired answer from a previous Page's Attempt 1 is dropped during the new Attempt 1" do
      durations = %{@durations | beat: 12_000}
      {play, _} = run(new(durations: durations), {:room_fact, {:claim_speaker, @speaker}})
      {play, _page_ref, _giving} = written(play)
      {play, first} = bridges(play, "cairn", "cairn")

      assert [
               {:timer, :beat, first_beat, 12_000},
               {:ask_assayer, _request_id, _request},
               {:timer, :assayer, grading, 4_000},
               :broadcast
             ] = first

      assert {:ok, play, [{:timer, :assayer, slow, 6_000}, :broadcast]} =
               Play.apply(play, {:pacing, :assayer, grading}, at(4_000))

      assert {:ok, play, [:broadcast]} = Play.apply(play, {:pacing, :assayer, slow}, at(10_000))
      assert %{phase: :reveal, reveal: %{graded?: false}} = view(play)

      {play, _} = run(play, {:propose_overrule, "mara", closeness: 95}, now: at(10_100))
      {play, closed} = run(play, {:agree_overrule, "jacob"}, now: at(10_200), written: "page-1")
      assert {:write_chronicle, _entry} = find(closed, :write_chronicle)
      assert %{phase: :closed, attempt: %{number: 1}} = view(play)

      {play, _} = run(play, {:next_page, "mara", @members}, now: at(10_300))
      {play, _page_ref, _giving} = written(play, now: at(10_400))
      {play, second} = bridges(play, "echo", "echo", now: at(10_500))
      {:timer, :beat, second_beat, 12_000} = find(second, :timer)
      assert %{phase: :assaying, attempt: %{number: 1}, assayer_step: :grading} = view(play)

      prior = [
        {:pacing, :beat, first_beat},
        assay_reply(first, verdict(95, "The first Page")),
        assay_reply(first, {:error, :timeout})
      ]

      play = assert_ignored(play, prior, at(12_000))

      current = assay_reply(second, verdict(95, "The current Page"))

      assert {:ok, held, [{:speak, speech, "meld. The current Page"}]} =
               Play.apply(play, current, at(12_100))

      assert {:ok, closed, [:broadcast]} =
               Play.apply(held, {:pacing, :beat, second_beat}, at(22_500))

      assert %{phase: :closed, reveal: %{quip: "The current Page"}} = view(closed)

      reply =
        {:voice_spoken, speech, {:ok, %{audio: "current", meta: %{provider: "second-page"}}}}

      assert {:ok, _play, [{:write_chronicle, entry}, {:broadcast, {:voice_ready, 1}}]} =
               Play.apply(closed, reply, at(22_600))

      assert [%{number: 1, verdicts: [%{quip: "The current Page", voice_meta: meta}]}] =
               entry.attempts

      assert meta["provider"] == "second-page"
    end

    test "an answer on the slow rung prepares Voice once and holds the Verdict for the Beat" do
      durations = %{@durations | beat: 5_500}
      {play, _} = run(new(durations: durations), {:room_fact, {:claim_speaker, @speaker}})
      {play, _page_ref, _giving} = written(play)
      {play, asked} = bridges(play, "cairn", "cairo")

      assert [
               {:timer, :beat, beat, 5_500},
               {:ask_assayer, _request_id, _request},
               {:timer, :assayer, grading, 4_000},
               :broadcast
             ] = asked

      assert {:ok, play, [{:timer, :assayer, slow, 6_000}, :broadcast]} =
               Play.apply(play, {:pacing, :assayer, grading}, at(4_000))

      assert view(play).assayer_step == :slow
      reply = assay_reply(asked, verdict(10, "The accepted Quip"))
      failure = assay_reply(asked, {:error, :timeout})

      assert {:ok, held, [{:speak, _speech, "miss. The accepted Quip"}]} =
               Play.apply(play, reply, at(4_200))

      assert %{phase: :assaying, reveal: nil, assayer_step: nil} = view(held)

      held = assert_ignored(held, [reply, failure], at(4_300))

      assert {:ok, revealed, [:broadcast]} = Play.apply(held, {:pacing, :beat, beat}, at(5_500))

      assert %{phase: :reveal, reveal: %{closeness: 10, quip: "The accepted Quip"}} =
               view(revealed)

      late = [reply, failure, {:pacing, :beat, beat}, {:pacing, :assayer, slow}]
      assert_ignored(revealed, late, at(10_000))
    end

    test "a Steward error during the Beat holds one ungraded reveal" do
      {play, _} = run(new(), {:room_fact, {:claim_speaker, @speaker}})
      {play, _page_ref, _giving} = written(play)
      {play, asked} = bridges(play, "cairn", "cairo")
      {:timer, :beat, beat, 2_500} = find(asked, :timer)
      failure = assay_reply(asked, {:error, :timeout})
      success = assay_reply(asked, verdict(95))

      assert {:ok, held, []} = Play.apply(play, failure, at(1_000))
      assert %{phase: :assaying, reveal: nil, assayer_step: nil} = view(held)

      held = assert_ignored(held, [failure, success], at(1_500))

      assert {:ok, revealed, [:broadcast]} = Play.apply(held, {:pacing, :beat, beat}, at(2_500))
      assert %{phase: :reveal, reveal: %{graded?: false}} = view(revealed)

      assert_ignored(revealed, [failure, success], at(2_600))
    end

    test "a Steward error after the Beat reveals immediately" do
      {play, _} = run(new(), {:room_fact, {:claim_speaker, @speaker}})
      {play, _page_ref, _giving} = written(play)
      {play, asked} = bridges(play, "cairn", "cairo")
      {:timer, :beat, beat, 2_500} = find(asked, :timer)

      assert {:ok, play, []} = Play.apply(play, {:pacing, :beat, beat}, at(2_500))
      assert %{phase: :assaying, assayer_step: :grading} = view(play)

      reply = assay_reply(asked, {:error, :timeout})
      assert {:ok, revealed, [:broadcast]} = Play.apply(play, reply, at(3_000))
      assert %{phase: :reveal, reveal: %{graded?: false}, assayer_step: nil} = view(revealed)
    end
  end

  defp assert_ignored(play, commands, now) do
    Enum.reduce(commands, play, fn command, play ->
      assert {:ok, unchanged, []} = Play.apply(play, command, now)
      assert view(unchanged) == view(play)
      unchanged
    end)
  end

  describe "the Assayer's prior Quips" do
    test "this Page's ride on the request's earlier Attempts" do
      {play, _page_ref, _giving} = written(new())
      {play, bridged} = bridges(play, "cairn", "cairo")
      {:ask_assayer, _request_id, %{earlier_attempts: []}} = find(bridged, :ask_assayer)

      {:timer, :beat, token, _ms} = find(bridged, :timer)
      {play, _} = run(play, assay_reply(bridged, verdict(10, "a first quip")))
      {play, _} = run(play, {:pacing, :beat, token})
      assert phase(play) == :reveal

      {play, _} = run(play, {:next_attempt, "mara"})
      {_play, bridged} = bridges(play, "harbour", "lantern")

      assert {:ask_assayer, _request_id, request} = find(bridged, :ask_assayer)
      assert [%{number: 1, quip: "a first quip"}] = request.earlier_attempts
      refute Map.has_key?(request, :prior_quips)
    end
  end

  describe "the Split reading shortcut" do
    test "the Room projects the reading for all screens and offers the token to playing Seats" do
      {play, _page_ref, _giving} = written(new(room: %{seat_limit: 3}), start_page: true)
      {play, _} = run(play, {:seat_joined, "ada", "Ada"})
      {play, bridged} = bridges(play, "cairn", "cairo")
      {play, _} = split_assayed(play, bridged)

      assert %{
               split_readings: true,
               reveal: %{split: split, split_overrule_token: token},
               may: %{propose_split_overrule: true}
             } = view(play, "mara", "phone")

      assert %{forward: 78, reverse: 31, reasoning: "r", reasoning_reverse: "Apart."} = split
      assert token =~ ~r/^[A-Za-z0-9_-]+$/
      assert view(play, "jacob", "quiet-phone").reveal.split_overrule_token == token

      for viewer <- [nil, "ada"] do
        assert %{
                 reveal: %{split: ^split, split_overrule_token: nil},
                 may: %{propose_split_overrule: false}
               } = view(play, viewer)
      end

      {hidden, _} = run(play, {:room_fact, {:set, :split_readings, false}})

      assert %{
               split_readings: false,
               reveal: %{split: nil, split_overrule_token: nil, closeness: 55},
               may: %{propose_split_overrule: false, propose_overrule: true}
             } = view(hidden, "mara")

      assert {:error, :split_readings_disabled} =
               Play.apply(hidden, {:propose_split_overrule, "mara", token}, @now)

      {shown, _} = run(hidden, {:room_fact, {:set, :split_readings, true}})
      assert view(shown, "mara").reveal.split_overrule_token == token
    end

    test "only the token for this Page and Attempt can start an Overrule" do
      {play, _page_ref, _giving} = written(new())
      {play, bridged} = bridges(play, "cairn", "cairo")
      {play, _} = split_assayed(play, bridged)
      first_token = view(play, "mara").reveal.split_overrule_token

      for token <- [nil, "invalid", %{"value" => first_token}] do
        assert {:error, :stale_reveal_token} =
                 Play.apply(play, {:propose_split_overrule, "mara", token}, @now)
      end

      {play, _} = run(play, {:next_attempt, "mara"})
      {play, bridged} = bridges(play, "harbour", "lantern")
      {play, _} = split_assayed(play, bridged, 95)

      assert {:error, :stale_reveal_token} =
               Play.apply(play, {:propose_split_overrule, "mara", first_token}, @now)

      assert %{reveal: %{closeness: 63, split_overrule_token: second_token}, overrule: nil} =
               view(play, "mara")

      {play, effects} = run(play, {:propose_split_overrule, "mara", second_token})
      assert effects == [:broadcast]
      assert %{reveal: %{closeness: 63}, overrule: %{closeness: 95}} = view(play, "mara")
      refute view(play, "jacob").may.propose_split_overrule
      assert view(play, "jacob").reveal.split_overrule_token == nil

      {play, _} = run(play, {:room_fact, {:set, :split_readings, false}})
      {play, effects} = run(play, {:agree_overrule, "jacob"}, written: "page-1")

      assert {:record_overrule, %{machine_closeness: 63, couple_closeness: 95}} =
               find(effects, :record_overrule)

      assert {:write_chronicle, %{attempts: [_, %{number: 2, closeness: 95}]}} =
               find(effects, :write_chronicle)

      {play, _} = run(play, {:next_page, "mara", @members})
      {play, _} = run(play, {:room_fact, {:set, :split_readings, true}})
      {play, _page_ref, _giving} = written(play)
      {play, bridged} = bridges(play, "cairn", "cairo")
      {play, _} = split_assayed(play, bridged)

      assert {:error, :stale_reveal_token} =
               Play.apply(play, {:propose_split_overrule, "mara", first_token}, @now)

      assert %{attempt: %{number: 1}, reveal: %{closeness: 55}, overrule: nil} =
               view(play, "mara")

      assert view(play, "mara").may.propose_split_overrule
    end
  end

  describe "the reveal hold" do
    test "every device and a reconnect see the same retained performance" do
      durations =
        Map.put(%{@durations | hold: 1}, :sequence, stagger: 260, cap: 1_400, settle: 900)

      {play, _page_ref, _giving} =
        written(new(durations: durations, room: %{split_readings: false}))

      {play, bridged} = bridges(play, "cairn", "cairo")
      {play, effects} = split_assayed(play, bridged)
      assert {:timer, :hold, token, 1_840} = find(effects, :timer)
      sequence = view(play, "mara", "phone").reveal_sequence
      assert view(play, "mara", "phone").reveal.split == nil

      assert for(step <- sequence.steps, step.role in [:split_mark, :split_text], do: step.role) ==
               [:split_mark, :split_mark, :split_text]

      assert view(play, nil, "stage").reveal_sequence == sequence
      assert view(play, "jacob", "quiet-phone").reveal_sequence == sequence

      {play, _} = run(play, {:react, "mara", :ooh})
      {play, _} = run(play, {:room_fact, {:set, :split_readings, true}})
      assert view(play, "mara").reveal.split
      assert view(play).reveal_sequence == sequence
      {play, _} = run(play, {:room_fact, {:set, :split_readings, false}})
      assert view(play).reveal_sequence == sequence

      resumed =
        Play.view(play, "mara", "reconnected", %{now: %{@now | ms: 750}, has_chronicle?: false})

      assert resumed.reveal_sequence == %{sequence | elapsed: 750}

      assert {:error, :reveal_held} =
               Play.apply(play, {:next_attempt, "mara"}, %{@now | ms: 1_839})

      {:ok, play, [:broadcast]} = Play.apply(play, {:pacing, :hold, token}, %{@now | ms: 1_840})
      assert view(play).reveal_sequence.id == sequence.id
      assert {:ok, play, _} = Play.apply(play, {:next_attempt, "mara"}, %{@now | ms: 1_840})
      assert view(play).reveal_sequence == nil
    end

    test "holds Next Attempt and Next Page alike until it is over" do
      play = new(durations: %{@durations | hold: 5_000})

      {play, _page_ref, _giving} = written(play)
      {play, bridged} = bridges(play, "cairn", "cairo")
      {:timer, :beat, token, _ms} = find(bridged, :timer)
      {play, _} = run(play, assay_reply(bridged, verdict(10)))
      {play, revealed} = run(play, {:pacing, :beat, token})
      assert {:timer, :hold, _token, 5_000} = find(revealed, :timer)

      assert {:error, :reveal_held} = Play.apply(play, {:next_attempt, "mara"}, @now)
      assert {:error, :reveal_held} = Play.apply(play, {:next_page, "mara", @members}, @now)

      assert {:ok, _play, _effects} =
               Play.apply(play, {:next_attempt, "mara"}, %{@now | ms: 5_000})
    end
  end
end
