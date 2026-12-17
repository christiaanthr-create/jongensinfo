// Lists the photos in the ImageKit folder, newest first, for the "Sien Wat Ons Doen" page.
// The private key lives only in Netlify's environment variables, never in the page.
// Folder: set IMAGEKIT_FOLDER in Netlify to use another folder name (default "/gallery").
export default async () => {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  const folder = process.env.IMAGEKIT_FOLDER || "/gallery";
  const json = (body, status = 200, cache = "no-store") =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json", "Cache-Control": cache },
    });

  if (!privateKey) return json({ error: "IMAGEKIT_PRIVATE_KEY is not set" }, 500);

  const params = new URLSearchParams({
    path: folder,
    type: "file",
    fileType: "image",
    sort: "DESC_CREATED",
    limit: "200",
  });

  try {
    const res = await fetch("https://api.imagekit.io/v1/files?" + params, {
      headers: {
        Authorization: "Basic " + Buffer.from(privateKey + ":").toString("base64"),
        Accept: "application/json",
      },
    });
    if (!res.ok) return json({ error: "ImageKit answered " + res.status }, 502);
    const files = await res.json();
    const photos = (Array.isArray(files) ? files : []).map((f) => ({
      name: f.name,
      url: f.url,
      width: f.width,
      height: f.height,
    }));
    // Cache for a minute so the gallery stays fast and inside free limits
    return json(photos, 200, "public, max-age=60");
  } catch (err) {
    return json({ error: "Could not reach ImageKit" }, 502);
  }
};
