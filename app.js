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
let selectedImportPhoto = "";
let editingRecipeId = null;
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

function exportNotebook() {
  const backup = {
    format: "le-carnet-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    recipes,
    shoppingItems
  };
  const date = new Date().toISOString().slice(0, 10);
  let downloadUrl = "";
  let link;
  try {
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json;charset=utf-8" });
    downloadUrl = URL.createObjectURL(blob);
    link = document.createElement("a");
    link.href = downloadUrl;
    link.download = `atelier-gourmand-carnet-${date}.json`;
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    showToast(`Sauvegarde JSON téléchargée (${recipes.length} recettes).`);
  } catch (error) {
    console.error("Impossible de créer la sauvegarde JSON.", error);
    showToast("L’export a échoué. Vérifiez l’espace disponible sur votre appareil.");
  } finally {
    if (link) link.remove();
    if (downloadUrl) window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  }
}

function getPhotoSource(photo) {
  if (typeof photo !== "string") return "";
  if (/^data:image\/(?:jpeg|png|webp);base64,/i.test(photo)) return photo;
  return safeUrl(photo);
}

function resizePhotoFile(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Le fichier sélectionné n’est pas une image."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Cette photo n’a pas pu être lue."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Cette photo ne peut pas être affichée."));
      image.onload = () => {
        try {
          const maxSide = 1200;
          const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(image.width * scale);
          canvas.height = Math.round(image.height * scale);
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Impossible de redimensionner cette photo.");
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        } catch (error) {
          reject(error);
        }
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function resetPhotoPreview(preview) {
  const placeholders = {
    "photo-preview": "<span>📷</span><strong>Votre photo</strong><small>Une image rend la recette encore plus appétissante.</small>",
    "import-photo-preview": "<span>📷</span><strong>Photo de la recette</strong><small>Facultatif · URL ou fichier image</small>"
  };
  preview.dataset.previewSource = "";
  preview.innerHTML = placeholders[preview.id];
}

function setPhotoPreview(preview, source, onError) {
  preview.dataset.previewSource = source;
  preview.innerHTML = `<img src="${escapeHtml(source)}" alt="Aperçu de la photo choisie">`;
  preview.querySelector("img").addEventListener("error", () => {
    if (preview.dataset.previewSource !== source) return;
    resetPhotoPreview(preview);
    if (onError) onError();
    showToast("La photo n’a pas pu être chargée. Vérifiez le fichier ou l’URL.");
  }, { once: true });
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

function getBaseServings(recipe) {
  return Number(recipe.servings) || 4;
}

function getSelectedServings(recipe) {
  return Number(recipe.adjustedServings) || getBaseServings(recipe);
}

function parseIngredientQuantity(value) {
  const fractions = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875 };
  const mixed = value.match(/^(\d+)\s+(.+)$/);
  if (mixed) return Number(mixed[1]) + parseIngredientQuantity(mixed[2]);

  const unicodeMixed = value.match(/^(\d+)([¼½¾⅓⅔⅛⅜⅝⅞])$/);
  if (unicodeMixed) return Number(unicodeMixed[1]) + fractions[unicodeMixed[2]];
  if (Object.prototype.hasOwnProperty.call(fractions, value)) return fractions[value];

  const fraction = value.match(/^(\d+)\/(\d+)$/);
  if (fraction) return Number(fraction[2]) ? Number(fraction[1]) / Number(fraction[2]) : NaN;
  return Number(value.replace(",", "."));
}

function formatIngredientQuantity(value) {
  const rounded = Number(value.toFixed(4));
  return String(rounded).replace(".", ",");
}

function scaleIngredient(ingredient, baseServings, targetServings) {
  const quantityPattern = /^(\s*)(\d+\s+(?:\d+\/\d+|[¼½¾⅓⅔⅛⅜⅝⅞])|\d+[¼½¾⅓⅔⅛⅜⅝⅞]|\d+\/\d+|\d+(?:[.,]\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])(?=\s|[a-zA-ZÀ-ÿµμ%°]|$)/u;
  const match = String(ingredient).match(quantityPattern);
  if (!match || !baseServings || !targetServings) return ingredient;

  const quantity = parseIngredientQuantity(match[2]);
  if (!Number.isFinite(quantity)) return ingredient;
  const scaledQuantity = quantity * targetServings / baseServings;
  return `${match[1]}${formatIngredientQuantity(scaledQuantity)}${ingredient.slice(match[0].length)}`;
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
  const photoSource = getPhotoSource(recipe.photo);
  if (photoSource) return `<img class="recipe-photo-image" src="${escapeHtml(photoSource)}" alt="${escapeHtml(recipe.title)}" loading="lazy">`;
  const emoji = recipe.emoji || "🍽️";
  return `<span class="cover-emoji${large ? " large" : ""}" aria-hidden="true">${escapeHtml(emoji)}</span>`;
}

function attachRecipePhotoFallback(image, recipe, notify = true) {
  image.addEventListener("error", () => {
    const fallback = document.createElement("span");
    fallback.className = "cover-emoji";
    fallback.textContent = recipe.emoji || "🍽️";
    fallback.setAttribute("aria-hidden", "true");
    image.replaceWith(fallback);
    if (notify) showToast("La photo de cette recette n’a pas pu être chargée.");
  }, { once: true });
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
        <div class="recipe-cover ${getPhotoSource(recipe.photo) ? "" : `cover-${escapeHtml((recipe.category || "Plats").toLocaleLowerCase("fr"))}`}">
          ${recipeCover(recipe)}
          <span class="cover-tag">${escapeHtml(recipe.category || "Recette")}</span>
        </div>
        <div class="recipe-card-body">
          <h3>${escapeHtml(recipe.title)}</h3>
          <p class="recipe-description">${escapeHtml(recipe.description || "Une recette à garder précieusement.")}</p>
          <div class="recipe-meta">
            <span>◷ ${Number(recipe.prepTime || 0) + Number(recipe.cookTime || 0)} min</span>
            <span>♧ ${escapeHtml(getSelectedServings(recipe))} portions</span>
            <span>☷ ${(recipe.ingredients || []).length} ingrédients</span>
            <span class="recipe-rating">${renderRatingInline(recipe)}</span>
          </div>
        </div>
      </button>
    </article>
  `).join("");
  grid.querySelectorAll("[data-recipe-id]").forEach((button) => button.addEventListener("click", () => openRecipe(button.dataset.recipeId)));
  grid.querySelectorAll(".recipe-photo-image").forEach((image) => {
    const recipeId = image.closest("[data-recipe-id]").dataset.recipeId;
    const recipe = recipes.find((item) => item.id === recipeId);
    if (recipe) attachRecipePhotoFallback(image, recipe, false);
  });
  document.getElementById("recipe-empty").classList.toggle("hidden", visible.length !== 0);
  grid.classList.toggle("hidden", visible.length === 0);
}

function getReviewStats(recipe) {
  const reviews = Array.isArray(recipe.reviews)
    ? recipe.reviews.filter((review) => review && Number.isInteger(Number(review.rating)) && Number(review.rating) >= 1 && Number(review.rating) <= 5)
    : [];
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length
    : 0;
  return { reviews, average, count: reviews.length };
}

function renderStars(rating) {
  const roundedRating = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  const label = `${Number(rating).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} sur 5`;
  return `<span class="display-stars" role="img" aria-label="${escapeHtml(label)}">${"★".repeat(roundedRating)}<span class="stars-empty">${"☆".repeat(5 - roundedRating)}</span></span>`;
}

function renderRatingInline(recipe) {
  const { count, average } = getReviewStats(recipe);
  return count
    ? `<span class="rating-value">★ ${average.toFixed(1).replace(".", ",")}</span> <span class="rating-count">(${count})</span>`
    : `<span class="rating-empty">☆ Pas encore notée</span>`;
}

function renderRecipeReviews(recipe) {
  const { reviews, average, count } = getReviewStats(recipe);
  const summary = document.getElementById("reviews-summary");
  const list = document.getElementById("reviews-list");
  if (!summary || !list) return;

  summary.innerHTML = count
    ? `<strong class="review-average">${average.toFixed(1).replace(".", ",")}<span> / 5</span></strong>${renderStars(average)}<span class="review-count">${count} avis</span>`
    : `<strong class="review-average">—<span> / 5</span></strong>${renderStars(0)}<span class="review-count">Aucun avis pour le moment</span>`;

  list.innerHTML = count
    ? [...reviews].reverse().map((review) => {
      const date = review.createdAt ? new Date(review.createdAt) : null;
      const dateLabel = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("fr-FR") : "";
      return `<article class="review-item">
        <div class="review-item-head"><strong>${escapeHtml(review.name || "Visiteur")}</strong>${renderStars(Number(review.rating))}<time>${escapeHtml(dateLabel)}</time></div>
        <p>${escapeHtml(review.comment || "")}</p>
      </article>`;
    }).join("")
    : `<p class="reviews-empty">Soyez le premier à partager votre avis sur cette recette.</p>`;
}

function openRecipe(id) {
  const recipe = recipes.find((item) => item.id === id);
  if (!recipe) return;
  document.getElementById("recipe-detail").classList.remove("hidden");
  document.getElementById("recipe-edit-panel").classList.add("hidden");
  document.getElementById("recipe-dialog").setAttribute("aria-labelledby", "dialog-title");
  editingRecipeId = null;
  const sourceUrl = safeUrl(recipe.sourceUrl);
  const video = getVideoEmbed(recipe.videoUrl || (!recipe.videoUrlDisabled ? recipe.sourceUrl : ""));
  const instructions = stepsFrom((recipe.instructions || []).join("\n"));
  const baseServings = getBaseServings(recipe);
  const selectedServings = getSelectedServings(recipe);
  document.getElementById("recipe-detail").innerHTML = `
    <div class="detail-cover ${getPhotoSource(recipe.photo) ? "" : `cover-${escapeHtml((recipe.category || "Plats").toLocaleLowerCase("fr"))}`}">${recipeCover(recipe, true)}</div>
    <div class="detail-photo-actions">
      <button class="button button-outline" id="change-recipe-photo" type="button">Ajouter ou changer la photo</button>
      <input id="existing-recipe-photo-file" type="file" accept="image/*" hidden>
      <div class="detail-photo-url">
        <input id="existing-recipe-photo-url" type="url" value="${escapeHtml(getPhotoSource(recipe.photo).startsWith("data:image/") ? "" : getPhotoSource(recipe.photo))}" placeholder="https://exemple.fr/ma-photo.jpg" aria-label="URL de la photo">
        <button class="button button-outline" id="save-recipe-photo-url" type="button">Utiliser l’URL</button>
      </div>
    </div>
    <div class="detail-content">
      <p class="eyebrow"><span class="eyebrow-line"></span> ${escapeHtml(recipe.category || "RECETTE").toLocaleUpperCase("fr")}</p>
      <h2 id="dialog-title">${escapeHtml(recipe.title)}</h2>
      <p>${escapeHtml(recipe.description || "")}</p>
      <div class="detail-meta">
        <span>◷ ${Number(recipe.prepTime || 0)} min de préparation</span>
        <span>♨ ${Number(recipe.cookTime || 0)} min de cuisson</span>
        <div class="servings-control"><span>♧ Portions</span><button type="button" data-servings-step="-1" aria-label="Retirer une portion">−</button><input id="recipe-servings" type="number" min="1" max="100" step="1" value="${escapeHtml(selectedServings)}" aria-label="Nombre de portions"><button type="button" data-servings-step="1" aria-label="Ajouter une portion">+</button></div>
      </div>
      ${video ? `<section class="recipe-video-section"><h3>Vidéo de la recette</h3><div class="video-player video-player-${video.platform}"><iframe src="${escapeHtml(video.src)}" title="Vidéo de ${escapeHtml(recipe.title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div></section>` : ""}
      <h3>Ingrédients</h3><ul id="recipe-ingredient-list">${(recipe.ingredients || []).map((item) => `<li>${escapeHtml(scaleIngredient(item, baseServings, selectedServings))}</li>`).join("")}</ul>
      ${instructions.length ? `<h3>Préparation</h3><ol>${instructions.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>` : ""}
      <section class="recipe-variants-section">
        <h3>Variantes, astuces et explications d’épices</h3>
        <form id="variants-form">
          <label class="sr-only" for="recipe-variants">Variantes, astuces et explications d’épices</label>
          <textarea id="recipe-variants" name="variants" rows="4" maxlength="1500" placeholder="Ajoutez ici vos variantes, astuces de préparation ou explications sur les épices…">${escapeHtml(recipe.variants || "")}</textarea>
          <button class="button button-outline" type="submit">Enregistrer ces notes</button>
        </form>
      </section>
      ${sourceUrl ? `<p><a class="source-link" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">Voir la publication d’origine ↗</a></p>` : ""}
      <div class="detail-actions"><button class="button button-outline" id="edit-recipe" type="button">Modifier la recette</button><button class="button button-primary" id="add-recipe-to-list">＋ Ajouter les ingrédients aux courses</button><button class="button button-outline" id="delete-recipe">Supprimer la recette</button></div>
      <section class="reviews-section">
        <h3>Avis et notes</h3>
        <div class="reviews-summary" id="reviews-summary"></div>
        <p class="review-storage-note">Les avis sont enregistrés dans ce navigateur.</p>
        <form class="review-form" id="review-form">
          <fieldset class="rating-fieldset">
            <legend>Votre note <span aria-hidden="true">*</span></legend>
            <div class="star-picker">
              ${[1, 2, 3, 4, 5].map((rating) => `<label data-rating="${rating}"><input type="radio" name="reviewRating" value="${rating}" required><span aria-hidden="true">★</span><span class="sr-only">${rating} étoile${rating > 1 ? "s" : ""}</span></label>`).join("")}
            </div>
          </fieldset>
          <label class="field-label">Votre prénom<input name="reviewName" required maxlength="50" placeholder="Ex. Camille"></label>
          <label class="field-label">Votre commentaire<textarea name="reviewComment" rows="3" required maxlength="500" placeholder="Qu’avez-vous pensé de cette recette ?"></textarea></label>
          <button class="button button-primary" type="submit">Publier mon avis</button>
        </form>
        <div class="reviews-list" id="reviews-list"></div>
      </section>
    </div>`;
  renderRecipeReviews(recipe);
  const detailPhoto = document.querySelector("#recipe-detail .recipe-photo-image");
  if (detailPhoto) attachRecipePhotoFallback(detailPhoto, recipe);
  document.getElementById("change-recipe-photo").addEventListener("click", () => document.getElementById("existing-recipe-photo-file").click());
  document.getElementById("existing-recipe-photo-file").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      updateRecipePhoto(recipe, await resizePhotoFile(file));
    } catch (error) {
      showToast(error.message || "Cette photo n’a pas pu être traitée.");
    } finally {
      event.target.value = "";
    }
  });
  document.getElementById("save-recipe-photo-url").addEventListener("click", () => {
    const photoUrl = document.getElementById("existing-recipe-photo-url").value.trim();
    const source = safeUrl(photoUrl);
    if (!source) {
      showToast("Collez une URL d’image valide en http ou https.");
      return;
    }
    updateRecipePhoto(recipe, source);
  });
  document.getElementById("variants-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const previousVariants = recipe.variants || "";
    recipe.variants = document.getElementById("recipe-variants").value.trim();
    try {
      saveRecipes();
    } catch {
      recipe.variants = previousVariants;
      return;
    }
    showToast("Variantes et astuces enregistrées.");
  });
  document.querySelectorAll(".star-picker input[name='reviewRating']").forEach((input) => input.addEventListener("change", () => {
    document.querySelectorAll(".star-picker label").forEach((label) => {
      label.classList.toggle("selected", Number(label.dataset.rating) <= Number(input.value));
    });
  }));
  document.getElementById("review-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("reviewName") || "").trim();
    const comment = String(formData.get("reviewComment") || "").trim();
    const rating = Number(formData.get("reviewRating"));
    if (!name || !comment || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      showToast("Indiquez votre prénom, une note de 1 à 5 et un commentaire.");
      return;
    }

    const previousReviews = recipe.reviews;
    recipe.reviews = [...(Array.isArray(recipe.reviews) ? recipe.reviews : []), {
      id: crypto.randomUUID(),
      name,
      comment,
      rating,
      createdAt: new Date().toISOString()
    }];
    try {
      saveRecipes();
    } catch {
      recipe.reviews = previousReviews;
      return;
    }
    event.currentTarget.reset();
    document.querySelectorAll(".star-picker label").forEach((label) => label.classList.remove("selected"));
    renderRecipeReviews(recipe);
    renderRecipes();
    showToast("Merci pour votre avis !");
  });
  const servingsInput = document.getElementById("recipe-servings");
  servingsInput.addEventListener("input", () => {
    const servings = Number(servingsInput.value);
    if (Number.isInteger(servings) && servings >= 1 && servings <= 100) {
      updateRecipePortions(recipe, servings);
    }
  });
  servingsInput.addEventListener("change", () => {
    const servings = Number(servingsInput.value);
    if (!Number.isInteger(servings) || servings < 1 || servings > 100) {
      servingsInput.value = getSelectedServings(recipe);
    }
  });
  document.querySelectorAll("[data-servings-step]").forEach((button) => button.addEventListener("click", () => {
    const nextServings = Math.max(1, Math.min(100, Number(servingsInput.value || selectedServings) + Number(button.dataset.servingsStep)));
    servingsInput.value = nextServings;
    updateRecipePortions(recipe, nextServings);
  }));
  document.getElementById("add-recipe-to-list").addEventListener("click", () => addRecipeIngredients(recipe));
  document.getElementById("edit-recipe").addEventListener("click", () => openRecipeEditor(recipe));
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

function openRecipeEditor(recipe) {
  const form = document.getElementById("edit-recipe-form");
  const servings = getSelectedServings(recipe);
  form.elements.namedItem("title").value = recipe.title || "";
  form.elements.namedItem("servings").value = servings;
  form.elements.namedItem("prepTime").value = Number(recipe.prepTime) || 0;
  form.elements.namedItem("cookTime").value = Number(recipe.cookTime) || 0;
  form.elements.namedItem("ingredients").value = (recipe.ingredients || [])
    .map((ingredient) => scaleIngredient(ingredient, getBaseServings(recipe), servings)).join("\n");
  form.elements.namedItem("instructions").value = stepsFrom((recipe.instructions || []).join("\n")).join("\n");
  form.elements.namedItem("videoUrl").value = recipe.videoUrl || (!recipe.videoUrlDisabled && getVideoEmbed(recipe.sourceUrl) ? recipe.sourceUrl : "");
  editingRecipeId = recipe.id;
  document.getElementById("recipe-detail").classList.add("hidden");
  document.getElementById("recipe-edit-panel").classList.remove("hidden");
  document.getElementById("recipe-dialog").setAttribute("aria-labelledby", "edit-recipe-heading");
}

function updateShoppingForEditedRecipe(recipe, previousIngredients, nextIngredients, servings) {
  const usedIndexes = new Set();
  let changed = false;
  const updatedItems = [];

  shoppingItems.forEach((item) => {
    let ingredientIndex = item.recipeId === recipe.id ? Number(item.ingredientIndex) : -1;
    if (ingredientIndex < 0 && !item.recipeId) {
      ingredientIndex = previousIngredients.findIndex((ingredient, index) =>
        !usedIndexes.has(index)
        && item.text.trim().toLocaleLowerCase("fr") === ingredient.trim().toLocaleLowerCase("fr"));
    }

    if (ingredientIndex < 0) {
      updatedItems.push(item);
      return;
    }

    usedIndexes.add(ingredientIndex);
    const ingredient = nextIngredients[ingredientIndex];
    if (!ingredient) {
      changed = true;
      return;
    }

    const text = scaleIngredient(ingredient, servings, servings);
    const updatedItem = {
      ...item,
      text,
      checked: item.text === text ? item.checked : false,
      recipeId: recipe.id,
      ingredientIndex
    };
    if (JSON.stringify(updatedItem) !== JSON.stringify(item)) changed = true;
    updatedItems.push(updatedItem);
  });

  return { items: changed ? updatedItems : shoppingItems, changed };
}

function saveEditedRecipe(event) {
  event.preventDefault();
  const recipe = recipes.find((item) => item.id === editingRecipeId);
  if (!recipe) {
    showToast("Cette recette n’existe plus.");
    return;
  }

  const formData = Object.fromEntries(new FormData(event.currentTarget).entries());
  const title = formData.title.trim();
  const servings = Number(formData.servings);
  const prepTime = Number(formData.prepTime);
  const cookTime = Number(formData.cookTime);
  const ingredients = linesFrom(formData.ingredients || "");
  const instructions = stepsFrom(formData.instructions || "");
  if (!title || !ingredients.length
    || !Number.isInteger(servings) || servings < 1 || servings > 100
    || !Number.isInteger(prepTime) || prepTime < 0 || prepTime > 1440
    || !Number.isInteger(cookTime) || cookTime < 0 || cookTime > 1440) {
    showToast("Vérifiez le titre, les portions, les temps et la liste d’ingrédients.");
    return;
  }
  if (!hasValidVideoUrl(formData)) return;

  const previousRecipe = {
    ...recipe,
    ingredients: [...(recipe.ingredients || [])],
    instructions: [...(recipe.instructions || [])]
  };
  const selectedServings = getSelectedServings(recipe);
  const previousIngredients = previousRecipe.ingredients
    .map((ingredient) => scaleIngredient(ingredient, getBaseServings(recipe), selectedServings));
  const previousShoppingItems = shoppingItems;
  const shoppingUpdate = updateShoppingForEditedRecipe(recipe, previousIngredients, ingredients, servings);

  recipe.title = title;
  recipe.servings = servings;
  recipe.adjustedServings = servings;
  recipe.prepTime = prepTime;
  recipe.cookTime = cookTime;
  recipe.ingredients = ingredients;
  recipe.instructions = instructions;
  recipe.videoUrl = formData.videoUrl.trim();
  recipe.videoUrlDisabled = !recipe.videoUrl;
  shoppingItems = shoppingUpdate.items;

  let recipeSaved = false;
  try {
    saveRecipes();
    recipeSaved = true;
    if (shoppingUpdate.changed) saveShopping();
  } catch {
    Object.assign(recipe, previousRecipe);
    shoppingItems = previousShoppingItems;
    if (recipeSaved) {
      try {
        saveRecipes();
      } catch (error) {
        console.error("Impossible de rétablir la recette après l’échec de la liste de courses.", error);
      }
    }
    return;
  }

  event.currentTarget.reset();
  document.getElementById("recipe-dialog").close();
  renderRecipes();
  renderShopping();
  openRecipe(recipe.id);
  showToast("La recette a été modifiée et enregistrée sur cet appareil.");
}

function updateRecipePhoto(recipe, photo) {
  const source = getPhotoSource(photo);
  if (!source) {
    showToast("Choisissez une image ou collez une URL valide en http ou https.");
    return false;
  }

  const previousPhoto = recipe.photo;
  recipe.photo = source;
  try {
    saveRecipes();
  } catch {
    recipe.photo = previousPhoto;
    return false;
  }

  renderRecipes();
  const detailCover = document.querySelector("#recipe-detail .detail-cover");
  if (detailCover) {
    detailCover.className = `detail-cover ${getPhotoSource(recipe.photo) ? "" : `cover-${escapeHtml((recipe.category || "Plats").toLocaleLowerCase("fr"))}`}`;
    detailCover.innerHTML = recipeCover(recipe, true);
    const image = detailCover.querySelector(".recipe-photo-image");
    if (image) attachRecipePhotoFallback(image, recipe);
  }
  const photoUrlInput = document.getElementById("existing-recipe-photo-url");
  if (photoUrlInput) photoUrlInput.value = source.startsWith("data:image/") ? "" : source;
  showToast("Photo de la recette mise à jour.");
  return true;
}

function updateRecipePortions(recipe, targetServings) {
  if (getSelectedServings(recipe) === targetServings) return;
  const previousServings = recipe.adjustedServings;
  recipe.adjustedServings = targetServings;
  try {
    saveRecipes();
  } catch {
    recipe.adjustedServings = previousServings;
    document.getElementById("recipe-servings").value = getSelectedServings(recipe);
    return;
  }

  const baseServings = getBaseServings(recipe);
  document.getElementById("recipe-ingredient-list").innerHTML = (recipe.ingredients || [])
    .map((item) => `<li>${escapeHtml(scaleIngredient(item, baseServings, targetServings))}</li>`).join("");

  const previousShoppingItems = shoppingItems;
  shoppingItems = shoppingItems.map((item) => {
    if (item.recipeId !== recipe.id) return item;
    const ingredient = recipe.ingredients[item.ingredientIndex];
    return ingredient ? { ...item, text: scaleIngredient(ingredient, baseServings, targetServings) } : item;
  });
  if (shoppingItems.some((item, index) => item !== previousShoppingItems[index])) {
    try {
      saveShopping();
      renderShopping();
    } catch {
      shoppingItems = previousShoppingItems;
    }
  }
  renderRecipes();
}

function addRecipeIngredients(recipe) {
  const baseServings = getBaseServings(recipe);
  const targetServings = getSelectedServings(recipe);
  const previousShoppingItems = shoppingItems;
  const updatedShoppingItems = shoppingItems.map((item) => ({ ...item }));
  const recipeItems = new Map(updatedShoppingItems
    .filter((item) => item.recipeId === recipe.id)
    .map((item) => [item.ingredientIndex, item]));
  const newItems = [];
  (recipe.ingredients || []).forEach((ingredient, ingredientIndex) => {
    const text = scaleIngredient(ingredient, baseServings, targetServings);
    let item = recipeItems.get(ingredientIndex);
    if (!item) {
      item = updatedShoppingItems.find((entry) => !entry.recipeId
        && entry.text.trim().toLocaleLowerCase("fr") === ingredient.trim().toLocaleLowerCase("fr"));
      if (item) {
        item.recipeId = recipe.id;
        item.ingredientIndex = ingredientIndex;
      }
    }
    if (item) {
      item.text = text;
    } else {
      newItems.push({ id: crypto.randomUUID(), text, checked: false, recipeId: recipe.id, ingredientIndex });
    }
  });
  shoppingItems = [...updatedShoppingItems, ...newItems];
  try {
    saveShopping();
  } catch {
    shoppingItems = previousShoppingItems;
    return;
  }
  renderShopping();
  showToast(newItems.length ? `${newItems.length} ingrédient${newItems.length > 1 ? "s ajoutés" : " ajouté"} à la liste.` : "Les quantités de cette recette ont été mises à jour.");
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

function stepsFrom(text) {
  return text.split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !/^\d+$/.test(line))
    .map((line) => line.replace(/^\d+\s*[.):\-]\s*/, "").trim())
    .filter(Boolean);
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
    instructions: stepsFrom(data.instructions || ""),
    variants: (data.variants || "").trim(),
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
document.querySelector('[data-action="export"]').addEventListener("click", exportNotebook);
document.getElementById("recipe-search").addEventListener("input", renderRecipes);
document.querySelectorAll(".filter-chip").forEach((button) => button.addEventListener("click", () => {
  selectedCategory = button.dataset.category;
  document.querySelectorAll(".filter-chip").forEach((chip) => chip.classList.toggle("selected", chip === button));
  renderRecipes();
}));

document.getElementById("recipe-photo").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    selectedPhoto = await resizePhotoFile(file);
    const photoUrlInput = document.getElementById("photo-url");
    photoUrlInput.value = "";
    setPhotoPreview(document.getElementById("photo-preview"), selectedPhoto, () => { selectedPhoto = ""; });
  } catch (error) {
    showToast(error.message || "Cette photo n’a pas pu être traitée.");
  } finally {
    event.target.value = "";
  }
});

document.getElementById("photo-url").addEventListener("input", (event) => {
  selectedPhoto = "";
  if (!event.currentTarget.value.trim()) resetPhotoPreview(document.getElementById("photo-preview"));
});
document.getElementById("photo-url").addEventListener("change", (event) => {
  const input = event.currentTarget;
  const value = input.value.trim();
  if (!value) {
    resetPhotoPreview(document.getElementById("photo-preview"));
    return;
  }
  const source = safeUrl(value);
  if (!source) {
    showToast("Collez une URL d’image valide en http ou https.");
    return;
  }
  selectedPhoto = "";
  setPhotoPreview(document.getElementById("photo-preview"), source, () => {
    if (input.value.trim() === value) input.value = "";
    selectedPhoto = "";
  });
});

document.getElementById("import-recipe-photo").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    selectedImportPhoto = await resizePhotoFile(file);
    const photoUrlInput = document.querySelector('#import-form [name="photoUrl"]');
    photoUrlInput.value = "";
    setPhotoPreview(document.getElementById("import-photo-preview"), selectedImportPhoto, () => { selectedImportPhoto = ""; });
  } catch (error) {
    showToast(error.message || "Cette photo n’a pas pu être traitée.");
  } finally {
    event.target.value = "";
  }
});

document.querySelector('#import-form [name="photoUrl"]').addEventListener("input", (event) => {
  selectedImportPhoto = "";
  if (!event.currentTarget.value.trim()) resetPhotoPreview(document.getElementById("import-photo-preview"));
});
document.querySelector('#import-form [name="photoUrl"]').addEventListener("change", (event) => {
  const input = event.currentTarget;
  const value = input.value.trim();
  if (!value) {
    resetPhotoPreview(document.getElementById("import-photo-preview"));
    return;
  }
  const source = safeUrl(value);
  if (!source) {
    showToast("Collez une URL d’image valide en http ou https.");
    return;
  }
  selectedImportPhoto = "";
  setPhotoPreview(document.getElementById("import-photo-preview"), source, () => {
    if (input.value.trim() === value) input.value = "";
    selectedImportPhoto = "";
  });
});

document.getElementById("recipe-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget).entries());
  if (!hasValidVideoUrl(data)) return;
  const photoUrl = data.photoUrl.trim();
  const photo = photoUrl ? safeUrl(photoUrl) : selectedPhoto;
  if (photoUrl && !photo) {
    showToast("Collez une URL d’image valide en http ou https.");
    return;
  }
  const recipe = makeRecipe(data, { photo });
  recipes.unshift(recipe);
  try {
    saveRecipes();
  } catch {
    recipes.shift();
    return;
  }
  event.currentTarget.reset();
  selectedPhoto = "";
  resetPhotoPreview(document.getElementById("photo-preview"));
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
  const photoUrl = data.photoUrl.trim();
  const photo = photoUrl ? safeUrl(photoUrl) : selectedImportPhoto;
  if (photoUrl && !photo) {
    showToast("Collez une URL d’image valide en http ou https.");
    return;
  }
  const recipe = makeRecipe(data, { sourceUrl: safeUrl(data.sourceUrl), photo });
  recipes.unshift(recipe);
  try {
    saveRecipes();
  } catch {
    recipes.shift();
    return;
  }
  event.currentTarget.reset();
  selectedImportPhoto = "";
  resetPhotoPreview(document.getElementById("import-photo-preview"));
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
document.getElementById("cancel-recipe-edit").addEventListener("click", () => {
  editingRecipeId = null;
  document.getElementById("recipe-edit-panel").classList.add("hidden");
  document.getElementById("recipe-detail").classList.remove("hidden");
  document.getElementById("recipe-dialog").setAttribute("aria-labelledby", "dialog-title");
});
document.getElementById("edit-recipe-form").addEventListener("submit", saveEditedRecipe);

renderRecipes();
renderShopping();
