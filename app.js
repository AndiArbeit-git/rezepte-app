// Wir laden Firebase direkt über das offizielle Google CDN statt aus node_modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
// getAuth, signInAnonymously und onAuthStateChanged importieren
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-functions.js";

// Der Rest deines Codes bleibt absolut identisch!
const firebaseConfig = {
  apiKey: "AIzaSyAfth_YFYkL8O7iyOPsv6htTNzK7zr5dw8",
  authDomain: "rezepte-app-62b99.firebaseapp.com",
  projectId: "rezepte-app-62b99",
  storageBucket: "rezepte-app-62b99.firebasestorage.app",
  messagingSenderId: "373477495412",
  appId: "1:373477495412:web:e1f985c1d1c9e4a46fb721",
  measurementId: "G-5QFDQ0CMXJ"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const functions = getFunctions(app); // <-- DIESE ZEILE MUSS HIER STEHEN!

// Globale Zustände
let ingredients = [];
let importedRecipe = null; // Quelle und Portionen eines per Link importierten Rezepts
let allRecipes = [];
let currentPlan = {};
let searchQuery = "";
let currentShoppingList = [];

const days = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];

// Automatisch anonym anmelden beim Laden der App
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    try {
      await signInAnonymously(auth);
    } catch (e) { console.error("Fehler bei Auto-Anmeldung:", e); }
  } else {
    loadSettings(); // Einstellungen laden, sobald eingeloggt
  }
});

// Multi-Screen Navigation
const dropdownMenu = document.getElementById("dropdown-menu");
const views = {
  create: document.getElementById("view-create"),
  recipes: document.getElementById("view-recipes"),
  plan: document.getElementById("view-weekly-plan"),
  shopping: document.getElementById("view-shopping-list"),
  settings: document.getElementById("view-settings")
};

document.getElementById("menu-btn").onclick = () => dropdownMenu.classList.toggle("hidden");

function switchView(activeKey) {
  Object.keys(views).forEach(key => {
    if (key === activeKey) views[key].classList.remove("hidden");
    else views[key].classList.add("hidden");
  });
  dropdownMenu.classList.add("hidden");
  if (activeKey === "shopping") generateShoppingList();
}

document.getElementById("nav-create").onclick = () => switchView("create");
document.getElementById("nav-recipes").onclick = () => switchView("recipes");
document.getElementById("nav-plan").onclick = () => switchView("plan");
document.getElementById("nav-shopping").onclick = () => switchView("shopping");
document.getElementById("nav-settings").onclick = () => switchView("settings");

function showToast(message) {
  const toast = document.getElementById("toast");
  document.getElementById("toast-text").textContent = message;
  toast.classList.remove("translate-y-20", "opacity-0");
  toast.classList.add("translate-y-0", "opacity-100");
  setTimeout(() => {
    toast.classList.remove("translate-y-0", "opacity-100");
    toast.classList.add("translate-y-20", "opacity-0");
  }, 3000);
}

document.getElementById("search").addEventListener("input", (e) => {
  searchQuery = e.target.value.toLowerCase().trim();
  renderRecipesList();
});

const roundAmount = (amount) => Math.round(amount * 100) / 100;

function renderIngredients() {
  const listUI = document.getElementById("list");
  listUI.innerHTML = "";
  ingredients.forEach((ing, index) => {
    const li = document.createElement("li");
    li.className = "flex justify-between items-center bg-white border border-emerald-100 p-2 rounded-lg text-xs text-gray-700 shadow-sm";
    const text = document.createElement("span");
    text.textContent = `${ing.amount > 0 ? roundAmount(ing.amount) : ""} ${ing.unit} ${ing.name}`;
    li.appendChild(text);
    const btn = document.createElement("button");
    btn.textContent = "−"; btn.className = "text-red-500 font-bold px-1";
    btn.onclick = () => { ingredients.splice(index, 1); renderIngredients(); };
    li.appendChild(btn);
    listUI.appendChild(li);
  });
}

