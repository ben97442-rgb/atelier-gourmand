import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCs3zkZTbX0qaAYjgIJAaQz3hXa1ANh_HQ",
  authDomain: "atelier-gourmand-4f689.firebaseapp.com",
  projectId: "atelier-gourmand-4f689",
  messagingSenderId: "891024504391",
  appId: "1:891024504391:web:0d467c808f42ecf42fa362"
};
const OWNER_EMAIL = "ben97442@gmail.com";
const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);

const STORAGE_KEY = "le-carnet-recettes-v1";
const SHOPPING_KEY = "le-carnet-courses-v1";
const SHOPPING_UPDATED_KEY = "le-carnet-courses-updated-v1";
const WEEKLY_PLAN_KEY = "le-carnet-planning-v1";
const SHOPPING_SETTINGS_KEY = "le-carnet-magasins-v1";
const ACTIVE_VIEW_SESSION_KEY = "atelier-gourmand-active-view";
const SHOPPING_PRICES_KEY = "le-carnet-prix-magasins-v1";
const LOYALTY_CARDS_KEY = "le-carnet-cartes-fidelite-v1";
const LOYALTY_CARDS_UPDATED_KEY = "le-carnet-cartes-fidelite-updated-v1";
const SHOPPING_BUDGET_KEY = "le-carnet-budget-courses-v1";
const SHOPPING_BUDGET_UPDATED_KEY = "le-carnet-budget-courses-updated-v1";
const SHOPPING_EXPENSES_KEY = "le-carnet-depenses-courses-v1";
const HTML5_QR_CODE_URL = "https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js";
const JS_BARCODE_URL = "https://cdn.jsdelivr.net/npm/jsbarcode@3.12.1/dist/JsBarcode.all.min.js";
const CATALOG_PHOTO_MAX_DATA_LENGTH = 350_000;
const DEFAULT_CATALOG_URL = "https://lapub.re/";
const STORE_CATALOG_URLS = {
  "leclerc": "https://www.e-leclerc.re/index.php/page/catalogues-reunion",
  "carrefour": "https://www.carrefour-reunion.com/catalogues/carrefour",
  "run market": "https://runmarket.re/",
  "super u": "https://www.magasins-u.re/catalogues/"
};
const WEEK_DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const WEEK_DAY_ABBREVIATIONS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const MEALS = [{ id: "midi", label: "Midi" }, { id: "soir", label: "Soir" }];
const DEFAULT_STORES = ["Leclerc", "Carrefour", "Run Market", "Super U", "Leader Price", "Inter Marché", "Score", "Autre"];
const PACKAGE_UNITS = ["g", "kg", "ml", "L"];
const PACKAGE_TYPES = ["Vrac", "Sachet", "Sous vide", "Barquette", "Lot", "Bouteille", "Boîte", "Pot", "Brique", "Carton", "Filet", "Tube"];
const INGREDIENT_QUANTITY_PATTERN = /^(\s*)(\d+\s+(?:\d+\/\d+|[¼½¾⅓⅔⅛⅜⅝⅞])|\d+[¼½¾⅓⅔⅛⅜⅝⅞]|\d+\/\d+|\d+(?:[.,]\d+)?|[¼½¾⅛⅜⅝⅞⅓⅔])(?=\s|[a-zA-ZÀ-ÿµμ%°]|$)/u;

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
let shoppingItemsUpdatedAt = loadJson(SHOPPING_UPDATED_KEY, "");
if (typeof shoppingItemsUpdatedAt !== "string") shoppingItemsUpdatedAt = "";
let shoppingItemsRevision = 0;
let weeklyPlan = loadJson(WEEKLY_PLAN_KEY, {});
let selectedPlanningDay = WEEK_DAYS[0];
let shoppingSettings = loadJson(SHOPPING_SETTINGS_KEY, {});
if (!shoppingSettings || typeof shoppingSettings !== "object" || Array.isArray(shoppingSettings)) shoppingSettings = {};
let customStores = Array.isArray(shoppingSettings.customStores)
  ? shoppingSettings.customStores.filter((store) => typeof store === "string" && store.trim()).map((store) => store.trim())
  : [];
let currentStore = typeof shoppingSettings.currentStore === "string" ? shoppingSettings.currentStore : DEFAULT_STORES[0];
let priceRecords = loadJson(SHOPPING_PRICES_KEY, []);
let loyaltyCards = loadJson(LOYALTY_CARDS_KEY, []);
let loyaltyCardsUpdatedAt = loadJson(LOYALTY_CARDS_UPDATED_KEY, "");
if (typeof loyaltyCardsUpdatedAt !== "string") loyaltyCardsUpdatedAt = "";
let loyaltyCardsRevision = 0;
let shoppingBudget = loadJson(SHOPPING_BUDGET_KEY, null);
let shoppingBudgetUpdatedAt = loadJson(SHOPPING_BUDGET_UPDATED_KEY, "");
let shoppingExpenses = loadJson(SHOPPING_EXPENSES_KEY, []);
if (typeof shoppingBudgetUpdatedAt !== "string") shoppingBudgetUpdatedAt = "";
let loyaltyCardsShowAll = false;
let selectedCategory = "Toutes";
let selectedMeat = "";
let selectedPhoto = "";
let selectedImportPhoto = "";
let editingRecipeId = null;
let toastTimer;
let isOwner = false;
let cloudHasRecipes = false;
let cloudRecipeSnapshotReceived = false;
let localImportPending = false;
let activeRecipeId = null;
const completedRecipeSteps = new Map();
let activeStepIndex = 0;
let stopReviewsListener = null;
let html5QrCode = null;
let html5QrCodeLoadPromise = null;
let isProductScannerRunning = false;
let productLookupPending = false;
let loyaltyScanner = null;
let isLoyaltyScannerRunning = false;
let isLoyaltyScannerStarting = false;
let loyaltyBarcodeLoadPromise = null;
let loyaltyLookupPending = false;
let sharedRecipeTargetPending = false;
let pendingCatalogPhoto = "";
let catalogSourceFile = null;
let catalogPhotoExcluded = false;
let catalogImageObjectUrl = "";
let catalogImageZoom = 1;
let catalogImageFiles = [];
let catalogImageIndex = 0;
let isCatalogPhotoProcessing = false;
let privateShoppingLoadGeneration = 0;
let privateShoppingSyncReadyUid = "";
let privateShoppingSyncTimer = 0;
let lastPrivateShoppingSyncUid = "";
let privateShoppingWriteQueue = Promise.resolve();
let isProductScannerStarting = false;
let scannedPriceItemId = "";
let scannedPriceBarcode = "";
let scannedPriceStore = "";
let scannedPriceProduct = null;
let openPricesPrice = null;
let openPricesRequestController = null;

if (!Array.isArray(recipes)) {
  recipes = starterRecipes;
  saveRecipes();
}
if (!Array.isArray(shoppingItems)) shoppingItems = [];
if (!Array.isArray(loyaltyCards)) loyaltyCards = [];
else loyaltyCards = loyaltyCards.filter(validLoyaltyCard);
if (typeof shoppingBudget !== "number" || !Number.isFinite(shoppingBudget) || shoppingBudget <= 0) shoppingBudget = null;
if (!Array.isArray(shoppingExpenses)) shoppingExpenses = [];
shoppingExpenses = shoppingExpenses.filter(validShoppingExpense).filter(isCurrentMonthExpense);
if (!weeklyPlan || typeof weeklyPlan !== "object" || Array.isArray(weeklyPlan)) weeklyPlan = {};
if (!Array.isArray(priceRecords)) priceRecords = [];
const knownStoreNames = new Set(DEFAULT_STORES.map((store) => store.toLocaleLowerCase("fr")));
customStores = customStores.filter((store) => {
  const key = store.toLocaleLowerCase("fr");
  if (knownStoreNames.has(key)) return false;
  knownStoreNames.add(key);
  return true;
});
if (currentStore === "Super U Leader Price") currentStore = "Super U";
if (![...DEFAULT_STORES, ...customStores].includes(currentStore)) currentStore = DEFAULT_STORES[0];
let localRecipesForInitialSync = JSON.parse(JSON.stringify(recipes));

const views = ["recipes", "add", "import", "shopping"];
const viewLabels = { recipes: "MES RECETTES", add: "AJOUTER UNE RECETTE", import: "IMPORTER UNE RECETTE", shopping: "PLANNING & COURSES" };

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
  const updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(SHOPPING_KEY, JSON.stringify(shoppingItems));
    localStorage.setItem(SHOPPING_UPDATED_KEY, JSON.stringify(updatedAt));
    shoppingItemsUpdatedAt = updatedAt;
    shoppingItemsRevision += 1;
  } catch (error) {
    console.error("Impossible d’enregistrer la liste de courses.", error);
    showToast("Impossible d’enregistrer la liste de courses.");
    throw error;
  }
  schedulePrivateShoppingSync();
}

function currentMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function validShoppingExpense(expense) {
  return Boolean(expense && typeof expense.id === "string" && expense.id
    && typeof expense.date === "string" && Number.isFinite(Date.parse(expense.date))
    && typeof expense.store === "string" && expense.store.trim()
    && typeof expense.total === "number" && Number.isFinite(expense.total) && expense.total >= 0);
}

function isCurrentMonthExpense(expense) {
  const date = new Date(expense.date);
  return currentMonthKey(date) === currentMonthKey();
}

function mergeShoppingExpenses(remoteExpenses, localExpenses) {
  const expensesById = new Map();
  [...remoteExpenses, ...localExpenses].filter(validShoppingExpense).forEach((expense) => {
    expensesById.set(expense.id, expense);
  });
  return Array.from(expensesById.values())
    .sort((first, second) => Date.parse(second.date) - Date.parse(first.date));
}

function saveBudgetAndExpensesLocal() {
  try {
    localStorage.setItem(SHOPPING_BUDGET_KEY, JSON.stringify(shoppingBudget));
    localStorage.setItem(SHOPPING_BUDGET_UPDATED_KEY, JSON.stringify(shoppingBudgetUpdatedAt));
    localStorage.setItem(SHOPPING_EXPENSES_KEY, JSON.stringify(shoppingExpenses));
  } catch (error) {
    console.error("Impossible d’enregistrer le budget et l’historique des courses.", error);
    showToast("Impossible d’enregistrer le budget ou l’historique des courses.");
    throw error;
  }
}

function cloneRecipes(value) {
  return JSON.parse(JSON.stringify(value));
}

function setSyncStatus(message, isError = false) {
  const status = document.getElementById("sync-status");
  status.textContent = message;
  status.classList.toggle("sync-error", isError);
}

function setAdminPanelOpen(open) {
  const panel = document.getElementById("owner-auth-panel");
  const toggle = document.getElementById("admin-toggle");
  panel.classList.toggle("hidden", !open);
  toggle.setAttribute("aria-expanded", String(open));
}

function updateOwnerControls() {
  document.querySelectorAll('[data-view="add"], [data-view="import"], [data-go="add"]').forEach((button) => {
    button.classList.toggle("hidden", !isOwner);
  });
  document.getElementById("owner-logout-button").classList.toggle("hidden", !isOwner);
  document.getElementById("owner-login-form").classList.toggle("hidden", isOwner);
  document.querySelector(".owner-auth-note").textContent = isOwner
    ? "Connecté au carnet partagé."
    : "Connectez-vous pour gérer les recettes partagées.";
  document.getElementById("sync-local-button").classList.toggle(
    "hidden",
    !isOwner || !localImportPending || localRecipesForInitialSync.length === 0
  );
  if (!isOwner && ["add", "import"].includes(document.querySelector(".view.active")?.id.replace("view-", ""))) {
    goTo("recipes");
  }
}

function isOwnerEmail(email) {
  return String(email || "").toLocaleLowerCase("en-US") === OWNER_EMAIL.toLocaleLowerCase("en-US");
}

function toIsoDate(value) {
  if (value && typeof value.toDate === "function") return value.toDate().toISOString();
  if (typeof value === "string" && !Number.isNaN(Date.parse(value))) return new Date(value).toISOString();
  return "";
}

function reviewStatsFromList(reviews = []) {
  const valid = reviews.filter((review) => review && Number.isInteger(Number(review.rating))
    && Number(review.rating) >= 1 && Number(review.rating) <= 5);
  return {
    ratingCount: valid.length,
    ratingTotal: valid.reduce((sum, review) => sum + Number(review.rating), 0)
  };
}

function cloudRecipeData(recipe) {
  const aggregate = reviewStatsFromList(recipe.reviews || []);
  return {
    title: recipe.title || "",
    category: recipe.category || "Plats",
    servings: Number(recipe.servings) || 4,
    prepTime: Number(recipe.prepTime) || 0,
    cookTime: Number(recipe.cookTime) || 0,
    description: recipe.description || "",
    ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
    instructions: Array.isArray(recipe.instructions) ? recipe.instructions : [],
    variants: recipe.variants || "",
    winePairing: recipe.winePairing || "",
    videoUrl: recipe.videoUrl || "",
    videoUrlDisabled: Boolean(recipe.videoUrlDisabled),
    sourceUrl: recipe.sourceUrl || "",
    photo: recipe.photo || "",
    emoji: recipe.emoji || "🍽️",
    createdAt: recipe.createdAt || new Date().toISOString(),
    ratingCount: Number.isFinite(Number(recipe.ratingCount)) ? Number(recipe.ratingCount) : aggregate.ratingCount,
    ratingTotal: Number.isFinite(Number(recipe.ratingTotal)) ? Number(recipe.ratingTotal) : aggregate.ratingTotal
  };
}

function firestoreDocumentSize(data) {
  return new TextEncoder().encode(JSON.stringify(data)).length;
}

function publicationErrorMessage(error) {
  const message = String(error?.message || "");
  const code = String(error?.code || "");
  if (/firestore-document-too-large/i.test(message)) {
    return "Publication impossible : la photo ou la recette dépasse la taille maximale Firestore. Choisissez une photo plus légère.";
  }
  if (code === "permission-denied") {
    return "Publication refusée par Firebase. Vérifiez votre connexion propriétaire et les règles Firestore.";
  }
  if (code === "unavailable" || code === "network-request-failed") {
    return "Publication impossible : connexion à Firebase indisponible. Réessayez lorsque le réseau sera rétabli.";
  }
  if (code === "resource-exhausted" || /maximum.*size|too large/i.test(message)) {
    return "Publication impossible : le document Firestore est trop volumineux. Réduisez la taille de la photo.";
  }
  return "Publication Firestore échouée. Vérifiez votre connexion et les règles d’accès, puis réessayez.";
}

async function syncCloudRecipe(recipe) {
  if (!isOwner) throw new Error("Connectez-vous avec le compte propriétaire pour publier les recettes.");
  setSyncStatus("Synchronisation en cours…");
  recipe.createdAt = recipe.createdAt || new Date().toISOString();
  try {
    if (typeof recipe.photo === "string" && recipe.photo.startsWith("data:image/")) {
      recipe.photo = await resizePhotoDataUrl(recipe.photo, true);
    }
    const data = cloudRecipeData(recipe);
    if (firestoreDocumentSize(data) > 900 * 1024) throw new Error("firestore-document-too-large");
    await setDoc(doc(db, "recipes", recipe.id), data, { merge: true });
    setSyncStatus("Synchronisé en direct");
  } catch (error) {
    setSyncStatus(/firestore-document-too-large/i.test(String(error.message))
      ? "Échec de publication : recette trop volumineuse"
      : "Échec de publication", true);
    throw error;
  }
}

function persistNewRecipe(recipe) {
  let localCacheFailed = false;
  try {
    saveRecipes();
  } catch (error) {
    localCacheFailed = true;
    console.error("La recette n’a pas pu être mise en cache sur cet appareil.", error);
  }
  const cloudSync = syncCloudRecipe(recipe).then(
    () => ({ cloudSyncFailed: false, cloudSyncError: null }),
    (error) => {
      console.error("La recette n’a pas pu être publiée dans Firestore.", error);
      return { cloudSyncFailed: true, cloudSyncError: error };
    }
  );
  return { localCacheFailed, cloudSync };
}

async function publishLocalRecipes() {
  if (!isOwner || !localImportPending) return;
  const button = document.getElementById("sync-local-button");
  if (!window.confirm(`Publier ${localRecipesForInitialSync.length} recette(s) de cet appareil dans le carnet partagé ?`)) return;
  button.disabled = true;
  try {
    for (const recipe of localRecipesForInitialSync) {
      recipe.createdAt = recipe.createdAt || new Date().toISOString();
      Object.assign(recipe, reviewStatsFromList(recipe.reviews || []));
      await syncCloudRecipe(recipe);
      for (const review of recipe.reviews || []) {
        if (!Number.isInteger(Number(review.rating)) || Number(review.rating) < 1 || Number(review.rating) > 5) continue;
        const sourceId = String(review.id || "");
        const reviewId = `legacy-${/^[A-Za-z0-9_-]+$/.test(sourceId) ? sourceId : crypto.randomUUID()}`;
        await setDoc(doc(db, "recipes", recipe.id, "reviews", reviewId), {
          uid: "legacy",
          name: String(review.name || "Visiteur").slice(0, 50),
          comment: String(review.comment || "").slice(0, 500),
          rating: Number(review.rating),
          createdAt: toIsoDate(review.createdAt) || new Date().toISOString()
        });
      }
    }
    localImportPending = false;
    updateOwnerControls();
    showToast("Les recettes de cet appareil sont publiées dans le carnet partagé.");
  } catch (error) {
    console.error("Impossible de publier les recettes locales dans Firestore.", error);
    showToast(publicationErrorMessage(error));
  } finally {
    button.disabled = false;
  }
}


const PENDING_RECIPE_IMPORT = {
  id: "cuisses-poulet-tomates-cerises-balsamique",
  title: "Cuisses de poulet aux tomates cerises, thym et balsamique",
  category: "Plats",
  servings: 4,
  prepTime: 10,
  cookTime: 30,
  description: "Cuisses de poulet rôties au four avec des tomates cerises confites, du thym et un jus au vinaigre balsamique.",
  ingredients: ["4 cuisses de poulet", "20 tomates cerises", "1 échalote", "4 branches de thym", "3 c. à soupe d'huile d'olive", "3 c. à soupe de vinaigre balsamique", "Sel et poivre du moulin"],
  instructions: [
    "Déposez les cuisses de poulet dans un plat légèrement huilé. Ajoutez les tomates cerises lavées et coupées en deux, l'échalote pelée et finement hachée et les branches de thym. Salez et poivrez.",
    "Arrosez avec l'huile d'olive et le vinaigre balsamique, en nappant bien le poulet et les tomates.",
    "Préchauffez le four à 250 °C en chaleur tournante.",
    "Enfournez environ 30 minutes, jusqu'à ce que le poulet soit doré et bien cuit à cœur et les tomates cerises confites. Surveillez la fin de cuisson : couvrez d'aluminium les 10 dernières minutes si les tomates brunissent trop.",
    "Servez en arrosant chaque assiette avec le jus de cuisson du plat (tomates et balsamique réduits). Accompagnement : riz parfumé, purée maison ou pâtes."
  ],
  variants: "",
  winePairing: "",
  videoUrl: "",
  sourceUrl: "https://www.facebook.com/reel/989948310568518/",
  photo: "https://ben97442-rgb.github.io/atelier-gourmand/cuisses-poulet-tomates-cerises.jpg",
  emoji: "🍗"
};
let pendingRecipeImportStarted = false;
async function publishPendingRecipeImport() {
  if (!isOwner || !cloudRecipeSnapshotReceived || pendingRecipeImportStarted) return;
  if (recipes.some((recipe) => recipe.id === PENDING_RECIPE_IMPORT.id)) return;
  if (localStorage.getItem(`pending-import-done-${PENDING_RECIPE_IMPORT.id}`)) return;
  pendingRecipeImportStarted = true;
  try {
    await syncCloudRecipe({ ...PENDING_RECIPE_IMPORT, createdAt: new Date().toISOString() });
    localStorage.setItem(`pending-import-done-${PENDING_RECIPE_IMPORT.id}`, "1");
    showToast("Recette ajoutée à votre carnet : Cuisses de poulet aux tomates cerises, thym et balsamique.");
  } catch (error) {
    pendingRecipeImportStarted = false;
    console.error("Import automatique de la recette impossible.", error);
  }
}

function startRecipeSync() {
  onSnapshot(collection(db, "recipes"), (snapshot) => {
    const isFirstSnapshot = !cloudRecipeSnapshotReceived;
    cloudHasRecipes = !snapshot.empty;
    if (isFirstSnapshot) localImportPending = !cloudHasRecipes;
    if (cloudHasRecipes || cloudRecipeSnapshotReceived) {
      const oldRecipes = recipes;
      recipes = snapshot.docs.map((recipeDoc) => {
        const data = recipeDoc.data();
        const previous = oldRecipes.find((item) => item.id === recipeDoc.id);
        return {
          ...data,
          id: recipeDoc.id,
          createdAt: toIsoDate(data.createdAt),
          reviews: [],
          cloudReviews: true,
          adjustedServings: previous?.adjustedServings
        };
      }).sort((a, b) => Date.parse(b.createdAt || "") - Date.parse(a.createdAt || ""));
      if (!localImportPending) localRecipesForInitialSync = cloneRecipes(recipes);
      try {
        saveRecipes();
      } catch (error) {
        console.error("Les recettes Firestore sont à jour, mais le cache local n’a pas pu être actualisé.", error);
      }
    }
    cloudRecipeSnapshotReceived = true;
    setSyncStatus(cloudHasRecipes ? "Synchronisé en direct" : "Carnet partagé prêt");
    publishPendingRecipeImport();
    updateOwnerControls();
    renderRecipes();
    renderPlanning();
    if (activeRecipeId && document.getElementById("recipe-dialog").open) {
      const activeRecipe = recipes.find((item) => item.id === activeRecipeId);
      if (activeRecipe) refreshActiveRecipe(activeRecipe);
      else {
        document.getElementById("recipe-dialog").close();
        activeRecipeId = null;
      }
    }
  }, (error) => {
    console.error("Impossible de synchroniser les recettes Firestore.", error);
    setSyncStatus("Synchronisation indisponible", true);
    showToast("Connexion au carnet partagé impossible. Les données locales restent disponibles.");
  });
}

async function exportNotebook() {
  let exportedRecipes;
  let cloudReviewsIncluded = true;
  try {
    exportedRecipes = await Promise.all(recipes.map(async (recipe) => {
      const snapshot = await getDocs(collection(db, "recipes", recipe.id, "reviews"));
      return {
        ...recipe,
        reviews: snapshot.docs.map((reviewDoc) => ({
          id: reviewDoc.id,
          ...reviewDoc.data(),
          createdAt: toIsoDate(reviewDoc.data().createdAt)
        }))
      };
    }));
  } catch (error) {
    console.error("Impossible de récupérer tous les avis pour la sauvegarde.", error);
    cloudReviewsIncluded = false;
    exportedRecipes = cloneRecipes(recipes);
  }
  const backup = {
    format: "le-carnet-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    recipes: exportedRecipes,
    shoppingItems,
    shoppingSettings,
    priceRecords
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
    showToast(cloudReviewsIncluded
      ? `Sauvegarde JSON téléchargée (${recipes.length} recettes).`
      : "Sauvegarde locale téléchargée; les avis partagés n’ont pas pu être récupérés.");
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
      resizePhotoDataUrl(String(reader.result), false).then(resolve, reject);
    };
    reader.readAsDataURL(file);
  });
}

