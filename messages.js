// Replace these illustrative entries with real contributions before publishing.
const messages = [
  {
    name: "A colleague",
    title: "Thank you for everything",
    text: "Working with you has been a wonderful experience. Thank you for the support, the conversations and all the moments that made the working day better. Wishing you every happiness in your next chapter."
  },
  {
    name: "A colleague",
    title: "Some memories stay forever",
    text: "The years may pass, teams may change, and offices may become home offices, but the people who make a difference are never forgotten. Thank you for being one of them."
  },
  {
    name: "A colleague",
    title: "Wishing you a wonderful new chapter",
    text: "I hope retirement brings you time for the people and things you love, new adventures and plenty of reasons to smile. You will be missed!"
  }
];

const grid = document.getElementById("message-grid");
messages.forEach((message) => {
  const card = document.createElement("article");
  card.className = "message-card";

  const heading = document.createElement("h3");
  heading.textContent = message.title || "A message for you";
  const body = document.createElement("p");
  body.className = "message-text";
  body.textContent = message.text;
  const author = document.createElement("p");
  author.className = "message-author";
  author.textContent = "— " + message.name;

  card.append(heading, body, author);

  if (message.photo) {
    const photo = document.createElement("img");
    photo.className = "message-photo";
    photo.src = message.photo;
    photo.alt = message.photoAlt || "A shared memory";
    card.append(photo);
  }
  if (message.musicUrl) {
    const music = document.createElement("a");
    music.className = "message-media";
    music.href = message.musicUrl;
    music.target = "_blank";
    music.rel = "noopener noreferrer";
    music.textContent = "♫ A song attached to this memory ↗";
    card.append(music);
  }
  if (message.gifUrl) {
    const gif = document.createElement("img");
    gif.className = "message-photo";
    gif.src = message.gifUrl;
    gif.alt = "A GIF shared with this message";
    card.append(gif);
  }
  grid.append(card);
});
