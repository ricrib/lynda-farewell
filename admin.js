(() => {
  const loginPanel = document.getElementById("login-panel");
  const adminContent = document.getElementById("admin-content");
  const loginForm = document.getElementById("login-form");
  const loginStatus = document.getElementById("login-status");
  const list = document.getElementById("admin-list");
  const count = document.getElementById("admin-count");

  if (!window.supabase || !window.LYNDA_SUPABASE_URL || window.LYNDA_SUPABASE_URL.startsWith("YOUR_")) {
    loginStatus.textContent = "Supabase has not been configured yet.";
    loginForm.querySelector("button").disabled = true;
    return;
  }
  const client = window.supabase.createClient(window.LYNDA_SUPABASE_URL, window.LYNDA_SUPABASE_ANON_KEY);
  function showSignedIn(signedIn) { loginPanel.hidden = signedIn; adminContent.hidden = !signedIn; }

  async function loadMessages() {
    list.replaceChildren();
    const { data, error } = await client.from("contributions")
      .select("id,name,message,photo_path,gif_url,music_url,approved,created_at")
      .order("created_at", { ascending: false });
    if (error) { count.textContent = "Unable to load contributions. Check admin permissions and database update."; console.error(error); return; }
    const approvedCount = data.filter((item) => item.approved).length;
    count.textContent = `${data.length} contribution${data.length === 1 ? "" : "s"} · ${approvedCount} published · ${data.length - approvedCount} awaiting review`;
    data.forEach((item) => {
      const article = document.createElement("article"); article.className = "admin-item";
      const meta = document.createElement("div"); meta.className = "admin-meta";
      meta.textContent = `${new Date(item.created_at).toLocaleString()} · ${item.approved ? "Published" : "Awaiting review"}`;
      const heading = document.createElement("h3"); heading.textContent = item.name;
      const body = document.createElement("p"); body.textContent = item.message;
      article.append(meta, heading, body);
      if (item.gif_url) { const img = document.createElement("img"); img.className = "admin-media-preview"; img.src = item.gif_url; img.alt = "Attached GIF"; article.append(img); }
      if (item.photo_path) {
        const { data: urlData } = client.storage.from("contribution-photos").getPublicUrl(item.photo_path);
        const img = document.createElement("img"); img.className = "admin-media-preview"; img.src = urlData.publicUrl; img.alt = "Attached photo"; article.append(img);
      }
      if (item.music_url) { const a = document.createElement("a"); a.href = item.music_url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "Open music link ↗"; article.append(a); }
      const actions = document.createElement("div"); actions.className = "admin-actions";
      const approval = document.createElement("button"); approval.className = "approval-button"; approval.type = "button";
      approval.textContent = item.approved ? "Unpublish message" : "Approve and publish";
      approval.addEventListener("click", async () => {
        approval.disabled = true;
        const { error: updateError } = await client.from("contributions").update({ approved: !item.approved }).eq("id", item.id);
        if (updateError) { alert("Could not update publication status. Check the database update and permissions."); console.error(updateError); approval.disabled = false; return; }
        await loadMessages();
      });
      const del = document.createElement("button"); del.className = "delete-button"; del.type = "button"; del.textContent = "Delete contribution";
      del.addEventListener("click", async () => {
        if (!confirm(`Delete the message from ${item.name}? This cannot be undone.`)) return;
        const { error: deleteError } = await client.from("contributions").delete().eq("id", item.id);
        if (deleteError) { alert("Could not delete this contribution. Check your admin permissions."); return; }
        if (item.photo_path) await client.storage.from("contribution-photos").remove([item.photo_path]);
        await loadMessages();
      });
      actions.append(approval, del); article.append(actions); list.append(article);
    });
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault(); const button = loginForm.querySelector("button"); button.disabled = true; loginStatus.textContent = "Signing in…";
    const formData = new FormData(loginForm);
    const { error } = await client.auth.signInWithPassword({ email: formData.get("email"), password: formData.get("password") });
    button.disabled = false;
    if (error) { loginStatus.textContent = "Sign-in failed. Check your credentials."; return; }
    loginStatus.textContent = ""; showSignedIn(true); await loadMessages();
  });
  document.getElementById("signout-button").addEventListener("click", async () => { await client.auth.signOut(); showSignedIn(false); });
  client.auth.getSession().then(async ({ data }) => { if (data.session) { showSignedIn(true); await loadMessages(); } });
})();
