defmodule ThereishWeb.PartyControllerTest do
  @moduledoc "The party pack's page and files, through the whole endpoint."
  use ThereishWeb.ConnCase, async: true

  test "the short address leads to the page and sets no cookie", %{conn: conn} do
    conn = get(conn, "/party")
    assert redirected_to(conn) == "/party/index.html"
    assert get_resp_header(conn, "set-cookie") == []
  end

  test "the page and its modules are asked about again every time", %{conn: conn} do
    page = get(conn, "/party/index.html")
    assert response(page, 200) =~ ~s(<script type="module" src="main.js">)

    for path <- ["/party/index.html", "/party/main.js", "/party/net/phoenix.js"] do
      got = get(conn, path)
      assert response(got, 200)
      assert get_resp_header(got, "cache-control") == ["no-cache"]
      [etag] = get_resp_header(got, "etag")

      again = conn |> put_req_header("if-none-match", etag) |> get(path)
      assert response(again, 304)
    end
  end

  test "scripts are served as scripts, which modules require", %{conn: conn} do
    [type] = conn |> get("/party/main.js") |> get_resp_header("content-type")
    assert type =~ "text/javascript"
  end

  test "a file that is not there is a 404, under the socket's path too", %{conn: conn} do
    assert conn |> get("/party/nothing.js") |> response(404)
    assert conn |> get("/party/socket/nothing") |> response(404)
  end
end
