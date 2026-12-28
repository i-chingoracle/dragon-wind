import Text "mo:core/Text";

mixin () {
  // IC HTTP types inlined (mo:core has no Http module)
  type HeaderField = (Text, Text);
  type HttpRequest = {
    method : Text;
    url : Text;
    headers : [HeaderField];
    body : Blob;
  };
  type HttpResponse = {
    status_code : Nat16;
    headers : [HeaderField];
    body : Blob;
  };

  public query func http_request(request : HttpRequest) : async HttpResponse {
    let path = request.url;
    if (path == "/robots.txt") {
      return {
        status_code = 200;
        headers = [("Content-Type", "text/plain")];
        body = "User-agent: *\nDisallow:\n" |> _.encodeUtf8();
      };
    } else if (path == "/sitemap.xml") {
      let xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n" #
        "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n" #
        "  <url><loc>/</loc></url>\n" #
        "  <url><loc>/war-threads</loc></url>\n" #
        "  <url><loc>/zte-frank</loc></url>\n" #
        "  <url><loc>/healing-forums</loc></url>\n" #
        "  <url><loc>/dragon-wind-blog</loc></url>\n" #
        "  <url><loc>/base-rules</loc></url>\n" #
        "  <url><loc>/support</loc></url>\n" #
        "  <url><loc>/about</loc></url>\n" #
        "  <url><loc>/contact</loc></url>\n" #
        "  <url><loc>/admin</loc></url>\n" #
        "</urlset>\n";
      return {
        status_code = 200;
        headers = [("Content-Type", "application/xml")];
        body = xml |> _.encodeUtf8();
      };
    };
    {
      status_code = 404;
      headers = [("Content-Type", "text/plain")];
      body = "Not found" |> _.encodeUtf8();
    };
  };
};