function resizePhotoDataUrl(source, onlyIfOversized) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onerror = () => reject(new Error("Cette photo ne peut pas être affichée."));
    image.onload = () => {
      try {
        const maxSide = 800;
        const longestSide = Math.max(image.width, image.height);
        if (onlyIfOversized && longestSide <= maxSide) {
          resolve(source);
          return;
        }
        const scale = Math.min(1, maxSide / longestSide);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Impossible de redimensionner cette photo.");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.75));
      } catch (error) {
        reject(error);
      }
    };
    image.src = source;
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

function findRecipeJsonLd(value) {
  const pending = Array.isArray(value) ? [...value] : [value];
  const visited = new Set();
  for (let cursor = 0; cursor < pending.length; cursor += 1) {
    const item = pending[cursor];
    if (Array.isArray(item)) {
      pending.push(...item);
      continue;
    }
    if (!item || typeof item !== "object" || visited.has(item)) continue;
    visited.add(item);
    const types = Array.isArray(item["@type"]) ? item["@type"] : [item["@type"]];
    if (types.some((type) => typeof type === "string" && type.toLowerCase().split(/[\/#]/).pop() === "recipe")) {
      return item;
    }
    if (item["@graph"]) pending.push(item["@graph"]);
    if (item.mainEntity) pending.push(item.mainEntity);
  }
  return null;
}

function recipeInstructionLines(instructions) {
  if (typeof instructions === "string") return [instructions.trim()].filter(Boolean);
  if (Array.isArray(instructions)) return instructions.flatMap(recipeInstructionLines);
  if (!instructions || typeof instructions !== "object") return [];
  if (instructions.itemListElement) return recipeInstructionLines(instructions.itemListElement);
  if (instructions.steps) return recipeInstructionLines(instructions.steps);
  return recipeInstructionLines(instructions.text || instructions.name || "");
}

function recipeImageUrl(image, baseUrl) {
  if (Array.isArray(image)) return recipeImageUrl(image[0], baseUrl);
  if (image && typeof image === "object") return recipeImageUrl(image.url || image.contentUrl, baseUrl);
  if (typeof image !== "string" || !image.trim()) return "";
  try {
    return safeUrl(new URL(image, baseUrl).href);
  } catch {
    return "";
  }
}

function parseRecipeDuration(value) {
  if (typeof value !== "string") return null;
  const match = value.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!match) return null;
  const minutes = Number(match[1] || 0) * 60 + Number(match[2] || 0) + (Number(match[3] || 0) >= 30 ? 1 : 0);
  return Number.isInteger(minutes) && minutes >= 0 && minutes <= 1440 ? minutes : null;
}

function detectRecipeCategory(title, schemaCategory = "") {
  const normalize = (value) => String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const tokens = new Set(normalize(title).split(/\s+/).filter(Boolean));
  const categories = [
    { name: "Desserts", keywords: ["cookie", "cookies", "gateau", "gateaux", "tarte", "tartes", "mousse", "mousses", "flan", "flans", "glace", "glaces", "crepe", "crepes", "muffin", "muffins", "brownie", "brownies"] },
    { name: "Entrées", keywords: ["salade", "salades", "veloute", "veloutes", "soupe", "soupes", "verrine", "verrines", "samoussa", "samoussas", "bouchon", "bouchons"] },
    { name: "Boissons", keywords: ["smoothie", "smoothies", "jus", "cocktail", "cocktails", "rhum"] },
    { name: "Petit-déjeuner", keywords: ["brioche", "brioches", "pancake", "pancakes", "porridge", "poridgze"] },
    { name: "Accompagnements", keywords: ["rougail", "mayonnaise", "achard", "achards", "garniture", "garnitures", "sauce", "sauces", "vinaigrette", "piment", "condiment", "condiments"] }
  ];

  for (const category of categories) {
    if (category.keywords.some((keyword) => tokens.has(keyword))) return category.name;
  }

  const schemaTokens = new Set(normalize(Array.isArray(schemaCategory) ? schemaCategory.join(" ") : schemaCategory).split(/\s+/).filter(Boolean));
  const schemaMappings = [
    { name: "Desserts", keywords: ["dessert", "desserts"] },
    { name: "Entrées", keywords: ["entree", "entrees", "appetizer", "appetizers", "starter", "starters"] },
    { name: "Boissons", keywords: ["boisson", "boissons", "beverage", "beverages", "drink", "drinks"] },
    { name: "Petit-déjeuner", keywords: ["petit", "dejeuner", "breakfast", "brunch"] },
    { name: "Accompagnements", keywords: ["accompagnement", "accompagnements", "side", "sidedish"] },
    { name: "Plats", keywords: ["plat", "plats", "main", "course"] }
  ];
  return schemaMappings.find((category) => category.keywords.some((keyword) => schemaTokens.has(keyword)))?.name || "";
}

function updateRecipeCategory(form, title, schemaCategory = "") {
  const category = detectRecipeCategory(title, schemaCategory);
  if (category) form.elements.namedItem("category").value = category;
}

function applySharedRecipeData(recipe, sourceUrl) {
  const form = document.getElementById("recipe-form");
  if (recipe.name) form.elements.namedItem("title").value = String(recipe.name).slice(0, 90);
  updateRecipeCategory(form, recipe.name || form.elements.namedItem("title").value, recipe.recipeCategory);
  if (recipe.description) form.elements.namedItem("description").value = String(recipe.description).slice(0, 240);
  if (Array.isArray(recipe.recipeIngredient) && recipe.recipeIngredient.length) {
    form.elements.namedItem("ingredients").value = recipe.recipeIngredient
      .filter((ingredient) => typeof ingredient === "string" && ingredient.trim())
      .join("\n");
  }
  const instructions = recipeInstructionLines(recipe.recipeInstructions);
  if (instructions.length) form.elements.namedItem("instructions").value = instructions.join("\n");

  const photo = recipeImageUrl(recipe.image, sourceUrl);
  if (photo) {
    form.elements.namedItem("photoUrl").value = photo;
    setPhotoPreview(document.getElementById("photo-preview"), photo);
  }
  const prepTime = parseRecipeDuration(recipe.prepTime);
  if (prepTime !== null) form.elements.namedItem("prepTime").value = prepTime;
  const cookTime = parseRecipeDuration(recipe.cookTime);
  if (cookTime !== null) form.elements.namedItem("cookTime").value = cookTime;
  const servings = Array.isArray(recipe.recipeYield) ? recipe.recipeYield[0] : recipe.recipeYield;
  const servingsMatch = String(servings || "").match(/\d+/);
  if (servingsMatch && Number(servingsMatch[0]) >= 1 && Number(servingsMatch[0]) <= 30) {
    form.elements.namedItem("servings").value = servingsMatch[0];
  }
}

async function fetchSharedRecipe(url) {
  const relays = [
    {
      name: "AllOrigins",
      endpoint: `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`
    },
    {
      name: "corsproxy.io",
      endpoint: `https://corsproxy.io/?url=${encodeURIComponent(url)}`
    }
  ];
  const failures = [];

  for (const relay of relays) {
    try {
      const response = await fetch(relay.endpoint);
      if (!response.ok) throw new Error(`réponse HTTP ${response.status}`);
      const html = await response.text();
      if (html.length > 5_000_000) throw new Error("la page de recette est trop volumineuse");

      const page = new DOMParser().parseFromString(html, "text/html");
      for (const script of page.querySelectorAll('script[type="application/ld+json"]')) {
        try {
          const recipe = findRecipeJsonLd(JSON.parse(script.textContent));
          if (recipe) return recipe;
        } catch (error) {
          console.warn("Un bloc JSON-LD de la page partagée est invalide.", error);
        }
      }
      throw new Error("aucune recette Schema.org exploitable n’a été trouvée");
    } catch (error) {
      failures.push(`${relay.name} : ${error.message || error}`);
      console.warn(`Échec de l’extraction via ${relay.name}.`, error);
    }
  }
  throw new Error(`Les relais n’ont pas permis d’extraire la recette. ${failures.join(" ; ")}`);
}

async function initializeShareTarget() {
  const params = new URLSearchParams(window.location.search);
  const title = params.get("title")?.trim() || "";
  const text = params.get("text")?.trim() || "";
  const sharedUrl = safeUrl(params.get("url") || "")
    || safeUrl(text.match(/https?:\/\/\S+/i)?.[0] || "");
  if (!title && !text && !sharedUrl) return;

  const form = document.getElementById("recipe-form");
  form.reset();
  selectedPhoto = "";
  resetPhotoPreview(document.getElementById("photo-preview"));
  form.elements.namedItem("title").value = (title || text.replace(/https?:\/\/\S+/ig, "").trim()).slice(0, 90);
  updateRecipeCategory(form, form.elements.namedItem("title").value);
  if (sharedUrl) form.elements.namedItem("sourceUrl").value = sharedUrl;
  sharedRecipeTargetPending = !isOwner;
  goTo("add");
  window.history.replaceState({}, "", `${window.location.pathname}${window.location.hash}`);

  if (sharedUrl) {
    try {
      const recipe = await fetchSharedRecipe(sharedUrl);
      applySharedRecipeData(recipe, sharedUrl);
      form.elements.namedItem("sourceUrl").value = sharedUrl;
      if (!title && !recipe.name && text) {
        form.elements.namedItem("title").value = text.replace(/https?:\/\/\S+/ig, "").trim().slice(0, 90);
      }
      showToast("Recette récupérée : vérifiez les informations avant de l’enregistrer.");
    } catch (error) {
      console.error("Impossible de récupérer automatiquement la recette partagée.", error);
      showToast("Lien ajouté au formulaire, mais la recette n’a pas pu être extraite automatiquement.");
    }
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

const RECIPE_MEASUREMENT_UNITS = {
  g: { label: "g", type: "mass" },
  ml: { label: "ml", type: "volume", milliliters: 1 },
  cl: { label: "cl", type: "volume", milliliters: 10 },
  tbsp: { label: "c. à soupe", type: "volume", milliliters: 15 },
  tsp: { label: "c. à café", type: "volume", milliliters: 5 },
  cup: { label: "tasse (cup)", type: "volume", milliliters: 240 },
  c: { label: "°C", type: "temperature" },
  f: { label: "°F", type: "temperature" }
};

function convertRecipeMeasurement(amount, fromUnit, toUnit) {
  const from = RECIPE_MEASUREMENT_UNITS[fromUnit];
  const to = RECIPE_MEASUREMENT_UNITS[toUnit];
  if (!from || !to || !Number.isFinite(amount)) return null;
  if (from.type === "temperature" || to.type === "temperature") {
    if (from.type !== "temperature" || to.type !== "temperature") return null;
    if (fromUnit === toUnit) return amount;
    return fromUnit === "c" ? amount * 9 / 5 + 32 : (amount - 32) * 5 / 9;
  }
  if (from.type === "mass" && to.type === "mass") return amount;
  if (from.type === "mass" && to.type === "volume") return amount;
  if (from.type === "volume" && to.type === "mass") return amount * from.milliliters;
  if (from.type === "volume" && to.type === "volume") return amount * from.milliliters / to.milliliters;
  return null;
}

function setupRecipeCookingTools(recipe, instructions) {
  const detail = document.getElementById("recipe-detail");
  const converterForm = detail.querySelector("#measurement-converter");
  const converterInput = converterForm.querySelector("[name='amount']");
  const converterFrom = converterForm.querySelector("[name='fromUnit']");
  const converterTo = converterForm.querySelector("[name='toUnit']");
  const converterResult = converterForm.querySelector("#measurement-result");
  const completed = completedRecipeSteps.get(recipe.id) || new Set();
  completedRecipeSteps.set(recipe.id, completed);
  const stepItems = [...detail.querySelectorAll("[data-recipe-step]")];
  const stepMode = document.getElementById("step-mode");
  const stepModeTitle = document.getElementById("step-mode-title");
  const stepModeProgress = document.getElementById("step-mode-progress");
  const stepModeInstruction = document.getElementById("step-mode-instruction");
  const stepModeComplete = document.getElementById("step-mode-complete");
  const previousStep = document.getElementById("previous-recipe-step");
  const nextStep = document.getElementById("next-recipe-step");
  const openStepMode = detail.querySelector("#open-step-mode");

  function updateMeasurement() {
    const rawAmount = converterInput.value.trim().replace(",", ".");
    const amount = Number(rawAmount);
    if (!rawAmount || !Number.isFinite(amount)) {
      converterResult.textContent = "Saisissez une quantité valide.";
      return;
    }
    const result = convertRecipeMeasurement(amount, converterFrom.value, converterTo.value);
    if (result === null) {
      converterResult.textContent = "Choisissez des unités de même type (volume, poids ou température).";
      return;
    }
    const formatted = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(result);
    converterResult.textContent = `${formatted} ${RECIPE_MEASUREMENT_UNITS[converterTo.value].label}`;
  }

  function updateStepMode() {
    if (!instructions.length) return;
    const currentStep = Math.max(0, Math.min(activeStepIndex, instructions.length - 1));
    activeStepIndex = currentStep;
    stepModeTitle.textContent = recipe.title;
    stepModeProgress.textContent = `Étape ${currentStep + 1} sur ${instructions.length}`;
    stepModeInstruction.textContent = instructions[currentStep];
    stepModeComplete.checked = completed.has(currentStep);
    previousStep.disabled = currentStep === 0;
    nextStep.disabled = currentStep === instructions.length - 1;
    nextStep.textContent = currentStep === instructions.length - 1 ? "Dernière étape" : "Suivant →";
  }

  function updateStepCompletion(index, isComplete) {
    if (isComplete) completed.add(index);
    else completed.delete(index);
    const item = stepItems[index];
    if (item) {
      item.classList.toggle("is-complete", isComplete);
      item.querySelector("input").checked = isComplete;
    }
    if (index === activeStepIndex) stepModeComplete.checked = isComplete;
  }

  converterForm.addEventListener("input", updateMeasurement);
  converterForm.addEventListener("change", updateMeasurement);
  stepItems.forEach((item, index) => {
    const checkbox = item.querySelector("input");
    checkbox.checked = completed.has(index);
    item.classList.toggle("is-complete", checkbox.checked);
    checkbox.addEventListener("change", () => updateStepCompletion(index, checkbox.checked));
  });
  if (!instructions.length) return;

  stepModeComplete.onchange = () => updateStepCompletion(activeStepIndex, stepModeComplete.checked);
  openStepMode.addEventListener("click", () => {
    updateStepMode();
    stepMode.showModal();
  });
  document.getElementById("close-step-mode").onclick = () => {
    stepMode.close();
  };
  previousStep.onclick = () => {
    activeStepIndex -= 1;
    updateStepMode();
  };
  nextStep.onclick = () => {
    activeStepIndex += 1;
    updateStepMode();
  };
  updateStepMode();
}

function scaleIngredient(ingredient, baseServings, targetServings) {
  const match = String(ingredient).match(INGREDIENT_QUANTITY_PATTERN);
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
  toast.classList.remove("toast-success");
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function showSuccessToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show", "toast-success");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show", "toast-success");
  }, 5000);
}

function beginFormSubmission(form) {
  const button = form.querySelector('button[type="submit"]');
  if (!button || button.disabled) return null;
  const originalMarkup = button.innerHTML;
  button.disabled = true;
  button.textContent = "Enregistrement en cours...";
  return () => {
    button.disabled = false;
    button.innerHTML = originalMarkup;
  };
}

function getSavedActiveView() {
  try {
    return sessionStorage.getItem(ACTIVE_VIEW_SESSION_KEY) === "shopping" ? "shopping" : "recipes";
  } catch (error) {
    console.warn("Impossible de restaurer l’onglet précédent.", error);
    return "recipes";
  }
}

function saveActiveView(view) {
  try {
    sessionStorage.setItem(ACTIVE_VIEW_SESSION_KEY, view);
  } catch (error) {
    console.warn("Impossible d’enregistrer l’onglet courant.", error);
  }
}

function goTo(view, navTarget = view) {
  if (!views.includes(view)) return;
  if (view !== "shopping") {
    document.getElementById("product-scanner-panel").classList.add("hidden"); document.getElementById("product-scanner-panel").classList.remove("scanner-fullscreen");
    if (isProductScannerRunning) stopProductScanner();
  }
  if (["add", "import"].includes(view) && !isOwner) {
    setAdminPanelOpen(true);
    document.getElementById("owner-auth-panel").scrollIntoView({ behavior: "smooth", block: "nearest" });
    document.querySelector("#owner-login-form [name='email']").focus();
    showToast("Connectez-vous comme propriétaire pour modifier le carnet.");
    return;
  }
  saveActiveView(view);
  document.querySelectorAll(".view").forEach((section) => section.classList.toggle("active", section.id === `view-${view}`));
  const selectedNavTarget = navTarget === "shopping" ? "courses" : navTarget;
  document.querySelectorAll(".nav-link").forEach((button) => button.classList.toggle(
    "active",
    button.dataset.navTarget
      ? button.dataset.navTarget === selectedNavTarget
      : button.dataset.view === view
  ));
  document.getElementById("breadcrumb-current").textContent = viewLabels[view];
  if (view === "recipes") renderRecipes();
  if (view === "shopping") {
    document.querySelector(".planning-card").open = selectedNavTarget === "planning";
    renderPlanning();
    renderShopping();
  }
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

function isNewRecipe(recipe) {
  const createdAt = Date.parse(toIsoDate(recipe.createdAt) || "");
  const age = Date.now() - createdAt;
  return Number.isFinite(createdAt) && age >= 0 && age <= 7 * 24 * 60 * 60 * 1000;
}


let screenWakeLock = null;
async function keepScreenAwake() {
  if (!("wakeLock" in navigator) || screenWakeLock) return;
  try {
    screenWakeLock = await navigator.wakeLock.request("screen");
    screenWakeLock.addEventListener("release", () => { screenWakeLock = null; });
  } catch (error) {
    console.warn("Impossible de maintenir l’écran allumé.", error);
  }
}
async function releaseScreenWakeLock() {
  const lock = screenWakeLock;
  screenWakeLock = null;
  try { await lock?.release(); } catch {}
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && document.getElementById("recipe-dialog")?.open) keepScreenAwake();
});

function normalizeIngredientText(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").toLocaleLowerCase("fr");
}
function searchFridgeRecipes(rawIngredients) {
  const wanted = rawIngredients.split(/[,;]+/).map((item) => item.trim()).filter((item) => item.length >= 2);
  if (!wanted.length) {
    showToast("Écrivez au moins un ingrédient, par exemple : poulet, courgette, crème.");
    return;
  }
  const webQuery = encodeURIComponent(`recette facile rapide avec ${wanted.join(" ")}`);
  window.location.href = `https://www.google.com/search?q=${webQuery}`;
}
function renderRecipes() {
  const query = document.getElementById("recipe-search").value.trim().toLocaleLowerCase("fr");
  const visible = recipes.filter((recipe) => {
    const matchesCategory = selectedCategory === "Toutes" || recipe.category === selectedCategory;
    const matchesQuery = !query || [recipe.title, recipe.description, ...(recipe.ingredients || [])]
      .join(" ").toLocaleLowerCase("fr").includes(query);
    const meatKeywords = { poulet: ["poulet", "volaille"], canard: ["canard", "magret"], porc: ["porc", "echine", "jambon", "lardon", "saucisse"], boeuf: ["boeuf", "steak", "entrecote"], veau: ["veau"], agneau: ["agneau", "mouton"], poisson: ["poisson", "saumon", "thon", "cabillaud", "crevette", "merlu"] };
    const recipeText = normalizeIngredientText([recipe.title, recipe.description, ...(recipe.ingredients || [])].join(" "));
    const matchesMeat = !selectedMeat || (meatKeywords[selectedMeat] || [selectedMeat]).some((word) => recipeText.includes(word));
    return matchesCategory && matchesQuery && matchesMeat;
  });
  document.getElementById("recipe-count").textContent = recipes.length;
  const grid = document.getElementById("recipe-grid");
  grid.innerHTML = visible.map((recipe) => `
    <article class="recipe-card ${categoryColorClass(recipe.category)}" id="recipe-card-${escapeHtml(recipe.id)}">
      <button class="card-open" data-recipe-id="${escapeHtml(recipe.id)}" aria-label="Ouvrir ${escapeHtml(recipe.title)}">
        <div class="recipe-cover ${getPhotoSource(recipe.photo) ? "" : `cover-${escapeHtml((recipe.category || "Plats").toLocaleLowerCase("fr"))}`}">
          ${recipeCover(recipe)}
          <span class="cover-tag">${escapeHtml(recipe.category || "Recette")}</span>
          ${isNewRecipe(recipe) ? '<span class="new-recipe-badge">Nouveau</span>' : ""}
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
      ${isOwner ? `<div class="recipe-card-actions"><button class="recipe-card-delete" data-delete-recipe="${escapeHtml(recipe.id)}" type="button" aria-label="Supprimer ${escapeHtml(recipe.title)}">Supprimer</button></div>` : ""}
    </article>
  `).join("");
  grid.querySelectorAll("[data-recipe-id]").forEach((button) => button.addEventListener("click", () => openRecipe(button.dataset.recipeId)));
  grid.querySelectorAll("[data-delete-recipe]").forEach((button) => button.addEventListener("click", (event) => {
    event.stopPropagation();
    const recipe = recipes.find((item) => item.id === button.dataset.deleteRecipe);
    if (recipe) removeRecipe(recipe);
  }));
  grid.querySelectorAll(".recipe-photo-image").forEach((image) => {
    const recipeId = image.closest("[data-recipe-id]").dataset.recipeId;
    const recipe = recipes.find((item) => item.id === recipeId);
    if (recipe) attachRecipePhotoFallback(image, recipe, false);
  });
  document.getElementById("recipe-empty").classList.toggle("hidden", visible.length !== 0);
  grid.classList.toggle("hidden", visible.length === 0);
}

