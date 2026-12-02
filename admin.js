(() => {
  const loginPanel = document.getElementById("login-panel");
  const adminContent = document.getElementById("admin-content");
  const loginForm = document.getElementById("login-form");
  const loginStatus = document.getElementById("login-status");
  const list = document.getElementById("admin-list");
  const count = document.getElementById("admin-count");

  if (!window.supabase || !window.LYNDA_SUPABASE_URL ||
      window.LYNDA_SUPABASE_URL.startsWith("YOUR_")) {
    loginStatus.textContent = "Supabase has not been configured yet.";
    loginForm.querySelector("button").disabled = true;
    return;
  }
  const client = window.supabase.createClient(window.LYNDA_SUPABASE_URL, window.LYNDA_SUPABASE_ANON_KEY);

  const escapeText = (value) => String(value ?? "");
  function showSignedIn(signedIn) {
    loginPanel.hidden = signedIn;
    adminContent.hidden = !signedIn;
  }

  async function loadMessages() {
    list.replaceChildren();
    const { data, error } = await client.from("contributions")
      .select("id,name,message,photo_path,gif_url,music_url,created_at")
      .order("created_at", { ascending: false });
    if (error) {
      count.textContent = "Unable to load contributions. Check admin permissions.";
      return;
    }
    count.textContent = `${data.length} contribution${data.length === 1 ? "" : "s"}`;
    data.forEach((item) => {
      const article = document.createElement("article");
      article.className = "admin-item";
      const heading = document.createElement("h3");
      heading.textContent = item.name;
      const meta = document.createElement("div");
      meta.className = "admin-meta";
      meta.textContent = new Date(item.created_at).toLocaleString();
      const body = document.createElement("p");
      body.textContent = item.message;
      article.append(meta, heading, body);

      const links = [];
      if (item.gif_url) links.push(["GIF link", item.gif_url]);
      if (item.music_url) links.push(["Music link", item.music_url]);
      links.forEach(([label, url]) => {
        const p = document.createElement("p");
        const a = document.createElement("a");
        a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = label;
        p.append(a); article.append(p);
      });
      if (item.photo_path) {
        const { data: urlData } = client.storage.from("contribution-photos").getPublicUrl(item.photo_path);
        const a = document.createElement("a");
        a.href = urlData.publicUrl; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "View attached photo";
        article.append(a);
      }
      const del = document.createElement("button");
      del.className = "delete-button"; del.type = "button"; del.textContent = "Delete contribution";
      del.addEventListener("click", async () => {
        if (!confirm(`Delete the message from ${item.name}? This cannot be undone.`)) return;
        const { error: deleteError } = await client.from("contributions").delete().eq("id", item.id);
        if (deleteError) { alert("Could not delete this contribution. Check your admin permissions."); return; }
        if (item.photo_path) {
          await client.storage.from("contribution-photos").remove([item.photo_path]);
        }
        await loadMessages();
      });
      article.append(del);
      list.append(article);
    });
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = loginForm.querySelector("button");
    button.disabled = true;
    loginStatus.textContent = "Signing in…";
    const formData = new FormData(loginForm);
    const { error } = await client.auth.signInWithPassword({
      email: formData.get("email"), password: formData.get("password")
    });
    button.disabled = false;
    if (error) { loginStatus.textContent = "Sign-in failed. Check your credentials."; return; }
    loginStatus.textContent = "";
    showSignedIn(true);
    await loadMessages();
  });

  document.getElementById("signout-button").addEventListener("click", async () => {
    await client.auth.signOut();
    showSignedIn(false);
  });

  client.auth.getSession().then(async ({ data }) => {
    if (data.session) { showSignedIn(true); await loadMessages(); }
  });
})();