function renderRecipesList() {
  const displayDiv = document.getElementById("recipes-display");
  displayDiv.innerHTML = "";
  const filtered = allRecipes.filter(r => (r.name || r.title || "Unbenanntes Rezept").toLowerCase().includes(searchQuery));
  if (filtered.length === 0) {
    displayDiv.innerHTML = `<p class="text-gray-400 text-sm italic">Keine Rezepte gefunden.</p>`;
    return;
  }
  filtered.forEach((recipe) => {
    const card = document.createElement("div");
    card.className = "bg-gray-50 p-4 rounded-xl border border-gray-100 shadow-sm";
    const title = document.createElement("h4");
    title.className = "font-bold text-gray-800 text-sm";
    title.textContent = recipe.name || recipe.title || "Unbenanntes Rezept";
    card.appendChild(title);
    if (recipe.servings) {
      const servings = document.createElement("p");
      servings.className = "text-[11px] text-gray-500";
      servings.textContent = `für ${recipe.servings} ${recipe.servings === 1 ? "Portion" : "Portionen"}`;
      card.appendChild(servings);
    }
    const ingList = document.createElement("ul");
    ingList.className = "text-[11px] text-gray-600 list-disc list-inside mt-1.5 space-y-0.5";
    recipe.ingredients?.forEach(ing => {
      const li = document.createElement("li");
      li.textContent = `${ing.amount > 0 ? ing.amount : ""} ${ing.unit} ${ing.name}`;
      ingList.appendChild(li);
    });
    card.appendChild(ingList);
    if (recipe.sourceUrl?.startsWith("https://")) {
      const link = document.createElement("a");
      link.href = recipe.sourceUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "inline-block mt-2 text-[11px] text-indigo-600 underline";
      link.textContent = "Zum Originalrezept";
      card.appendChild(link);
    }
    displayDiv.appendChild(card);
  });
}

// WOCHENPLAN GENERIEREN (Mit sauber gestapeltem Layout)
const grid = document.getElementById("weeks-grid");

days.forEach(day => {
  const dayId = day.toLowerCase();
  const div = document.createElement("div");
  div.className = "bg-gray-50 p-3 rounded-xl border border-gray-100 flex flex-col justify-between";
  div.innerHTML = `
    <span class="font-bold text-gray-700 text-xs mb-1 block">${day}</span>
    <div id="plan-list-${dayId}" class="space-y-1.5 mb-2"></div>
    <div id="daily-nut-${dayId}" class="text-[9px] text-gray-500 border-t pt-1 mb-2"></div>
    <div class="space-y-1">
      <select id="select-${dayId}" class="w-full p-1 border rounded text-[10px] bg-white focus:outline-none"></select>
      <div class="flex gap-1">
        <input type="number" id="mult-${dayId}" value="1" min="1" class="flex-1 p-1 border rounded text-[10px] text-center">
        <button id="add-to-${dayId}" class="bg-indigo-600 text-white px-2.5 py-1 rounded text-xs font-bold">+</button>
      </div>
    </div>
  `;
  grid.appendChild(div);

  document.getElementById(`add-to-${dayId}`).onclick = async () => {
    const s = document.getElementById(`select-${dayId}`);
    const m = document.getElementById(`mult-${dayId}`);
    if (!s.value) return;
    if (!Array.isArray(currentPlan[dayId])) currentPlan[dayId] = [];
    currentPlan[dayId].push({ rId: s.value, mult: parseInt(m.value) || 1 });
    await savePlan();
  };
});

async function savePlan() {
  try {
    await setDoc(doc(db, "weeklyPlan", "current"), currentPlan);
    showToast(`Wochenplan aktualisiert!`);
  } catch (err) { console.error(err); }
}