function getReviewStats(recipe) {
  if (recipe.cloudReviews && !recipe.reviewsLoaded) {
    const count = Number(recipe.ratingCount) || 0;
    const total = Number(recipe.ratingTotal) || 0;
    return { reviews: [], average: count ? total / count : 0, count };
  }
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

  list.innerHTML = recipe.cloudReviews && !recipe.reviewsLoaded
    ? (recipe.reviewsLoadFailed
      ? `<p class="reviews-empty">Les avis sont temporairement indisponibles.</p>`
      : count
      ? `<p class="reviews-empty">Chargement des avis…</p>`
      : `<p class="reviews-empty">Soyez le premier à partager votre avis sur cette recette.</p>`)
    : count
    ? [...reviews].sort((a, b) => Date.parse(toIsoDate(b.createdAt) || "") - Date.parse(toIsoDate(a.createdAt) || "")).map((review) => {
      const date = review.createdAt ? new Date(toIsoDate(review.createdAt)) : null;
      const dateLabel = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("fr-FR") : "";
      return `<article class="review-item">
        <div class="review-item-head"><strong>${escapeHtml(review.name || "Visiteur")}</strong>${renderStars(Number(review.rating))}<time>${escapeHtml(dateLabel)}</time></div>
        <p>${escapeHtml(review.comment || "")}</p>
      </article>`;
    }).join("")
    : `<p class="reviews-empty">Soyez le premier à partager votre avis sur cette recette.</p>`;
}

function watchRecipeReviews(recipe) {
  if (stopReviewsListener) stopReviewsListener();
  recipe.reviewsLoaded = false;
  recipe.reviewsLoadFailed = false;
  stopReviewsListener = onSnapshot(collection(db, "recipes", recipe.id, "reviews"), (snapshot) => {
    if (activeRecipeId !== recipe.id) return;
    const currentRecipe = recipes.find((item) => item.id === recipe.id) || recipe;
    currentRecipe.reviews = snapshot.docs.map((reviewDoc) => ({ id: reviewDoc.id, ...reviewDoc.data() }));
    currentRecipe.reviewsLoaded = true;
    currentRecipe.reviewsLoadFailed = false;
    renderRecipeReviews(currentRecipe);
    renderRecipes();
  }, (error) => {
    console.error(`Impossible de charger les avis de « ${recipe.title} ».`, error);
    const currentRecipe = recipes.find((item) => item.id === recipe.id) || recipe;
    currentRecipe.reviewsLoadFailed = true;
    renderRecipeReviews(currentRecipe);
    showToast("Les avis ne peuvent pas être chargés pour le moment.");
  });
}

function refreshActiveRecipe(recipe) {
  const dialog = document.getElementById("recipe-dialog");
  if (!dialog.open || !recipe || !document.getElementById("recipe-edit-panel").classList.contains("hidden")) return;
  const form = document.getElementById("review-form");
  const draft = form ? {
    name: form.elements.namedItem("reviewName").value,
    comment: form.elements.namedItem("reviewComment").value,
    rating: form.querySelector("input[name='reviewRating']:checked")?.value || ""
  } : null;
  openRecipe(recipe.id);
  if (!draft) return;
  const updatedForm = document.getElementById("review-form");
  updatedForm.elements.namedItem("reviewName").value = draft.name;
  updatedForm.elements.namedItem("reviewComment").value = draft.comment;
  if (draft.rating) {
    const ratingInput = updatedForm.querySelector(`input[name='reviewRating'][value="${draft.rating}"]`);
    ratingInput.checked = true;
    updatedForm.querySelectorAll(".star-picker label").forEach((label) => {
      label.classList.toggle("selected", Number(label.dataset.rating) <= Number(draft.rating));
    });
  }
}

async function submitReview(recipe, review) {
  let user = auth.currentUser;
  if (!user) {
    const credential = await signInAnonymously(auth);
    user = credential.user;
  }
  const recipeRef = doc(db, "recipes", recipe.id);
  const reviewRef = doc(db, "recipes", recipe.id, "reviews", user.uid);
  await runTransaction(db, async (transaction) => {
    const recipeSnapshot = await transaction.get(recipeRef);
    const reviewSnapshot = await transaction.get(reviewRef);
    if (!recipeSnapshot.exists()) throw new Error("Cette recette n’est pas encore publiée dans le carnet partagé.");
    if (reviewSnapshot.exists()) throw new Error("Un avis a déjà été publié avec ce compte pour cette recette.");
    const data = recipeSnapshot.data();
    const ratingCount = Number(data.ratingCount) || 0;
    const ratingTotal = Number(data.ratingTotal) || 0;
    transaction.set(reviewRef, {
      uid: user.uid,
      name: review.name,
      comment: review.comment,
      rating: review.rating,
      createdAt: serverTimestamp()
    });
    transaction.update(recipeRef, {
      ratingCount: ratingCount + 1,
      ratingTotal: ratingTotal + review.rating
    });
  });
}

async function deleteCloudRecipe(recipe) {
  if (!isOwner) throw new Error("Seul le propriétaire peut supprimer une recette.");
  const reviewSnapshot = await getDocs(collection(db, "recipes", recipe.id, "reviews"));
  for (const reviewDoc of reviewSnapshot.docs) await deleteDoc(reviewDoc.ref);
  await deleteDoc(doc(db, "recipes", recipe.id));
}

async function removeRecipe(recipe) {
  if (!window.confirm(`Supprimer « ${recipe.title} » de votre carnet ?`)) return;
  try {
    await deleteCloudRecipe(recipe);
    recipes = recipes.filter((item) => item.id !== recipe.id);
    try {
      saveRecipes();
    } catch (error) {
      console.error("La recette est supprimée du carnet partagé, mais le cache local n’a pas été actualisé.", error);
    }
    if (activeRecipeId === recipe.id) {
      const dialog = document.getElementById("recipe-dialog");
      if (dialog.open) dialog.close();
      activeRecipeId = null;
      editingRecipeId = null;
    }
    renderRecipes();
    showToast("Recette supprimée du carnet partagé.");
  } catch (error) {
    console.error("Impossible de supprimer la recette dans Firestore.", error);
    showToast("La recette n’a pas pu être supprimée. Vérifiez la connexion.");
  }
}

function openRecipe(id) {
  const recipe = recipes.find((item) => item.id === id);
  if (!recipe) return;
  if (activeRecipeId !== id) activeStepIndex = 0;
  activeRecipeId = id;
  keepScreenAwake();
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
    ${isOwner ? `<div class="detail-photo-actions">
      <button class="button button-outline" id="change-recipe-photo" type="button">Ajouter ou changer la photo</button>
      <input id="existing-recipe-photo-file" type="file" accept="image/*" hidden>
      <div class="detail-photo-url">
        <input id="existing-recipe-photo-url" type="url" value="${escapeHtml(getPhotoSource(recipe.photo).startsWith("data:image/") ? "" : getPhotoSource(recipe.photo))}" placeholder="https://exemple.fr/ma-photo.jpg" aria-label="URL de la photo">
        <button class="button button-outline" id="save-recipe-photo-url" type="button">Utiliser l’URL</button>
      </div>
    </div>` : ""}
    <div class="detail-content">
      <p class="eyebrow"><span class="eyebrow-line"></span> <span class="recipe-category-badge ${categoryColorClass(recipe.category)}">${escapeHtml(recipe.category || "RECETTE")}</span></p>
      <h2 id="dialog-title">${escapeHtml(recipe.title)}</h2>
      <p>${escapeHtml(recipe.description || "")}</p>
      <div class="detail-meta">
        <span>◷ ${Number(recipe.prepTime || 0)} min de préparation</span>
        <span>♨ ${Number(recipe.cookTime || 0)} min de cuisson</span>
        <div class="servings-control"><span>♧ Portions</span><button type="button" data-servings-step="-1" aria-label="Retirer une portion">−</button><input id="recipe-servings" type="number" min="1" max="100" step="1" value="${escapeHtml(selectedServings)}" aria-label="Nombre de portions"><button type="button" data-servings-step="1" aria-label="Ajouter une portion">+</button></div>
      </div>
      ${renderWinePairing(recipe)}
      ${video ? `<section class="recipe-video-section"><h3>Vidéo de la recette</h3><div class="video-player video-player-${video.platform}"><iframe src="${escapeHtml(video.src)}" title="Vidéo de ${escapeHtml(recipe.title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div></section>` : ""}
      <h3>Ingrédients</h3><ul id="recipe-ingredient-list">${(recipe.ingredients || []).map((item) => `<li>${escapeHtml(scaleIngredient(item, baseServings, selectedServings))}</li>`).join("")}</ul>
      <details class="recipe-converter">
        <summary class="button button-outline">Convertisseur de mesures</summary>
        <form id="measurement-converter" class="measurement-converter-form">
          <label>Quantité<input name="amount" type="number" step="any" inputmode="decimal" placeholder="Ex. 250" aria-label="Quantité à convertir"></label>
          <label>De<select name="fromUnit" aria-label="Unité de départ">
            <option value="g">g</option><option value="cl">cl</option><option value="ml">ml</option><option value="tbsp">cuillère à soupe</option><option value="tsp">cuillère à café</option><option value="cup">tasse (cup)</option><option value="c">°C</option><option value="f">°F</option>
          </select></label>
          <span class="measurement-converter-arrow" aria-hidden="true">→</span>
          <label>En<select name="toUnit" aria-label="Unité d’arrivée">
            <option value="ml">ml</option><option value="g">g</option><option value="cl">cl</option><option value="tbsp">cuillère à soupe</option><option value="tsp">cuillère à café</option><option value="cup">tasse (cup)</option><option value="f">°F</option><option value="c">°C</option>
          </select></label>
          <output id="measurement-result" role="status" aria-live="polite">Le résultat s’affichera ici.</output>
        </form>
        <p class="measurement-converter-note">Équivalence poids/volume estimée pour l’eau (1 g ≈ 1 ml) ; elle varie selon l’ingrédient. 1 cup = 240 ml.</p>
      </details>
      ${instructions.length ? `<section class="recipe-steps-section"><div class="recipe-steps-heading"><h3>Préparation pas à pas</h3><button class="button button-outline" id="open-step-mode" type="button">Mode pas à pas plein écran</button></div><ol class="recipe-steps-list">${instructions.map((step, index) => `<li data-recipe-step="${index}"><label><input type="checkbox" aria-label="Étape ${index + 1} terminée"><span class="recipe-step-number">${index + 1}</span><span class="recipe-step-text">${escapeHtml(step)}</span></label></li>`).join("")}</ol></section>` : ""}
      <section class="recipe-variants-section">
        <h3>Variantes, astuces et explications d’épices</h3>
        ${isOwner ? `<form id="variants-form">
          <label class="sr-only" for="recipe-variants">Variantes, astuces et explications d’épices</label>
          <textarea id="recipe-variants" name="variants" rows="4" maxlength="1500" placeholder="Ajoutez ici vos variantes, astuces de préparation ou explications sur les épices…">${escapeHtml(recipe.variants || "")}</textarea>
          <button class="button button-outline" type="submit">Enregistrer ces notes</button>
        </form>` : `<p>${escapeHtml(recipe.variants || "Aucune variante ou astuce publiée pour le moment.")}</p>`}
      </section>
      ${sourceUrl ? `<p><a class="source-link" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">Voir la publication d’origine ↗</a></p>` : ""}
      <div class="detail-actions">${isOwner ? `<button class="button button-outline" id="edit-recipe" type="button">Modifier la recette</button>` : ""}<button class="button button-primary" id="add-recipe-to-list">＋ Ajouter les ingrédients aux courses</button>${isOwner ? `<button class="button button-outline" id="delete-recipe">Supprimer la recette</button>` : ""}</div>
      <section class="reviews-section">
        <h3>Avis et notes</h3>
        <div class="reviews-summary" id="reviews-summary"></div>
        <p class="review-storage-note">Les avis sont partagés en direct avec les visiteurs. Un avis par compte et par recette.</p>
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
  setupRecipeCookingTools(recipe, instructions);
  renderRecipeReviews(recipe);
  const detailPhoto = document.querySelector("#recipe-detail .recipe-photo-image");
  if (detailPhoto) attachRecipePhotoFallback(detailPhoto, recipe);
  if (isOwner) {
    document.getElementById("change-recipe-photo").addEventListener("click", () => document.getElementById("existing-recipe-photo-file").click());
    document.getElementById("existing-recipe-photo-file").addEventListener("change", async (event) => {
      const file = event.target.files[0];
      if (!file) return;
      try {
        await updateRecipePhoto(recipe, await resizePhotoFile(file));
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
    document.getElementById("variants-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      recipe.variants = document.getElementById("recipe-variants").value.trim();
      try {
        saveRecipes();
      } catch {
        return;
      }
      try {
        await syncCloudRecipe(recipe);
      } catch (error) {
        console.error("Impossible de synchroniser les variantes.", error);
        showToast(`Variantes non partagées. ${publicationErrorMessage(error)}`);
        return;
      }
      showToast("Variantes et astuces partagées.");
    });
  }
  document.querySelectorAll(".star-picker input[name='reviewRating']").forEach((input) => input.addEventListener("change", () => {
    document.querySelectorAll(".star-picker label").forEach((label) => {
      label.classList.toggle("selected", Number(label.dataset.rating) <= Number(input.value));
    });
  }));
  document.getElementById("review-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("reviewName") || "").trim();
    const comment = String(formData.get("reviewComment") || "").trim();
    const rating = Number(formData.get("reviewRating"));
    if (!name || !comment || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      showToast("Indiquez votre prénom, une note de 1 à 5 et un commentaire.");
      return;
    }

    try {
      await submitReview(recipe, { name, comment, rating });
    } catch (error) {
      console.error("Impossible de publier cet avis dans Firestore.", error);
      showToast(error.message || "L’avis n’a pas pu être publié. Réessayez plus tard.");
      return;
    }
    event.currentTarget.reset();
    document.querySelectorAll(".star-picker label").forEach((label) => label.classList.remove("selected"));
    showToast("Merci pour votre avis, il est maintenant partagé.");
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
  if (isOwner) {
    document.getElementById("edit-recipe").addEventListener("click", () => openRecipeEditor(recipe));
  }
  document.getElementById("delete-recipe")?.addEventListener("click", () => removeRecipe(recipe));
  watchRecipeReviews(recipe);
  const dialog = document.getElementById("recipe-dialog");
  if (!dialog.open) dialog.showModal();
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
  form.elements.namedItem("winePairing").value = recipe.winePairing || "";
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
      ...packageDetailsForText(text, item),
      recipeId: recipe.id,
      ingredientIndex
    };
    if (JSON.stringify(updatedItem) !== JSON.stringify(item)) changed = true;
    updatedItems.push(updatedItem);
  });

  return { items: changed ? updatedItems : shoppingItems, changed };
}

async function saveEditedRecipe(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const recipe = recipes.find((item) => item.id === editingRecipeId);
  if (!recipe) {
    showToast("Cette recette n’existe plus.");
    return;
  }

  const formData = Object.fromEntries(new FormData(form).entries());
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
  recipe.winePairing = String(formData.winePairing || "").trim().slice(0, 300);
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

  let cloudSyncError = null;
  try {
    await syncCloudRecipe(recipe);
  } catch (error) {
    cloudSyncError = error;
    console.error("La recette a été enregistrée localement, mais sa synchronisation a échoué.", error);
  }
  form.reset();
  document.getElementById("recipe-dialog").close();
  renderRecipes();
  renderPlanning();
  renderShopping();
  openRecipe(recipe.id);
  if (cloudSyncError) {
    showToast(`Modification enregistrée sur cet appareil, mais non partagée. ${publicationErrorMessage(cloudSyncError)}`);
  } else {
    showSuccessToast("Recette enregistrée !");
  }
}

async function updateRecipePhoto(recipe, photo) {
  const source = getPhotoSource(photo);
  if (!source) {
    showToast("Choisissez une image ou collez une URL valide en http ou https.");
    return false;
  }

  recipe.photo = source;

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
  let cloudSyncError = null;
  try {
    await syncCloudRecipe(recipe);
  } catch (error) {
    cloudSyncError = error;
    console.error("Impossible de synchroniser la photo de la recette.", error);
  }
  try {
    saveRecipes();
  } catch (error) {
    console.error("Impossible d’enregistrer localement la photo de la recette.", error);
    showToast(cloudSyncError
      ? "La photo n’a pas pu être sauvegardée ni partagée."
      : "Photo partagée, mais impossible de la mettre en cache sur cet appareil.");
    return false;
  }
  showToast(cloudSyncError
    ? `Photo gardée sur cet appareil, mais non partagée. ${publicationErrorMessage(cloudSyncError)}`
    : "Photo partagée avec les visiteurs.");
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
    if (!ingredient) return item;
    const text = scaleIngredient(ingredient, baseServings, targetServings);
    return { ...item, text, ...packageDetailsForText(text, item) };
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
      Object.assign(item, packageDetailsForText(text, item));
    } else {
      newItems.push({
        id: crypto.randomUUID(),
        text,
        checked: false,
        ...packageDetailsForText(text),
        recipeId: recipe.id,
        ingredientIndex
      });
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

function normalizedIngredient(value) {
  return String(value).trim().toLocaleLowerCase("fr")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe")
    .replace(/[’']/g, " ").replace(/[.,;:]/g, " ").replace(/\s+/g, " ");
}

function plannedIngredientItems() {
  const groupedIngredients = new Map();
  const previousState = new Map(shoppingItems
    .filter((item) => item.source === "planning")
    .map((item) => [item.planKey, {
      checked: item.checked,
      price: item.price,
      quantity: item.quantity,
      packageQuantity: item.packageQuantity,
      packageUnit: item.packageUnit,
      packageSource: item.packageSource,
      packaging: item.packaging
    }]));

  Object.values(weeklyPlan).forEach((slot) => {
    if (!slot || !slot.recipeId) return;
    const recipe = recipes.find((item) => item.id === slot.recipeId);
    if (!recipe) return;
    const servings = Number(slot.servings) || getBaseServings(recipe);
    (recipe.ingredients || []).forEach((ingredient) => {
      const scaled = scaleIngredient(ingredient, getBaseServings(recipe), servings).trim();
      const quantityMatch = scaled.match(INGREDIENT_QUANTITY_PATTERN);
      const quantity = quantityMatch ? parseIngredientQuantity(quantityMatch[2]) : null;
      const description = quantityMatch ? scaled.slice(quantityMatch[0].length).trim() : scaled;
      const planKey = normalizedIngredient(description);
      if (!planKey) return;
      const existing = groupedIngredients.get(planKey);
      if (existing && quantity !== null && existing.quantity !== null) {
        existing.quantity += quantity;
      } else if (!existing) {
        groupedIngredients.set(planKey, { quantity, description, text: scaled });
      }
    });
  });

  return Array.from(groupedIngredients.entries()).map(([planKey, ingredient]) => {
    const previous = previousState.get(planKey);
    const text = ingredient.quantity === null
      ? ingredient.text
      : `${formatIngredientQuantity(ingredient.quantity)} ${ingredient.description}`;
    return {
      id: crypto.randomUUID(),
      text,
      checked: Boolean(previous && previous.checked),
      price: previous ? previous.price : "",
      quantity: previous ? previous.quantity : 1,
      source: "planning",
      planKey,
      ...packageDetailsForText(text, previous)
    };
  });
}

function saveWeeklyPlan() {
  try {
    localStorage.setItem(WEEKLY_PLAN_KEY, JSON.stringify(weeklyPlan));
  } catch (error) {
    console.error("Impossible d’enregistrer le planning des repas.", error);
    showToast("Impossible d’enregistrer le planning sur cet appareil.");
    throw error;
  }
}

function rebuildPlanningShopping() {
  const previousShoppingItems = shoppingItems;
  shoppingItems = [
    ...shoppingItems.filter((item) => item.source !== "planning"),
    ...plannedIngredientItems()
  ];
  try {
    saveShopping();
  } catch (error) {
    shoppingItems = previousShoppingItems;
    throw error;
  }
  renderShopping();
}

function updatePlanningSlot(slotId, slot) {
  const previousPlan = weeklyPlan;
  const previousShoppingItems = shoppingItems;
  weeklyPlan = { ...weeklyPlan };
  if (slot) weeklyPlan[slotId] = slot;
  else delete weeklyPlan[slotId];

  try {
    saveWeeklyPlan();
    renderPlanning();
  } catch (error) {
    weeklyPlan = previousPlan;
    shoppingItems = previousShoppingItems;
    try {
      localStorage.setItem(WEEKLY_PLAN_KEY, JSON.stringify(weeklyPlan));
    } catch (rollbackError) {
      console.error("Impossible de rétablir le planning précédent.", rollbackError);
    }
    renderPlanning();
    renderShopping();
  }
}

function renderPlanning() {
  const container = document.getElementById("weekly-plan");
  if (!container) return;
  const dayTabs = document.getElementById("planning-day-tabs");
  dayTabs.innerHTML = WEEK_DAYS.map((day, index) => `
    <button class="planning-day-tab" type="button" data-planning-day="${day}" aria-pressed="${day === selectedPlanningDay}">
      ${WEEK_DAY_ABBREVIATIONS[index]}
    </button>`).join("");
  container.innerHTML = WEEK_DAYS.map((day) => `
    <section class="plan-day" data-planning-day="${day}" aria-label="${day}">
      <h3>${day}</h3>
      ${MEALS.map((meal) => {
        const slotId = `${day}-${meal.id}`;
        const slot = weeklyPlan[slotId] || {};
        const recipe = recipes.find((item) => item.id === slot.recipeId);
        const servings = Number(slot.servings) || (recipe ? getBaseServings(recipe) : 2);
        const unavailableOption = slot.recipeId && !recipe
          ? `<option value="${escapeHtml(slot.recipeId)}" selected>Recette indisponible</option>`
          : "";
        return `
          <div class="plan-slot">
            <label class="field-label">${meal.label}
              <select data-plan-recipe="${slotId}" aria-label="${meal.label} — ${day}">
                <option value="">Choisir une recette…</option>
                ${unavailableOption}
                ${recipes.map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === slot.recipeId ? "selected" : ""}>${escapeHtml(item.title)}</option>`).join("")}
              </select>
            </label>
            <label class="field-label">Personnes
              <input data-plan-servings="${slotId}" type="number" min="1" max="100" step="1" value="${servings}" ${recipe ? "" : "disabled"} aria-label="Nombre de personnes — ${meal.label}, ${day}">
            </label>
          </div>`;
      }).join("")}
    </section>`).join("");
  updatePlanningDaySelection();
}

function updatePlanningDaySelection() {
  const selectedDay = WEEK_DAYS.includes(selectedPlanningDay) ? selectedPlanningDay : WEEK_DAYS[0];
  document.querySelectorAll("#planning-day-tabs [data-planning-day]").forEach((button) => {
    const isSelected = button.dataset.planningDay === selectedDay;
    button.setAttribute("aria-pressed", String(isSelected));
    button.classList.toggle("is-active", isSelected);
  });
  document.querySelectorAll("#weekly-plan .plan-day").forEach((dayPanel) => {
    dayPanel.classList.toggle("is-active", dayPanel.dataset.planningDay === selectedDay);
  });
}

function copyShoppingList() {
  if (!shoppingItems.length) {
    showToast("La liste de courses est vide.");
    return;
  }
  const text = getShoppingListShareText();

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(
      () => showToast("Liste copiée : vous pouvez la coller dans WhatsApp ou Messenger."),
      (error) => {
        console.error("Impossible de copier la liste de courses.", error);
        showToast("Copie impossible. Vérifiez les autorisations du navigateur.");
      }
    );
    return;
  }

  const temporaryInput = document.createElement("textarea");
  temporaryInput.value = text;
  temporaryInput.setAttribute("readonly", "");
  temporaryInput.style.position = "fixed";
  temporaryInput.style.opacity = "0";
  document.body.appendChild(temporaryInput);
  let copied = false;
  try {
    temporaryInput.select();
    copied = document.execCommand("copy");
  } catch (error) {
    console.error("Impossible de copier la liste de courses.", error);
  } finally {
    temporaryInput.remove();
  }
  if (copied) showToast("Liste copiée : vous pouvez la coller dans WhatsApp ou Messenger.");
  else showToast("Copie impossible. Sélectionnez la liste et copiez-la manuellement.");
}

function getShoppingListShareText() {
  const currency = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
  const items = shoppingItems.map((item) => {
    const quantity = getShoppingItemQuantity(item);
    const price = getShoppingItemPrice(item);
    const itemPrice = price === null ? "" : ` — ${currency.format(price)}`;
    return `${item.checked ? "✓" : "•"} ${item.text}${quantity > 1 ? ` × ${quantity}` : ""}${itemPrice}`;
  });
  const total = shoppingItems
    .map(getShoppingItemPrice)
    .filter((price) => price !== null)
    .reduce((sum, price) => sum + price, 0);

  return [
    `Liste de courses — ${currentStore}`,
    "",
    ...items,
    "",
    `Total estimé : ${currency.format(total)}`,
    "Les articles sans prix sont exclus du total."
  ].join("\n");
}

function shareShoppingListToWhatsApp() {
  if (!shoppingItems.length) {
    showToast("La liste de courses est vide.");
    return;
  }
  const shareUrl = `https://wa.me/?text=${encodeURIComponent(getShoppingListShareText())}`;
  window.open(shareUrl, "_blank", "noopener,noreferrer");
}

async function shareShoppingListToMessenger() {
  if (!shoppingItems.length) {
    showToast("La liste de courses est vide.");
    return;
  }
  if (typeof navigator.share !== "function") {
    copyShoppingList();
    return;
  }
  try {
    await navigator.share({
      title: `Liste de courses — ${currentStore}`,
      text: getShoppingListShareText()
    });
  } catch (error) {
    if (error?.name === "AbortError") return;
    console.error("Impossible de partager la liste de courses.", error);
    showToast("Le partage n’a pas abouti. Vous pouvez copier la liste.");
  }
}

function getStoreNames() {
  return [...DEFAULT_STORES, ...customStores];
}

function renderStoreControls() {
  const stores = getStoreNames();
  const shoppingSelect = document.getElementById("shopping-store");
  const loyaltySelect = document.getElementById("loyalty-store");
  shoppingSelect.innerHTML = stores.map((store) =>
    `<option value="${escapeHtml(store)}">${escapeHtml(store)}</option>`).join("");
  shoppingSelect.value = stores.includes(currentStore) ? currentStore : DEFAULT_STORES[0];
  const previousLoyaltyStore = loyaltySelect.value;
  loyaltySelect.innerHTML = stores.map((store) =>
    `<option value="${escapeHtml(store)}">${escapeHtml(store)}</option>`).join("");
  loyaltySelect.value = stores.includes(previousLoyaltyStore) ? previousLoyaltyStore : currentStore;
  document.getElementById("catalog-promo-store").textContent = currentStore;
}

function saveShoppingSettingsLocal() {
  const settings = { currentStore, customStores };
  try {
    localStorage.setItem(SHOPPING_SETTINGS_KEY, JSON.stringify(settings));
    shoppingSettings = settings;
  } catch (error) {
    console.error("Impossible d’enregistrer les magasins.", error);
    showToast("Impossible d’enregistrer les préférences de magasin.");
    throw error;
  }
}

function savePriceRecordsLocal() {
  try {
    localStorage.setItem(SHOPPING_PRICES_KEY, JSON.stringify(priceRecords));
  } catch (error) {
    console.error("Impossible d’enregistrer les prix par magasin.", error);
    showToast("Impossible d’enregistrer l’historique des prix.");
    throw error;
  }
}

function saveLoyaltyCardsLocal() {
  const updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(LOYALTY_CARDS_KEY, JSON.stringify(loyaltyCards));
    localStorage.setItem(LOYALTY_CARDS_UPDATED_KEY, JSON.stringify(updatedAt));
    loyaltyCardsUpdatedAt = updatedAt;
    loyaltyCardsRevision += 1;
  } catch (error) {
    console.error("Impossible d’enregistrer les cartes de fidélité.", error);
    showToast("Impossible d’enregistrer les cartes sur cet appareil.");
    throw error;
  }
}

