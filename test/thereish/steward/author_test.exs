defmodule Thereish.Steward.AuthorTest do
  use Thereish.DataCase, async: false

  @moduletag :capture_log

  import Thereish.StewardFixtures

  alias Thereish.Steward
  alias Thereish.Steward.Author

  describe "schema validation" do
    test "accepts a well-formed Author response" do
      json = Jason.decode!(author_json())
      assert :ok = Author.check_schema(json)
      assert :ok = Author.check(json)
    end

    test "rejects missing required fields" do
      json = Jason.decode!(author_json()) |> Map.delete("why")
      assert {:error, _why} = Author.check_schema(json)

      json2 = Jason.decode!(author_json()) |> Map.delete("bookends")
      assert {:error, _why} = Author.check_schema(json2)
    end

    test "rejects bookends not being a list of two" do
      json = Jason.decode!(author_json(bookends: ["single"]))
      assert {:error, why} = Author.check(json)
      assert why =~ "exactly 2 items"

      json3 = Jason.decode!(author_json(bookends: ["one", "two", "three"]))
      assert {:error, why} = Author.check(json3)
      assert why =~ "exactly 2 items"
    end

    test "prompts and pages carry bumped prompt_version author-5" do
      assert Author.version() == "author-5"
    end
  end

  describe "the count of Bookends the Author was asked for" do
    @four_gives [
      %{name: "Mara", text: "a candlelit cathedral"},
      %{name: "Jacob", text: "a cyberpunk nightclub"},
      %{name: "Ada", text: "a deep sea trench"},
      %{name: "Sam", text: "a vintage bookstore"}
    ]

    test "accepts exactly the count asked for" do
      json =
        Jason.decode!(
          author_json(
            bookends: ["nave", "neon", "abyss", "folio"],
            from: ["Mara", "Jacob", "Ada", "Sam"]
          )
        )

      assert :ok = Author.check(json, @four_gives, 4)
    end

    test "rejects one more or fewer than the count asked for" do
      four =
        Jason.decode!(
          author_json(
            bookends: ["nave", "neon", "abyss", "folio"],
            from: ["Mara", "Jacob", "Ada", "Sam"]
          )
        )

      assert {:error, too_few} = Author.check(four, @four_gives, 6)
      assert too_few =~ "exactly 6 items"

      three =
        Jason.decode!(
          author_json(
            bookends: ["nave", "neon", "abyss"],
            from: ["Mara", "Jacob", "Ada"]
          )
        )

      assert {:error, too_few_for_four} = Author.check(three, @four_gives, 4)
      assert too_few_for_four =~ "exactly 4 items"

      five =
        Jason.decode!(
          author_json(
            bookends: ["nave", "neon", "abyss", "folio", "ember"],
            from: ["Mara", "Jacob", "Ada", "Sam", "Mara"]
          )
        )

      assert {:error, too_many} = Author.check(five, @four_gives, 4)
      assert too_many =~ "exactly 4 items"
    end

    test "at a Full table rejects two Bookends from the same Give" do
      json =
        Jason.decode!(
          author_json(
            bookends: ["nave", "neon", "abyss", "folio"],
            from: ["Mara", "Jacob", "Mara", "Sam"]
          )
        )

      assert {:error, why} = Author.check(json, @four_gives, 4)
      assert why =~ "same setting"
    end

    test "root rules hold across N Bookends" do
      shared =
        Jason.decode!(
          author_json(
            bookends: ["nave", "neon", "folio", "folios"],
            from: ["Mara", "Jacob", "Ada", "Sam"]
          )
        )

      assert {:error, shared_why} = Author.check(shared, @four_gives, 4)
      assert shared_why =~ "share a root"

      with_give =
        Jason.decode!(
          author_json(
            bookends: ["nave", "neon", "abyss", "folio"],
            from: ["Mara", "Jacob", "Ada", "Sam"]
          )
        )

      gives = [
        %{name: "Mara", text: "a candlelit cathedral"},
        %{name: "Jacob", text: "a cyberpunk nightclub"},
        %{name: "Ada", text: "an abyssal trench"},
        %{name: "Sam", text: "a vintage bookstore"}
      ]

      assert {:error, give_why} = Author.check(with_give, gives, 4)
      assert give_why =~ "shares a root with setting word"
    end
  end

  describe "more Bookends than Gives (Bookends per Give)" do
    @two_gives [
      %{name: "Mara", text: "a candlelit cathedral"},
      %{name: "Jacob", text: "a cyberpunk nightclub"}
    ]

    test "accepts four Bookends from two Gives when both settings are named twice over" do
      json =
        Jason.decode!(
          author_json(
            bookends: ["nave", "neon", "crypt", "bouncer"],
            from: ["Mara", "Jacob", "Mara", "Jacob"]
          )
        )

      assert :ok = Author.check(json, @two_gives, 4)
    end

    test "rejects four Bookends when a setting heads none of them" do
      json =
        Jason.decode!(
          author_json(
            bookends: ["nave", "crypt", "altar", "pew"],
            from: ["Mara", "Mara", "Mara", "Mara"]
          )
        )

      assert {:error, why} = Author.check(json, @two_gives, 4)
      assert why =~ "heads no bookend"
    end

    test "rejects a setting that is not at the table" do
      json =
        Jason.decode!(
          author_json(
            bookends: ["nave", "neon", "crypt", "bouncer"],
            from: ["Mara", "Jacob", "Mara", "Esme"]
          )
        )

      assert {:error, why} = Author.check(json, @two_gives, 4)
      assert why =~ "must name the setting it was drawn from"
    end

    test "two Bookends from one setting still owe each other a distinct root" do
      json =
        Jason.decode!(
          author_json(
            bookends: ["nave", "neon", "crypt", "crypts"],
            from: ["Mara", "Jacob", "Mara", "Jacob"]
          )
        )

      assert {:error, why} = Author.check(json, @two_gives, 4)
      assert why =~ "share a root"
    end

    test "still rejects three Bookends when four were asked for" do
      json =
        Jason.decode!(
          author_json(
            bookends: ["nave", "neon", "crypt"],
            from: ["Mara", "Jacob", "Mara"]
          )
        )

      assert {:error, why} = Author.check(json, @two_gives, 4)
      assert why =~ "exactly 4 items"
    end
  end

  describe "the Author brief names the count and the rule" do
    @four_gives [
      %{name: "Mara", text: "a candlelit cathedral"},
      %{name: "Jacob", text: "a cyberpunk nightclub"},
      %{name: "Ada", text: "a deep sea trench"},
      %{name: "Sam", text: "a vintage bookstore"}
    ]

    test "a Full table brief asks for every setting to head at least one Bookend" do
      prompt = Author.prompt(@four_gives, nil, 4)
      combined = prompt.system <> "\n" <> prompt.user

      assert combined =~ "Exactly 4"
      assert combined =~ "Full table"
      assert combined =~ "every setting must head at least one Bookend"
    end

    test "a wider Full table brief says what two Bookends from one setting owe each other" do
      prompt = Author.prompt(Enum.take(@four_gives, 2), nil, 4)
      combined = prompt.system <> "\n" <> prompt.user

      assert combined =~ "Exactly 4"
      assert combined =~ "Full table"
      assert combined =~ "when a setting heads more than one, those Bookends must stand far apart"
      assert combined =~ "every setting must appear at least once"
    end

    test "a two-Bookend brief asks for two Bookends from two different settings" do
      prompt = Author.prompt(@four_gives, nil, 2)
      combined = prompt.system <> "\n" <> prompt.user

      assert combined =~ "Exactly 2"
      assert combined =~ "not a Full table"
      refute combined =~ "every setting must head at least one Bookend"
    end
  end

  describe "legality checking on Author output" do
    test "rejects when bookends share a root" do
      json = Jason.decode!(author_json(bookends: ["run", "running"]))
      assert {:error, why} = Author.check(json)
      assert why =~ "share a root"
    end

    test "rejects when bookend shares root with a give word" do
      json = Jason.decode!(author_json(bookends: ["castle", "ocean"]))
      gives = [%{seat_id: "s1", name: "Alice", text: "an ancient castle in the woods"}]

      assert {:error, why} = Author.check(json, gives)
      assert why =~ "shares a root with setting word"
    end

    test "rejects when bookend exceeds 20 characters" do
      json = Jason.decode!(author_json(bookends: ["supercalifragilisticexpialidocious", "tree"]))
      assert {:error, why} = Author.check(json)
      assert why =~ "exceeds 20 characters"
    end

    test "rejects when bookend is more than two words" do
      json = Jason.decode!(author_json(bookends: ["one two three", "four"]))
      assert {:error, why} = Author.check(json)
      assert why =~ "must be one or two words"
    end

    test "rejects when bookend contains disallowed punctuation or numbers" do
      json = Jason.decode!(author_json(bookends: ["word#1", "second"]))
      assert {:error, why} = Author.check(json)
      assert why =~ "letters, hyphens or apostrophes only"
    end

    test "accepts legal one- or two-word bookends with hyphens or apostrophes" do
      json = Jason.decode!(author_json(bookends: ["polar-bear", "don't-know"]))
      assert :ok = Author.check(json)
    end
  end

  describe "live authoring against recorded responses" do
    setup do
      steward = Application.fetch_env!(:thereish, :steward)
      on_exit(fn -> Application.put_env(:thereish, :steward, steward) end)

      Application.put_env(
        :thereish,
        :steward,
        Keyword.put(steward, :adapter, Thereish.Steward.Live)
      )

      :ok
    end

    test "rejects illegal bookend and regenerates with feedback against recorded responses" do
      # One request at a time, so the asks arrive in order.
      configure_author(requests: 1)

      agent = counts()

      gives = [
        %{seat_id: "s1", name: "Alice", text: "walking along the beach"},
        %{seat_id: "s2", name: "Bob", text: "deep inside the forest"}
      ]

      recorded_author(fn conn, body ->
        call_num = asked(agent, "author")

        case call_num do
          1 ->
            # First attempt produces a bookend sharing a root with give ("beach")
            illegal = author_json(bookends: ["beach", "tree"], from: ["Alice", "Bob"])
            Req.Test.json(conn, author_response(illegal))

          2 ->
            # Second attempt receives rejection feedback and produces legal bookends
            [%{"content" => user_prompt}] =
              Enum.filter(body["messages"], &(&1["role"] == "user"))

            assert user_prompt =~ "Your previous answer was rejected by the validator"
            assert user_prompt =~ "shares a root"

            legal = author_json(bookends: ["ocean", "woods"], from: ["Alice", "Bob"])
            Req.Test.json(conn, author_response(legal))
        end
      end)

      assert {:ok, result} = Steward.author(%{gives: gives})
      assert result.meta.attempts == 2
      assert result.bookends == ["ocean", "woods"]
      assert result.meta.model == "gemini-3.8-flash"
      assert is_float(result.meta.cost_usd) and result.meta.cost_usd > 0
    end

    test "the Gate retry runs inside the Author deadline" do
      # One request at a time, so the asks arrive in order.
      configure_author(requests: 1)

      gives = [
        %{seat_id: "s1", name: "Alice", text: "walking along the beach"},
        %{seat_id: "s2", name: "Bob", text: "deep inside the forest"}
      ]

      # One answered ask first, so the Gate's compiled validator and the
      # provider path are warm before the short deadline is the thing timed.
      recorded_author(fn conn, _body ->
        legal = author_json(bookends: ["ocean", "woods"], from: ["Alice", "Bob"])
        Req.Test.json(conn, author_response(legal))
      end)

      assert {:ok, _warm} = Steward.author(%{gives: gives})

      steward = Application.fetch_env!(:thereish, :steward)

      Application.put_env(
        :thereish,
        :steward,
        steward
        |> put_in([:roles, :author, :deadline_ms], 250)
        |> put_in([:roles, :author, :jobs, :flash, :deadline_ms], 250)
      )

      agent = counts()

      recorded_author(fn conn, _body ->
        case asked(agent, "author") do
          1 ->
            illegal = author_json(bookends: ["beach", "tree"], from: ["Alice", "Bob"])
            Req.Test.json(conn, author_response(illegal))

          _retry ->
            Process.sleep(2_000)
            legal = author_json(bookends: ["ocean", "woods"], from: ["Alice", "Bob"])
            Req.Test.json(conn, author_response(legal))
        end
      end)

      started = System.monotonic_time(:millisecond)
      assert {:error, :timeout} = Steward.author(%{gives: gives})
      assert System.monotonic_time(:millisecond) - started < 1_000
      assert Agent.get(agent, &Map.get(&1, "author", 0)) == 2
    end

    test "reads the Room's Page views as the Author's digest" do
      # One request at a time, so the asks arrive in order.
      configure_author(requests: 1)

      gives = [
        %{seat_id: "s1", name: "Alice", text: "walking along the beach"},
        %{seat_id: "s2", name: "Bob", text: "deep inside the forest"}
      ]

      test = self()

      recorded_author(fn conn, body ->
        [%{"content" => user_prompt}] = Enum.filter(body["messages"], &(&1["role"] == "user"))
        send(test, {:asked, user_prompt})

        legal = author_json(bookends: ["ocean", "woods"], from: ["Alice", "Bob"])
        Req.Test.json(conn, author_response(legal))
      end)

      chronicle = [
        %{
          bookends: ["candy", "cane"],
          gives: [],
          give: nil,
          melded: true,
          closeness: 88,
          attempts: [
            %{
              number: 1,
              bridges: [%{seat_name: "Alice", bridge: "hook"}],
              verdicts: [%{bridges: ["hook"], closeness: 88, band: "meld", reasoning: nil}]
            }
          ],
          overrules: [],
          corrections: [],
          recap: %{recap: "Alice wrote hook.", callback: nil}
        }
      ]

      assert {:ok, _result} = Steward.author(%{gives: gives}, chronicle: chronicle)
      assert_received {:asked, prompt}
      assert prompt =~ "Chronicle digest:\n" <> Thereish.Steward.Digest.author(chronicle)
      refute prompt =~ "Alice wrote hook."

      assert {:ok, _result} = Steward.author(%{gives: gives}, chronicle: [])
      assert_received {:asked, prompt}
      assert prompt =~ "Chronicle digest:\nNothing yet; this is the first Page."

      # A digest the caller wrote itself never reaches the adapter.
      assert {:ok, _result} = Steward.author(%{gives: gives}, digest: "Page 1 (closeness: 91)")
      assert_received {:asked, prompt}
      assert prompt =~ "Chronicle digest:\nNothing yet; this is the first Page."
      refute prompt =~ "91"
    end

    test "rejects if retries are spent without a valid response" do
      agent = counts()
      gives = [%{seat_id: "s1", name: "Alice", text: "walking along the beach"}]

      recorded_author(fn conn, _body ->
        _call_num = asked(agent, "author")
        # Always illegal
        illegal = author_json(bookends: ["beach", "shore"])
        Req.Test.json(conn, author_response(illegal))
      end)

      assert {:error, {:rejected, why}} = Steward.author(%{gives: gives})
      assert why =~ "shares a root"
      # Two requests at once, each with 1 initial ask + 1 retry = 4 asks in all
      assert Agent.get(agent, &Map.get(&1, "author", 0)) == 4
    end

    test "author role has flash and astra jobs with matching budgets and distinct providers" do
      flash_role = Steward.role(:author, :flash)
      astra_role = Steward.role(:author, :astra)

      assert flash_role.provider == Thereish.Steward.Gemini
      assert flash_role.model == "gemini-3.8-flash"
      assert flash_role.effort == "low"
      assert flash_role.max_tokens == 400
      assert flash_role.timeout_ms == 8_000
      assert flash_role.deadline_ms == 8_000

      assert astra_role.provider == Thereish.Steward.OpenAI
      assert astra_role.model == "gpt-6-astra"
      assert astra_role.effort == "low"
      assert astra_role.max_tokens == 400
      assert astra_role.timeout_ms == 8_000
      assert astra_role.deadline_ms == 8_000
    end

    test "the A/B harness passes the count through and its records carry it" do
      gives = [
        %{seat_id: "s1", name: "Mara", text: "a candlelit cathedral"},
        %{seat_id: "s2", name: "Jacob", text: "a cyberpunk nightclub"},
        %{seat_id: "s3", name: "Ada", text: "a deep sea trench"},
        %{seat_id: "s4", name: "Sam", text: "a vintage bookstore"}
      ]

      recorded_author(fn conn, body ->
        [%{"content" => user_prompt}] =
          Enum.filter(body["messages"], &(&1["role"] == "user"))

        [%{"content" => system_prompt}] =
          Enum.filter(body["messages"], &(&1["role"] == "system"))

        combined = system_prompt <> "\n" <> user_prompt
        assert combined =~ "Exactly 4"
        assert combined =~ "Full table"
        assert combined =~ "every setting must head at least one Bookend"

        Req.Test.json(
          conn,
          author_response(
            author_json(
              bookends: ["nave", "neon", "abyss", "folio"],
              from: ["Mara", "Jacob", "Ada", "Sam"]
            )
          )
        )
      end)

      assert {:ok, result} = Steward.author(%{gives: gives, count: 4}, job: :flash)
      assert result.bookends == ["nave", "neon", "abyss", "folio"]
      assert result.meta.count == 4
      assert result.meta.arm == :flash
      assert result.meta.prompt_version == "author-5"
    end

    test "Steward writes with the job named by the Page's arm" do
      gives = [
        %{seat_id: "s1", name: "Alice", text: "walking along the beach"},
        %{seat_id: "s2", name: "Bob", text: "deep inside the forest"}
      ]

      recorded_author(fn conn, _body ->
        Req.Test.json(
          conn,
          author_response(author_json(bookends: ["ocean", "woods"], from: ["Alice", "Bob"]))
        )
      end)

      assert {:ok, flash_res} = Steward.author(%{gives: gives}, job: :flash)
      assert flash_res.meta.arm == :flash
      assert flash_res.meta.model == "gemini-3.8-flash"

      steward = Application.fetch_env!(:thereish, :steward)

      Application.put_env(
        :thereish,
        :steward,
        put_in(steward, [:roles, :author, :jobs, :astra, :api_key], "openai-key-for-astra")
      )

      Req.Test.stub(Thereish.Steward.OpenAI, fn conn ->
        assert Plug.Conn.get_req_header(conn, "authorization") == ["Bearer openai-key-for-astra"]

        response_body = %{
          "object" => "chat.completion",
          "created" => 1_756_000_000,
          "model" => "gpt-6-astra",
          "choices" => [
            %{
              "index" => 0,
              "finish_reason" => "stop",
              "message" => %{
                "role" => "assistant",
                "content" => author_json(bookends: ["beacon", "haven"], from: ["Alice", "Bob"])
              }
            }
          ],
          "usage" => %{
            "prompt_tokens" => 200,
            "completion_tokens" => 50,
            "total_tokens" => 250
          }
        }

        conn
        |> Plug.Conn.put_resp_header("content-type", "application/json")
        |> Plug.Conn.send_resp(200, Jason.encode!(response_body))
      end)

      assert {:ok, astra_res} = Steward.author(%{gives: gives}, job: :astra)
      assert astra_res.meta.arm == :astra
      assert astra_res.meta.model == "gpt-6-astra"
      assert astra_res.bookends == ["beacon", "haven"]
    end

    test "Astra fails closed without its own key and Flash keeps the Author's Gemini key" do
      # The shipped job names api_key: nil. An absent key would be filled by the
      # Author's Gemini key. Boot may already have applied OPENAI_API_KEY, so
      # the no-key case is this job's api_key forced back to nil.
      base = Config.Reader.read!("config/config.exs", env: :test)
      shipped = base[:thereish][:steward][:roles][:author][:jobs][:astra]
      assert Keyword.fetch!(shipped, :api_key) == nil

      gemini = "gemini-key-for-the-author"
      configure_author(api_key: gemini)
      put_author_job(:astra, api_key: nil)

      assert Steward.role(:author).api_key == gemini
      assert Steward.role(:author, :flash).api_key == gemini
      assert Steward.role(:author, :astra).api_key == nil

      Req.Test.stub(Thereish.Steward.OpenAI, fn _conn ->
        flunk("Astra must not call a provider without its own key")
      end)

      Req.Test.stub(Thereish.Steward.Gemini, fn _conn ->
        flunk("Astra must not call a provider without its own key")
      end)

      gives = [%{seat_id: "s1", name: "Ada", text: "a lighthouse on a cliff"}]

      assert {:error, :no_api_key} = Steward.author(%{gives: gives}, job: :astra)
    end
  end

  describe "the Author's keys in runtime configuration" do
    test "GEMINI_API_KEY stays on the Author and OPENAI_API_KEY is applied only to Astra" do
      previous = %{
        "GEMINI_API_KEY" => System.get_env("GEMINI_API_KEY"),
        "OPENAI_API_KEY" => System.get_env("OPENAI_API_KEY")
      }

      on_exit(fn ->
        restore_env("GEMINI_API_KEY", previous["GEMINI_API_KEY"])
        restore_env("OPENAI_API_KEY", previous["OPENAI_API_KEY"])
      end)

      System.put_env("GEMINI_API_KEY", "gemini-runtime-key")
      System.delete_env("OPENAI_API_KEY")

      author = author_from_runtime()
      assert author[:api_key] == "gemini-runtime-key"
      refute author[:jobs][:astra][:api_key]
      refute author[:jobs][:flash][:api_key]

      System.put_env("OPENAI_API_KEY", "openai-runtime-key")

      author = author_from_runtime()
      assert author[:api_key] == "gemini-runtime-key"
      assert author[:jobs][:astra][:api_key] == "openai-runtime-key"
      refute author[:jobs][:flash][:api_key]
    end
  end

  defp author_from_runtime do
    config = Config.Reader.read!("config/runtime.exs", env: :test, imports: :disabled)
    config[:thereish][:steward][:roles][:author]
  end

  defp restore_env(name, nil), do: System.delete_env(name)
  defp restore_env(name, value), do: System.put_env(name, value)

  defp configure_author(updates) do
    steward = Application.fetch_env!(:thereish, :steward)
    roles = Keyword.update!(steward[:roles], :author, &Keyword.merge(&1, updates))
    Application.put_env(:thereish, :steward, Keyword.put(steward, :roles, roles))
  end

  defp put_author_job(job, updates) do
    steward = Application.fetch_env!(:thereish, :steward)

    updated =
      update_in(steward, [:roles, :author, :jobs, job], fn settings ->
        Keyword.merge(settings, updates)
      end)

    Application.put_env(:thereish, :steward, updated)
  end
end
