const STORAGE_KEY = "le-carnet-recettes-v1";
const SHOPPING_KEY = "le-carnet-courses-v1";

const starterRecipes = [
  {
    id: "starter-pasta",
    title: "Pâtes crémeuses au citron",
    category: "Plats",
    servings: 2,
    prepTime: 10,
    cookTime: 15,
    description: "Fraîches, simples et prêtes en un rien de temps.",
    ingredients: ["200 g de pâtes", "1 citron non traité", "15 cl de crème", "40 g de parmesan", "Quelques feuilles de basilic"],
    instructions: ["Faites cuire les pâtes dans une grande casserole d’eau salée.", "Prélevez le zeste du citron et pressez son jus.", "Faites chauffer la crème avec le zeste et le jus, puis ajoutez le parmesan.", "Mélangez avec les pâtes égouttées et servez avec le basilic."],
    emoji: "🍋"
  },
  {
    id: "starter-cake",
    title: "Gâteau moelleux aux pommes",
    category: "Desserts",
    servings: 6,
    prepTime: 15,
    cookTime: 35,
    description: "Le gâteau tout doux des goûters d’automne.",
    ingredients: ["3 pommes", "180 g de farine", "100 g de sucre", "2 œufs", "80 g de beurre fondu", "1 sachet de levure"],
    instructions: ["Préchauffez le four à 180 °C.", "Mélangez les œufs et le sucre, puis incorporez la farine et la levure.", "Ajoutez le beurre fondu et les pommes coupées en dés.", "Versez dans un moule et enfournez 35 minutes."],
    emoji: "🍎"
  },
  {
    id: "starter-salad",
    title: "Salade croquante de saison",
    category: "Entrées",
    servings: 2,
    prepTime: 15,
    cookTime: 0,
    description: "Quelques bons produits, une vinaigrette maison et c’est prêt.",
    ingredients: ["1 cœur de laitue", "1 pomme", "50 g de noix", "80 g de fromage de chèvre", "1 c. à soupe de miel"],
    instructions: ["Lavez et essorez la salade.", "Coupez la pomme en fines lamelles et émiettez le fromage.", "Préparez une vinaigrette avec le miel, du vinaigre et de l’huile.", "Assemblez avec les noix et servez aussitôt."],
    emoji: "🥗"
  }
];

let recipes = loadJson(STORAGE_KEY, null);
let shoppingItems = loadJson(SHOPPING_KEY, []);
let selectedCategory = "Toutes";
let selectedPhoto = "";
let toastTimer;

if (!Array.isArray(recipes)) {
  recipes = starterRecipes;
  saveRecipes();
}
if (!Array.isArray(shoppingItems)) shoppingItems = [];

const views = ["recipes", "add", "import", "shopping"];
const viewLabels = { recipes: "MES RECETTES", add: "AJOUTER UNE RECETTE", import: "IMPORTER UNE RECETTE", shopping: "LISTE DE COURSES" };

function loadJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.error(`Impossible de lire ${key} depuis le stockage local.`, error);
    return fallback;
  }
}

function saveRecipes() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
  } catch (error) {
    console.error("Impossible d’enregistrer les recettes.", error);
    showToast("Enregistrement impossible : l’espace de stockage est peut-être plein.");
    throw error;
  }
}