function validLoyaltyCard(card) {
  return card
    && typeof card.id === "string"
    && card.id.length > 0
    && typeof card.store === "string"
    && card.store.trim().length > 0
    && card.store.length <= 80
    && typeof card.number === "string"
    && card.number.length > 0
    && card.number.length <= 80
    && !/[^\x20-\x7E]/.test(card.number);
}

function mergeLoyaltyCardLists(remoteCards, localCards) {
  const merged = [];
  const seen = new Set();
  [...remoteCards, ...localCards].forEach((card) => {
    if (!validLoyaltyCard(card)) return;
    const key = `${card.store.trim().toLocaleLowerCase("fr")}\u0000${card.number}`;
    if (seen.has(key)) return;
    seen.add(key);
    merged.push({ id: card.id, store: card.store.trim(), number: card.number });
  });
  return merged;
}

function getArticleKey(item) {
  const barcode = String(item.barcode || "").trim();
  if (barcode) return `barcode:${barcode}`;
  const name = String(item.text || "").replace(INGREDIENT_QUANTITY_PATTERN, "").trim();
  return `name:${normalizedIngredient(name || item.text || "")}`;
}

function getPriceRecord(item) {
  const articleKey = getArticleKey(item);
  return priceRecords.find((record) => record.articleKey === articleKey);
}

function getStorePrice(item, store = currentStore) {
  const record = getPriceRecord(item);
  const entry = record && Array.isArray(record.prices)
    ? record.prices.find((price) => price.store === store)
    : null;
  if (entry && Number.isFinite(Number(entry.price)) && Number(entry.price) >= 0) return Number(entry.price);
  return null;
}

function normalizePackageUnit(unit, quantity) {
  const normalized = String(unit || "").toLocaleLowerCase("fr").trim().replace(/\s/g, "");
  if (/^(?:g|grammes?|grams?)$/.test(normalized)) return { packageQuantity: quantity, packageUnit: "g" };
  if (/^(?:kg|kilogrammes?|kilograms?)$/.test(normalized)) return { packageQuantity: quantity, packageUnit: "kg" };
  if (/^(?:ml|millilitres?|milliliters?)$/.test(normalized)) return { packageQuantity: quantity, packageUnit: "ml" };
  if (/^(?:cl|centilitres?|centiliters?)$/.test(normalized)) return { packageQuantity: quantity * 10, packageUnit: "ml" };
  if (/^(?:l|litres?|liters?)$/.test(normalized)) return { packageQuantity: quantity, packageUnit: "L" };
  return null;
}

function parsePackageQuantity(value) {
  const quantityPattern = "((?:\\d+\\s+(?:\\d+\\/\\d+|[¼½¾⅓⅔⅛⅜⅝⅞])|\\d+[¼½¾⅓⅔⅛⅜⅝⅞]|\\d+\\/\\d+|\\d+(?:[.,]\\d+)?|[¼½¾⅛⅜⅝⅞⅓⅔]))";
  const unitPattern = "(kilogrammes?|kilograms?|kg|grammes?|grams?|g|millilitres?|milliliters?|ml|centilitres?|centiliters?|cl|litres?|liters?|l)";
  const text = String(value || "").trim();
  const multi = text.match(new RegExp(`(\\d+)\\s*[x×]\\s*${quantityPattern}\\s*${unitPattern}\\b`, "i"));
  if (multi) {
    const count = Number(multi[1]);
    const each = parseIngredientQuantity(multi[2].replace(/\s+/g, " "));
    if (count > 0 && Number.isFinite(each) && each > 0) return normalizePackageUnit(multi[3], count * each);
  }
  const match = text.match(new RegExp(`${quantityPattern}\\s*${unitPattern}\\b`, "i"));
  if (!match) return null;
  const quantity = parseIngredientQuantity(match[1].replace(/\s+/g, " "));
  if (!Number.isFinite(quantity) || quantity <= 0) return null;
  return normalizePackageUnit(match[2], quantity);
}

function packageDetailsForText(text, previousItem = null) {
  const parsed = parsePackageQuantity(text);
  const preservePrevious = previousItem
    && previousItem.packageSource !== "recipe"
    && getPackageMeasure(previousItem);
  return {
    packageQuantity: preservePrevious ? previousItem.packageQuantity : parsed ? parsed.packageQuantity : "",
    packageUnit: preservePrevious ? previousItem.packageUnit : parsed ? parsed.packageUnit : "",
    packageSource: preservePrevious ? previousItem.packageSource || "manual" : parsed ? "recipe" : "",
    packaging: previousItem && PACKAGE_TYPES.includes(previousItem.packaging) ? previousItem.packaging : ""
  };
}

function openFoodFactsPackage(product) {
  const quantity = Number(String(product.product_quantity || "").replace(",", "."));
  if (Number.isFinite(quantity) && quantity > 0) {
    const normalized = normalizePackageUnit(product.product_quantity_unit, quantity);
    if (normalized) return normalized;
  }
  return parsePackageQuantity(product.quantity)
    || parsePackageQuantity(product.product_quantity)
    || parsePackageQuantity(product.product_name_fr)
    || parsePackageQuantity(product.product_name)
    || parsePackageQuantity(product.generic_name_fr);
}

function openFoodFactsPackaging(product) {
  const packaging = [product.packaging, ...(Array.isArray(product.packaging_tags) ? product.packaging_tags : []), ...(Array.isArray(product.packagings) ? product.packagings.map((entry) => entry && (entry.shape || entry.material || "")) : [])]
    .filter((value) => typeof value === "string")
    .join(" ")
    .toLocaleLowerCase("fr");
  if (/(?:sous[\s-]*vide|vacuum)/.test(packaging)) return "Sous vide";
  if (/\b(?:vrac|bulk|loose)\b/.test(packaging)) return "Vrac";
  if (/\b(?:sachets?|bags?|pouches?)\b/.test(packaging)) return "Sachet";
  if (/\b(?:barquettes?|trays?)\b/.test(packaging)) return "Barquette";
  if (/\b(?:lots?|packs?|multi[\s-]?packs?|bundles?)\b/.test(packaging)) return "Lot";
  if (/(?:bouteilles?|bottles?)/.test(packaging)) return "Bouteille";
  if (/(?:boites?|boîtes?|cans?|tins?)/.test(packaging)) return "Boîte";
  if (/(?:pots?|jars?|tubs?)/.test(packaging)) return "Pot";
  if (/(?:briques?|tetra|brick)/.test(packaging)) return "Brique";
  if (/(?:cartons?|cardboard|boxes?)/.test(packaging)) return "Carton";
  if (/(?:filets?|nets?)/.test(packaging)) return "Filet";
  if (/(?:tubes?)/.test(packaging)) return "Tube";
  return "";
}

function getPackageMeasure(item) {
  const quantity = Number(item.packageQuantity);
  if (!Number.isFinite(quantity) || quantity <= 0) return null;
  if (item.packageUnit === "g") return { amount: quantity / 1000, unit: "kg" };
  if (item.packageUnit === "kg") return { amount: quantity, unit: "kg" };
  if (item.packageUnit === "ml") return { amount: quantity / 1000, unit: "L" };
  if (item.packageUnit === "L") return { amount: quantity, unit: "L" };
  return null;
}

function getArticlePriceComparison(item) {
  const record = getPriceRecord(item);
  const availablePrices = record && Array.isArray(record.prices)
    ? record.prices.filter((entry) => entry && typeof entry.store === "string"
      && Number.isFinite(Number(entry.price)) && Number(entry.price) >= 0)
    : [];
  const storeOrder = getStoreNames();
  availablePrices.sort((a, b) => storeOrder.indexOf(a.store) - storeOrder.indexOf(b.store));
  if (!availablePrices.length) return `<small class="price-comparison price-comparison-empty" data-price-comparison="${escapeHtml(item.id)}">Prix à comparer par magasin</small>`;
  const measure = getPackageMeasure(item);
  const unitPrices = measure
    ? availablePrices.map((entry) => Number(entry.price) / measure.amount)
    : [];
  const cheapest = measure
    ? Math.min(...unitPrices)
    : Math.min(...availablePrices.map((entry) => Number(entry.price)));
  const priceFormat = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
  return `<small class="price-comparison" data-price-comparison="${escapeHtml(item.id)}">${availablePrices.map((entry, index) => {
    const price = Number(entry.price);
    const unitPrice = measure ? unitPrices[index] : null;
    const text = `${escapeHtml(entry.store)} : ${priceFormat.format(price)}${measure ? ` (${priceFormat.format(unitPrice)}/${measure.unit})` : ""}`;
    const isCheapest = measure ? unitPrice === cheapest : price === cheapest;
    const output = isCheapest
      ? `<strong class="store-price store-price-cheapest">${text}</strong>`
      : `<span class="store-price">${text}</span>`;
    return `${index ? " | " : ""}${output}`;
  }).join("")}</small>`;
}

function getShoppingUnitPriceBadge(item) {
  const measure = getPackageMeasure(item);
  const price = getStorePrice(item);
  if (!measure || price === null) {
    return '<span class="shopping-unit-price-badge" data-unit-price-badge hidden></span>';
  }
  const unitPrice = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  }).format(price / measure.amount);
  const unit = measure.unit === "kg" ? "kg" : "L";
  return `<span class="shopping-unit-price-badge" data-unit-price-badge title="Prix au ${unit}">${escapeHtml(unitPrice)}/${unit}</span>`;
}

function getShoppingPhoto(item) {
  const photo = item && item.photo;
  return typeof photo === "string"
    && photo.length <= CATALOG_PHOTO_MAX_DATA_LENGTH
    && /^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(photo)
    ? photo
    : "";
}

function createCatalogJpegDataUrl(image, maxDimension, quality) {
  const imageWidth = image.naturalWidth || image.width;
  const imageHeight = image.naturalHeight || image.height;
  const scale = Math.min(1, maxDimension / imageWidth, maxDimension / imageHeight);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(imageWidth * scale));
  canvas.height = Math.max(1, Math.round(imageHeight * scale));
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Le navigateur ne peut pas traiter cette image.");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  try {
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

async function compressCatalogPhoto(file) {
  let image;
  let bitmap = null;
  if (typeof createImageBitmap === "function") {
    try {
      const sourceImage = document.getElementById("catalog-source-image");
      if (!sourceImage.naturalWidth || !sourceImage.naturalHeight) {
        if (sourceImage.complete) throw new Error("Le fichier ne peut pas être lu comme une image.");
        await new Promise((resolve, reject) => {
          sourceImage.addEventListener("load", resolve, { once: true });
          sourceImage.addEventListener("error", () => reject(new Error("Le fichier ne peut pas être lu comme une image.")), { once: true });
        });
      }
      const resizeOptions = sourceImage.naturalWidth >= sourceImage.naturalHeight
        ? { resizeWidth: Math.min(600, sourceImage.naturalWidth), resizeQuality: "high" }
        : { resizeHeight: Math.min(600, sourceImage.naturalHeight), resizeQuality: "high" };
      bitmap = await createImageBitmap(file, resizeOptions);
      image = bitmap;
    } catch (error) {
      console.warn("Réduction de l’image au décodage indisponible; utilisation du décodeur classique.", error);
    }
  }
  if (!image) {
    const imageUrl = URL.createObjectURL(file);
    try {
      image = await new Promise((resolve, reject) => {
        const loadedImage = new Image();
        loadedImage.onload = () => resolve(loadedImage);
        loadedImage.onerror = () => reject(new Error("Le fichier ne peut pas être lu comme une image."));
        loadedImage.src = imageUrl;
      });
    } finally {
      URL.revokeObjectURL(imageUrl);
    }
  }
  const imageWidth = image.naturalWidth || image.width;
  const imageHeight = image.naturalHeight || image.height;
  if (!imageWidth || !imageHeight) {
    if (bitmap) bitmap.close();
    throw new Error("Les dimensions de la photo sont invalides.");
  }

  try {
    const thumbnail = createCatalogJpegDataUrl(image, 600, 0.6);
    if (thumbnail.length > CATALOG_PHOTO_MAX_DATA_LENGTH) {
      throw new Error("Cette image ne peut pas être suffisamment compressée pour le stockage local.");
    }
    return thumbnail;
  } finally {
    if (bitmap) bitmap.close();
  }
}

function updateCatalogImageControls() {
  const hasImages = catalogImageFiles.length > 0;
  document.getElementById("catalog-image-previous").disabled = !hasImages
    || catalogImageIndex <= 0
    || isCatalogPhotoProcessing;
  document.getElementById("catalog-image-next").disabled = !hasImages
    || catalogImageIndex >= catalogImageFiles.length - 1
    || isCatalogPhotoProcessing;
  document.getElementById("catalog-image-page-status").textContent = hasImages
    ? `Image ${catalogImageIndex + 1} / ${catalogImageFiles.length}`
    : "";
  document.getElementById("import-catalog-photos").disabled = isCatalogPhotoProcessing;
  document.getElementById("take-catalog-photo").disabled = isCatalogPhotoProcessing;
  document.getElementById("catalog-promo-submit").disabled = isCatalogPhotoProcessing;
  document.querySelectorAll("#catalog-promo-form input").forEach((input) => {
    input.disabled = isCatalogPhotoProcessing;
  });
}

function showCatalogImageAt(index) {
  if (index < 0 || index >= catalogImageFiles.length || isCatalogPhotoProcessing) return;
  catalogImageIndex = index;
  document.getElementById("catalog-promo-form").reset();
  clearCatalogPhotoSelection();
  showCatalogSourceImage(catalogImageFiles[index]);
  document.getElementById("catalog-photo-panel").classList.remove("hidden");
  setCatalogPhotoStatus("Image affichée. Saisissez manuellement le nom et le prix de la promotion.");
  updateCatalogImageControls();
}

function processCatalogFiles(files) {
  const selectedFiles = Array.from(files);
  if (!selectedFiles.length) return;
  if (isCatalogPhotoProcessing) {
    showToast("Attendez la fin du traitement avant de choisir un autre fichier.");
    return;
  }
  if (selectedFiles.some((file) => !file.type.toLocaleLowerCase("fr").startsWith("image/"))) {
    showToast("Sélectionnez uniquement des images de catalogue.");
    return;
  }
  if (selectedFiles.some((file) => !file.size || file.size > 50 * 1024 * 1024)) {
    showToast("Chaque image doit être non vide et faire moins de 50 Mo.");
    return;
  }
  catalogImageFiles = selectedFiles;
  catalogImageIndex = 0;
  showCatalogImageAt(0);
}

function setCatalogPhotoStatus(message) {
  document.getElementById("catalog-photo-status").textContent = message;
}

function clearCatalogPhotoSelection(message = "") {
  pendingCatalogPhoto = "";
  catalogPhotoExcluded = false;
  document.getElementById("catalog-photo-preview").classList.add("hidden");
  document.getElementById("catalog-photo-thumbnail").removeAttribute("src");
  setCatalogPhotoStatus(message);
}

function clearCatalogSourceImage() {
  const image = document.getElementById("catalog-source-image");
  image.removeAttribute("src");
  image.onload = null;
  image.onerror = null;
  image.style.removeProperty("width");
  image.style.removeProperty("height");
  document.getElementById("catalog-image-viewer").classList.add("hidden");
  if (catalogImageObjectUrl) {
    URL.revokeObjectURL(catalogImageObjectUrl);
    catalogImageObjectUrl = "";
  }
  catalogSourceFile = null;
}

function showCatalogSourceImage(file) {
  clearCatalogSourceImage();
  catalogImageZoom = 1;
  catalogSourceFile = file;
  catalogImageObjectUrl = URL.createObjectURL(file);
  const image = document.getElementById("catalog-source-image");
  image.onload = updateCatalogZoom;
  image.onerror = () => {
    setCatalogPhotoStatus("L’image du catalogue n’a pas pu être affichée.");
    showToast("Impossible d’afficher cette image de catalogue.");
  };
  image.src = catalogImageObjectUrl;
  document.getElementById("catalog-image-viewer").classList.remove("hidden");
}

function updateCatalogZoom() {
  document.getElementById("catalog-image-zoom-status").textContent = `${Math.round(catalogImageZoom * 100)} %`;
  document.getElementById("catalog-image-zoom-out").disabled = catalogImageZoom <= 0.5;
  document.getElementById("catalog-image-zoom-in").disabled = catalogImageZoom >= 3;
  const frame = document.getElementById("catalog-image-frame");
  const image = document.getElementById("catalog-source-image");
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  if (!width || !height || !frame.clientWidth) return;
  const fitScale = Math.min(frame.clientWidth / width, (window.innerHeight * 0.76) / height);
  const displayScale = fitScale * catalogImageZoom;
  image.style.width = `${Math.round(width * displayScale)}px`;
  image.style.height = `${Math.round(height * displayScale)}px`;
}

function setCatalogZoom(zoom) {
  const boundedZoom = Math.min(3, Math.max(0.5, Math.round(zoom * 100) / 100));
  catalogImageZoom = boundedZoom;
  updateCatalogZoom();
}

function showCatalogPhotoThumbnail(message) {
  const image = document.getElementById("catalog-photo-thumbnail");
  image.src = pendingCatalogPhoto;
  document.getElementById("catalog-photo-preview").classList.remove("hidden");
  setCatalogPhotoStatus(message);
}

async function prepareCatalogPhotoForPromo() {
  if (pendingCatalogPhoto) return pendingCatalogPhoto;
  if (catalogPhotoExcluded) return "";
  if (!catalogSourceFile) return "";
  isCatalogPhotoProcessing = true;
  updateCatalogImageControls();
  try {
    setCatalogPhotoStatus("Compression de la miniature en cours…");
    const thumbnail = await compressCatalogPhoto(catalogSourceFile);
    if (thumbnail.length > CATALOG_PHOTO_MAX_DATA_LENGTH) {
      throw new Error("Cette page ne peut pas être suffisamment compressée pour le stockage local.");
    }
    pendingCatalogPhoto = thumbnail;
    catalogSourceFile = null;
    showCatalogPhotoThumbnail("Miniature 600 px prête. Elle sera jointe à cette promo.");
    return thumbnail;
  } catch (error) {
    console.error("Impossible de compresser la photo du catalogue.", error);
    setCatalogPhotoStatus(`Impossible de préparer la photo : ${String(error?.message || "vérifiez le fichier")}`);
    showToast("La photo n’a pas pu être préparée. Vérifiez le format et la taille du fichier.");
    throw error;
  } finally {
    isCatalogPhotoProcessing = false;
    updateCatalogImageControls();
  }
}