function renderWeeklyPlanUI() {
  let weeklyNut = { calories: 0, protein: 0, carbs: 0, fat: 0 };

  days.forEach(day => {
    const dayId = day.toLowerCase();
    const listUI = document.getElementById(`plan-list-${dayId}`);
    const nutUI = document.getElementById(`daily-nut-${dayId}`);
    if (!listUI || !nutUI) return;
    listUI.innerHTML = "";
    
    let dailyNut = { calories: 0, protein: 0, carbs: 0, fat: 0 };
    const planItems = Array.isArray(currentPlan[dayId]) ? currentPlan[dayId] : [];

    planItems.forEach((item, idx) => {
      const recipe = allRecipes.find(r => r.id === item.rId);
      if (!recipe) return;
      
      const rName = recipe.name || recipe.title || "Rezept";
      const li = document.createElement("div");
      li.className = "flex justify-between items-center text-[10px] bg-white border p-1 rounded shadow-sm gap-1";
      
      const n = recipe.nutrition || {};
      const cal = n.calories ? Math.round(n.calories * item.mult) : 0;
      const pro = n.protein ? (n.protein * item.mult).toFixed(1) : 0;
      const cb = n.carbs ? (n.carbs * item.mult).toFixed(1) : 0;
      const ft = n.fat ? (n.fat * item.mult).toFixed(1) : 0;

      dailyNut.calories += cal;
      dailyNut.protein += parseFloat(pro);
      dailyNut.carbs += parseFloat(cb);
      dailyNut.fat += parseFloat(ft);

      li.innerHTML = `
        <div class="flex-1">
          <div class="font-semibold text-gray-700"></div>
          <div class="text-[8px] text-gray-400">${cal} kcal | ${pro}g Ew</div>
        </div>`;
      li.querySelector(".font-semibold").textContent = `${item.mult}x ${rName}`;
      const btn = document.createElement("button");
      btn.textContent = "−"; btn.className = "text-red-500 font-bold px-1";
      btn.onclick = async () => {
        currentPlan[dayId].splice(idx, 1);
        await savePlan();
      };
      li.appendChild(btn);
      listUI.appendChild(li);
    });

    nutUI.innerHTML = `
      <b>Tag:</b> ${dailyNut.calories} kcal<br>
      ${dailyNut.protein.toFixed(1)}g Ew | ${dailyNut.carbs.toFixed(1)}g Kh | ${dailyNut.fat.toFixed(1)}g F`;

    weeklyNut.calories += dailyNut.calories;
    weeklyNut.protein += dailyNut.protein;
    weeklyNut.carbs += dailyNut.carbs;
    weeklyNut.fat += dailyNut.fat;
  });

  const totalUI = document.getElementById("weekly-nut-total");
  if (totalUI) {
    totalUI.innerHTML = `
      <div>🔥 ${weeklyNut.calories} kcal</div>
      <div>🥚 ${weeklyNut.protein.toFixed(1)}g Eiweiß</div>
      <div>🍞 ${weeklyNut.carbs.toFixed(1)}g KH</div>
      <div>🥑 ${weeklyNut.fat.toFixed(1)}g Fett</div>
    `;
  }
}

const q = query(collection(db, "recipes"), orderBy("createdAt", "desc"));
onSnapshot(q, (snapshot) => {
  allRecipes = [];
  snapshot.forEach(doc => allRecipes.push({ id: doc.id, ...doc.data() }));
  renderRecipesList();
  
  days.forEach(day => {
    const select = document.getElementById(`select-${day.toLowerCase()}`);
    if (!select) return;
    const currentVal = select.value;
    select.innerHTML = '<option value="">+ Rezept</option>';
    allRecipes.forEach(r => select.add(new Option(r.name || r.title, r.id)));
    select.value = currentVal;
  });
  renderWeeklyPlanUI();
});

onSnapshot(doc(db, "weeklyPlan", "current"), (docSnap) => {
  currentPlan = docSnap.exists() ? docSnap.data() : {};
  renderWeeklyPlanUI();
});

