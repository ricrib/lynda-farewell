(() => {
  const grid = document.getElementById("message-grid");
  const dialog = document.getElementById("message-dialog");
  const dialogContent = document.getElementById("dialog-content");
  const closeButton = dialog.querySelector(".dialog-close");
  const PREVIEW_LENGTH = 360;
  const viewButtons = [...document.querySelectorAll(".view-button")];

  const clientReady = window.supabase && window.LYNDA_SUPABASE_URL &&
    window.LYNDA_SUPABASE_ANON_KEY && !window.LYNDA_SUPABASE_URL.includes("YOUR_");

  function publicPhotoUrl(path) {
    if (!path) return "";
    return window.supabaseClient.storage.from("contribution-photos").getPublicUrl(path).data.publicUrl;
  }

  function addMedia(container, item, full = false) {
    if (item.photo_path) {
      const image = document.createElement("img");
      image.className = full ? "dialog-media" : "message-photo";
      image.src = publicPhotoUrl(item.photo_path);
      image.alt = "A photo shared with this message";
      image.loading = "lazy";
      container.append(image);
    }
    if (item.gif_url && full) {
      const gif = document.createElement("img");
      gif.className = "dialog-media";
      gif.src = item.gif_url;
      gif.alt = "A GIF shared with this message";
      gif.loading = "lazy";
      container.append(gif);
    } else if (item.gif_url) {
      const gifNote = document.createElement("p");
      gifNote.className = "message-media gif-note";
      gifNote.textContent = "GIF attached · open message to view";
      container.append(gifNote);
    }
    if (item.music_url) {
      const link = document.createElement("a");
      link.className = "message-media";
      link.href = item.music_url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "♫ A song attached to this memory ↗";
      container.append(link);
    }
  }

  function openMessage(item) {
    dialogContent.replaceChildren();
    const title = document.createElement("h2");
    title.id = "dialog-title";
    title.textContent = "A message for you";
    const body = document.createElement("p");
    body.className = "dialog-message-text";
    body.textContent = item.message;
    const author = document.createElement("p");
    author.className = "message-author";
    author.textContent = `— ${item.name}`;
    dialogContent.append(title, body, author);
    addMedia(dialogContent, item, true);
    dialog.showModal();
  }

  function renderCard(item) {
    const card = document.createElement("article");
    card.className = "message-card";
    const heading = document.createElement("h3");
    heading.textContent = "A message for you";
    const body = document.createElement("p");
    body.className = "message-text";
    const isLong = item.message.length > PREVIEW_LENGTH;
    body.textContent = isLong ? `${item.message.slice(0, PREVIEW_LENGTH).trimEnd()}…` : item.message;
    const author = document.createElement("p");
    author.className = "message-author";
    author.textContent = `— ${item.name}`;
    card.append(heading, body);
    addMedia(card, item, false);
    card.append(author);
    const open = document.createElement("button");
    open.type = "button";
    open.className = "read-message-button";
    open.textContent = isLong ? "Read the full message ↗" : "Open message ↗";
    open.addEventListener("click", () => openMessage(item));
    card.append(open);
    return card;
  }

  async function loadMessages() {
    if (!clientReady) {
      grid.replaceChildren();
      const note = document.createElement("p");
      note.className = "messages-loading";
      note.textContent = "Messages are temporarily unavailable.";
      grid.append(note);
      console.error("Supabase public page configuration is missing.");
      return;
    }
    window.supabaseClient = window.supabase.createClient(window.LYNDA_SUPABASE_URL, window.LYNDA_SUPABASE_ANON_KEY);
    const { data, error } = await window.supabaseClient.from("contributions")
      .select("id,name,message,photo_path,gif_url,music_url,created_at")
      .eq("approved", true)
      .order("created_at", { ascending: false });
    grid.replaceChildren();
    if (error) {
      console.error("Could not load approved messages:", error);
      const note = document.createElement("p");
      note.className = "messages-loading";
      note.textContent = "Messages are temporarily unavailable.";
      grid.append(note);
      return;
    }
    if (!data || data.length === 0) {
      const note = document.createElement("p");
      note.className = "messages-loading";
      note.textContent = "The messages will appear here.";
      grid.append(note);
      return;
    }
    data.forEach((item) => grid.append(renderCard(item)));
    setView("scrapbook");
  }

  function setView(view) {
    grid.classList.toggle("is-memory-book", view === "book");
    viewButtons.forEach((button) => {
      const active = button.dataset.view === view;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  viewButtons.forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  loadMessages();
})();