function updateStorePrice(item, store, price) {
  const previousRecords = JSON.parse(JSON.stringify(priceRecords));
  const articleKey = getArticleKey(item);
  let record = priceRecords.find((entry) => entry.articleKey === articleKey);
  if (!record) {
    if (price === null) return;
    record = { articleKey, label: item.text, prices: [] };
    priceRecords = [...priceRecords, record];
  }
  record.label = item.text;
  const prices = Array.isArray(record.prices) ? [...record.prices] : [];
  const index = prices.findIndex((entry) => entry.store === store);
  if (price === null) {
    if (index >= 0) prices.splice(index, 1);
  } else {
    const entry = { store, price, updatedAt: new Date().toISOString() };
    if (index >= 0) prices[index] = entry;
    else prices.push(entry);
  }
  record.prices = prices;
  if (prices.length === 0) priceRecords = priceRecords.filter((entry) => entry.articleKey !== articleKey);
  try {
    savePriceRecordsLocal();
  } catch (error) {
    priceRecords = previousRecords;
    throw error;
  }
  schedulePrivateShoppingSync();
}

function mergePriceRecordLists(remoteRecords, localRecords) {
  const merged = new Map();
  [...(Array.isArray(remoteRecords) ? remoteRecords : []), ...(Array.isArray(localRecords) ? localRecords : [])]
    .forEach((incoming) => {
      if (!incoming || typeof incoming.articleKey !== "string" || !Array.isArray(incoming.prices)) return;
      let record = merged.get(incoming.articleKey);
      if (!record) {
        record = { articleKey: incoming.articleKey, label: String(incoming.label || ""), prices: [] };
        merged.set(incoming.articleKey, record);
      } else if (incoming.label) record.label = String(incoming.label);
      incoming.prices.forEach((entry) => {
        if (!entry || typeof entry.store !== "string") return;
        const price = Number(entry.price);
        if (!Number.isFinite(price) || price < 0) return;
        const index = record.prices.findIndex((current) => current.store === entry.store);
        const previous = index >= 0 ? record.prices[index] : null;
        const incomingTime = Date.parse(entry.updatedAt || "") || 0;
        const previousTime = previous ? Date.parse(previous.updatedAt || "") || 0 : -1;
        if (!previous || incomingTime >= previousTime) {
          const value = { store: entry.store, price, updatedAt: String(entry.updatedAt || "") };
          if (index >= 0) record.prices[index] = value;
          else record.prices.push(value);
        }
      });
    });
  return Array.from(merged.values());
}

function privateShoppingData() {
  return {
    currentStore,
    customStores,
    priceRecords,
    shoppingItems: shoppingItems.map(({ photo, ...item }) => item),
    shoppingItemsUpdatedAt,
    loyaltyCards: loyaltyCards.map(({ id, store, number }) => ({ id, store, number })),
    loyaltyCardsUpdatedAt,
    shoppingBudget,
    shoppingExpenses: shoppingExpenses.filter(isCurrentMonthExpense),
    shoppingBudgetUpdatedAt,
    updatedAt: new Date().toISOString()
  };
}

async function savePrivateShoppingDataToCloud(uid) {
  if (auth.currentUser?.uid !== uid) return;
  const data = privateShoppingData();
  const size = new TextEncoder().encode(JSON.stringify(data)).length;
  if (size > 850 * 1024
    || data.priceRecords.length > 500
    || data.customStores.length > 50
    || data.shoppingItems.length > 500
    || data.loyaltyCards.length > 500
    || data.shoppingExpenses.length > 500) {
    throw new Error("Les données privées dépassent les limites de synchronisation.");
  }
  await setDoc(doc(db, "users", uid, "shoppingData", "current"), data);
}

function queuePrivateShoppingCloudWrite(uid) {
  const write = privateShoppingWriteQueue.catch(() => {}).then(() => savePrivateShoppingDataToCloud(uid));
  privateShoppingWriteQueue = write;
  return write;
}

function setStoreSyncStatus(message, isError = false, isSuccess = false) {
  const status = document.getElementById("store-sync-status");
  status.textContent = message;
  status.classList.toggle("sync-error", isError);
  status.classList.toggle("sync-success", isSuccess);
}

function schedulePrivateShoppingSync() {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    setStoreSyncStatus("Liste, budget, dépenses, prix, magasins et cartes enregistrés sur cet appareil.");
    return;
  }
  if (privateShoppingSyncReadyUid !== uid) return;
  lastPrivateShoppingSyncUid = uid;
  clearTimeout(privateShoppingSyncTimer);
  privateShoppingSyncTimer = window.setTimeout(async () => {
    if (auth.currentUser?.uid !== lastPrivateShoppingSyncUid) return;
    try {
      await queuePrivateShoppingCloudWrite(uid);
      setStoreSyncStatus("Liste, budget, dépenses, prix, magasins et cartes synchronisés avec Firebase.", false, true);
    } catch (error) {
      console.error("Impossible de synchroniser les courses et cartes avec Firebase.", error);
      setStoreSyncStatus("Courses conservées localement ; Firebase est indisponible.", true);
      showToast("Données conservées localement, mais Firebase n’a pas pu les synchroniser.");
    }
  }, 650);
}

async function syncPrivateShoppingNow() {
  const uid = auth.currentUser?.uid;
  if (!uid || privateShoppingSyncReadyUid !== uid) return false;
  clearTimeout(privateShoppingSyncTimer);
  lastPrivateShoppingSyncUid = uid;
  try {
    await queuePrivateShoppingCloudWrite(uid);
    if (auth.currentUser?.uid !== uid) return false;
    setStoreSyncStatus("Liste, budget, dépenses, prix, magasins et cartes synchronisés avec Firebase.", false, true);
    return true;
  } catch (error) {
    console.error("Impossible de synchroniser les courses et cartes avec Firebase.", error);
    if (auth.currentUser?.uid === uid) {
      setStoreSyncStatus("Courses conservées localement ; Firebase est indisponible.", true);
      showToast("Les modifications restent sur cet appareil ; Firebase n’a pas pu les synchroniser.");
    }
    return false;
  }
}

async function syncClearedShoppingListToCloud() {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  clearTimeout(privateShoppingSyncTimer);
  lastPrivateShoppingSyncUid = uid;
  const reference = doc(db, "users", uid, "shoppingData", "current");
  const write = privateShoppingWriteQueue.catch(() => {}).then(async () => {
    if (auth.currentUser?.uid !== uid) return false;
    if (privateShoppingSyncReadyUid === uid) {
      await savePrivateShoppingDataToCloud(uid);
      return true;
    }
    try {
      await updateDoc(reference, {
        shoppingItems: [],
        shoppingItemsUpdatedAt,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      if (error?.code !== "not-found") throw error;
      if (auth.currentUser?.uid !== uid) return false;
      await setDoc(reference, privateShoppingData());
    }
    return true;
  });
  privateShoppingWriteQueue = write;
  try {
    const synced = await write;
    if (!synced || auth.currentUser?.uid !== uid) return false;
    setStoreSyncStatus("Liste vide synchronisée avec Firebase.", false, true);
    return true;
  } catch (error) {
    console.error("Impossible de supprimer les courses de Firebase.", error);
    if (auth.currentUser?.uid === uid) {
      setStoreSyncStatus("Liste vidée sur cet appareil ; suppression Firebase impossible.", true);
      showToast("La liste reste vide sur cet appareil, mais Firebase n’a pas pu être mis à jour.");
    }
    return false;
  }
}

async function loadPrivateShoppingData(user) {
  const generation = ++privateShoppingLoadGeneration;
  const localShoppingRevision = shoppingItemsRevision;
  const localLoyaltyCardsRevision = loyaltyCardsRevision;
  const localBudgetTimestampAtLoad = shoppingBudgetUpdatedAt;
  try {
    const snapshot = await getDoc(doc(db, "users", user.uid, "shoppingData", "current"));
    if (generation !== privateShoppingLoadGeneration || auth.currentUser?.uid !== user.uid) return;
    if (snapshot.exists()) {
      const remote = snapshot.data();
      const hasLocalSettings = Boolean(localStorage.getItem(SHOPPING_SETTINGS_KEY));
      const hasLocalBudget = localStorage.getItem(SHOPPING_BUDGET_KEY) !== null;
      priceRecords = mergePriceRecordLists(remote.priceRecords, priceRecords);
      const mergedStores = [];
      [...(Array.isArray(remote.customStores) ? remote.customStores : []), ...customStores].forEach((store) => {
        if (typeof store !== "string" || !store.trim()) return;
        const name = store.trim();
        const duplicate = [...DEFAULT_STORES, ...mergedStores]
          .some((existing) => existing.toLocaleLowerCase("fr") === name.toLocaleLowerCase("fr"));
        if (!duplicate) mergedStores.push(name);
      });
      customStores = mergedStores;
      if (!hasLocalSettings && typeof remote.currentStore === "string"
        && [...DEFAULT_STORES, ...customStores].includes(remote.currentStore)) {
        currentStore = remote.currentStore;
      }
      if (Array.isArray(remote.shoppingItems)) {
        const hasLocalShopping = localStorage.getItem(SHOPPING_KEY) !== null;
        const localUpdatedAt = Date.parse(shoppingItemsUpdatedAt) || 0;
        const remoteUpdatedAt = Date.parse(remote.shoppingItemsUpdatedAt || "") || 0;
        const localChangedDuringLoad = shoppingItemsRevision !== localShoppingRevision;
        if (!localChangedDuringLoad && (!hasLocalShopping || remoteUpdatedAt > localUpdatedAt)) {
          const localPhotos = new Map(shoppingItems
            .filter((item) => item && typeof item.id === "string" && typeof item.photo === "string")
            .map((item) => [item.id, item.photo]));
          shoppingItems = remote.shoppingItems
            .filter((item) => item && typeof item.id === "string" && typeof item.text === "string")
            .map((item) => ({
              ...item,
              photo: localPhotos.get(item.id) || ""
            }));
          shoppingItemsUpdatedAt = typeof remote.shoppingItemsUpdatedAt === "string"
            ? remote.shoppingItemsUpdatedAt
            : "";
        }
      }
      if (Array.isArray(remote.loyaltyCards)
        && loyaltyCardsRevision === localLoyaltyCardsRevision) {
        const hasLocalLoyaltyCards = localStorage.getItem(LOYALTY_CARDS_KEY) !== null;
        const localCardsUpdatedAt = Date.parse(loyaltyCardsUpdatedAt) || 0;
        const remoteCardsUpdatedAt = Date.parse(remote.loyaltyCardsUpdatedAt || "") || 0;
        let nextLoyaltyCards = loyaltyCards;
        let persistLoyaltyCards = false;
        if (!hasLocalLoyaltyCards) {
          nextLoyaltyCards = remote.loyaltyCards.filter(validLoyaltyCard);
          persistLoyaltyCards = true;
        } else if (!localCardsUpdatedAt) {
          nextLoyaltyCards = mergeLoyaltyCardLists(
            remote.loyaltyCards.filter(validLoyaltyCard),
            loyaltyCards
          );
          persistLoyaltyCards = true;
        } else if (remoteCardsUpdatedAt > localCardsUpdatedAt) {
          nextLoyaltyCards = remote.loyaltyCards.filter(validLoyaltyCard);
          persistLoyaltyCards = true;
        }
        if (persistLoyaltyCards) {
          loyaltyCards = nextLoyaltyCards;
          saveLoyaltyCardsLocal();
        }
      }
      const remoteBudgetUpdatedAt = Date.parse(remote.shoppingBudgetUpdatedAt || "") || 0;
      const localBudgetTimestamp = Date.parse(shoppingBudgetUpdatedAt) || 0;
      const localBudgetChangedDuringLoad = shoppingBudgetUpdatedAt !== localBudgetTimestampAtLoad;
      if (!localBudgetChangedDuringLoad
        && (!hasLocalBudget || remoteBudgetUpdatedAt > localBudgetTimestamp)
        && (typeof remote.shoppingBudget === "number" || remote.shoppingBudget === null)) {
        shoppingBudget = typeof remote.shoppingBudget === "number" && remote.shoppingBudget > 0
          ? remote.shoppingBudget
          : null;
        shoppingBudgetUpdatedAt = typeof remote.shoppingBudgetUpdatedAt === "string"
          ? remote.shoppingBudgetUpdatedAt
          : "";
      }
      if (Array.isArray(remote.shoppingExpenses)) {
        shoppingExpenses = mergeShoppingExpenses(remote.shoppingExpenses, shoppingExpenses)
          .filter(isCurrentMonthExpense);
      }
    }
    if (!loyaltyCardsUpdatedAt) saveLoyaltyCardsLocal();
    saveShopping();
    privateShoppingSyncReadyUid = user.uid;
    savePriceRecordsLocal();
    saveShoppingSettingsLocal();
    saveBudgetAndExpensesLocal();
    renderStoreControls();
    renderShopping();
    if (document.getElementById("loyalty-cards-dialog").open) {
      setLoyaltyFormVisible(loyaltyCards.length === 0);
      renderLoyaltyCardsAndLoadBarcode();
    }
    await queuePrivateShoppingCloudWrite(user.uid);
    if (generation === privateShoppingLoadGeneration && auth.currentUser?.uid === user.uid) {
      setStoreSyncStatus("Liste, budget, dépenses, prix, magasins et cartes synchronisés avec Firebase.", false, true);
    }
  } catch (error) {
    console.error("Impossible de charger ou synchroniser les données privées de courses.", error);
    if (generation === privateShoppingLoadGeneration) {
      setStoreSyncStatus("Courses conservées localement ; Firebase est indisponible.", true);
      showToast("Les données restent sur cet appareil ; synchronisation Firebase impossible.");
    }
  }
}

function initializeLegacyPrices() {
  let changed = false;
  shoppingItems.forEach((item) => {
    const price = item.price === "" || item.price == null ? NaN : Number(item.price);
    const articleKey = getArticleKey(item);
    let record = priceRecords.find((entry) => entry.articleKey === articleKey);
    if (!Number.isFinite(price) || price < 0 || getStorePrice(item, currentStore) !== null) return;
    if (!record) {
      record = { articleKey, label: item.text, prices: [] };
      priceRecords.push(record);
    }
    record.prices = [...(Array.isArray(record.prices) ? record.prices : []), {
      store: currentStore,
      price,
      updatedAt: new Date().toISOString()
    }];
    changed = true;
  });
  if (changed) savePriceRecordsLocal();
}

function initializeShoppingPackageDetails() {
  let changed = false;
  shoppingItems = shoppingItems.map((item) => {
    const packageDetails = packageDetailsForText(item.text, item);
    if (Object.entries(packageDetails).some(([key, value]) => item[key] !== value)) {
      changed = true;
      return { ...item, ...packageDetails };
    }
    return item;
  });
  if (changed) saveShopping();
}

function loadJsBarcode() {
  if (window.JsBarcode) return Promise.resolve(window.JsBarcode);
  if (loyaltyBarcodeLoadPromise) return loyaltyBarcodeLoadPromise;
  loyaltyBarcodeLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = JS_BARCODE_URL;
    script.async = true;
    script.onload = () => {
      if (window.JsBarcode) resolve(window.JsBarcode);
      else {
        loyaltyBarcodeLoadPromise = null;
        reject(new Error("JsBarcode ne fournit pas son générateur de codes-barres."));
      }
    };
    script.onerror = () => {
      loyaltyBarcodeLoadPromise = null;
      reject(new Error("JsBarcode n’a pas pu être téléchargé."));
    };
    document.head.appendChild(script);
  });
  return loyaltyBarcodeLoadPromise;
}

function renderLoyaltyCards() {
  const list = document.getElementById("loyalty-cards-list");
  const toggleButton = document.getElementById("toggle-loyalty-cards-view");
  const displayedCards = loyaltyCardsShowAll
    ? loyaltyCards
    : loyaltyCards.filter((card) => card.store === currentStore);
  toggleButton.classList.toggle("hidden", loyaltyCards.length === 0);
  toggleButton.textContent = loyaltyCardsShowAll
    ? `Voir la carte de ${currentStore}`
    : "Voir toutes mes cartes";
  list.classList.toggle("is-current-store", !loyaltyCardsShowAll);
  if (!displayedCards.length) {
    list.innerHTML = loyaltyCards.length
      ? `<p class="loyalty-empty">Aucune carte enregistrée chez ${escapeHtml(currentStore)}.</p>`
      : '<p class="loyalty-empty">Aucune carte enregistrée pour le moment.</p>';
    return;
  }
  list.innerHTML = displayedCards.map((card) => `
    <article class="loyalty-card">
      <div class="loyalty-card-head">
        <h3>${escapeHtml(card.store)}</h3>
        <button class="remove-item" data-remove-loyalty-card="${escapeHtml(card.id)}" type="button" aria-label="Supprimer la carte ${escapeHtml(card.store)}">×</button>
      </div>
      <p class="loyalty-card-number">${escapeHtml(card.number)}</p>
      <div class="loyalty-barcode-frame"><svg data-loyalty-barcode="${escapeHtml(card.id)}" role="img" aria-label="Code-barres de la carte ${escapeHtml(card.store)}"></svg></div>
    </article>`).join("");
  list.querySelectorAll("[data-remove-loyalty-card]").forEach((button) => button.addEventListener("click", () => {
    const previousCards = loyaltyCards;
    loyaltyCards = loyaltyCards.filter((card) => card.id !== button.dataset.removeLoyaltyCard);
    try {
      saveLoyaltyCardsLocal();
      setLoyaltyFormVisible(loyaltyCards.length === 0);
      renderLoyaltyCardsAndLoadBarcode();
      syncPrivateShoppingNow();
    } catch (error) {
      loyaltyCards = previousCards;
      renderLoyaltyCards();
    }
  }));
  if (!window.JsBarcode) {
    const message = document.createElement("p");
    message.className = "loyalty-empty loyalty-barcode-status";
    message.textContent = "Chargement de JsBarcode…";
    list.prepend(message);
    return;
  }
  list.querySelectorAll("[data-loyalty-barcode]").forEach((svg) => {
    const card = displayedCards.find((entry) => entry.id === svg.dataset.loyaltyBarcode);
    if (!card) return;
    try {
      window.JsBarcode(svg, card.number, {
        format: "CODE128",
        lineColor: "#142018",
        background: "#ffffff",
        width: 2,
        height: 94,
        displayValue: true,
        fontSize: 14,
        margin: 8
      });
    } catch (error) {
      console.error("Impossible de générer le code-barres d’une carte.", error);
      const message = document.createElement("p");
      message.className = "loyalty-barcode-error";
      message.textContent = "Ce numéro ne peut pas être représenté en code-barres.";
      svg.closest(".loyalty-barcode-frame").appendChild(message);
    }
  });
}

function renderLoyaltyCardsAndLoadBarcode() {
  renderLoyaltyCards();
  if (window.JsBarcode) return;
  loadJsBarcode().then(() => {
    renderLoyaltyCards();
  }).catch((error) => {
    console.error("Impossible de charger JsBarcode.", error);
    const status = document.querySelector("#loyalty-cards-list .loyalty-barcode-status");
    if (status) status.textContent = "Codes-barres indisponibles. Vérifiez votre connexion pour charger JsBarcode.";
  });
}

function setLoyaltyFormVisible(visible) {
  document.getElementById("loyalty-card-form").classList.toggle("hidden", !visible);
  document.getElementById("add-loyalty-card").classList.toggle("hidden", visible);
}

function setLoyaltyScannerStatus(message) {
  document.getElementById("loyalty-scanner-status").textContent = message;
}

async function stopLoyaltyScanner() {
  if (!loyaltyScanner || !isLoyaltyScannerRunning) return true;
  try {
    await loyaltyScanner.stop();
    isLoyaltyScannerRunning = false;
    return true;
  } catch (error) {
    console.error("Impossible d’arrêter le scanner des cartes.", error);
    setLoyaltyScannerStatus("Impossible d’arrêter la caméra. Vérifiez les permissions du navigateur.");
    showToast("La caméra n’a pas pu être arrêtée.");
    return false;
  }
}

async function handleLoyaltyBarcode(decodedText) {
  if (loyaltyLookupPending) return;
  loyaltyLookupPending = true;
  try {
    const stopped = await stopLoyaltyScanner();
    if (!stopped) return;
    const number = String(decodedText || "").replace(/\s/g, "").trim();
    if (!number || number.length > 80 || /[^\x20-\x7E]/.test(number)) {
      setLoyaltyScannerStatus("Numéro non pris en charge. Saisissez-le manuellement.");
      showToast("Le numéro scanné n’est pas valide pour une carte.");
      return;
    }
    document.getElementById("loyalty-card-number").value = number;
    setLoyaltyScannerStatus("Numéro lu. Enregistrez la carte pour l’ajouter au porte-cartes.");
  } finally {
    loyaltyLookupPending = false;
  }
}

function getAllScannerFormats() {
  const supportedFormats = window.Html5QrcodeSupportedFormats;
  if (!supportedFormats) throw new Error("html5-qrcode ne fournit pas la liste des formats.");
  const formats = [...new Set(Object.values(supportedFormats).filter((value) => typeof value === "number"))];
  if (!formats.length) throw new Error("Aucun format de scan n’est disponible.");
  return formats;
}

function getScannerCameraConstraints() {
  return {
    facingMode: "environment",
    width: { ideal: 1280 },
    height: { ideal: 720 }
  };
}

function getResponsiveScannerQrbox(viewfinderWidth, viewfinderHeight) {
  return {
    width: Math.floor(Math.min(260, viewfinderWidth * 0.9)),
    height: Math.floor(Math.min(140, viewfinderHeight * 0.9))
  };
}