// EINKAUFSLISTE GENERIEREN
async function generateShoppingList() {
  const display = document.getElementById("shopping-display");
  if (!display) return;
  display.innerHTML = "<p class='text-gray-400 text-sm italic'>Lade...</p>";
  try {
    const docSnap = await getDoc(doc(db, "weeklyPlan", "current"));
    if (!docSnap.exists()) {
      display.innerHTML = "<p class='text-gray-400 text-sm italic'>Wochenplan leer.</p>";
      return;
    }
    const plan = docSnap.data();
    const accumulated = {};
    days.forEach(day => {
      const dayId = day.toLowerCase();
      const items = Array.isArray(plan[dayId]) ? plan[dayId] : [];
      items.forEach(item => {
        const recipe = allRecipes.find(r => r.id === item.rId);
        recipe?.ingredients?.forEach(ing => {
          const key = `${ing.name.toLowerCase().trim()}_${ing.unit.toLowerCase().trim()}`;
          const amount = (parseFloat(ing.amount) || 0) * item.mult;
          if (accumulated[key]) {
            accumulated[key].amount += amount;
          } else {
            accumulated[key] = { name: ing.name, amount, unit: ing.unit };
          }
        });
      });
    });
    currentShoppingList = Object.values(accumulated);
    if (currentShoppingList.length === 0) {
      display.innerHTML = "<p class='text-gray-400 text-sm italic'>Keine Zutaten im Wochenplan.</p>";
      document.getElementById("btn-bring").classList.add("hidden");
      return;
    }
    display.innerHTML = "";
    currentShoppingList.forEach(item => {
      display.innerHTML += `
        <div class="flex items-center gap-2 p-2 hover:bg-gray-50 rounded-lg text-sm text-gray-700 border-b">
          <input type="checkbox" class="w-4 h-4 text-emerald-600 border-gray-300 rounded">
          <span><b>${item.amount > 0 ? Number(item.amount.toFixed(1)) : ""} ${item.unit}</b> ${item.name}</span>
        </div>`;
    });
    document.getElementById("btn-bring").classList.remove("hidden");
  } catch (err) { console.error(err); }
}

document.getElementById("btn-generate").onclick = generateShoppingList;

