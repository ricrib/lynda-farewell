(() => {
  const form = document.getElementById("contribution-form");
  const status = document.getElementById("form-status");

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.style.color = isError ? "#a45f4d" : "";
  }

  const gifPicker = document.getElementById("gif-picker");
  const gifOpen = document.getElementById("gif-open");
  const gifSearch = document.getElementById("gif-search");
  const gifResults = document.getElementById("gif-results");
  const gifPickerStatus = document.getElementById("gif-picker-status");
  const gifUrlInput = document.getElementById("gif-url");
  const gifSelected = document.getElementById("gif-selected");
  const gifSelectedImage = document.getElementById("gif-selected-image");
  let gifSearchTimer;
  let gifRequestController;

  function openGifPicker() {
    gifPicker.hidden = false;
    gifOpen.setAttribute("aria-expanded", "true");
    gifSearch.focus();
    if (!gifResults.children.length) loadGifs("");
  }

  function closeGifPicker() {
    gifPicker.hidden = true;
    gifOpen.setAttribute("aria-expanded", "false");
  }

  async function loadGifs(query) {
    const apiKey = window.LYNDA_GIPHY_API_KEY;
    if (!apiKey || apiKey.startsWith("YOUR_")) {
      gifPickerStatus.textContent = "GIF search is not configured yet.";
      return;
    }
    if (gifRequestController) gifRequestController.abort();
    gifRequestController = new AbortController();
    gifPickerStatus.textContent = query ? "Searching…" : "Trending GIFs";
    gifResults.replaceChildren();
    const endpoint = query
      ? "https://api.giphy.com/v1/gifs/search"
      : "https://api.giphy.com/v1/gifs/trending";
    const params = new URLSearchParams({ api_key: apiKey, limit: "18", rating: "g", bundle: "messaging_non_clips" });
    if (query) { params.set("q", query); params.set("lang", "en"); }
    try {
      const response = await fetch(`${endpoint}?${params.toString()}`, { signal: gifRequestController.signal });
      if (!response.ok) throw new Error(`GIPHY returned ${response.status}`);
      const payload = await response.json();
      const gifs = payload.data || [];
      if (!gifs.length) {
        gifPickerStatus.textContent = "No GIFs found. Try another search.";
        return;
      }
      gifPickerStatus.textContent = query ? `Results for “${query}”` : "Trending GIFs";
      gifs.forEach((gif) => {
        const imageUrl = gif.images?.fixed_width_small?.url || gif.images?.fixed_width?.url;
        const originalUrl = gif.images?.original?.url || gif.images?.downsized?.url;
        if (!imageUrl || !originalUrl) return;
        const choice = document.createElement("button");
        choice.type = "button";
        choice.className = "gif-choice";
        choice.setAttribute("aria-label", `Select GIF: ${gif.title || "GIF"}`);
        const image = document.createElement("img");
        image.src = imageUrl;
        image.alt = gif.title || "GIF option";
        image.loading = "lazy";
        choice.append(image);
        choice.addEventListener("click", () => {
          gifUrlInput.value = originalUrl;
          gifSelectedImage.src = originalUrl;
          gifSelected.hidden = false;
          gifOpen.textContent = "Change GIF ＋";
          closeGifPicker();
        });
        gifResults.append(choice);
      });
    } catch (error) {
      if (error.name === "AbortError") return;
      console.error(error);
      gifPickerStatus.textContent = "GIFs couldn't be loaded. Please try again.";
    }
  }

  gifOpen.addEventListener("click", () => gifPicker.hidden ? openGifPicker() : closeGifPicker());
  document.getElementById("gif-close").addEventListener("click", closeGifPicker);
  document.getElementById("gif-remove").addEventListener("click", () => {
    gifUrlInput.value = "";
    gifSelectedImage.removeAttribute("src");
    gifSelected.hidden = true;
    gifOpen.textContent = "Choose a GIF ＋";
  });
  gifSearch.addEventListener("input", () => {
    clearTimeout(gifSearchTimer);
    const query = gifSearch.value.trim().slice(0, 50);
    gifSearchTimer = setTimeout(() => loadGifs(query), 450);
  });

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
      gifUrlInput.value = "";
      gifSelectedImage.removeAttribute("src");
      gifSelected.hidden = true;
      gifOpen.textContent = "Choose a GIF ＋";
      gifResults.replaceChildren();
      gifSearch.value = "";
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