async function startLoyaltyScanner() {
  const panel = document.getElementById("loyalty-scanner-panel");
  const button = document.getElementById("scan-loyalty-card");
  panel.classList.remove("hidden");
  if (!window.isSecureContext) {
    setLoyaltyScannerStatus("La caméra nécessite une page HTTPS ou localhost.");
    showToast("Le scan caméra nécessite une connexion HTTPS.");
    return;
  }
  if (isProductScannerStarting || isLoyaltyScannerStarting) {
    showToast("Un scanner caméra est déjà en cours de démarrage.");
    return;
  }
  if (isProductScannerRunning && !await stopProductScanner()) return;
  button.disabled = true;
  isLoyaltyScannerStarting = true;
  try {
    const Html5Qrcode = await loadHtml5Qrcode();
    if (!document.getElementById("loyalty-cards-dialog").open) return;
    if (!loyaltyScanner) {
      loyaltyScanner = new Html5Qrcode("loyalty-scanner-reader", {
        formatsToSupport: getAllScannerFormats(),
        useBarCodeDetectorIfSupported: true
      });
    }
    if (isLoyaltyScannerRunning) return;
    setLoyaltyScannerStatus("Autorisez l’accès à la caméra pour scanner votre carte.");
    await loyaltyScanner.start(
      { facingMode: "environment" },
      {
        fps: 15,
        qrbox: getResponsiveScannerQrbox,
        videoConstraints: getScannerCameraConstraints()
      },
      handleLoyaltyBarcode,
      () => {}
    );
    isLoyaltyScannerRunning = true;
    if (!document.getElementById("loyalty-cards-dialog").open) {
      await stopLoyaltyScanner();
      panel.classList.add("hidden"); panel.classList.remove("scanner-fullscreen");
      return;
    }
    setLoyaltyScannerStatus("Caméra active. Placez le code-barres de la carte dans le cadre.");
  } catch (error) {
    console.error("Impossible de démarrer le scanner de carte.", error);
    setLoyaltyScannerStatus(error?.name === "NotAllowedError"
      ? "Accès caméra refusé. Autorisez-la dans les réglages du navigateur."
      : `Caméra indisponible : ${String(error?.message || "vérifiez les permissions")}`);
    showToast(error?.name === "NotAllowedError"
      ? "Autorisez l’accès caméra dans les réglages du navigateur."
      : "Impossible de démarrer le scan de carte. Vérifiez HTTPS et les permissions.");
  } finally {
    isLoyaltyScannerStarting = false;
    button.disabled = false;
  }
}

async function openLoyaltyCards() {
  if (isProductScannerStarting || isLoyaltyScannerStarting) {
    showToast("Attendez la fin du démarrage du scanner avant d’ouvrir le porte-cartes.");
    return;
  }
  if (isProductScannerRunning) {
    if (!await stopProductScanner()) return;
    document.getElementById("product-scanner-panel").classList.add("hidden"); document.getElementById("product-scanner-panel").classList.remove("scanner-fullscreen");
  }
  renderStoreControls();
  const dialog = document.getElementById("loyalty-cards-dialog");
  loyaltyCardsShowAll = false;
  dialog.showModal();
  setLoyaltyFormVisible(loyaltyCards.length === 0);
  renderLoyaltyCardsAndLoadBarcode();
}


const SHOPPING_AISLES = [
  { name: "🥦 Fruits et légumes", words: ["tomate", "oignon", "ail", "carotte", "pomme de terre", "courgette", "poivron", "salade", "citron", "gingembre", "thym", "persil", "banane", "pomme", "poire", "orange", "mangue", "ananas", "avocat", "concombre", "champignon", "echalote", "piment", "haricot vert", "brocoli", "chou", "aubergine", "celeri", "poireau", "herbe"] },
  { name: "🥩 Viandes et poissons", words: ["poulet", "canard", "magret", "porc", "boeuf", "veau", "agneau", "poisson", "saumon", "thon", "crevette", "jambon", "saucisse", "lardon", "steak", "echine", "cuisse", "filet"] },
  { name: "🧀 Produits laitiers et œufs", words: ["lait", "creme", "beurre", "fromage", "yaourt", "oeuf", "mozzarella", "parmesan", "gruyere", "emmental"] },
  { name: "🧊 Surgelés", words: ["surgele", "glace", "congele"] },
  { name: "🍞 Boulangerie", words: ["pain", "baguette", "brioche", "croissant", "tortilla"] },
  { name: "🥫 Épicerie", words: ["riz", "pate", "spaghetti", "farine", "sucre", "huile", "vinaigre", "sel", "poivre", "sauce", "conserve", "lentille", "haricot", "pois", "cafe", "the", "chocolat", "miel", "confiture", "epice", "curcuma", "curry", "bouillon", "moutarde", "mayonnaise", "ketchup", "balsamique"] },
  { name: "🥤 Boissons", words: ["eau", "jus", "soda", "vin", "biere", "sirop", "ricore"] },
  { name: "🧴 Maison et hygiène", words: ["papier", "savon", "shampoing", "dentifrice", "lessive", "essuie"] }
];
function shoppingAisle(item) {
  const text = normalizeIngredientText(item.text || "");
  const aisle = SHOPPING_AISLES.find((entry) => entry.words.some((word) => text.includes(word)));
  return aisle ? aisle.name : "🛒 Autres articles";
}
function recipeMeat(recipe) {
  const text = normalizeIngredientText([recipe.title, ...(recipe.ingredients || [])].join(" "));
  const meats = { poulet: ["poulet", "volaille"], canard: ["canard", "magret"], porc: ["porc", "echine", "jambon", "saucisse"], boeuf: ["boeuf", "steak"], veau: ["veau"], agneau: ["agneau"], poisson: ["poisson", "saumon", "thon", "crevette"] };
  return Object.keys(meats).find((meat) => meats[meat].some((word) => text.includes(word))) || "";
}
function renderShopping() {
  renderStoreControls();
  const list = document.getElementById("shopping-list");
  const aisleOrder = [...SHOPPING_AISLES.map((entry) => entry.name), "🛒 Autres articles"];
  const sortedItems = [...shoppingItems].sort((a, b) =>
    aisleOrder.indexOf(shoppingAisle(a)) - aisleOrder.indexOf(shoppingAisle(b))
    || Number(a.checked) - Number(b.checked)
    || String(a.text).localeCompare(String(b.text), "fr"));
  let currentAisle = "";
  list.innerHTML = sortedItems.map((item) => {
      const aisle = shoppingAisle(item);
      const aisleHeader = aisle !== currentAisle ? `<li class="shopping-aisle">${aisle}</li>` : "";
      currentAisle = aisle;
      const currentPrice = getStorePrice(item);
      const photo = getShoppingPhoto(item);
      const packageQuantity = Number(item.packageQuantity);
      const packageQuantityValue = Number.isFinite(packageQuantity) && packageQuantity > 0 ? packageQuantity : "";
      const packageUnit = PACKAGE_UNITS.includes(item.packageUnit) ? item.packageUnit : "";
      const packaging = PACKAGE_TYPES.includes(item.packaging) ? item.packaging : "";
      const detailsId = `shopping-item-details-${item.id}`;
      return aisleHeader + `
        <li class="shopping-item${item.checked ? " checked" : ""}">
          <input type="checkbox" data-toggle-item="${escapeHtml(item.id)}" ${item.checked ? "checked" : ""} aria-label="Cocher ${escapeHtml(item.text)}">
          <div class="shopping-item-info">
            <div class="shopping-item-title">${photo ? `<img class="shopping-item-photo" src="${photo}" alt="Photo de ${escapeHtml(item.text)}" width="56" height="56" loading="lazy">` : ""}<span class="shopping-item-name">${escapeHtml(item.text)}</span>${getShoppingUnitPriceBadge(item)}</div>
            <div class="shopping-item-details" id="${escapeHtml(detailsId)}">
              <div class="shopping-item-specs">
                <label class="shopping-item-detail">Poids / volume
                  <span class="shopping-item-quantity-controls"><input data-item-package-quantity="${escapeHtml(item.id)}" type="number" min="0.001" step="any" inputmode="decimal" value="${escapeHtml(packageQuantityValue)}" aria-label="Poids ou volume de ${escapeHtml(item.text)}"><select data-item-package-unit="${escapeHtml(item.id)}" aria-label="Unité de poids ou volume pour ${escapeHtml(item.text)}"><option value="">Unité</option>${PACKAGE_UNITS.map((unit) => `<option value="${unit}" ${unit === packageUnit ? "selected" : ""}>${unit}</option>`).join("")}</select></span>
                </label>
                <label class="shopping-item-detail">Conditionnement
                  <select data-item-packaging="${escapeHtml(item.id)}" aria-label="Conditionnement de ${escapeHtml(item.text)}"><option value="">Non précisé</option>${PACKAGE_TYPES.map((type) => `<option value="${type}" ${type === packaging ? "selected" : ""}>${type}</option>`).join("")}</select>
                </label>
              </div>
              ${getArticlePriceComparison(item)}
            </div>
          </div>
          <div class="shopping-item-quantity" role="group" aria-label="Quantité de ${escapeHtml(item.text)}">
            <button data-change-item-quantity="-1" data-item-quantity="${escapeHtml(item.id)}" type="button" aria-label="Diminuer la quantité de ${escapeHtml(item.text)}" ${getShoppingItemQuantity(item) <= 1 ? "disabled" : ""}>−</button>
            <output>${getShoppingItemQuantity(item)}</output>
            <button data-change-item-quantity="1" data-item-quantity="${escapeHtml(item.id)}" type="button" aria-label="Augmenter la quantité de ${escapeHtml(item.text)}">+</button>
          </div>
          <label class="shopping-item-price-field"><input class="shopping-item-price" data-item-price="${escapeHtml(item.id)}" type="number" min="0" step="0.01" inputmode="decimal" value="${currentPrice === null ? "" : escapeHtml(currentPrice)}" aria-label="Prix en euros chez ${escapeHtml(currentStore)} pour ${escapeHtml(item.text)}"><span>€</span></label>
          <button class="shopping-item-expand" data-toggle-item-details type="button" aria-expanded="false" aria-controls="${escapeHtml(detailsId)}" aria-label="Afficher les détails de ${escapeHtml(item.text)}" title="Détails">⌄</button>
          <button class="remove-item" data-remove-item="${escapeHtml(item.id)}" type="button" aria-label="Supprimer ${escapeHtml(item.text)}">×</button>
        </li>`;
    }).join("");
  list.querySelectorAll("[data-toggle-item]").forEach((input) => input.addEventListener("change", () => {
    const item = shoppingItems.find((entry) => entry.id === input.dataset.toggleItem);
    if (item) item.checked = input.checked;
    saveShopping();
    renderShopping();
  }));
  list.querySelectorAll("[data-toggle-item-details]").forEach((button) => button.addEventListener("click", () => {
    const row = button.closest(".shopping-item");
    const expanded = row.classList.toggle("details-expanded");
    button.setAttribute("aria-expanded", String(expanded));
    button.setAttribute("aria-label", `${expanded ? "Masquer" : "Afficher"} les détails de ${row.querySelector(".shopping-item-name").textContent}`);
    button.textContent = expanded ? "⌃" : "⌄";
  }));
  list.querySelectorAll("[data-item-quantity]").forEach((button) => button.addEventListener("click", () => {
    const item = shoppingItems.find((entry) => entry.id === button.dataset.itemQuantity);
    if (!item) return;
    const previousQuantity = getShoppingItemQuantity(item);
    const nextQuantity = previousQuantity + Number(button.dataset.changeItemQuantity);
    if (!Number.isSafeInteger(nextQuantity) || nextQuantity < 1) return;
    item.quantity = nextQuantity;
    try {
      saveShopping();
    } catch {
      item.quantity = previousQuantity;
      renderShopping();
      return;
    }
    renderShopping();
  }));
  list.querySelectorAll("[data-remove-item]").forEach((button) => button.addEventListener("click", () => {
    shoppingItems = shoppingItems.filter((item) => item.id !== button.dataset.removeItem);
    saveShopping();
    renderShopping();
  }));
  list.querySelectorAll("[data-item-price]").forEach((input) => input.addEventListener("input", () => {
    const item = shoppingItems.find((entry) => entry.id === input.dataset.itemPrice);
    if (!item) return;
    const previousPrice = getStorePrice(item);
    const price = input.value === "" ? null : Number(input.value);
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      input.value = previousPrice === null ? "" : String(previousPrice);
      return;
    }
    try {
      updateStorePrice(item, currentStore, price);
    } catch (error) {
      input.value = previousPrice === null ? "" : String(previousPrice);
    }
    const comparison = input.closest(".shopping-item").querySelector("[data-price-comparison]");
    if (comparison) comparison.outerHTML = getArticlePriceComparison(item);
    const unitPriceBadge = input.closest(".shopping-item").querySelector("[data-unit-price-badge]");
    if (unitPriceBadge) unitPriceBadge.outerHTML = getShoppingUnitPriceBadge(item);
    updateShoppingTotal();
  }));
  list.querySelectorAll("[data-item-package-quantity]").forEach((input) => input.addEventListener("change", () => {
    const item = shoppingItems.find((entry) => entry.id === input.dataset.itemPackageQuantity);
    if (!item) return;
    const rawQuantity = input.value.trim();
    const packageQuantity = rawQuantity ? Number(rawQuantity) : "";
    if (rawQuantity && (!Number.isFinite(packageQuantity) || packageQuantity <= 0)) {
      showToast("Indiquez un poids ou un volume supérieur à zéro.");
      renderShopping();
      return;
    }
    updateShoppingItemDetails(item, {
      packageQuantity,
      packageSource: "manual"
    }, input);
  }));
  list.querySelectorAll("[data-item-package-unit]").forEach((select) => select.addEventListener("change", () => {
    const item = shoppingItems.find((entry) => entry.id === select.dataset.itemPackageUnit);
    if (!item) return;
    const packageUnit = select.value;
    if (packageUnit && !PACKAGE_UNITS.includes(packageUnit)) return;
    updateShoppingItemDetails(item, {
      packageUnit,
      packageSource: "manual"
    }, select);
  }));
  list.querySelectorAll("[data-item-packaging]").forEach((select) => select.addEventListener("change", () => {
    const item = shoppingItems.find((entry) => entry.id === select.dataset.itemPackaging);
    if (!item) return;
    const packaging = select.value;
    if (packaging && !PACKAGE_TYPES.includes(packaging)) return;
    updateShoppingItemDetails(item, { packaging }, select);
  }));
  const checkedCount = shoppingItems.filter((item) => item.checked).length;
  document.getElementById("shopping-count").textContent = shoppingItems.filter((item) => !item.checked).length;
  document.getElementById("shopping-progress").textContent = shoppingItems.length
    ? `${checkedCount} sur ${shoppingItems.length} article${shoppingItems.length > 1 ? "s" : ""} coché${shoppingItems.length > 1 ? "s" : ""}`
    : "Votre liste est prête à être remplie.";
  document.getElementById("shopping-empty").classList.toggle("hidden", shoppingItems.length !== 0);
  list.classList.toggle("hidden", shoppingItems.length === 0);
  updateShoppingTotal();
}

function applyOpenFoodFactsPackage(item, product) {
  let changed = false;
  if (!getPackageMeasure(item)) {
    const packageInfo = openFoodFactsPackage(product);
    if (packageInfo) {
      item.packageQuantity = packageInfo.packageQuantity;
      item.packageUnit = packageInfo.packageUnit;
      item.packageSource = "openfoodfacts";
      changed = true;
    }
  }
  if (!PACKAGE_TYPES.includes(item.packaging)) {
    const packaging = openFoodFactsPackaging(product);
    if (packaging) {
      item.packaging = packaging;
      changed = true;
    }
  }
  return changed;
}

async function fetchOpenFoodFactsProduct(barcode) {
  const fields = "product_name,product_name_fr,generic_name_fr,brands,categories_tags,quantity,product_quantity,product_quantity_unit,packaging,packaging_tags,packagings";
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${fields}`,
      { signal: controller.signal }
    );
    if (!response.ok) throw new Error(`Open Food Facts a répondu ${response.status}.`);
    const result = await response.json();
    return result.status === 1 && result.product ? result.product : null;
  } finally {
    window.clearTimeout(timeout);
  }
}

function updateShoppingItemDetails(item, changes, control) {
  const previous = {};
  Object.keys(changes).forEach((key) => { previous[key] = item[key]; });
  Object.assign(item, changes);
  try {
    saveShopping();
  } catch (error) {
    Object.assign(item, previous);
    renderShopping();
    return false;
  }
  const row = control.closest(".shopping-item");
  const comparison = row.querySelector("[data-price-comparison]");
  if (comparison) comparison.outerHTML = getArticlePriceComparison(item);
  const unitPriceBadge = row.querySelector("[data-unit-price-badge]");
  if (unitPriceBadge) unitPriceBadge.outerHTML = getShoppingUnitPriceBadge(item);
  updateShoppingTotal();
  return true;
}

function setProductScannerStatus(message) {
  document.getElementById("product-scanner-status").textContent = message;
}

async function stopProductScanner() {
  const scanner = html5QrCode;
  if (!scanner) {
    isProductScannerRunning = false;
    return true;
  }
  try {
    if (isProductScannerRunning) await scanner.stop();
    isProductScannerRunning = false;
    try {
      await scanner.clear();
    } catch (error) {
      console.error("Impossible de nettoyer complètement l’instance du scanner.", error);
    }
    if (html5QrCode === scanner) html5QrCode = null;
    document.getElementById("product-scanner-reader").replaceChildren();
    return true;
  } catch (error) {
    console.error("Impossible d’arrêter le scanner caméra.", error);
    setProductScannerStatus("Impossible d’arrêter la caméra. Vérifiez les permissions du navigateur.");
    showToast("La caméra n’a pas pu être arrêtée.");
    return false;
  }
}

async function lookupScannedProduct(barcode, initialPrice = null, photo = "") {
  const existingItem = shoppingItems.find((item) => item.barcode === barcode);
  if (existingItem) {
    const updatedItem = { ...existingItem };
    if (photo && !getShoppingPhoto(updatedItem)) updatedItem.photo = photo;
    let packageLookupFailed = false;
    if (!getPackageMeasure(updatedItem) || !PACKAGE_TYPES.includes(updatedItem.packaging)) {
      try {
        const product = await fetchOpenFoodFactsProduct(barcode);
        if (product) {
          applyOpenFoodFactsPackage(updatedItem, product);
          packageLookupFailed = !getPackageMeasure(updatedItem) || !PACKAGE_TYPES.includes(updatedItem.packaging);
        } else packageLookupFailed = true;
      } catch (error) {
        console.error("Impossible de récupérer le poids et le conditionnement Open Food Facts.", error);
        packageLookupFailed = true;
      }
    }
    if (JSON.stringify(updatedItem) !== JSON.stringify(existingItem)) {
      const previousShoppingItems = shoppingItems;
      shoppingItems = shoppingItems.map((item) => item.id === existingItem.id ? updatedItem : item);
      try {
        saveShopping();
      } catch {
        shoppingItems = previousShoppingItems;
        setProductScannerStatus("Article déjà présent, mais ses informations n’ont pas pu être enregistrées.");
        return false;
      }
      renderShopping();
    }
    if (initialPrice !== null) {
      try {
        updateStorePrice(existingItem, currentStore, initialPrice);
      } catch (error) {
        console.error("Impossible d’enregistrer le prix de l’article scanné.", error);
        setProductScannerStatus("Article déjà présent, mais son prix n’a pas pu être enregistré.");
        return false;
      }
    }
    renderShopping();
    setProductScannerStatus(packageLookupFailed
      ? "Article déjà présent ; poids ou conditionnement introuvable dans Open Food Facts."
      : "Cet article est déjà dans votre liste.");
    if (packageLookupFailed) {
      showToast("Article déjà présent. Open Food Facts n’a pas fourni toutes les données d’emballage.");
    } else {
      showToast(initialPrice === null
        ? "Cet article est déjà dans la liste de courses."
        : `Prix mis à jour chez ${currentStore}.`);
    }
    return true;
  }

  const product = await fetchOpenFoodFactsProduct(barcode);
  const title = String(product?.product_name_fr || product?.product_name || product?.generic_name_fr || "").trim();
  if (!product || !title) {
    setProductScannerStatus("Produit introuvable dans Open Food Facts. Ajoutez-le manuellement.");
    showToast("Produit introuvable dans Open Food Facts. Vous pouvez l’ajouter manuellement.");
    return false;
  }

  const packageInfo = openFoodFactsPackage(product);
  const brand = String(product.brands || "").split(",")[0].trim();
  const text = brand && !title.toLocaleLowerCase("fr").includes(brand.toLocaleLowerCase("fr"))
    ? `${title} — ${brand}`
    : title;
  const previousShoppingItems = shoppingItems;
  shoppingItems = [...shoppingItems, {
    id: crypto.randomUUID(),
    text,
    checked: false,
    price: "",
    barcode,
    packageQuantity: packageInfo ? packageInfo.packageQuantity : "",
    packageUnit: packageInfo ? packageInfo.packageUnit : "",
    packageSource: packageInfo ? "openfoodfacts" : "",
    packaging: openFoodFactsPackaging(product),
    ...(photo ? { photo } : {})
  }];
  try {
    saveShopping();
  } catch {
    shoppingItems = previousShoppingItems;
    setProductScannerStatus("Produit reconnu, mais impossible de l’enregistrer dans la liste.");
    return false;
  }
  if (initialPrice !== null) {
    try {
      updateStorePrice(shoppingItems[shoppingItems.length - 1], currentStore, initialPrice);
    } catch (error) {
      console.error("Impossible d’enregistrer le prix de l’article reconnu.", error);
      setProductScannerStatus("Article ajouté, mais son prix n’a pas pu être enregistré.");
      return true;
    }
  }
  renderShopping();
  setProductScannerStatus(`${text} ajouté à la liste. Renseignez son prix en euros.`);
  showToast("Article reconnu et ajouté à la liste.");
  return true;
}

function openScannedProductPrice(item, barcode = "") {
  const dialog = document.getElementById("scanned-product-dialog");
  const form = document.getElementById("scanned-product-price-form");
  const product = item || { id: "", text: "", barcode };
  const currentPrice = getStorePrice(product);
  if (openPricesRequestController) openPricesRequestController.abort();
  openPricesPrice = null;
  scannedPriceItemId = item?.id || "";
  scannedPriceBarcode = String(barcode || item?.barcode || "");
  scannedPriceStore = currentStore;
  scannedPriceProduct = product;
  document.getElementById("scanned-product-dialog-title").textContent = item?.text || "Produit scanné";
  document.getElementById("scanned-product-barcode").value = scannedPriceBarcode;
  document.getElementById("scanned-product-store").textContent = scannedPriceStore;
  form.elements.namedItem("name").value = item?.text || "";
  form.elements.namedItem("price").value = currentPrice === null ? "" : currentPrice.toFixed(2);
  dialog.showModal();
  updateScannedPriceWarning();
  form.elements.namedItem("name").focus();
  if (/^\d{8,14}$/.test(scannedPriceBarcode)) {
    void loadOpenPricesLatestPrice(scannedPriceBarcode);
  }
}

function updateScannedPriceWarning() {
  const warning = document.getElementById("scanned-price-warning");
  const form = document.getElementById("scanned-product-price-form");
  const rawPrice = String(form.elements.namedItem("price").value || "").trim();
  const typedPrice = rawPrice ? Number(rawPrice) : NaN;
  const currentPrice = Number.isFinite(typedPrice) && typedPrice >= 0
    ? typedPrice
    : scannedPriceProduct
      ? getStorePrice(scannedPriceProduct, scannedPriceStore)
      : null;
  const currentStoreKey = scannedPriceStore.trim().toLocaleLowerCase("fr");
  const record = scannedPriceProduct ? getPriceRecord(scannedPriceProduct) : null;
  const historicalPrices = record && Array.isArray(record.prices)
    ? record.prices.filter((entry) => entry && typeof entry.store === "string"
      && entry.store.trim().toLocaleLowerCase("fr") !== currentStoreKey
      && Number.isFinite(Number(entry.price)) && Number(entry.price) >= 0)
      .map((entry) => ({ price: Number(entry.price), store: entry.store.trim() }))
    : [];
  if (openPricesPrice
    && openPricesPrice.barcode === scannedPriceBarcode
    && openPricesPrice.store.trim().toLocaleLowerCase("fr") !== currentStoreKey) {
    historicalPrices.push(openPricesPrice);
  }
  const cheaperPrice = currentPrice === null
    ? null
    : historicalPrices.filter((entry) => entry.price < currentPrice)
      .sort((left, right) => left.price - right.price)[0] || null;

  if (!cheaperPrice) {
    warning.textContent = "";
    warning.classList.add("hidden");
    return;
  }

  const formattedPrice = cheaperPrice.price.toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  warning.textContent = `Moins cher ailleurs : ${formattedPrice} euros chez ${cheaperPrice.store}`;
  warning.classList.remove("hidden");
}

async function loadOpenPricesLatestPrice(barcode) {
  const controller = new AbortController();
  openPricesRequestController = controller;
  const timeout = window.setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(
      `https://prices.openfoodfacts.org/api/v1/prices?product_code=${encodeURIComponent(barcode)}&currency=EUR&order_by=-date&size=100`,
      { signal: controller.signal }
    );
    if (!response.ok) return;
    const result = await response.json();
    const prices = Array.isArray(result.items) ? result.items : [];
    const latest = prices.map((entry) => {
      const location = entry.location;
      const store = (location && typeof location === "object"
        ? location.osm_name || location.osm_brand || location.name
        : "")
        || entry.location_name
        || "";
      const date = Date.parse(entry.date || "");
      const price = Number(String(entry.price ?? "").replace(",", "."));
      return {
        price,
        store: typeof store === "string" ? store.trim() : "",
        date,
        currency: String(entry.currency || "").toUpperCase()
      };
    }).filter((entry) => entry.currency === "EUR"
      && Number.isFinite(entry.price) && entry.price >= 0
      && entry.store && Number.isFinite(entry.date))
      .sort((left, right) => right.date - left.date)[0];

    if (!latest || controller.signal.aborted || scannedPriceBarcode !== barcode
      || !document.getElementById("scanned-product-dialog").open) return;

    openPricesPrice = { price: latest.price, store: latest.store, barcode };
    updateScannedPriceWarning();
  } catch {
    // Open Prices is optional; leave manual price entry unaffected.
  } finally {
    window.clearTimeout(timeout);
    if (openPricesRequestController === controller) openPricesRequestController = null;
  }
}