// BRING! INTEGRATION
document.getElementById("btn-bring").onclick = async () => {
  const btn = document.getElementById("btn-bring");
  try {
    if (currentShoppingList.length === 0) return alert("Einkaufsliste ist leer!");
    btn.disabled = true;
    btn.textContent = "Übertrage...";
    const sendToBringFn = httpsCallable(functions, "sendToBring");
    const result = await sendToBringFn({ ingredients: currentShoppingList });
    showToast(result.data.message || "Erfolgreich übertragen!");
  } catch (err) {
    console.error(err);
    alert(`Fehler beim Senden: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = "🔴 An Bring! senden";
  }
};

// EINSTELLUNGEN
document.getElementById("btn-save-settings").onclick = async () => {
  const btn = document.getElementById("btn-save-settings");
  try {
    btn.disabled = true;
    await setDoc(doc(db, "users", auth.currentUser.uid), {
      bringEmail: document.getElementById("settings-email").value.trim(),
      bringPassword: document.getElementById("settings-password").value,
      bringListId: document.getElementById("settings-listid").value.trim()
    }, { merge: true });
    showToast("Einstellungen gespeichert!");
  } catch (err) { console.error(err); alert("Fehler beim Speichern!"); } finally { btn.disabled = false; }
};

async function loadSettings() {
  try {
    const docSnap = await getDoc(doc(db, "users", auth.currentUser.uid));
    if (docSnap.exists()) {
      const data = docSnap.data();
      document.getElementById("settings-email").value = data.bringEmail || "";
      document.getElementById("settings-password").value = data.bringPassword || "";
      document.getElementById("settings-listid").value = data.bringListId || "";
    }
  } catch (err) { console.error(err); }
}

// REZEPT PER LINK IMPORTIEREN
const nutritionFields = ["calories", "protein", "carbs", "fat"];

function setImportedRecipe(recipe) {
  importedRecipe = recipe;
  const servings = recipe?.servings;
  document.getElementById("import-servings").value = servings || "";
  document.getElementById("import-servings-row").classList.toggle("hidden", !servings);
}

document.getElementById("import-form").onsubmit = async (e) => {
  e.preventDefault();
  const input = document.getElementById("import-url");
  const btn = document.getElementById("btn-import");
  // Beim Teilen am Handy steht oft noch Text vor dem Link
  const text = input.value.trim();
  const url = text.match(/https?:\/\/\S+/i)?.[0] || (/^[^\s/]+\.[^\s]+$/.test(text) ? `https://${text}` : "");
  if (!url) return alert("Bitte füge einen Link zu einem Rezept ein!");
  const title = document.getElementById("title");
  if ((title.value || ingredients.length > 0) && !confirm("Der Import ersetzt deine bisherigen Eingaben. Fortfahren?")) return;
  try {
    btn.disabled = true;
    btn.textContent = "Lade...";
    const { data } = await httpsCallable(functions, "importRecipe")({ url });
    title.value = data.name;
    ingredients = data.ingredients;
    // Die Seiten nennen Nährwerte pro Portion, die Zutaten gelten für alle Portionen
    nutritionFields.forEach(field => {
      const value = data.nutrition[field];
      document.getElementById(field).value = value ? roundAmount(value * (data.servings || 1)) : "";
    });
    setImportedRecipe({ sourceUrl: data.sourceUrl, servings: data.servings });
    renderIngredients();
    input.value = "";
    showToast("Rezept geladen. Bitte prüfen und speichern!");
  } catch (err) {
    console.error(err);
    alert(`Import nicht möglich: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = "Laden";
  }
};

document.getElementById("import-servings").onchange = (e) => {
  const servings = parseFloat(e.target.value);
  if (!(servings > 0)) {
    e.target.value = importedRecipe.servings;
    return;
  }
  const factor = servings / importedRecipe.servings;
  ingredients.forEach(ing => { ing.amount *= factor; });
  nutritionFields.forEach(field => {
    const input = document.getElementById(field);
    if (input.value) input.value = roundAmount(parseFloat(input.value) * factor);
  });
  importedRecipe.servings = servings;
  renderIngredients();
};

document.getElementById("add-ing").addEventListener("click", () => {
  const name = document.getElementById("ing-name").value;
  const amount = parseFloat(document.getElementById("amount").value) || 0;
  const unit = document.getElementById("unit").value;
  if (name) {
    ingredients.push({ name, amount, unit });
    renderIngredients();
    document.getElementById("ing-name").value = "";
    document.getElementById("amount").value = "";
  }
});

document.getElementById("save").addEventListener("click", async () => {
  const title = document.getElementById("title").value;
  if (!title || ingredients.length === 0) return alert("Bitte gib einen Titel und mindestens eine Zutat an!");
  const calories = parseFloat(document.getElementById("calories").value) || null;
  const protein = parseFloat(document.getElementById("protein").value) || null;
  const carbs = parseFloat(document.getElementById("carbs").value) || null;
  const fat = parseFloat(document.getElementById("fat").value) || null;

  try {
    await addDoc(collection(db, "recipes"), {
      name: title,
      authorId: auth.currentUser.uid,
      ingredients: ingredients.map(ing => ({ ...ing, amount: roundAmount(ing.amount) })),
      nutrition: { calories, protein, carbs, fat },
      ...(importedRecipe && { sourceUrl: importedRecipe.sourceUrl, servings: importedRecipe.servings }),
      createdAt: new Date()
    });
    showToast(`Rezept "${title}" erfolgreich gespeichert!`);
    document.getElementById("title").value = "";
    document.getElementById("calories").value = "";
    document.getElementById("protein").value = "";
    document.getElementById("carbs").value = "";
    document.getElementById("fat").value = "";
    ingredients = [];
    setImportedRecipe(null);
    renderIngredients();
  } catch (error) { console.error(error); }
});