(() => {
  const form = document.getElementById("contribution-form");
  const status = document.getElementById("form-status");

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.style.color = isError ? "#a45f4d" : "";
  }

  if (!window.supabase || !window.LYNDA_SUPABASE_URL ||
      window.LYNDA_SUPABASE_URL.startsWith("YOUR_")) {
    setStatus("The contribution form is not connected yet. Please check back later.", true);
    form.querySelector("button").disabled = true;
    return;
  }

  const client = window.supabase.createClient(
    window.LYNDA_SUPABASE_URL,
    window.LYNDA_SUPABASE_ANON_KEY
  );

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const message = String(data.get("message") || "").trim();
    const photo = data.get("photo");
    const gifUrl = String(data.get("gif_url") || "").trim();
    const musicUrl = String(data.get("music_url") || "").trim();

    if (!name || !message) return setStatus("Please add your name and a message.", true);
    if (photo && photo.size > 8 * 1024 * 1024) return setStatus("The photo must be smaller than 8 MB.", true);
    if (photo && photo.size && !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(photo.type))
      return setStatus("Please use a JPG, PNG, WEBP or GIF image.", true);
    for (const url of [gifUrl, musicUrl]) {
      if (url && !/^https?:\/\//i.test(url)) return setStatus("Please use a complete https:// link.", true);
    }

    button.disabled = true;
    button.textContent = "Sending…";
    setStatus("");

    try {
      let photoPath = null;
      if (photo && photo.size) {
        const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" })[photo.type];
        const safeName = crypto.randomUUID() + "." + ext;
        const upload = await client.storage.from("contribution-photos").upload(safeName, photo, {
          contentType: photo.type, upsert: false
        });
        if (upload.error) throw upload.error;
        photoPath = upload.data.path;
      }

      const result = await client.from("contributions").insert({
        name, message, photo_path: photoPath, gif_url: gifUrl || null, music_url: musicUrl || null
      });
      if (result.error) throw result.error;

      form.reset();
      setStatus("Thank you. Your message has been added to the collection.");
    } catch (error) {
      console.error(error);
      setStatus("We couldn't send your message just now. Please try again later.", true);
    } finally {
      button.disabled = false;
      button.innerHTML = 'Send your message <span>↗</span>';
    }
  });
})();