async function handleScannedBarcode(decodedText) {
  if (productLookupPending) return;
  productLookupPending = true;
  if (!await stopProductScanner()) {
    productLookupPending = false;
    return;
  }
  const decodedValue = String(decodedText || "").trim();
  const barcode = decodedValue.replace(/\s/g, "");
  if (!/^\d{8,14}$/.test(barcode)) {
    if (!decodedValue || decodedValue.length > 120 || /[\u0000-\u001F\u007F]/.test(decodedValue)) {
      setProductScannerStatus("Contenu du code non pris en charge. Ajoutez l’article manuellement.");
      showToast("Le contenu scanné ne peut pas être utilisé comme article.");
      productLookupPending = false;
      return;
    }
    const itemInput = document.getElementById("shopping-form").elements.namedItem("item");
    itemInput.value = decodedValue;
    itemInput.focus();
    setProductScannerStatus("Code lu. Son contenu a été placé dans le champ article ; vérifiez-le puis ajoutez-le.");
    showToast("Contenu du code ajouté au champ article.");
    productLookupPending = false;
    return;
  }
  setProductScannerStatus("Code détecté. Recherche dans Open Food Facts…");
  try {
    const photo = pendingCatalogPhoto;
    const added = await lookupScannedProduct(barcode, null, photo);
    if (added && photo) {
      document.getElementById("shopping-form").reset();
      clearCatalogPhotoSelection("Photo jointe à l’article.");
    }
    if (added) {
      const item = shoppingItems.find((entry) => entry.barcode === barcode);
      if (item) openScannedProductPrice(item);
    } else {
      setProductScannerStatus(`Produit introuvable dans Open Food Facts. Complétez les informations du code ${barcode}.`);
      openScannedProductPrice(null, barcode);
    }
  } catch (error) {
    console.error("La recherche du produit dans Open Food Facts a échoué.", error);
    setProductScannerStatus(`Open Food Facts est indisponible. Saisissez le nom et le prix du code ${barcode}.`);
    showToast("Recherche hors ligne : saisissez le nom et le prix du produit.");
    openScannedProductPrice(null, barcode);
  } finally {
    productLookupPending = false;
  }
}

function loadHtml5Qrcode() {
  if (window.Html5Qrcode) return Promise.resolve(window.Html5Qrcode);
  if (html5QrCodeLoadPromise) return html5QrCodeLoadPromise;
  html5QrCodeLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = HTML5_QR_CODE_URL;
    script.async = true;
    script.onload = () => {
      if (window.Html5Qrcode) resolve(window.Html5Qrcode);
      else {
        html5QrCodeLoadPromise = null;
        reject(new Error("La bibliothèque html5-qrcode ne fournit pas son scanner."));
      }
    };
    script.onerror = () => {
      html5QrCodeLoadPromise = null;
      reject(new Error("La bibliothèque html5-qrcode n’a pas pu être téléchargée."));
    };
    document.head.appendChild(script);
  });
  return html5QrCodeLoadPromise;
}

async function startProductScanner() {
  if (isCatalogPhotoProcessing) {
    showToast("Attendez la fin de la compression de la miniature avant de scanner un article.");
    return;
  }
  const panel = document.getElementById("product-scanner-panel");
  const button = document.getElementById("start-product-scan");
  panel.classList.remove("hidden");
  panel.classList.add("scanner-fullscreen");
  button.disabled = true;
  if (!window.isSecureContext) {
    setProductScannerStatus("La caméra nécessite une page HTTPS ou localhost.");
    showToast("Le scan caméra nécessite une connexion HTTPS.");
    button.disabled = false;
    return;
  }
  if (isProductScannerStarting || isLoyaltyScannerStarting) {
    button.disabled = false;
    showToast("Un scanner caméra est déjà en cours de démarrage.");
    return;
  }
  if (isLoyaltyScannerRunning && !await stopLoyaltyScanner()) {
    button.disabled = false;
    return;
  }
  isProductScannerStarting = true;
  try {
    const Html5Qrcode = await loadHtml5Qrcode();
    if (!document.getElementById("view-shopping").classList.contains("active")
      || document.getElementById("loyalty-cards-dialog").open) return;
    if (!html5QrCode) {
      html5QrCode = new Html5Qrcode("product-scanner-reader", {
        formatsToSupport: getAllScannerFormats(),
        useBarCodeDetectorIfSupported: true
      });
    }
    if (isProductScannerRunning) return;
    setProductScannerStatus("Autorisez l’accès à la caméra pour scanner un code-barres ou un QR code.");
    await html5QrCode.start(
      { facingMode: "environment" },
      {
        fps: 15,
        qrbox: getResponsiveScannerQrbox,
        videoConstraints: getScannerCameraConstraints()
      },
      handleScannedBarcode,
      () => {}
    );
    isProductScannerRunning = true;
    if (!document.getElementById("view-shopping").classList.contains("active")
      || document.getElementById("loyalty-cards-dialog").open) {
      await stopProductScanner();
      panel.classList.add("hidden"); panel.classList.remove("scanner-fullscreen");
      return;
    }
    setProductScannerStatus("Caméra active. Placez le code-barres ou le QR code dans le cadre.");

  } catch (error) {
    console.error("Impossible de démarrer le scanner caméra.", error);
    if (html5QrCode) await stopProductScanner();
    const libraryFailed = /html5-qrcode/i.test(String(error?.message || ""));
    setProductScannerStatus(error?.name === "NotAllowedError"
      ? "Accès caméra refusé. Autorisez la caméra dans les réglages du navigateur."
      : libraryFailed
        ? "Le scanner n’a pas pu être chargé. Vérifiez votre connexion puis réessayez."
        : `Caméra indisponible : ${String(error?.message || "vérifiez les permissions")}`);
    showToast(error?.name === "NotAllowedError"
      ? "Autorisez l’accès caméra dans les réglages du navigateur."
      : libraryFailed
        ? "La bibliothèque de scan est indisponible. Réessayez plus tard."
        : "Impossible de démarrer la caméra. Vérifiez HTTPS et les permissions.");
  } finally {
    isProductScannerStarting = false;
    button.disabled = false;
  }
}

function getShoppingItemPrice(item) {
  const price = getStorePrice(item);
  return price === null ? null : price * getShoppingItemQuantity(item);
}

function getShoppingItemQuantity(item) {
  const quantity = Number(item.quantity);
  return Number.isSafeInteger(quantity) && quantity > 0 ? quantity : 1;
}

function updateShoppingTotal() {
  const prices = shoppingItems.map(getShoppingItemPrice).filter((price) => price !== null);
  const total = prices.reduce((sum, price) => sum + price, 0);
  document.getElementById("shopping-total").textContent = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  }).format(total);
  document.getElementById("shopping-total-label").textContent = `Total estimé · ${currentStore}`;
  const itemCount = shoppingItems.length;
  const note = prices.length
    ? `Prix renseigné pour ${prices.length} article${prices.length > 1 ? "s" : ""} sur ${itemCount} chez ${currentStore}.`
    : itemCount
      ? "Renseignez le prix de vos articles pour estimer le panier."
      : "Ajoutez les prix pour estimer le montant avant la caisse.";
  document.getElementById("shopping-total-note").textContent = note;
  updateShoppingBudgetView();
}

function updateShoppingBudgetView() {
  const currency = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
  const currentMonthExpenses = shoppingExpenses.filter(isCurrentMonthExpense);
  const spent = currentMonthExpenses.reduce((sum, expense) => sum + expense.total, 0);
  const monthLabel = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(new Date());
  const amountInput = document.getElementById("shopping-budget-amount");
  if (document.activeElement !== amountInput) {
    amountInput.value = shoppingBudget === null ? "" : String(shoppingBudget);
  }
  document.getElementById("shopping-budget-month").textContent =
    `Dépenses en ${monthLabel} : ${currency.format(spent)}`;

  const progress = document.getElementById("shopping-budget-progress");
  const progressFill = document.getElementById("shopping-budget-progress-fill");
  const remaining = document.getElementById("shopping-budget-remaining");
  progress.classList.remove("budget-under", "budget-warning", "budget-over");
  if (shoppingBudget === null) {
    progress.setAttribute("aria-valuenow", "0");
    progressFill.style.width = "0%";
    remaining.textContent = "Fixez un budget pour voir le montant restant.";
    remaining.classList.remove("budget-over-text");
  } else {
    const percentage = spent / shoppingBudget * 100;
    const boundedPercentage = Math.min(100, percentage);
    const statusClass = percentage > 100 ? "budget-over" : percentage >= 80 ? "budget-warning" : "budget-under";
    progress.classList.add(statusClass);
    progress.setAttribute("aria-valuenow", String(Math.round(boundedPercentage)));
    progressFill.style.width = `${boundedPercentage}%`;
    const remainingAmount = shoppingBudget - spent;
    remaining.textContent = remainingAmount >= 0
      ? `Restant : ${currency.format(remainingAmount)}`
      : `Dépassement : ${currency.format(Math.abs(remainingAmount))}`;
    remaining.classList.toggle("budget-over-text", remainingAmount < 0);
  }

  const historyList = document.getElementById("shopping-expense-history");
  historyList.innerHTML = currentMonthExpenses.map((expense) => `
    <li class="shopping-expense">
      <span><strong>${escapeHtml(expense.store)}</strong><small>${new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "short",
        timeStyle: "short"
      }).format(new Date(expense.date))}</small></span>
      <div class="shopping-expense-actions">
        <strong>${currency.format(expense.total)}</strong>
        <button class="shopping-expense-delete" data-remove-expense="${escapeHtml(expense.id)}" type="button" aria-label="Supprimer le ticket de ${escapeHtml(expense.store)}" title="Supprimer ce ticket">×</button>
      </div>
    </li>`).join("");
  document.getElementById("shopping-expense-empty").classList.toggle("hidden", currentMonthExpenses.length > 0);
  historyList.querySelectorAll("[data-remove-expense]").forEach((button) => {
    button.addEventListener("click", async () => {
      const expenseId = button.dataset.removeExpense;
      const previousExpenses = shoppingExpenses;
      const nextExpenses = shoppingExpenses.filter((expense) => expense.id !== expenseId);
      if (nextExpenses.length === previousExpenses.length) return;
      shoppingExpenses = nextExpenses;
      try {
        saveBudgetAndExpensesLocal();
      } catch (error) {
        shoppingExpenses = previousExpenses;
        updateShoppingBudgetView();
        return;
      }
      updateShoppingBudgetView();
      schedulePrivateShoppingSync();
      await syncPrivateShoppingNow();
    });
  });
}

async function clearShoppingList() {
  const previousShoppingItems = shoppingItems;
  shoppingItems = [];
  try {
    saveShopping();
  } catch (error) {
    shoppingItems = previousShoppingItems;
    renderShopping();
    return;
  }
  renderShopping();
  const synced = await syncClearedShoppingListToCloud();
  if (synced) showToast("La liste de courses a été vidée et synchronisée avec Firebase.");
  else if (synced === null) showToast("La liste de courses a été vidée sur cet appareil.");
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
    createdAt: new Date().toISOString(),
    title: data.title.trim(),
    category: data.category || "Plats",
    servings: Number(data.servings) || 4,
    prepTime: Number(data.prepTime) || 0,
    cookTime: Number(data.cookTime) || 0,
    description: (data.description || "").trim(),
    ingredients: linesFrom(data.ingredients || ""),
    instructions: stepsFrom(data.instructions || ""),
    variants: (data.variants || "").trim(),
    winePairing: String(data.winePairing || "").trim().slice(0, 300),
    videoUrl: (data.videoUrl || "").trim(),
    ...extra
  };
}

function categoryColorClass(category) {
  const normalized = String(category || "Plats")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `category-${normalized || "plats"}`;
}

function getAutomaticWinePairing(recipe) {
  const normalize = (value) => String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe")
    .toLocaleLowerCase("fr");
  const title = normalize(recipe.title);
  const category = normalize(recipe.category);
  const ingredients = normalize((recipe.ingredients || []).join(" "));
  const recipeText = `${title} ${category} ${ingredients}`;
  const matches = (pattern) => pattern.test(recipeText);

  if (matches(/\b(chocolat|cacao|chocolate|brownie|fondant|mousse au chocolat)\b/) || category === "desserts") {
    return {
      wine: matches(/\b(chocolat|cacao|chocolate|brownie|fondant|mousse au chocolat)\b/)
        ? "Un Banyuls ou un Maury, vins doux naturels aux notes de fruits noirs."
        : "Un Muscat doux ou un cidre doux, selon les fruits du dessert.",
      alcoholFree: "Un jus de fruits rouges légèrement pétillant ou une infusion glacée aux fruits."
    };
  }
  if (matches(/\b(creole|creoles|reunion|rougail|cari|carry|yassa|piment|piments|epice|epicee|epices|massale|curry|harissa|gingembre)\b/)) {
    return {
      wine: "Un Riesling demi-sec, frais et aromatique, qui adoucit joliment les épices.",
      alcoholFree: "Une eau pétillante au citron vert et à la mangue, bien fraîche."
    };
  }
  if (matches(/\b(boeuf|agneau|canard|magret|chevreuil|cerf|sanglier|steak|entrecote|cote de boeuf)\b/)) {
    return {
      wine: "Un rouge structuré, comme un Syrah ou un Cabernet-Sauvignon.",
      alcoholFree: "Un jus de raisin rouge allongé d’eau pétillante et d’un trait de citron."
    };
  }
  if (matches(/\b(poulet|volaille|dinde|pintade|chapon|poule)\b/)) {
    return {
      wine: "Un Pinot noir souple ou un Chardonnay peu boisé, selon la sauce.",
      alcoholFree: "Un jus de pomme trouble bien frais, avec une pointe de citron."
    };
  }
  if (matches(/\b(poisson|saumon|thon|cabillaud|morue|sole|truite|crevette|crevettes|moule|moules|huitre|huitres|homard|crabe|coquillage|fruits de mer)\b/)) {
    return {
      wine: "Un Sauvignon blanc vif ou un Picpoul de Pinet, parfait avec les notes iodées.",
      alcoholFree: "Une eau pétillante citronnée ou un thé vert glacé au citron."
    };
  }
  if (category === "entrees" || matches(/\b(salade|salades|entree|entrees|crudite|crudites|vinaigrette)\b/)) {
    return {
      wine: "Un Sauvignon blanc frais ou un rosé sec, selon la vinaigrette.",
      alcoholFree: "Une citronnade maison peu sucrée ou une eau pétillante au concombre."
    };
  }
  if (matches(/\b(fromage|chevre|comte|roquefort|brie|camembert|gorgonzola|parmesan)\b/)) {
    return {
      wine: matches(/\b(chevre|chevre frais)\b/)
        ? "Un Sauvignon blanc sec, particulièrement harmonieux avec le chèvre."
        : "Un blanc sec et vif, ou un rouge léger si le fromage est affiné.",
      alcoholFree: "Un jus de pomme artisanal peu sucré ou une eau pétillante aux herbes."
    };
  }
  if (category === "petit-dejeuner") {
    return {
      wine: "Un cidre brut léger pour accompagner les préparations du brunch.",
      alcoholFree: "Un jus de pomme pétillant ou un thé noir aux agrumes."
    };
  }
  if (category === "boissons") {
    return {
      wine: "Servez cette boisson telle quelle ; pour une version festive, un Crémant brut peut l’accompagner.",
      alcoholFree: "La boisson de la recette, servie fraîche avec des agrumes."
    };
  }
  return {
    wine: "Un rosé sec et fruité, polyvalent avec les plats aux saveurs équilibrées.",
    alcoholFree: "Une eau pétillante aux agrumes et au romarin."
  };
}

function renderWinePairing(recipe) {
  const suggestion = getAutomaticWinePairing(recipe);
  const winePairing = String(recipe.winePairing || "").trim();
  return `
    <section class="wine-pairing" aria-labelledby="wine-pairing-title">
      <div class="wine-pairing-heading"><span aria-hidden="true">🍷</span><div><h3 id="wine-pairing-title">Accord mets-vins</h3><p>Une idée pour accompagner cette recette</p></div></div>
      <p class="wine-pairing-option"><strong>Avec alcool</strong><span>${escapeHtml(winePairing || suggestion.wine)}</span></p>
      <p class="wine-pairing-option"><strong>Sans alcool</strong><span>${escapeHtml(suggestion.alcoholFree)}</span></p>
      <small class="wine-pairing-warning">L’abus d’alcool est dangereux pour la santé. À consommer avec modération.</small>
    </section>`;
}

function hasValidVideoUrl(data) {
  if (!data.videoUrl.trim()) return true;
  if (getVideoEmbed(data.videoUrl)) return true;
  showToast("Ajoutez un lien de vidéo YouTube ou TikTok pris en charge.");
  return false;
}