function saveShopping() {
  try {
    localStorage.setItem(SHOPPING_KEY, JSON.stringify(shoppingItems));
  } catch (error) {
    console.error("Impossible d’enregistrer la liste de courses.", error);
    showToast("Impossible d’enregistrer la liste de courses.");
    throw error;
  }
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function getVideoEmbed(value) {
  if (!value) return null;

  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const host = url.hostname.toLowerCase();
  const youtubeHosts = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"];
  let videoId = "";
  if (youtubeHosts.includes(host) || host === "youtu.be" || host === "www.youtu.be") {
    if (host === "youtu.be" || host === "www.youtu.be") {
      videoId = url.pathname.split("/").filter(Boolean)[0] || "";
    } else if (url.pathname === "/watch") {
      videoId = url.searchParams.get("v") || "";
    } else {
      videoId = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/]+)/)?.[1] || "";
    }
    if (!/^[\w-]{11}$/.test(videoId)) return null;
    return { platform: "youtube", src: `https://www.youtube-nocookie.com/embed/${videoId}` };
  }

  if (["tiktok.com", "www.tiktok.com", "m.tiktok.com"].includes(host)) {
    const match = url.pathname.match(/\/@[^/]+\/video\/(\d+)(?:\/|$)/)
      || url.pathname.match(/^\/(?:embed\/v2|player\/v1)\/(\d+)(?:\/|$)/);
    if (!match) return null;
    return { platform: "tiktok", src: `https://www.tiktok.com/player/v1/${match[1]}` };
  }

  return null;
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function goTo(view) {
  if (!views.includes(view)) return;
  document.querySelectorAll(".view").forEach((section) => section.classList.toggle("active", section.id === `view-${view}`));
  document.querySelectorAll(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  document.getElementById("breadcrumb-current").textContent = viewLabels[view];
  if (view === "recipes") renderRecipes();
  if (view === "shopping") renderShopping();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function recipeCover(recipe, large = false) {
  if (recipe.photo) return `<img src="${recipe.photo}" alt="">`;
  const emoji = recipe.emoji || "🍽️";
  return `<span class="cover-emoji${large ? " large" : ""}" aria-hidden="true">${escapeHtml(emoji)}</span>`;
}

function renderRecipes() {
  const query = document.getElementById("recipe-search").value.trim().toLocaleLowerCase("fr");
  const visible = recipes.filter((recipe) => {
    const matchesCategory = selectedCategory === "Toutes" || recipe.category === selectedCategory;
    const matchesQuery = !query || [recipe.title, recipe.description, ...(recipe.ingredients || [])]
      .join(" ").toLocaleLowerCase("fr").includes(query);
    return matchesCategory && matchesQuery;
  });
  document.getElementById("recipe-count").textContent = recipes.length;
  const grid = document.getElementById("recipe-grid");
  grid.innerHTML = visible.map((recipe) => `
    <article class="recipe-card">
      <button class="card-open" data-recipe-id="${escapeHtml(recipe.id)}" aria-label="Ouvrir ${escapeHtml(recipe.title)}">
        <div class="recipe-cover ${recipe.photo ? "" : `cover-${escapeHtml((recipe.category || "Plats").toLocaleLowerCase("fr"))}`}">
          ${recipeCover(recipe)}
          <span class="cover-tag">${escapeHtml(recipe.category || "Recette")}</span>
        </div>
        <div class="recipe-card-body">
          <h3>${escapeHtml(recipe.title)}</h3>
          <p class="recipe-description">${escapeHtml(recipe.description || "Une recette à garder précieusement.")}</p>
          <div class="recipe-meta">
            <span>◷ ${Number(recipe.prepTime || 0) + Number(recipe.cookTime || 0)} min</span>
            <span>♧ ${escapeHtml(recipe.servings || 4)} portions</span>
            <span>☷ ${(recipe.ingredients || []).length} ingrédients</span>
          </div>
        </div>
      </button>
    </article>
  `).join("");
  grid.querySelectorAll("[data-recipe-id]").forEach((button) => button.addEventListener("click", () => openRecipe(button.dataset.recipeId)));
  document.getElementById("recipe-empty").classList.toggle("hidden", visible.length !== 0);
  grid.classList.toggle("hidden", visible.length === 0);
}

function openRecipe(id) {
  const recipe = recipes.find((item) => item.id === id);
  if (!recipe) return;
  const sourceUrl = safeUrl(recipe.sourceUrl);
  const video = getVideoEmbed(recipe.videoUrl || recipe.sourceUrl);
  const instructions = (recipe.instructions || []).filter(Boolean);
  document.getElementById("recipe-detail").innerHTML = `
    <div class="detail-cover ${recipe.photo ? "" : `cover-${escapeHtml((recipe.category || "Plats").toLocaleLowerCase("fr"))}`}">${recipeCover(recipe, true)}</div>
    <div class="detail-content">
      <p class="eyebrow"><span class="eyebrow-line"></span> ${escapeHtml(recipe.category || "RECETTE").toLocaleUpperCase("fr")}</p>
      <h2 id="dialog-title">${escapeHtml(recipe.title)}</h2>
      <p>${escapeHtml(recipe.description || "")}</p>
      <div class="detail-meta"><span>◷ ${Number(recipe.prepTime || 0)} min de préparation</span><span>♨ ${Number(recipe.cookTime || 0)} min de cuisson</span><span>♧ ${escapeHtml(recipe.servings || 4)} portions</span></div>
      ${video ? `<section class="recipe-video-section"><h3>Vidéo de la recette</h3><div class="video-player video-player-${video.platform}"><iframe src="${escapeHtml(video.src)}" title="Vidéo de ${escapeHtml(recipe.title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div></section>` : ""}
      <h3>Ingrédients</h3><ul>${(recipe.ingredients || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      ${instructions.length ? `<h3>Préparation</h3><ol>${instructions.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>` : ""}
      ${sourceUrl ? `<p><a class="source-link" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">Voir la publication d’origine ↗</a></p>` : ""}
      <div class="detail-actions"><button class="button button-primary" id="add-recipe-to-list">＋ Ajouter les ingrédients aux courses</button><button class="button button-outline" id="delete-recipe">Supprimer la recette</button></div>
    </div>`;
  document.getElementById("add-recipe-to-list").addEventListener("click", () => addRecipeIngredients(recipe));
  document.getElementById("delete-recipe").addEventListener("click", () => {
    if (!window.confirm(`Supprimer « ${recipe.title} » de votre carnet ?`)) return;
    recipes = recipes.filter((item) => item.id !== recipe.id);
    saveRecipes();
    document.getElementById("recipe-dialog").close();
    renderRecipes();
    showToast("Recette supprimée.");
  });
  document.getElementById("recipe-dialog").showModal();
}

function addRecipeIngredients(recipe) {
  const existing = new Set(shoppingItems.map((item) => item.text.trim().toLocaleLowerCase("fr")));
  const newItems = (recipe.ingredients || [])
    .filter((text) => !existing.has(text.trim().toLocaleLowerCase("fr")))
    .map((text) => ({ id: crypto.randomUUID(), text, checked: false }));
  shoppingItems = [...shoppingItems, ...newItems];
  saveShopping();
  renderShopping();
  showToast(newItems.length ? `${newItems.length} ingrédient${newItems.length > 1 ? "s ajoutés" : " ajouté"} à la liste.` : "Ces ingrédients sont déjà dans votre liste.");
}

function renderShopping() {
  const list = document.getElementById("shopping-list");
  list.innerHTML = shoppingItems.map((item) => `
    <li class="shopping-item${item.checked ? " checked" : ""}">
      <input type="checkbox" data-toggle-item="${escapeHtml(item.id)}" ${item.checked ? "checked" : ""} aria-label="Cocher ${escapeHtml(item.text)}">
      <span>${escapeHtml(item.text)}</span>
      <button class="remove-item" data-remove-item="${escapeHtml(item.id)}" aria-label="Supprimer ${escapeHtml(item.text)}">×</button>
    </li>`).join("");
  list.querySelectorAll("[data-toggle-item]").forEach((input) => input.addEventListener("change", () => {
    const item = shoppingItems.find((entry) => entry.id === input.dataset.toggleItem);
    if (item) item.checked = input.checked;
    saveShopping();
    renderShopping();
  }));
  list.querySelectorAll("[data-remove-item]").forEach((button) => button.addEventListener("click", () => {
    shoppingItems = shoppingItems.filter((item) => item.id !== button.dataset.removeItem);
    saveShopping();
    renderShopping();
  }));
  const checkedCount = shoppingItems.filter((item) => item.checked).length;
  document.getElementById("shopping-count").textContent = shoppingItems.filter((item) => !item.checked).length;
  document.getElementById("shopping-progress").textContent = shoppingItems.length
    ? `${checkedCount} sur ${shoppingItems.length} article${shoppingItems.length > 1 ? "s" : ""} coché${shoppingItems.length > 1 ? "s" : ""}`
    : "Votre liste est prête à être remplie.";
  document.getElementById("shopping-empty").classList.toggle("hidden", shoppingItems.length !== 0);
  list.classList.toggle("hidden", shoppingItems.length === 0);
}

function linesFrom(text) {
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function makeRecipe(data, extra = {}) {
  return {
    id: crypto.randomUUID(),
    title: data.title.trim(),
    category: data.category || "Plats",
    servings: Number(data.servings) || 4,
    prepTime: Number(data.prepTime) || 0,
    cookTime: Number(data.cookTime) || 0,
    description: (data.description || "").trim(),
    ingredients: linesFrom(data.ingredients || ""),
    instructions: linesFrom(data.instructions || ""),
    videoUrl: (data.videoUrl || "").trim(),
    ...extra
  };
}

function hasValidVideoUrl(data) {
  if (!data.videoUrl.trim()) return true;
  if (getVideoEmbed(data.videoUrl)) return true;
  showToast("Ajoutez un lien de vidéo YouTube ou TikTok pris en charge.");
  return false;
}

document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => goTo(button.dataset.view)));
document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => goTo(button.dataset.go)));
document.getElementById("recipe-search").addEventListener("input", renderRecipes);
document.querySelectorAll(".filter-chip").forEach((button) => button.addEventListener("click", () => {
  selectedCategory = button.dataset.category;
  document.querySelectorAll(".filter-chip").forEach((chip) => chip.classList.toggle("selected", chip === button));
  renderRecipes();
}));

document.getElementById("recipe-photo").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showToast("Choisissez un fichier image.");
    event.target.value = "";
    return;
  }
  const reader = new FileReader();
  reader.onerror = () => showToast("Cette photo n’a pas pu être lue.");
  reader.onload = () => {
    const image = new Image();
    image.onerror = () => showToast("Cette photo ne peut pas être affichée.");
    image.onload = () => {
      const maxSide = 1200;
      const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      selectedPhoto = canvas.toDataURL("image/jpeg", 0.78);
      document.getElementById("photo-preview").innerHTML = `<img src="${selectedPhoto}" alt="Aperçu de la photo choisie">`;
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
});

document.getElementById("recipe-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget).entries());
  if (!hasValidVideoUrl(data)) return;
  const recipe = makeRecipe(data, { photo: selectedPhoto });
  recipes.unshift(recipe);
  try {
    saveRecipes();
  } catch {
    recipes.shift();
    return;
  }
  event.currentTarget.reset();
  selectedPhoto = "";
  document.getElementById("photo-preview").innerHTML = "<span>📷</span><strong>Votre photo</strong><small>Une image rend la recette encore plus appétissante.</small>";
  goTo("recipes");
  showToast("Votre recette a rejoint le carnet !");
});

document.getElementById("import-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget).entries());
  if (!hasValidVideoUrl(data)) return;
  if (data.sourceUrl && !safeUrl(data.sourceUrl)) {
    showToast("Le lien doit commencer par http:// ou https://.");
    return;
  }
  const recipe = makeRecipe(data, { sourceUrl: safeUrl(data.sourceUrl) });
  recipes.unshift(recipe);
  try {
    saveRecipes();
  } catch {
    recipes.shift();
    return;
  }
  event.currentTarget.reset();
  goTo("recipes");
  showToast("Recette importée dans votre carnet !");
});

document.getElementById("shopping-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const text = String(data.get("item")).trim();
  if (!text) return;
  shoppingItems.push({ id: crypto.randomUUID(), text, checked: false });
  saveShopping();
  event.currentTarget.reset();
  renderShopping();
});

document.getElementById("clear-checked").addEventListener("click", () => {
  shoppingItems = shoppingItems.filter((item) => !item.checked);
  saveShopping();
  renderShopping();
});
document.getElementById("dialog-close").addEventListener("click", () => document.getElementById("recipe-dialog").close());
document.getElementById("recipe-dialog").addEventListener("click", (event) => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});

renderRecipes();
renderShopping();
