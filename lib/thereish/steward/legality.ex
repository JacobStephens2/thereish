defmodule Thereish.Steward.Legality do
  @moduledoc """
  Deterministic clue-legality gate (design law 14).

  Player input is checked for lexical shape and root collisions. The Author
  also requires single dictionary words free of profanity. Contextual player
  validation owns normalization, required input, and Nudge attribution before
  ordinary barred-word collisions.

  Used on the phone before commit and on commit, and on the Author's output
  before any Page enters the pool.
  """

  @extra_profanity ~w(
    damn hell fuck shit bitch bastard ass piss dick cunt cock asshole
    motherfucker wank wanker bollocks twat
  )

  # Articles, conjunctions, prepositions, pronouns, the copula. Dropped from
  # both sides before the pairwise root check so a Bridge's *the* bars nothing
  # and a barred phrase's *the* is barred by nothing. Not a stopword library.
  @function_words ~w(
    a an the
    and or but nor yet so
    of in to for with on at from by about as into like through after over
    between out against during without before under around among
    i me my we us our you your he him his she her it its they them their
    this that these those who whom which what
    is am are was were be been being
    one all
  )

  @doc "Whether a string is a single lowercase word of letters only."
  @spec single_word?(term()) :: boolean()
  def single_word?(word) when is_binary(word) do
    w = word |> String.trim() |> String.downcase()
    w != "" and Regex.match?(~r/^[a-z]+$/, w) and String.length(w) <= 30
  end

  def single_word?(_), do: false

  @doc "Whether a word is recognized in the ENABLE dictionary."
  @spec in_dictionary?(String.t()) :: boolean()
  def in_dictionary?(word) when is_binary(word) do
    w = word |> String.trim() |> String.downcase()
    MapSet.member?(dictionary(), w)
  end

  def in_dictionary?(_), do: false

  @doc "Whether a word contains or matches profanity."
  @spec profane?(String.t()) :: boolean()
  def profane?(word) when is_binary(word) do
    w = word |> String.trim() |> String.downcase()
    w in @extra_profanity or MapSet.member?(profanity_set(), w)
  end

  def profane?(_), do: false

  @doc "Extracts the bridge text from a string, map, or struct."
  @spec bridge_text(term()) :: String.t()
  def bridge_text(%{bridge: b}) when is_binary(b), do: b
  def bridge_text(%{"bridge" => b}) when is_binary(b), do: b
  def bridge_text(%{text: t}) when is_binary(t), do: t
  def bridge_text(%{"text" => t}) when is_binary(t), do: t
  def bridge_text({_, b}) when is_binary(b), do: b
  def bridge_text(b) when is_binary(b), do: b
  def bridge_text(_), do: ""

  @doc """
  Trims, collapses internal whitespace, and downcases a bridge or phrase.

  A binary is normalized. Nil stays empty. An atom is the binary of its name,
  normalized the same way. Any other term is empty: it is not text, and
  `to_string/1` is not a parser.
  """
  @spec normalize_bridge(term()) :: String.t()
  def normalize_bridge(bridge) when is_binary(bridge) do
    bridge
    |> String.trim()
    |> String.replace(~r/\s+/, " ")
    |> String.downcase()
  end

  def normalize_bridge(nil), do: ""

  def normalize_bridge(bridge) when is_atom(bridge) do
    bridge |> Atom.to_string() |> normalize_bridge()
  end

  def normalize_bridge(_other), do: ""

  @doc """
  Validates raw player input, returning normalized text or a display reason.

  Empty input is distinguished so previews can stay quiet and submissions
  can ask for a Bridge or Nudge. Lexical errors come before root collisions;
  a colliding public Nudge takes precedence over ordinary barred words, with
  the first Nudge in Page arrival order supplying its Seat and spent word.
  Omit Nudges for their own validation to keep generic collision wording.
  """
  @spec validate_bridge(term(), [term()], [%{name: String.t(), word: String.t()}]) ::
          {:ok, String.t()} | {:required, String.t()} | {:illegal, String.t()}
  def validate_bridge(bridge, barred_words, nudges \\ []) do
    clean = normalize_bridge(bridge)

    if clean == "" do
      {:required, "Write a word first."}
    else
      with :ok <- check_shape(clean, clean),
           :ok <- check_nudges(clean, nudges),
           :ok <- check_against_barred(clean, barred_words) do
        {:ok, clean}
      end
    end
  end

  @doc """
  Validates a player bridge against barred words and phrases (the bookends of
  every Attempt so far and every bridge committed in earlier attempts of this Page).

  Player bridges may be words or short phrases up to 40 characters containing
  letters, digits, spaces, hyphens, and apostrophes. Dictionary, single-word,
  and profanity checks are not applied to player bridges. Function words
  (articles, conjunctions, prepositions, pronouns, the copula) are dropped
  from both sides before the pairwise root check; prefix overlap needs four
  letters.
  """
  @spec check_bridge(term(), [term()]) :: :ok | {:illegal, String.t()}
  def check_bridge(bridge, barred_words \\ []) do
    clean = normalize_bridge(bridge)

    with :ok <- check_shape(clean, bridge_candidate(bridge, clean)) do
      check_against_barred(clean, barred_words)
    end
  end

  # The text quoted in a shape error. A binary or an atom has that text.
  # Anything else does not, and `to_string/1` is not a parser.
  defp bridge_candidate(bridge, _clean) when is_binary(bridge), do: String.trim(bridge)

  defp bridge_candidate(bridge, _clean) when is_atom(bridge) and not is_nil(bridge),
    do: bridge |> Atom.to_string() |> String.trim()

  defp bridge_candidate(_bridge, clean), do: clean

  defp check_shape(clean, candidate) do
    cond do
      clean == "" or String.match?(clean, ~r/^[^a-z0-9]+$/) ->
        {:illegal, "Write a word first."}

      !Regex.match?(~r/^[a-z0-9 '\-]+$/, clean) ->
        {:illegal, "Letters, digits, spaces, hyphens and apostrophes only (\"#{candidate}\")."}

      String.length(clean) > 40 ->
        {:illegal, "Too long to fit on a card."}

      true ->
        :ok
    end
  end

  defp check_nudges(clean, nudges) do
    Enum.find_value(nudges, :ok, fn nudge ->
      case check_against_barred(clean, [nudge.word]) do
        :ok ->
          nil

        {:illegal, _reason} ->
          {:illegal, "#{nudge.name} nudged \"#{nudge.word}\" — nobody can use it as a bridge."}
      end
    end)
  end

  @doc """
  Validates an Author bridge or bookend against single-word, dictionary,
  profanity, and barred-word constraints.
  """
  @spec check_author_bridge(term(), [term()]) :: :ok | {:illegal, String.t()}
  def check_author_bridge(word, bookends) do
    w = word |> to_string() |> String.trim() |> String.downcase()

    cond do
      w == "" ->
        {:illegal, "Write a word first."}

      !single_word?(w) ->
        {:illegal, "One word, letters only (\"#{w}\")."}

      profane?(w) ->
        {:illegal, "Not in this Room."}

      !in_dictionary?(w) ->
        {:illegal, "\"#{w}\" is not in the dictionary."}

      true ->
        check_bridge(w, bookends)
    end
  end

  @doc "Splits a phrase into component words, stripping punctuation boundaries."
  @spec extract_words(String.t()) :: [String.t()]
  def extract_words(text) when is_binary(text) do
    text
    |> String.split(~r/[\s\-]+/, trim: true)
    |> Enum.map(fn token -> String.replace(token, ~r/^'+|'+$/, "") end)
    |> Enum.reject(&(&1 == ""))
  end

  def extract_words(_), do: []

  defp check_against_barred(w, barred) do
    bridge_words = w |> extract_words() |> content_words()

    Enum.find_value(barred, :ok, fn barred_item ->
      item_str = to_string(barred_item)
      item_norm = normalize_bridge(item_str)
      barred_words = item_norm |> extract_words() |> content_words()

      cond do
        w == item_norm ->
          {:illegal, "\"#{w}\" shares a root with \"#{item_str}\"."}

        true ->
          Enum.find_value(bridge_words, fn bw ->
            Enum.find_value(barred_words, fn barred_word ->
              if shared_root?(bw, barred_word) do
                {:illegal, "\"#{w}\" shares a root with \"#{barred_word}\"."}
              end
            end)
          end)
      end
    end)
  end

  defp content_words(words), do: Enum.reject(words, &(&1 in @function_words))

  @doc """
  Whether two words share a stem or an inflection root.
  """
  @spec shared_root?(String.t(), String.t()) :: boolean()
  def shared_root?(w1, w2) do
    a = w1 |> to_string() |> String.trim() |> String.downcase()
    b = w2 |> to_string() |> String.trim() |> String.downcase()

    stem_a = stem_word(a)
    stem_b = stem_word(b)

    cond do
      a == b ->
        true

      stem_a == stem_b ->
        true

      prefix_overlap?(a, b, stem_a, stem_b) ->
        true

      inflection_match?(a, b) ->
        true

      true ->
        false
    end
  end

  defp stem_word(w) when is_binary(w) do
    case Stemmer.stem(w) do
      stem when is_binary(stem) -> stem
      [stem | _] when is_binary(stem) -> stem
      _ -> w
    end
  end

  # Four letters: three is mostly a false shared-root. Genuine short roots
  # collide through the stemmer and the inflection table instead.
  defp prefix_overlap?(a, b, stem_a, stem_b) do
    (String.length(stem_a) >= 4 and String.starts_with?(b, stem_a)) or
      (String.length(stem_b) >= 4 and String.starts_with?(a, stem_b))
  end

  defp inflection_match?(a, b) do
    table = inflection_table()
    root_a = Map.get(table, a, a)
    root_b = Map.get(table, b, b)

    root_a == root_b or
      root_a == b or
      root_b == a or
      stem_word(root_a) == stem_word(b) or
      stem_word(root_b) == stem_word(a)
  end

  @doc """
  Every word the ENABLE dictionary holds.

  Public because a Room's Code is drawn from it (`Thereish.Rooms.Code`), and
  a second copy of the word list read from a second place is a second answer to
  "is this a word".
  """
  @spec dictionary() :: MapSet.t(String.t())
  def dictionary do
    key = {__MODULE__, :dictionary}

    case :persistent_term.get(key, nil) do
      nil ->
        words =
          priv_file("wordlists/enable1.txt")
          |> File.read!()
          |> String.split("\n", trim: true)
          |> Enum.map(&String.trim/1)
          |> MapSet.new()

        :persistent_term.put(key, words)
        words

      set ->
        set
    end
  end

  defp inflection_table do
    key = {__MODULE__, :inflections}

    case :persistent_term.get(key, nil) do
      nil ->
        table =
          priv_file("wordlists/inflections.txt")
          |> File.read!()
          |> String.split("\n", trim: true)
          |> Enum.reduce(%{}, fn line, acc ->
            case String.split(line, ~r/\s+/, trim: true) do
              [root | variants] ->
                Enum.reduce(variants, Map.put(acc, root, root), fn var, m ->
                  Map.put(m, var, root)
                end)

              _ ->
                acc
            end
          end)

        :persistent_term.put(key, table)
        table

      table ->
        table
    end
  end

  defp profanity_set do
    key = {__MODULE__, :profanity}

    case :persistent_term.get(key, nil) do
      nil ->
        set =
          try do
            Expletive.Blacklist.english()
            |> Enum.map(&String.downcase/1)
            |> MapSet.new()
          rescue
            _ -> MapSet.new()
          end

        :persistent_term.put(key, set)
        set

      set ->
        set
    end
  end

  defp priv_file(relative_path) do
    case :code.priv_dir(:thereish) do
      {:error, :bad_name} ->
        Path.join(["priv", relative_path])

      dir ->
        path = Path.join(dir, relative_path)
        if File.exists?(path), do: path, else: Path.join(["priv", relative_path])
    end
  end
end