document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => goTo(button.dataset.view, button.dataset.navTarget)));
document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => goTo(button.dataset.go)));
document.querySelector('[data-action="export"]').addEventListener("click", exportNotebook);
document.getElementById("recipe-search").addEventListener("input", renderRecipes);
document.querySelectorAll('#recipe-form [name="title"], #import-form [name="title"]').forEach((input) => {
  input.addEventListener("input", () => updateRecipeCategory(input.form, input.value));
});
document.querySelectorAll(".filter-chip").forEach((button) => button.addEventListener("click", () => {
  selectedCategory = button.dataset.category;
  document.querySelectorAll(".filter-chip").forEach((chip) => chip.classList.toggle("selected", chip === button));
  renderRecipes();
}));
document.querySelectorAll(".meat-chip").forEach((button) => button.addEventListener("click", () => {
  selectedMeat = selectedMeat === button.dataset.meat ? "" : button.dataset.meat;
  document.querySelectorAll(".meat-chip").forEach((chip) => chip.classList.toggle("selected", chip.dataset.meat === selectedMeat));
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

document.getElementById("frigo-form").addEventListener("submit", (event) => {
  event.preventDefault();
  searchFridgeRecipes(document.getElementById("frigo-ingredients").value);
});

document.getElementById("recipe-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const restoreSubmitButton = beginFormSubmission(form);
  if (!restoreSubmitButton) return;
  try {
    const data = Object.fromEntries(new FormData(form).entries());
    if (!hasValidVideoUrl(data)) return;
    if (data.sourceUrl && !safeUrl(data.sourceUrl)) {
      showToast("Le lien doit commencer par http:// ou https://.");
      return;
    }
    const photoUrl = data.photoUrl.trim();
    const photo = photoUrl ? safeUrl(photoUrl) : selectedPhoto;
    if (photoUrl && !photo) {
      showToast("Collez une URL d’image valide en http ou https.");
      return;
    }
    const recipe = makeRecipe(data, { photo, sourceUrl: safeUrl(data.sourceUrl) });
    recipes.unshift(recipe);
    const { localCacheFailed, cloudSync } = persistNewRecipe(recipe);
    form.reset();
    selectedPhoto = "";
    resetPhotoPreview(document.getElementById("photo-preview"));
    document.getElementById("recipe-search").value = "";
    selectedCategory = "Toutes";
    document.querySelectorAll(".filter-chip").forEach((chip) => {
      chip.classList.toggle("selected", chip.dataset.category === selectedCategory);
    });
    goTo("recipes");
    requestAnimationFrame(() => {
      document.getElementById(`recipe-card-${recipe.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    if (localCacheFailed) {
      showToast("Recette ajoutée, mais impossible de la mettre en cache sur cet appareil.");
    } else {
      showSuccessToast("Recette enregistrée !");
    }
    const { cloudSyncFailed, cloudSyncError } = await cloudSync;
    if (cloudSyncFailed) {
      showToast(`Recette non partagée; la copie locale est conservée si possible. ${publicationErrorMessage(cloudSyncError)}`);
    } else if (localCacheFailed) {
      showToast("Recette enregistrée dans le carnet partagé, mais non mise en cache sur cet appareil.");
    }
  } finally {
    restoreSubmitButton();
  }
});

document.getElementById("import-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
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
  const { localCacheFailed, cloudSync } = persistNewRecipe(recipe);
  const { cloudSyncFailed, cloudSyncError } = await cloudSync;
  form.reset();
  selectedImportPhoto = "";
  resetPhotoPreview(document.getElementById("import-photo-preview"));
  goTo("recipes");
  showToast(cloudSyncFailed
    ? `Recette non partagée; la copie locale est conservée si possible. ${publicationErrorMessage(cloudSyncError)}`
    : localCacheFailed
    ? "Recette partagée, mais non mise en cache sur cet appareil."
    : "Recette importée dans le carnet partagé !");
});

document.getElementById("open-store-catalogues").addEventListener("click", () => {
  const catalogueUrl = STORE_CATALOG_URLS[currentStore.toLocaleLowerCase("fr")] || DEFAULT_CATALOG_URL;
  window.open(catalogueUrl, "_blank", "noopener,noreferrer");
});
document.getElementById("import-catalog-photos").addEventListener("click", () => {
  if (!isCatalogPhotoProcessing) {
    saveActiveView("shopping");
    document.getElementById("catalog-photos-input").click();
  }
});
document.getElementById("take-catalog-photo").addEventListener("click", () => {
  if (!isCatalogPhotoProcessing) {
    saveActiveView("shopping");
    document.getElementById("catalog-camera-input").click();
  }
});
["catalog-photos-input", "catalog-camera-input"].forEach((inputId) => {
  document.getElementById(inputId).addEventListener("change", (event) => {
    const input = event.currentTarget;
    const files = Array.from(input.files || []);
    input.value = "";
    if (files.length) processCatalogFiles(files);
  });
});
document.getElementById("catalog-image-zoom-out").addEventListener("click", () => {
  setCatalogZoom(catalogImageZoom - 0.25);
});
document.getElementById("catalog-image-zoom-in").addEventListener("click", () => {
  setCatalogZoom(catalogImageZoom + 0.25);
});
document.getElementById("catalog-image-zoom-reset").addEventListener("click", () => {
  setCatalogZoom(1);
});
document.getElementById("catalog-image-previous").addEventListener("click", () => {
  showCatalogImageAt(catalogImageIndex - 1);
});
document.getElementById("catalog-image-next").addEventListener("click", () => {
  showCatalogImageAt(catalogImageIndex + 1);
});
window.addEventListener("resize", () => {
  updateCatalogZoom();
});
document.getElementById("remove-catalog-photo").addEventListener("click", () => {
  clearCatalogPhotoSelection("Miniature retirée. Le nom et le prix saisis sont conservés.");
  catalogPhotoExcluded = true;
});

document.getElementById("catalog-promo-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isCatalogPhotoProcessing) {
    showToast("Attendez la fin de la compression de la miniature avant d’ajouter la promo.");
    return;
  }
  const form = event.currentTarget;
  const data = new FormData(form);
  const text = String(data.get("name") || "").trim();
  const rawPrice = String(data.get("price") || "").trim();
  const price = Number(rawPrice.replace(",", "."));
  if (!text || !rawPrice || !Number.isFinite(price) || price < 0) {
    showToast("Saisissez le nom du produit et un prix valide, égal ou supérieur à 0 €.");
    return;
  }
  let photo = "";
  try {
    photo = await prepareCatalogPhotoForPromo();
  } catch {
    return;
  }
  const packageInfo = parsePackageQuantity(text);
  const item = {
    id: crypto.randomUUID(),
    text,
    checked: false,
    price: "",
    barcode: "",
    packageQuantity: packageInfo ? packageInfo.packageQuantity : "",
    packageUnit: packageInfo ? packageInfo.packageUnit : "",
    packageSource: packageInfo ? "manual" : "",
    packaging: "",
    ...(photo ? { photo } : {})
  };
  const previousShoppingItems = shoppingItems;
  shoppingItems = [...shoppingItems, item];
  try {
    saveShopping();
  } catch (error) {
    shoppingItems = previousShoppingItems;
    return;
  }
  try {
    updateStorePrice(item, currentStore, price);
  } catch (error) {
    console.error("La promo a été ajoutée, mais son prix n’a pas pu être enregistré.", error);
    showToast("La promo est dans la liste, mais son prix n’a pas pu être enregistré.");
  }
  form.reset();
  setCatalogPhotoStatus(`Promo ajoutée chez ${currentStore}. Le catalogue reste ouvert pour ajouter d’autres articles.`);
  renderShopping();
  showToast(`Promo ajoutée chez ${currentStore}.`);
});

document.getElementById("scanned-product-price-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const name = String(data.get("name") || "").trim();
  const rawPrice = String(data.get("price") || "").trim();
  const price = Number(rawPrice.replace(",", "."));
  if (!name || !scannedPriceBarcode || !rawPrice || !Number.isFinite(price) || price < 0) {
    showToast("Saisissez le nom du produit et un prix valide, égal ou supérieur à 0 €.");
    return;
  }

  let item = shoppingItems.find((entry) => entry.id === scannedPriceItemId)
    || shoppingItems.find((entry) => entry.barcode === scannedPriceBarcode);
  if (!item) {
    const packageInfo = parsePackageQuantity(name);
    item = {
      id: crypto.randomUUID(),
      text: name,
      checked: false,
      price: "",
      barcode: scannedPriceBarcode,
      packageQuantity: packageInfo ? packageInfo.packageQuantity : "",
      packageUnit: packageInfo ? packageInfo.packageUnit : "",
      packageSource: packageInfo ? "manual" : "",
      packaging: "",
      ...(pendingCatalogPhoto ? { photo: pendingCatalogPhoto } : {})
    };
    const previousShoppingItems = shoppingItems;
    shoppingItems = [...shoppingItems, item];
    try {
      saveShopping();
    } catch (error) {
      shoppingItems = previousShoppingItems;
      return;
    }
    scannedPriceItemId = item.id;
  } else if (item.text !== name) {
    const previousName = item.text;
    item.text = name;
    try {
      saveShopping();
    } catch (error) {
      item.text = previousName;
      return;
    }
  }

  try {
    updateStorePrice(item, scannedPriceStore, price);
  } catch (error) {
    console.error("Impossible d’enregistrer le prix du produit scanné.", error);
    showToast("Le prix n’a pas pu être enregistré. Réessayez.");
    return;
  }
  renderShopping();
  document.getElementById("scanned-product-dialog").close();
  if (pendingCatalogPhoto && item.photo) clearCatalogPhotoSelection("Photo jointe à l’article.");
  showToast(`Prix enregistré chez ${scannedPriceStore}.`);
});
document.querySelector('#scanned-product-price-form [name="price"]').addEventListener("input", updateScannedPriceWarning);
document.getElementById("scanned-product-dialog-close").addEventListener("click", () => {
  document.getElementById("scanned-product-dialog").close();
});
document.getElementById("scanned-product-price-later").addEventListener("click", () => {
  document.getElementById("scanned-product-dialog").close();
});
document.getElementById("scanned-product-dialog").addEventListener("close", () => {
  if (openPricesRequestController) openPricesRequestController.abort();
  openPricesPrice = null;
});

document.getElementById("shopping-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isCatalogPhotoProcessing) {
    showToast("Attendez la fin de la compression de la miniature avant d’ajouter l’article.");
    return;
  }
  const form = event.currentTarget;
  const data = new FormData(form);
  const text = String(data.get("item")).trim();
  const barcode = String(data.get("barcode") || "").trim();
  const rawPrice = String(data.get("price") || "").trim();
  const price = rawPrice ? Number(rawPrice.replace(",", ".")) : "";
  if (rawPrice && (!Number.isFinite(price) || price < 0)) {
    showToast("Indiquez un prix valide, égal ou supérieur à 0 €.");
    return;
  }
  if (barcode && !/^\d{8,14}$/.test(barcode)) {
    showToast("Saisissez un code-barres EAN/UPC de 8 à 14 chiffres.");
    return;
  }
  if (!text && !barcode) {
    showToast("Saisissez un article ou son code-barres.");
    return;
  }
  if (!text && barcode) {
    try {
      const photo = pendingCatalogPhoto;
      const added = await lookupScannedProduct(barcode, price === "" ? null : price, photo);
      if (added) {
        form.reset();
        if (photo) clearCatalogPhotoSelection("Photo jointe à l’article.");
      }
    } catch (error) {
      console.error("La recherche du code-barres a échoué.", error);
      showToast("Open Food Facts est indisponible. Saisissez le nom de l’article manuellement.");
    }
    return;
  }

  const previousShoppingItems = shoppingItems;
  const photo = pendingCatalogPhoto;
  const packageInfo = parsePackageQuantity(text);
  const item = {
    id: crypto.randomUUID(),
    text,
    checked: false,
    price: "",
    barcode,
    packageQuantity: packageInfo ? packageInfo.packageQuantity : "",
    packageUnit: packageInfo ? packageInfo.packageUnit : "",
    packageSource: packageInfo ? "manual" : "",
    packaging: "",
    ...(photo ? { photo } : {})
  };
  shoppingItems = [...shoppingItems, item];
  try {
    saveShopping();
  } catch (error) {
    shoppingItems = previousShoppingItems;
    return;
  }
  if (price !== "") {
    try {
      updateStorePrice(item, currentStore, price);
    } catch (error) {
      console.error("Impossible d’enregistrer le prix de l’article.", error);
    }
  }
  form.reset();
  if (photo) clearCatalogPhotoSelection("Photo jointe à l’article.");
  renderShopping();
});

document.getElementById("shopping-store").addEventListener("change", () => {
  const previousStore = currentStore;
  currentStore = document.getElementById("shopping-store").value;
  try {
    saveShoppingSettingsLocal();
  } catch (error) {
    currentStore = previousStore;
    renderStoreControls();
  }
  renderShopping();
  if (document.getElementById("loyalty-cards-dialog").open) {
    renderLoyaltyCardsAndLoadBarcode();
  }
  schedulePrivateShoppingSync();
});

document.getElementById("shopping-budget-amount").addEventListener("change", (event) => {
  const input = event.currentTarget;
  const previousBudget = shoppingBudget;
  const previousBudgetUpdatedAt = shoppingBudgetUpdatedAt;
  const rawBudget = input.value.trim();
  const nextBudget = rawBudget ? Number(rawBudget.replace(",", ".")) : null;
  if (nextBudget !== null && (!Number.isFinite(nextBudget) || nextBudget <= 0)) {
    showToast("Indiquez un budget supérieur à 0 €.");
    input.value = previousBudget === null ? "" : String(previousBudget);
    return;
  }
  shoppingBudget = nextBudget;
  shoppingBudgetUpdatedAt = new Date().toISOString();
  try {
    saveBudgetAndExpensesLocal();
  } catch (error) {
    shoppingBudget = previousBudget;
    shoppingBudgetUpdatedAt = previousBudgetUpdatedAt;
    input.value = previousBudget === null ? "" : String(previousBudget);
    return;
  }
  updateShoppingBudgetView();
  schedulePrivateShoppingSync();
});

document.getElementById("checkout-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const amount = Number(new FormData(form).get("total"));
  if (!Number.isFinite(amount) || amount <= 0) {
    showToast("Indiquez un montant de ticket supérieur à 0 €.");
    return;
  }
  const previousExpenses = shoppingExpenses;
  shoppingExpenses = mergeShoppingExpenses([], [
    ...shoppingExpenses.filter(isCurrentMonthExpense),
    {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      store: currentStore,
      total: Math.round(amount * 100) / 100
    }
  ]);
  try {
    saveBudgetAndExpensesLocal();
  } catch (error) {
    shoppingExpenses = previousExpenses;
    return;
  }
  form.reset();
  updateShoppingBudgetView();
  schedulePrivateShoppingSync();
  await syncPrivateShoppingNow();
  showToast(`Ticket de ${new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(amount)} enregistré.`);
  if (shoppingItems.length && window.confirm("Ticket enregistré. Voulez-vous maintenant vider le panier de courses ?")) {
    await clearShoppingList();
  }
});

document.getElementById("add-store-toggle").addEventListener("click", () => {
  const form = document.getElementById("custom-store-form");
  form.classList.toggle("hidden");
  if (!form.classList.contains("hidden")) form.elements.namedItem("storeName").focus();
});
document.getElementById("cancel-add-store").addEventListener("click", () => {
  document.getElementById("custom-store-form").classList.add("hidden");
});
document.getElementById("custom-store-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = String(new FormData(event.currentTarget).get("storeName") || "").trim();
  if (!name) return;
  const duplicate = getStoreNames().some((store) => store.toLocaleLowerCase("fr") === name.toLocaleLowerCase("fr"));
  if (duplicate) {
    showToast("Ce magasin existe déjà dans la liste.");
    return;
  }
  const previousStores = customStores;
  const previousStore = currentStore;
  customStores = [...customStores, name];
  currentStore = name;
  try {
    saveShoppingSettingsLocal();
  } catch (error) {
    customStores = previousStores;
    currentStore = previousStore;
    return;
  }
  event.currentTarget.reset();
  event.currentTarget.classList.add("hidden");
  renderStoreControls();
  renderShopping();
  if (document.getElementById("loyalty-cards-dialog").open) {
    renderLoyaltyCardsAndLoadBarcode();
  }
  schedulePrivateShoppingSync();
});

document.getElementById("open-loyalty-cards").addEventListener("click", openLoyaltyCards);
document.getElementById("toggle-loyalty-cards-view").addEventListener("click", () => {
  loyaltyCardsShowAll = !loyaltyCardsShowAll;
  renderLoyaltyCardsAndLoadBarcode();
});
document.getElementById("add-loyalty-card").addEventListener("click", () => {
  setLoyaltyFormVisible(true);
  document.getElementById("loyalty-store").focus();
});
document.getElementById("loyalty-dialog-close").addEventListener("click", () => {
  document.getElementById("loyalty-cards-dialog").close();
});
document.getElementById("loyalty-cards-dialog").addEventListener("close", async () => {
  await stopLoyaltyScanner();
  document.getElementById("loyalty-scanner-panel").classList.add("hidden");
});
document.getElementById("scan-loyalty-card").addEventListener("click", startLoyaltyScanner);
document.getElementById("stop-loyalty-scan").addEventListener("click", async () => {
  const stopped = await stopLoyaltyScanner();
  if (stopped) document.getElementById("loyalty-scanner-panel").classList.add("hidden");
});
document.getElementById("loyalty-card-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const store = String(data.get("store") || "").trim();
  const number = String(data.get("number") || "").replace(/\s/g, "").trim();
  if (!store || !number || number.length > 80 || /[^\x20-\x7E]/.test(number)) {
    showToast("Saisissez une enseigne et un numéro de carte valide.");
    return;
  }
  if (loyaltyCards.some((card) => card.store === store && card.number === number)) {
    showToast("Cette carte est déjà enregistrée.");
    return;
  }
  if (loyaltyCards.length >= 500) {
    showToast("Le porte-cartes ne peut pas contenir plus de 500 cartes.");
    return;
  }
  const previousCards = loyaltyCards;
  loyaltyCards = [...loyaltyCards, { id: crypto.randomUUID(), store, number }];
  try {
    saveLoyaltyCardsLocal();
  } catch (error) {
    loyaltyCards = previousCards;
    return;
  }
  document.getElementById("loyalty-card-number").value = "";
  document.getElementById("loyalty-scanner-panel").classList.add("hidden");
  if (isLoyaltyScannerRunning) void stopLoyaltyScanner();
  setLoyaltyFormVisible(false);
  renderLoyaltyCardsAndLoadBarcode();
  syncPrivateShoppingNow();
  showToast("Carte de fidélité enregistrée sur cet appareil.");
});
document.getElementById("start-product-scan").addEventListener("click", startProductScanner);
document.getElementById("stop-product-scan").addEventListener("click", async () => {
  const stopped = await stopProductScanner();
  if (stopped) document.getElementById("product-scanner-panel").classList.add("hidden"); document.getElementById("product-scanner-panel").classList.remove("scanner-fullscreen");
});

document.getElementById("planning-day-tabs").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-planning-day]");
  if (!button || !WEEK_DAYS.includes(button.dataset.planningDay)) return;
  selectedPlanningDay = button.dataset.planningDay;
  updatePlanningDaySelection();
});

document.getElementById("generate-planning-shopping").addEventListener("click", () => {
  try {
    rebuildPlanningShopping();
    showToast("Liste de courses générée à partir du planning.");
  } catch (error) {
    console.error("Impossible de générer la liste de courses depuis le planning.", error);
    showToast("La liste n’a pas pu être générée. Vérifiez l’espace de stockage.");
  }
});

document.getElementById("weekly-plan").addEventListener("change", (event) => {
  const target = event.target;
  if (target.matches("[data-plan-recipe]")) {
    const slotId = target.dataset.planRecipe;
    const previousSlot = weeklyPlan[slotId];
    if (!target.value) {
      updatePlanningSlot(slotId, null);
      return;
    }
    const recipe = recipes.find((item) => item.id === target.value);
    if (!recipe) return;
    const servings = previousSlot?.recipeId === recipe.id
      ? Number(previousSlot.servings) || getBaseServings(recipe)
      : getBaseServings(recipe);
    updatePlanningSlot(slotId, { recipeId: recipe.id, servings });
    return;
  }
  if (target.matches("[data-plan-servings]")) {
    const slotId = target.dataset.planServings;
    const currentSlot = weeklyPlan[slotId];
    const servings = Number(target.value);
    if (!currentSlot || !Number.isInteger(servings) || servings < 1 || servings > 100) {
      showToast("Indiquez un nombre de personnes compris entre 1 et 100.");
      renderPlanning();
      return;
    }
    updatePlanningSlot(slotId, { ...currentSlot, servings });
  }
});

document.getElementById("random-planning").addEventListener("click", () => {
  const pool = recipes.filter((recipe) => recipe.category === "Plats");
  const source = pool.length ? pool : recipes;
  if (!source.length) { showToast("Ajoutez d’abord des recettes à votre carnet."); return; }
  const shuffled = [...source].sort(() => Math.random() - 0.5);
  let index = 0; let previousMeat = "";
  const nextPlan = {};
  WEEK_DAYS.forEach((day) => {
    MEALS.forEach((meal) => {
      let recipe = shuffled[index % shuffled.length];
      let tries = 0;
      while (recipeMeat(recipe) && recipeMeat(recipe) === previousMeat && tries < shuffled.length) {
        index += 1; tries += 1;
        recipe = shuffled[index % shuffled.length];
      }
      previousMeat = recipeMeat(recipe);
      index += 1;
      nextPlan[`${day}-${meal.id}`] = { recipeId: recipe.id, servings: getBaseServings(recipe) };
    });
  });
  weeklyPlan = nextPlan;
  try {
    saveWeeklyPlan();
    renderPlanning();
    showToast("Semaine remplie au hasard : changez ce qui ne vous plaît pas, puis générez la liste de courses.");
  } catch (error) {
    console.error("Impossible d’enregistrer le planning au hasard.", error);
  }
});
document.getElementById("clear-checked-shopping").addEventListener("click", () => {
  const checked = shoppingItems.filter((item) => item.checked).length;
  if (!checked) { showToast("Aucun article coché à retirer."); return; }
  shoppingItems = shoppingItems.filter((item) => !item.checked);
  saveShopping();
  renderShopping();
  showToast(`${checked} article${checked > 1 ? "s" : ""} coché${checked > 1 ? "s" : ""} retiré${checked > 1 ? "s" : ""} de la liste.`);
});
document.getElementById("copy-shopping-list").addEventListener("click", copyShoppingList);
document.getElementById("share-shopping-whatsapp").addEventListener("click", shareShoppingListToWhatsApp);
document.getElementById("share-shopping-messenger").addEventListener("click", shareShoppingListToMessenger);
document.getElementById("clear-shopping-list").addEventListener("click", async () => {
  await clearShoppingList();
});
document.getElementById("dialog-close").addEventListener("click", () => document.getElementById("recipe-dialog").close());
document.getElementById("recipe-dialog").addEventListener("click", (event) => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});
document.getElementById("step-mode").addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    event.currentTarget.close();
    return;
  }
  if (event.key === "ArrowLeft") document.getElementById("previous-recipe-step").click();
  if (event.key === "ArrowRight") document.getElementById("next-recipe-step").click();
});
document.getElementById("step-mode").addEventListener("close", () => {
  if (document.getElementById("recipe-dialog").open) document.getElementById("recipe-detail").querySelector("#open-step-mode")?.focus();
});
document.getElementById("cancel-recipe-edit").addEventListener("click", () => {
  editingRecipeId = null;
  document.getElementById("recipe-edit-panel").classList.add("hidden");
  document.getElementById("recipe-detail").classList.remove("hidden");
  document.getElementById("recipe-dialog").setAttribute("aria-labelledby", "dialog-title");
});
document.getElementById("edit-recipe-form").addEventListener("submit", (event) => {
  const restoreSubmitButton = beginFormSubmission(event.currentTarget);
  if (!restoreSubmitButton) {
    event.preventDefault();
    return;
  }
  saveEditedRecipe(event).finally(restoreSubmitButton);
});
document.getElementById("admin-toggle").addEventListener("click", () => {
  const isOpen = document.getElementById("admin-toggle").getAttribute("aria-expanded") === "true";
  setAdminPanelOpen(!isOpen);
});
document.getElementById("owner-login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  if (!isOwnerEmail(email)) {
    showToast("Cette adresse ne correspond pas au compte propriétaire configuré.");
    return;
  }
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    isOwner = isOwnerEmail(credential.user.email);
    updateOwnerControls();
    event.currentTarget.reset();
  } catch (error) {
    console.error("La connexion propriétaire a échoué.", error);
    showToast("Connexion impossible. Vérifiez le compte Firebase et son mot de passe.");
  }
});
document.getElementById("owner-logout-button").addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("La déconnexion Firebase a échoué.", error);
    showToast("La déconnexion n’a pas abouti.");
  }
});
document.getElementById("sync-local-button").addEventListener("click", publishLocalRecipes);
document.getElementById("recipe-dialog").addEventListener("close", () => {
  releaseScreenWakeLock();
  if (document.getElementById("step-mode").open) document.getElementById("step-mode").close();
  if (stopReviewsListener) stopReviewsListener();
  stopReviewsListener = null;
  activeRecipeId = null;
});

onAuthStateChanged(auth, (user) => {
  const wasOwner = isOwner;
  isOwner = isOwnerEmail(user?.email);
  updateOwnerControls();
  publishPendingRecipeImport();
  if (isOwner && sharedRecipeTargetPending) {
    sharedRecipeTargetPending = false;
    goTo("add");
  }
  clearTimeout(privateShoppingSyncTimer);
  privateShoppingSyncReadyUid = "";
  if (user) {
    loadPrivateShoppingData(user);
  } else {
    privateShoppingLoadGeneration += 1;
    setStoreSyncStatus("Liste, budget, dépenses, prix, magasins et cartes enregistrés sur cet appareil.");
  }
  if (wasOwner !== isOwner && activeRecipeId) {
    const activeRecipe = recipes.find((item) => item.id === activeRecipeId);
    if (activeRecipe) refreshActiveRecipe(activeRecipe);
  }
});
startRecipeSync();

renderStoreControls();
initializeLegacyPrices();
initializeShoppingPackageDetails();
renderRecipes();
renderPlanning();
renderShopping();
goTo(getSavedActiveView());
initializeShareTarget();
