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
let allRecipes = [];
let currentPlan = {};
let searchQuery = "";
let currentShoppingList = [];
const checkedItems = new Set(); // Abgehakte Zutaten werden nicht an Bring! gesendet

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

function renderIngredients() {
  const listUI = document.getElementById("list");
  listUI.innerHTML = "";
  ingredients.forEach((ing, index) => {
    const li = document.createElement("li");
    li.className = "flex justify-between items-center bg-white border border-emerald-100 p-2 rounded-lg text-xs text-gray-700 shadow-sm";
    li.innerHTML = `<span>${ing.amount > 0 ? ing.amount : ""} ${ing.unit} ${ing.name}</span>`;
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
    card.innerHTML = `<h4 class="font-bold text-gray-800 text-sm">${recipe.name || recipe.title || "Unbenanntes Rezept"}</h4>`;
    const ingList = document.createElement("ul");
    ingList.className = "text-[11px] text-gray-600 list-disc list-inside mt-1.5 space-y-0.5";
    recipe.ingredients?.forEach(ing => {
      const li = document.createElement("li");
      li.textContent = `${ing.amount > 0 ? ing.amount : ""} ${ing.unit} ${ing.name}`;
      ingList.appendChild(li);
    });
    card.appendChild(ingList);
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
          <div class="font-semibold text-gray-700">${item.mult}x ${rName}</div>
          <div class="text-[8px] text-gray-400">${cal} kcal | ${pro}g Ew</div>
        </div>`;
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
    allRecipes.forEach(r => { select.innerHTML += `<option value="${r.id}">${r.name || r.title}</option>`; });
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
      currentShoppingList = [];
      document.getElementById("btn-bring").classList.add("hidden");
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
            accumulated[key] = { key, name: ing.name, amount, unit: ing.unit };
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
      const row = document.createElement("label");
      row.className = "flex items-center gap-2 p-2 hover:bg-gray-50 rounded-lg text-sm text-gray-700 border-b cursor-pointer";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "w-4 h-4 text-emerald-600 border-gray-300 rounded";
      checkbox.checked = checkedItems.has(item.key);
      const text = document.createElement("span");
      const amount = document.createElement("b");
      amount.textContent = item.amount > 0 ? `${Number(item.amount.toFixed(1))} ${item.unit}` : "";
      text.append(amount, ` ${item.name}`);
      text.classList.toggle("line-through", checkbox.checked);
      checkbox.onchange = () => {
        if (checkbox.checked) checkedItems.add(item.key);
        else checkedItems.delete(item.key);
        text.classList.toggle("line-through", checkbox.checked);
      };
      row.append(checkbox, text);
      display.appendChild(row);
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
    const toSend = currentShoppingList
      .filter(item => !checkedItems.has(item.key))
      .map(({ name, amount, unit }) => ({ name, amount, unit }));
    if (toSend.length === 0) return alert("Alle Zutaten sind abgehakt, es gibt nichts zu senden.");
    btn.disabled = true;
    btn.textContent = "Übertrage...";
    const sendToBringFn = httpsCallable(functions, "sendToBring");
    const result = await sendToBringFn({ ingredients: toSend });
    if (result.data.failed?.length > 0) alert(result.data.message);
    else showToast(result.data.message || "Erfolgreich übertragen!");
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
      ingredients: ingredients,
      nutrition: { calories, protein, carbs, fat },
      createdAt: new Date()
    });
    showToast(`Rezept "${title}" erfolgreich gespeichert!`);
    document.getElementById("title").value = "";
    document.getElementById("calories").value = "";
    document.getElementById("protein").value = "";
    document.getElementById("carbs").value = "";
    document.getElementById("fat").value = "";
    ingredients = [];
    renderIngredients();
  } catch (error) { console.error(error); }
});