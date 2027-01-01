import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, query, where, doc, documentId, setDoc, getDoc, getDocsFromServer, getCountFromServer, updateDoc, deleteField, arrayUnion, serverTimestamp, Timestamp, writeBatch, runTransaction, deleteDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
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
const functions = getFunctions(app);
const bulkRecipes = [
  {
    "name": "Gemüse-Bratnudeln mit Garnelen",
    "ingredients": [
      { "name": "Konjak-Tagliatelle", "amount": 1, "unit": "Stücke" },
      { "name": "Bio-Limettenschale", "amount": 2, "unit": "TL" },
      { "name": "Limettensaft", "amount": 4, "unit": "EL" },
      { "name": "Ingwersaft", "amount": 2, "unit": "EL" },
      { "name": "Sriracha-Sauce", "amount": 2, "unit": "TL" },
      { "name": "salzreduzierte Sojasauce", "amount": 4, "unit": "EL" },
      { "name": "Rapskernöl", "amount": 3, "unit": "EL" },
      { "name": "Butternusskürbis", "amount": 250, "unit": "g" },
      { "name": "Zucchini", "amount": 300, "unit": "g" },
      { "name": "Frühlingszwiebeln", "amount": 3, "unit": "Stücke" },
      { "name": "kleine Shiitakepilze", "amount": 150, "unit": "g" },
      { "name": "TK-Garnelen (roh, aufgetaut, geschält)", "amount": 256, "unit": "g" },
      { "name": "Erdnusskerne", "amount": 20, "unit": "g" },
      { "name": "Koriandergrün", "amount": 6, "unit": "Stücke" }
    ],
    "nutrition": {
      "calories": 472,
      "protein": 33,
      "carbs": 25,
      "fat": 23
    },
    "steps": [
      "Tagliatelle nach Packungsanweisung vorbereiten und beiseitestellen. Limettenschale, Limettensaft, Ingwersaft, Sriracha-Sauce, 2 El Sojasauce und 1 El Öl mit einem Schneebesen verrühren.",
      "Kürbis putzen, schälen und das weiche Innere und die Kerne entfernen. Zucchini putzen. Beides auf einem Gemüsehobel in feine Streifen hobeln, mit den Tagliatelle und der Sauce mischen. Frühlingszwiebeln putzen, den hellgrünen und weißen Teil schräg in feine Ringe schneiden und untermischen.",
      "Shiitakepilze putzen und je nach Größe halbieren. 1 El Öl in einer großen beschichteten Pfanne erhitzen, Pilze darin bei mittlerer bis starker Hitze 3 Min. braten. Inzwischen die Garnelen trocken tupfen, mit 1 El Öl zu den Pilzen geben und bei mittlerer Hitze weitere 3-4 Min. braten.",
      "Pfanne vom Herd nehmen, Pilze und Garnelen mit 2 El Sojasauce mischen. Mit Erdnüssen und abgezupften Korianderblättchen unter den Konjak-Nudelsalat heben."
    ]
  },
  {
    "name": "Low-Carb-Müslimischung",
    "ingredients": [
      { "name": "Kakaopulver", "amount": 1, "unit": "EL" },
      { "name": "Zimtpulver", "amount": 1, "unit": "TL" },
      { "name": "Vanillepulver", "amount": 1, "unit": "TL" },
      { "name": "Kurkumapulver", "amount": 1, "unit": "TL" },
      { "name": "Pekannusskerne", "amount": 100, "unit": "g" },
      { "name": "Haselnusskerne", "amount": 100, "unit": "g" },
      { "name": "ungeschälte Mandeln", "amount": 100, "unit": "g" },
      { "name": "Kürbiskerne", "amount": 100, "unit": "g" },
      { "name": "Sonnenblumenkerne", "amount": 100, "unit": "g" },
      { "name": "ungesüßte Kokos-Chips", "amount": 100, "unit": "g" },
      { "name": "geschroteter Leinsamen", "amount": 100, "unit": "g" },
      { "name": "Kakaobohnensplitter/Kakao-Nibs", "amount": 75, "unit": "g" },
      { "name": "Sojaflocken", "amount": 100, "unit": "g" },
      { "name": "Ahornsirup", "amount": 60, "unit": "g" },
      { "name": "Eiweiß (Kl. M)", "amount": 6, "unit": "Stücke" }
    ],
    "nutrition": {
      "calories": 262,
      "protein": 11,
      "carbs": 6,
      "fat": 20
    },
    "steps": [
      "Kakaopulver, Zimt, Vanille und Kurkuma in einer großen Schüssel sorgfältig mischen.",
      "Pekannüsse, Haselnüsse, Mandeln, Kürbis- und Sonnenblumenkerne grob hacken und mit der Gewürzmischung mischen. Kokos-Chips, Sonnenblumenkerne, Leinsamen, Kakaobohnensplitter und Sojaflocken untermischen.",
      "Ofen auf 140 Grad (Umluft 120 Grad) vorheizen. Ahornsirup und Eiweiß mit dem Schneebesen verquirlen, zur Nusskernmischung geben und mit einem Teigschaber sorgfältig mischen. Masse gleichmäßig auf zwei mit Backpapier begelegten Blechen verteilen und im heißen Ofen auf der mittleren Schiene 45-60 Min. backen, dabei alle 20 Min. mit dem Löffel wenden.",
      "Müslimischung auf den Blechen abkühlen lassen, dann luftdicht verpacken."
    ]
  },
  {
    "name": "Mandelfladen mit Erbsen-Spinat und Ei",
    "ingredients": [
      { "name": "Öl", "amount": 1, "unit": "Stücke" },
      { "name": "Eier (Kl. M)", "amount": 4, "unit": "Stücke" },
      { "name": "Salz", "amount": 1, "unit": "Stücke" },
      { "name": "Doppelrahmfrischkäse", "amount": 120, "unit": "g" },
      { "name": "Flohsamenschalen", "amount": 2, "unit": "EL" },
      { "name": "Mandelmehl", "amount": 2, "unit": "EL" },
      { "name": "Weinstein-backpulver", "amount": 1, "unit": "TL" },
      { "name": "TK-Blattspinat", "amount": 300, "unit": "g" },
      { "name": "TK-Erbsen", "amount": 100, "unit": "g" },
      { "name": "körniger Frischkäse", "amount": 75, "unit": "g" },
      { "name": "Olivenöl", "amount": 1, "unit": "EL" }
    ],
    "nutrition": {
      "calories": 574,
      "protein": 38,
      "carbs": 14,
      "fat": 36
    },
    "steps": [
      "Backofen auf 180 Grad (Umluft 160 Grad) vorheizen. Ein Backblech mit Backpapier belegen. Öl mit Küchenpapier darauf verstreichen. 2 Eiweiß und etwas Salz steif schlagen, beiseitestellen.",
      "2 Eigelb und Frischkäse verrühren. Flohsamenschalen, Mandelmehl und Backpulver mischen und unterrühren. Eischnee in 2 Portionen unterheben. Teig zu 2 runden Fladen auf dem Blech verteilen und im Ofen 15 Min. backen.",
      "Blattspinat auftauen, Erbsen mit kochendem Wasser überbrühen. Spinat ausdrücken und mit Erbsen, körnigem Frischkäse, Olivenöl und etwas Salz mischen.",
      "Spinatmischung auf den Fladen verteilen, in der Mitte eine Mulde formen. 2 Eier einzeln aufschlagen, jeweils in die Mulden geben und 8-10 Min. backen."
    ]
  },
  {
    "name": "Gebackene Papaya mit Joghurt und Müsli",
    "ingredients": [
      { "name": "Bio-Limette", "amount": 1, "unit": "Stücke" },
      { "name": "Ahornsirup", "amount": 1, "unit": "TL" },
      { "name": "reife Papaya", "amount": 380, "unit": "g" },
      { "name": "griechischer Sahnejoghurt", "amount": 200, "unit": "g" },
      { "name": "Low-Carb-Müslimischung", "amount": 100, "unit": "g" }
    ],
    "nutrition": {
      "calories": 453,
      "protein": 15,
      "carbs": 24,
      "fat": 30
    },
    "steps": [
      "Von der Limette 2 Tl Schale abreiben. 4 El Limettensaft auspressen, mit Limettenschale und Ahornsirup verrühren.",
      "Ofen auf 220 Grad (Umluft 200 Grad) vorheizen. Papaya halbieren, Kerne herauslösen und beiseitelegen. Papayahälften in eine ofenfeste Form setzen, Schnittflächen mit der Limettenmischung beträufeln und im oberen Drittel 15-20 Min. backen.",
      "Joghurt glatt rühren, Papayakerne nach Belieben untermischen. Papayahälften mit Joghurt und Müslimischung anrichten."
    ]
  },
  {
    "name": "Erdmandelwaffeln mit Grapefruits und Quark",
    "ingredients": [
      { "name": "gemahlene Erdmandeln", "amount": 150, "unit": "g" },
      { "name": "Weinstein-backpulver", "amount": 1, "unit": "TL" },
      { "name": "Zimtpulver", "amount": 0.5, "unit": "TL" },
      { "name": "Salz", "amount": 1, "unit": "Stücke" },
      { "name": "Eier (Kl. M)", "amount": 2, "unit": "Stücke" },
      { "name": "Mandeldrink", "amount": 125, "unit": "ml" },
      { "name": "Ahornsirup", "amount": 2, "unit": "EL" },
      { "name": "Grapefruit", "amount": 1, "unit": "Stücke" },
      { "name": "gemahlenes Vanillepulver", "amount": 0.5, "unit": "TL" },
      { "name": "Speisequark (20% Fett)", "amount": 250, "unit": "g" },
      { "name": "Öl für das Waffeleisen", "amount": 1, "unit": "Stücke" }
    ],
    "nutrition": {
      "calories": 637,
      "protein": 25,
      "carbs": 51,
      "fat": 31
    },
    "steps": [
      "Erdmandeln, Backpulver, Zimt und 1 Prise Salz mischen. Eier, Mandeldrink und 1 El Ahornsirup verquirlen und mit der Erdmandelmischung zu einem glatten Teig verrühren.",
      "Grapefruit so schälen, dass die weiße Haut entfernt wird. Filets zwischen den Trennhäuten herausschneiden, Saft auffangen. Grapefruitsaft mit Vanille, 1 El Ahornsirup und Quark verrühren.",
      "Waffeleisen fetten und 4 Waffeln backen. Mit Quark und Grapefruitfilets anrichten."
    ]
  },
  {
    "name": "Low-Carb-Kürbisbrot",
    "ingredients": [
      { "name": "Kürbis", "amount": 375, "unit": "g" },
      { "name": "Kokosmilch", "amount": 200, "unit": "ml" },
      { "name": "Salz", "amount": 1, "unit": "TL" },
      { "name": "gemahlene Mandeln", "amount": 200, "unit": "g" },
      { "name": "gemahlene Flohsamenschalen", "amount": 50, "unit": "g" },
      { "name": "Weinstein-backpulver", "amount": 2, "unit": "TL" },
      { "name": "gemahlener Piment", "amount": 1, "unit": "TL" },
      { "name": "Kürbiskerne", "amount": 60, "unit": "g" },
      { "name": "Zitronensaft", "amount": 1, "unit": "EL" },
      { "name": "Eier (Kl. M)", "amount": 4, "unit": "Stücke" }
    ],
    "nutrition": {
      "calories": 160,
      "protein": 6,
      "carbs": 3,
      "fat": 12
    },
    "steps": [
      "Kürbis schälen, Kerne entfernen, 300 g Fruchtfleisch abwiegen. Mit Kokosmilch und Salz aufkochen und 10-15 Min. weich dünsten. 10 Min. abkühlen lassen.",
      "Mandeln, Flohsamenschalen, Backpulver und Piment mischen. 40 g Kürbiskerne hacken und untermischen.",
      "Ofen auf 200 Grad (Umluft 180 Grad) vorheizen. Kürbis-Kokos-Mischung mit Zitronensaft fein pürieren. Eier und Mandelmischung unterrühren. Teig in eine Kastenform füllen, mit restlichen Kürbiskernen bestreuen.",
      "Im Ofen 1:10 Std. backen, im ausgeschalteten Ofen 15 Min. nachbacken und auskühlen lassen."
    ]
  },
  {
    "name": "Kirsch-Bananen-Konfitüre mit Chia-Samen",
    "ingredients": [
      { "name": "grüne Bananen", "amount": 2, "unit": "Stücke" },
      { "name": "TK-Sauerkirschen", "amount": 300, "unit": "g" },
      { "name": "Kokosblütenzucker", "amount": 50, "unit": "g" },
      { "name": "Naturvanillepulver", "amount": 1, "unit": "TL" },
      { "name": "Chia-Samen", "amount": 25, "unit": "g" }
    ],
    "nutrition": {
      "calories": 14,
      "protein": 0,
      "carbs": 3,
      "fat": 0
    },
    "steps": [
      "Bananen schälen und in Stücke schneiden. Mit Kirschen, Kokosblütenzucker und Vanille aufkochen und 5 Min. kochen lassen.",
      "Mischung pürieren. Chia-Samen zugeben, unter Rühren aufkochen und weitere 5 Min. kochen lassen.",
      "Randvoll in Gläser füllen und abkühlen lassen."
    ]
  },
  {
    "name": "Schaum-Omeletts mit Avocado und Lachs",
    "ingredients": [
      { "name": "Mini-Salatgurken", "amount": 2, "unit": "Stücke" },
      { "name": "Avocado", "amount": 1, "unit": "Stücke" },
      { "name": "Zitronensaft", "amount": 2, "unit": "TL" },
      { "name": "Graved Lachs oder Räucherlachs", "amount": 100, "unit": "g" },
      { "name": "Eiweiß (Kl. M)", "amount": 6, "unit": "Stücke" },
      { "name": "Pfeffer", "amount": 1, "unit": "Stücke" },
      { "name": "Salz", "amount": 1, "unit": "Stücke" },
      { "name": "Öl zum Braten", "amount": 2, "unit": "TL" },
      { "name": "Schnittlauchröllchen", "amount": 2, "unit": "EL" },
      { "name": "Gartenkresse", "amount": 1, "unit": "Stücke" }
    ],
    "nutrition": {
      "calories": 281,
      "protein": 24,
      "carbs": 4,
      "fat": 17
    },
    "steps": [
      "Gurken in dünne Längsscheiben schneiden. Avocado in Scheiben schneiden, mit Zitronensaft beträufeln. Lachs in Streifen schneiden.",
      "Eiweiß mit Pfeffer und Salz schaumig schlagen. Öl in einer Pfanne erhitzen, die Hälfte des Eiweiß hineingeben, mit Schnittlauch bestreuen und braten. Ein zweites Omelett ebenso braten.",
      "Omeletts mit Lachs, Gurken und Avocado anrichten, Kresse darüberstreuen."
    ]
  },
  {
    "name": "Kürbisbrot mit Cashew-Aufstrich und Ei",
    "ingredients": [
      { "name": "Kreuzkümmelsaat", "amount": 1, "unit": "TL" },
      { "name": "Salz", "amount": 1, "unit": "Stücke" },
      { "name": "Knoblauchzehe", "amount": 1, "unit": "Stücke" },
      { "name": "Cashewkernmus", "amount": 60, "unit": "g" },
      { "name": "Olivenöl", "amount": 1, "unit": "EL" },
      { "name": "griechischer Sahnejoghurt", "amount": 30, "unit": "g" },
      { "name": "Zitronensaft", "amount": 2, "unit": "TL" },
      { "name": "Kirschtomaten", "amount": 100, "unit": "g" },
      { "name": "Rauke", "amount": 1, "unit": "Stücke" },
      { "name": "Weißweinessig", "amount": 1, "unit": "EL" },
      { "name": "Eier (Kl. M)", "amount": 2, "unit": "Stücke" },
      { "name": "Kürbisbrot", "amount": 4, "unit": "Stücke" },
      { "name": "Za'atar", "amount": 2, "unit": "TL" }
    ],
    "nutrition": {
      "calories": 532,
      "protein": 22,
      "carbs": 12,
      "fat": 40
    },
    "steps": [
      "Kreuzkümmel mit Salz im Mörser zererkleinern. Knoblauch hacken. Cashewmus, Öl, Joghurt, Kreuzkümmelsalz und Knoblauch verrühren, mit Salz und Zitronensaft abschmecken. Tomaten vierteln, Rauke waschen.",
      "Wasser und Essig in einem Topf erhitzen, Eier nacheinander hineingeben und 5 Min. pochieren.",
      "Brotscheiben mit Cashew-Aufstrich bestreichen, Tomaten, Rauke und Eier darauf anrichten. Mit Za'atar bestreuen."
    ]
  },
  {
    "name": "Kotelett mit Rotkohl-Slaw",
    "ingredients": [
      { "name": "Kümmelsaat", "amount": 1, "unit": "TL" },
      { "name": "Salz", "amount": 1, "unit": "Stücke" },
      { "name": "Rotkohl", "amount": 250, "unit": "g" },
      { "name": "rote Zwiebel", "amount": 1, "unit": "Stücke" },
      { "name": "Joghurt", "amount": 50, "unit": "g" },
      { "name": "Mayonnaise", "amount": 30, "unit": "g" },
      { "name": "Senf", "amount": 1, "unit": "TL" },
      { "name": "säuerlicher Apfel", "amount": 0.5, "unit": "Stücke" },
      { "name": "Zitronensaft", "amount": 1, "unit": "EL" },
      { "name": "Möhre", "amount": 100, "unit": "g" },
      { "name": "Staudensellerie", "amount": 120, "unit": "g" },
      { "name": "Schweinekoteletts", "amount": 2, "unit": "Stücke" },
      { "name": "Pfeffer", "amount": 1, "unit": "Stücke" },
      { "name": "Muskatnuss", "amount": 1, "unit": "Stücke" },
      { "name": "Haselnussblättchen", "amount": 30, "unit": "g" },
      { "name": "Rapsöl", "amount": 1, "unit": "EL" },
      { "name": "krause Petersilie", "amount": 4, "unit": "Stücke" }
    ],
    "nutrition": {
      "calories": 754,
      "protein": 52,
      "carbs": 17,
      "fat": 50
    },
    "steps": [
      "Kümmelsalz herstellen. Rotkohl in feine Streifen hobeln, mit Zwiebelringen mischen, mit Kümmelsalz bestreuen und 2-3 Min. durchkneten.",
      "Joghurt, Mayonnaise und Senf verrühren. Apfel, Möhre und Sellerie in Stifte hobeln bzw. schneiden und mit Zitronensaft unter die Joghurtsauce heben. Rotkohl untermischen und 30 Min. ziehen lassen.",
      "Koteletts würzen. Nussblättchen ohne Fett rösten. Öl erhitzen, Koteletts von jeder Seite 5-6 Min. braten. Mit Slaw und Nussblättchen anrichten."
    ]
  },
  {
    "name": "Wirsing-Linsen mit Fischstäbchen",
    "ingredients": [
      { "name": "Wirsingkohl", "amount": 300, "unit": "g" },
      { "name": "Schalotten", "amount": 2, "unit": "Stücke" },
      { "name": "Rapskernöl", "amount": 5, "unit": "EL" },
      { "name": "Berglinsen", "amount": 60, "unit": "g" },
      { "name": "Lorbeerblatt", "amount": 1, "unit": "Stücke" },
      { "name": "Gemüsebrühe", "amount": 150, "unit": "ml" },
      { "name": "gepufferter Amaranth", "amount": 50, "unit": "g" },
      { "name": "Bio-Zitronenschale", "amount": 1, "unit": "TL" },
      { "name": "Thymian", "amount": 1, "unit": "TL" },
      { "name": "Eier (Kl. M)", "amount": 2, "unit": "Stücke" },
      { "name": "Mandelmehl oder Leinmehl", "amount": 4, "unit": "EL" },
      { "name": "Seelachsfilet", "amount": 400, "unit": "g" },
      { "name": "Crème fraîche", "amount": 60, "unit": "g" },
      { "name": "Senf", "amount": 2, "unit": "TL" }
    ],
    "nutrition": {
      "calories": 809,
      "protein": 60,
      "carbs": 34,
      "fat": 43
    },
    "steps": [
      "Wirsing schneiden, Schalotten würfeln. Schalotten in Öl dünsten, Linsen, Lorbeer und Brühe zugeben und 15 Min. kochen.",
      "Amaranth, Zitronenschale und Thymian zerkleinern. Eier verquirlen, Mehl auf einen Teller geben. Fisch in Streifen schneiden. Wirsing unter die Linsen mischen und weitere 15 Min. kochen.",
      "Fisch in Mehl, Ei und Amaranth panieren. Im Ofen bei 220 Grad 12-15 Min. backen.",
      "Crème fraîche und Senf unter die Linsen rühren und mit den Fischstäbchen servieren."
    ]
  },
  {
    "name": "Oliven-Ciabatta-Brötchen",
    "ingredients": [
      { "name": "schwarze Oliven", "amount": 40, "unit": "g" },
      { "name": "Kokosmehl", "amount": 60, "unit": "g" },
      { "name": "Flohsamenschalen", "amount": 15, "unit": "g" },
      { "name": "italienische Kräuter", "amount": 3, "unit": "TL" },
      { "name": "Salz", "amount": 1, "unit": "Stücke" },
      { "name": "Weinsteinbackpulver", "amount": 2, "unit": "TL" },
      { "name": "Apfelessig", "amount": 3, "unit": "EL" },
      { "name": "Olivenöl", "amount": 2, "unit": "EL" },
      { "name": "Eiweiß (Kl. M)", "amount": 4, "unit": "Stücke" }
    ],
    "nutrition": {
      "calories": 162,
      "protein": 8,
      "carbs": 5,
      "fat": 10
    },
    "steps": [
      "Oliven hacken. Trockene Zutaten mischen, Essig, Öl, Eiweiß und 100 ml kochendes Wasser unterrühren. 10 Min. quellen lassen.",
      "Teig in 4 Brötchen formen, auf ein Blech legen, mit Kokosmehl und Kräutern bestreuen und im Ofen bei 200 Grad 30 Min. backen."
    ]
  },
  {
    "name": "Bohnensuppe mit Wirsing",
    "ingredients": [
      { "name": "Staudensellerie", "amount": 150, "unit": "g" },
      { "name": "Zwiebel", "amount": 1, "unit": "Stücke" },
      { "name": "Knoblauchzehe", "amount": 1, "unit": "Stücke" },
      { "name": "Wirsingkohl", "amount": 300, "unit": "g" },
      { "name": "Olivenöl", "amount": 1, "unit": "EL" },
      { "name": "stückige Tomaten mit Kräutern", "amount": 400, "unit": "g" },
      { "name": "Gemüsebrühewürfel", "amount": 1, "unit": "Stücke" },
      { "name": "Lorbeerblätter", "amount": 2, "unit": "Stücke" },
      { "name": "weiße Bohnen (Dose)", "amount": 425, "unit": "g" },
      { "name": "Parmesan", "amount": 60, "unit": "g" },
      { "name": "Aceto balsamico", "amount": 2, "unit": "EL" }
    ],
    "nutrition": {
      "calories": 232,
      "protein": 13,
      "carbs": 17,
      "fat": 10
    },
    "steps": [
      "Sellerie, Zwiebel, Knoblauch und Kohl zerkleinern. In Öl an dünsten, Tomaten, Brühe und Lorbeer zugeben, aufkochen und 10 Min. kochen.",
      "Bohnen abspülen und mit Essig zur Suppe geben. Mit Parmesan und Sellerieblättchen anrichten."
    ]
  },
  {
    "name": "Butternuss-Lauch-„Risotto“",
    "ingredients": [
      { "name": "Butternusskürbis", "amount": 300, "unit": "g" },
      { "name": "Olivenöl", "amount": 3, "unit": "EL" },
      { "name": "Salz", "amount": 1, "unit": "Stücke" },
      { "name": "Blumenkohl", "amount": 300, "unit": "g" },
      { "name": "Lauch", "amount": 250, "unit": "g" },
      { "name": "Salbeiblätter", "amount": 8, "unit": "Stücke" },
      { "name": "Gemüsebrühe", "amount": 100, "unit": "ml" },
      { "name": "Bergkäse", "amount": 75, "unit": "g" },
      { "name": "Crème fraîche", "amount": 75, "unit": "g" },
      { "name": "Zitronensaft", "amount": 2, "unit": "EL" },
      { "name": "Cayennepfeffer", "amount": 1, "unit": "Stücke" }
    ],
    "nutrition": {
      "calories": 484,
      "protein": 18,
      "carbs": 12,
      "fat": 37
    },
    "steps": [
      "Kürbis würfeln, mit 1 El Öl und Salz mischen und im Ofen bei 220 Grad 20 Min. braten.",
      "Blumenkohl reisgroß zerkleinern, Lauch in Ringe schneiden. Salbei in 2 El Öl braten und herausnehmen. Lauch an dünsten, Blumenkohlreis und Brühe zugeben und 15 Min. dünsten.",
      "Hälfte des Kürbis zerdrücken, mit Crème fraîche und Hälfte des Käses unter den Risotto rühren. Mit Zitronensaft und Cayennepfeffer abschmecken."
    ]
  },
  {
    "name": "Auberginen-Spinat-Röllchen",
    "ingredients": [
      { "name": "Zwiebeln", "amount": 100, "unit": "g" },
      { "name": "Knoblauchzehen", "amount": 2, "unit": "Stücke" },
      { "name": "Olivenöl", "amount": 5, "unit": "EL" },
      { "name": "TK-Blattspinat", "amount": 250, "unit": "g" },
      { "name": "Auberginen", "amount": 2, "unit": "Stücke" },
      { "name": "Ricotta", "amount": 150, "unit": "g" },
      { "name": "Parmesan", "amount": 30, "unit": "g" },
      { "name": "Eigelb (Kl. M)", "amount": 2, "unit": "Stücke" },
      { "name": "Mandeln (geröstet)", "amount": 30, "unit": "g" },
      { "name": "Zitronenschale", "amount": 1, "unit": "TL" },
      { "name": "stückige Tomaten", "amount": 400, "unit": "g" },
      { "name": "Aceto balsamico", "amount": 1, "unit": "EL" },
      { "name": "Basilikum", "amount": 4, "unit": "Stücke" }
    ],
    "nutrition": {
      "calories": 671,
      "protein": 25,
      "carbs": 16,
      "fat": 52
    },
    "steps": [
      "Zwiebeln und Knoblauch dünsten, Spinat zugeben. Auberginen in Scheiben schneiden, mit Öl beträufeln und im Ofen 15 Min. backen.",
      "Ricotta, Parmesan, Eigelb, Mandeln, Zitronenschale und Spinat mischen. Tomatensauce mit Zwiebeln und Tomaten kochen.",
      "Auberginen mit Spinat-Ricotta bestreichen, einrollen, in die Sauce setzen und im Ofen 15-20 Min. backen."
    ]
  },
  {
    "name": "Kabeljaupäckchen mit Pistazien-Gremolata",
    "ingredients": [
      { "name": "Knollensellerie", "amount": 600, "unit": "g" },
      { "name": "Olivenöl", "amount": 3, "unit": "EL" },
      { "name": "Schalotten", "amount": 2, "unit": "Stücke" },
      { "name": "Knoblauchzehe", "amount": 1, "unit": "Stücke" },
      { "name": "Fenchelknolle", "amount": 350, "unit": "g" },
      { "name": "Spitzpaprika", "amount": 2, "unit": "Stücke" },
      { "name": "Paprikapulver", "amount": 1, "unit": "TL" },
      { "name": "Fenchelsaat", "amount": 1, "unit": "TL" },
      { "name": "Kabeljaufilets", "amount": 360, "unit": "g" },
      { "name": "Pistazien", "amount": 50, "unit": "g" },
      { "name": "Bio-Zitrone", "amount": 1, "unit": "Stücke" },
      { "name": "Petersilie und Dill", "amount": 8, "unit": "Stücke" },
      { "name": "Crème fraîche", "amount": 60, "unit": "g" }
    ],
    "nutrition": {
      "calories": 661,
      "protein": 44,
      "carbs": 20,
      "fat": 40
    },
    "steps": [
      "Sellerie würfeln und in Öl weich dünsten. Gemüse mit Paprikaöl mischen, auf Backpapier geben.",
      "Fisch auf das Gemüse legen, im Päckchen im Ofen 18-20 Min. backen.",
      "Gremolata aus Pistazien, Zitrone und Kräutern zubereiten. Sellerie stampfen, mit Crème fraîche und Dill verfeinern und mit Fisch servieren."
    ]
  },
  {
    "name": "Knusperschnitzel auf Tomaten-Zucchetti",
    "ingredients": [
      { "name": "Kirschtomaten", "amount": 300, "unit": "g" },
      { "name": "Olivenöl", "amount": 1, "unit": "EL" },
      { "name": "Kokosblütenzucker", "amount": 1, "unit": "TL" },
      { "name": "Zucchini", "amount": 500, "unit": "g" },
      { "name": "Leinmehl", "amount": 1, "unit": "EL" },
      { "name": "Ei (Kl. M)", "amount": 1, "unit": "Stücke" },
      { "name": "gemahlene Mandeln", "amount": 50, "unit": "g" },
      { "name": "Parmesan", "amount": 40, "unit": "g" },
      { "name": "Schweineschnitzel", "amount": 300, "unit": "g" },
      { "name": "Rapsöl", "amount": 4, "unit": "EL" }
    ],
    "nutrition": {
      "calories": 693,
      "protein": 53,
      "carbs": 13,
      "fat": 44
    },
    "steps": [
      "Tomaten im Ofen 45 Min. trocknen. Zucchini in Spiralnudeln schneiden und abtropfen lassen.",
      "Schnitzel plattieren, in Leinmehl, Ei und Parmesan-Mandeln panieren und braten.",
      "Zucchinispiralen kurz in kochendem Wasser garen und mit Tomaten und Schnitzeln anrichten."
    ]
  },
  {
    "name": "Sellerie-Bauernfrühstück",
    "ingredients": [
      { "name": "Bio-Salatgurke", "amount": 100, "unit": "g" },
      { "name": "Gewürzgurke", "amount": 100, "unit": "g" },
      { "name": "Gewürzgurkensud", "amount": 2, "unit": "EL" },
      { "name": "körniger Senf", "amount": 2, "unit": "TL" },
      { "name": "Knollensellerie", "amount": 600, "unit": "g" },
      { "name": "Zwiebel", "amount": 1, "unit": "Stücke" },
      { "name": "Rapskernöl", "amount": 2, "unit": "EL" },
      { "name": "Speckwürfel", "amount": 100, "unit": "g" },
      { "name": "Eier (Kl. M)", "amount": 4, "unit": "Stücke" },
      { "name": "Schlagsahne", "amount": 60, "unit": "ml" },
      { "name": "Majoran", "amount": 2, "unit": "TL" }
    ],
    "nutrition": {
      "calories": 563,
      "protein": 25,
      "carbs": 10,
      "fat": 43
    },
    "steps": [
      "Gurken würfeln und mit Sud und Senf zu einem Häckerle verrühren.",
      "Sellerie und Zwiebel würfeln. Mit Speck in Öl 15-20 Min. braten.",
      "Eier und Sahne verquirlen, mit Majoran über den Sellerie gießen, stocken lassen und mit dem Gurkenhäckerle anrichten."
    ]
  },
  {
    "name": "Zucchini-Kürbis-Buletten mit Tomatensalat",
    "ingredients": [
      { "name": "Butternusskürbis", "amount": 200, "unit": "g" },
      { "name": "Zucchini", "amount": 250, "unit": "g" },
      { "name": "Schalotten", "amount": 2, "unit": "Stücke" },
      { "name": "Halloumi", "amount": 200, "unit": "g" },
      { "name": "Ei (Kl. M)", "amount": 1, "unit": "Stücke" },
      { "name": "Currypulver", "amount": 1, "unit": "TL" },
      { "name": "Flohsamenschalen", "amount": 1, "unit": "TL" },
      { "name": "Strauchtomaten", "amount": 300, "unit": "g" },
      { "name": "Papaya", "amount": 200, "unit": "g" },
      { "name": "Koriandergrün", "amount": 8, "unit": "Stücke" },
      { "name": "Bio-Limette", "amount": 1, "unit": "Stücke" },
      { "name": "Sriracha-Sauce", "amount": 2, "unit": "TL" },
      { "name": "Rapsöl", "amount": 3, "unit": "EL" },
      { "name": "Baby-Blattspinat", "amount": 50, "unit": "g" }
    ],
    "nutrition": {
      "calories": 618,
      "protein": 30,
      "carbs": 20,
      "fat": 43
    },
    "steps": [
      "Kürbis und Zucchini raspeln, salzen und abtropfen lassen. Halloumi raspeln.",
      "Aus Gemüseraspel, Halloumi, Ei, Schalotten, Curry und Flohsamenschalen Buletten formen und in Öl braten.",
      "Tomaten, Papaya, Spinat und Limetten-Sriracha-Dressing vermengen und dazu servieren."
    ]
  },
  {
    "name": "Hähnchencurry mit Mango",
    "ingredients": [
      { "name": "Schalotten", "amount": 50, "unit": "g" },
      { "name": "Ingwer", "amount": 10, "unit": "g" },
      { "name": "Knoblauchzehen", "amount": 2, "unit": "Stücke" },
      { "name": "Hähnchenbrustfilet", "amount": 300, "unit": "g" },
      { "name": "grüne Bohnen", "amount": 300, "unit": "g" },
      { "name": "Zucchini", "amount": 250, "unit": "g" },
      { "name": "Möhre", "amount": 120, "unit": "g" },
      { "name": "Rapskernöl", "amount": 2, "unit": "EL" },
      { "name": "grüne Currypaste", "amount": 2, "unit": "TL" },
      { "name": "Kokosdrink", "amount": 300, "unit": "ml" },
      { "name": "Sojasauce", "amount": 3, "unit": "EL" },
      { "name": "TK-Mangowürfel", "amount": 150, "unit": "g" },
      { "name": "Limettensaft", "amount": 3, "unit": "EL" }
    ],
    "nutrition": {
      "calories": 450,
      "protein": 43,
      "carbs": 28,
      "fat": 15
    },
    "steps": [
      "Fleisch und Gemüse zerkleinern. Bohnen vorkochen.",
      "Fleisch anbraten, Gemüse und Gewürze mitrösten. Mit Kokosdrink und Sojasauce ablöschen und kochen.",
      "Mango und Bohnen unterheben, mit Limettensaft abschmecken."
    ]
  },
  {
    "name": "Wirsingröllchen",
    "ingredients": [
      { "name": "Wirsing", "amount": 1000, "unit": "g" },
      { "name": "Petersilienwurzeln", "amount": 200, "unit": "g" },
      { "name": "Schalotten", "amount": 100, "unit": "g" },
      { "name": "Öl", "amount": 3, "unit": "EL" },
      { "name": "Walnusskerne", "amount": 40, "unit": "g" },
      { "name": "gemischtes Hack", "amount": 500, "unit": "g" },
      { "name": "Ei (Kl. M)", "amount": 1, "unit": "Stücke" },
      { "name": "Majoran", "amount": 1, "unit": "TL" },
      { "name": "Flohsamenschalen", "amount": 2, "unit": "TL" },
      { "name": "Fleischbrühe", "amount": 150, "unit": "ml" },
      { "name": "saure Sahne", "amount": 100, "unit": "g" }
    ],
    "nutrition": {
      "calories": 564,
      "protein": 34,
      "carbs": 11,
      "fat": 39
    },
    "steps": [
      "Wirsingblätter blanchieren. Hack mit Schalotten, Nüssen, Ei und Gewürzen verkneten, in die Blätter wickeln und rollen.",
      "Röllchen anbraten, herausnehmen. Restlichen Wirsing und Wurzeln andünsten, Röllchen auflegen, Brühe zugeben und 45 Min. schmoren.",
      "Sahne unter den Kohl pürieren und Röllchen darauf anrichten."
    ]
  },
  {
    "name": "Fischfrikadelle mit Selleriesalat",
    "ingredients": [
      { "name": "Bio-Zitrone", "amount": 1, "unit": "Stücke" },
      { "name": "Mayonnaise", "amount": 40, "unit": "g" },
      { "name": "Magermilchjoghurt", "amount": 60, "unit": "g" },
      { "name": "Staudensellerie", "amount": 200, "unit": "g" },
      { "name": "Rote Bete", "amount": 200, "unit": "g" },
      { "name": "Rapsöl", "amount": 3, "unit": "EL" },
      { "name": "Frühlingszwiebeln", "amount": 2, "unit": "Stücke" },
      { "name": "Rotbarschfilet", "amount": 300, "unit": "g" },
      { "name": "Flohsamenschalen", "amount": 2, "unit": "TL" }
    ],
    "nutrition": {
      "calories": 521,
      "protein": 30,
      "carbs": 12,
      "fat": 36
    },
    "steps": [
      "Selleriesalat aus Joghurt, Mayo, Zitrone und Sellerie anrühren. Rote Bete in Stifte hobeln.",
      "Fisch fein würfeln, mit Frühlingszwiebeln und Flohsamenschalen mischen, Frikadellen formen.",
      "Frikadellen in Öl braten, dabei Rote-Bete-Blätter mitgar braten."
    ]
  },
  {
    "name": "Ossobuco mit „Polenta“ und Spitzkohl",
    "ingredients": [
      { "name": "Zwiebeln", "amount": 150, "unit": "g" },
      { "name": "Knoblauchzehen", "amount": 2, "unit": "Stücke" },
      { "name": "Staudensellerie", "amount": 250, "unit": "g" },
      { "name": "Möhre", "amount": 130, "unit": "g" },
      { "name": "Bio-Zitrone", "amount": 1, "unit": "Stücke" },
      { "name": "Kalbsbeinscheiben", "amount": 1200, "unit": "g" },
      { "name": "Mandelmehl", "amount": 40, "unit": "g" },
      { "name": "Rapsöl", "amount": 6, "unit": "EL" },
      { "name": "Fleischbrühe", "amount": 500, "unit": "ml" },
      { "name": "Spitzkohl", "amount": 800, "unit": "g" },
      { "name": "Hühnerbrühe", "amount": 300, "unit": "ml" },
      { "name": "Vollmilch", "amount": 200, "unit": "ml" },
      { "name": "gemahlene Mandeln", "amount": 200, "unit": "g" },
      { "name": "Parmesan", "amount": 40, "unit": "g" }
    ],
    "nutrition": {
      "calories": 953,
      "protein": 67,
      "carbs": 17,
      "fat": 62
    },
    "steps": [
      "Beinscheiben in Mehl wenden, anbraten. Gemüse und Brühe zugeben und 1:45 Std. schmoren.",
      "Gremolata aus Mandeln, Zitronenschale und Kräutern herstellen. Spitzkohl im Ofen 20 Min. backen.",
      "Aus Hühnerbrühe, Milch, Mandeln und Parmesan eine falsche Polenta kochen und servieren."
    ]
  },
  {
    "name": "Lammgulasch mit Roter Bete und Nudeln",
    "ingredients": [
      { "name": "Lammgulasch", "amount": 800, "unit": "g" },
      { "name": "Zwiebeln", "amount": 250, "unit": "g" },
      { "name": "Rote Bete", "amount": 600, "unit": "g" },
      { "name": "Hühnerbrühe", "amount": 500, "unit": "ml" },
      { "name": "Rotweinessig", "amount": 5, "unit": "EL" },
      { "name": "Friséesalat", "amount": 1, "unit": "Stücke" },
      { "name": "Rote-Linsen-Nudeln", "amount": 150, "unit": "g" },
      { "name": "Meerrettich", "amount": 2, "unit": "TL" }
    ],
    "nutrition": {
      "calories": 624,
      "protein": 54,
      "carbs": 33,
      "fat": 27
    },
    "steps": [
      "Fleisch scharf anbraten. Zwiebeln und Brühe zugeben, 30 Min. schmoren.",
      "Rote Bete in Spalten schneiden, zugeben und weitere 1 Std. schmoren.",
      "Mit gekochten Linsen-Nudeln, Friséesalat und Meerrettich servieren."
    ]
  },
  {
    "name": "Geschmorte Zwiebeln mit Salsiccia-Füllung",
    "ingredients": [
      { "name": "Gemüsezwiebeln", "amount": 750, "unit": "g" },
      { "name": "Salsiccia-Bratwürste", "amount": 300, "unit": "g" },
      { "name": "Ei (Kl. M)", "amount": 1, "unit": "Stücke" },
      { "name": "Flohsamenschalen", "amount": 2, "unit": "TL" },
      { "name": "Fleischbrühe", "amount": 200, "unit": "ml" },
      { "name": "Blumenkohl", "amount": 600, "unit": "g" },
      { "name": "Schmand", "amount": 150, "unit": "g" }
    ],
    "nutrition": {
      "calories": 738,
      "protein": 24,
      "carbs": 20,
      "fat": 58
    },
    "steps": [
      "Zwiebeln kochen, aushöhlen. Hack aus Salsiccia mit Ei und Flohsamenschalen mischen und in die Zwiebeln füllen.",
      "Im Ofen in Brühe 45 Min. backen.",
      "Blumenkohl dämpfen, stampfen, mit Schmand verfeinern und dazu servieren."
    ]
  },
  {
    "name": "Rote-Bete-Rösti mit Sauerkrautsalat",
    "ingredients": [
      { "name": "Rote Bete", "amount": 250, "unit": "g" },
      { "name": "Knollensellerie", "amount": 150, "unit": "g" },
      { "name": "Ei (Kl. M)", "amount": 1, "unit": "Stücke" },
      { "name": "Kapern", "amount": 2, "unit": "EL" },
      { "name": "Goldleinsamen", "amount": 30, "unit": "g" },
      { "name": "Frischkostsauerkraut", "amount": 200, "unit": "g" },
      { "name": "Radicchio", "amount": 0.5, "unit": "Stücke" },
      { "name": "Haselnussblättchen", "amount": 3, "unit": "EL" }
    ],
    "nutrition": {
      "calories": 521,
      "protein": 15,
      "carbs": 17,
      "fat": 39
    },
    "steps": [
      "Rote Bete und Sellerie raspeln, mit Ei, Kapern und Leinsamen mischen.",
      "Sauerkrautsalat aus Sauerkraut, Radicchio und Dressing anrühren.",
      "Rösti in einer Pfanne von beiden Seiten ausbacken und mit Sauerkrautsalat und geriebenem Meerrettich servieren."
    ]
  },
  {
    "name": "Rotkohlspalten mit Pastinaken-Sellerie-Creme",
    "ingredients": [
      { "name": "Rotkohl", "amount": 800, "unit": "g" },
      { "name": "Pastinaken", "amount": 250, "unit": "g" },
      { "name": "Knollensellerie", "amount": 300, "unit": "g" },
      { "name": "Mandelmus", "amount": 3, "unit": "EL" },
      { "name": "Sonnenblumenkerne", "amount": 30, "unit": "g" }
    ],
    "nutrition": {
      "calories": 411,
      "protein": 9,
      "carbs": 22,
      "fat": 29
    },
    "steps": [
      "Rotkohlspalten anbraten, mit Brühe ablöschen und 40 Min. schmoren.",
      "Pastinaken und Sellerie weich dünsten, mit Mandelmus pürieren.",
      "Mit gerösteten Sonnenblumenkernen und Rotkohl anrichten."
    ]
  },
  {
    "name": "Heilbutt mit Rosenkohl und Joghurtsauce",
    "ingredients": [
      { "name": "Magermilchjoghurt", "amount": 150, "unit": "g" },
      { "name": "Rosenkohl", "amount": 400, "unit": "g" },
      { "name": "Möhre", "amount": 150, "unit": "g" },
      { "name": "Knollensellerie", "amount": 200, "unit": "g" },
      { "name": "Heilbuttfilet", "amount": 350, "unit": "g" },
      { "name": "Haselnussblättchen", "amount": 30, "unit": "g" }
    ],
    "nutrition": {
      "calories": 302,
      "protein": 24,
      "carbs": 8,
      "fat": 17
    },
    "steps": [
      "Rosenkohl, Möhren und Sellerie anbraten und in Brühe garen.",
      "Fisch in Butterschmalz braten.",
      "Mit Joghurtsauce und Haselnüssen anrichten."
    ]
  },
  {
    "name": "Broccoli-Schinken-Auflauf mit Kichererbsennudeln",
    "ingredients": [
      { "name": "Kochschinken", "amount": 150, "unit": "g" },
      { "name": "Broccoli", "amount": 500, "unit": "g" },
      { "name": "Gemüsebrühe", "amount": 300, "unit": "ml" },
      { "name": "Kichererbsen-Pasta", "amount": 80, "unit": "g" },
      { "name": "Schmand", "amount": 125, "unit": "g" },
      { "name": "Gouda", "amount": 100, "unit": "g" }
    ],
    "nutrition": {
      "calories": 625,
      "protein": 44,
      "carbs": 25,
      "fat": 35
    },
    "steps": [
      "Brühe aufkochen, Pasta, Broccoli, Schinken und Schmand zugeben.",
      "In eine Auflaufform füllen, mit Gouda bestreuen und im Ofen bei 180 Grad 30 Min. überbacken."
    ]
  },
  {
    "name": "Drumsticks mit Chinakohlsalat",
    "ingredients": [
      { "name": "Hähnchenunterschenkel", "amount": 500, "unit": "g" },
      { "name": "Chinakohl", "amount": 400, "unit": "g" },
      { "name": "Magermilchjoghurt", "amount": 75, "unit": "g" },
      { "name": "Mayonnaise", "amount": 3, "unit": "EL" },
      { "name": "Erdnusskerne", "amount": 2, "unit": "EL" }
    ],
    "nutrition": {
      "calories": 631,
      "protein": 29,
      "carbs": 13,
      "fat": 48
    },
    "steps": [
      "Drumsticks marinieren und im Ofen bei 220 Grad 35-40 Min. braten.",
      "Chinakohl mit Joghurt, Mayo und Erdnüssen zu einem Salat verarbeiten und dazu servieren."
    ]
  },
  {
    "name": "Rindersteaks mit Broccoli-Linsen-Gemüse",
    "ingredients": [
      { "name": "Parmesan", "amount": 30, "unit": "g" },
      { "name": "Broccoli", "amount": 300, "unit": "g" },
      { "name": "Kirschtomaten", "amount": 120, "unit": "g" },
      { "name": "gegarte Linsen", "amount": 180, "unit": "g" },
      { "name": "Rinder-Minutensteaks", "amount": 320, "unit": "g" }
    ],
    "nutrition": {
      "calories": 545,
      "protein": 54,
      "carbs": 25,
      "fat": 23
    },
    "steps": [
      "Steaks kurz scharf anbraten.",
      "Broccoli und Tomaten anbraten, Linsen unterheben.",
      "Mit Steaks und Parmesanspänen anrichten."
    ]
  },
  {
    "name": "Low-Carb-Strammer-Max",
    "ingredients": [
      { "name": "Eiweiß-Toastbrötchen", "amount": 130, "unit": "g" },
      { "name": "Eier", "amount": 4, "unit": "Stücke" },
      { "name": "geräucherter Schinkenaufschnitt", "amount": 100, "unit": "g" },
      { "name": "Gewürzgurken", "amount": 100, "unit": "g" }
    ],
    "nutrition": {
      "calories": 611,
      "protein": 38,
      "carbs": 11,
      "fat": 42
    },
    "steps": [
      "Brötchen toasten, mit Butter bestreichen und mit Schinken belegen.",
      "Spiegeleier braten, auf die Brote setzen und mit Gurken servieren."
    ]
  },
  {
    "name": "Kohlrabi-Tortilla",
    "ingredients": [
      { "name": "Kohlrabi", "amount": 450, "unit": "g" },
      { "name": "Lauch", "amount": 250, "unit": "g" },
      { "name": "Eier", "amount": 4, "unit": "Stücke" },
      { "name": "Manchego", "amount": 75, "unit": "g" }
    ],
    "nutrition": {
      "calories": 430,
      "protein": 27,
      "carbs": 9,
      "fat": 30
    },
    "steps": [
      "Kohlrabistifte in Öl anbraten, Lauch dazugeben.",
      "Mit verquirlten Eiern und Käse übergießen und stocken lassen."
    ]
  },
  {
    "name": "Marinierter Tofu mit Steckrübenstampf",
    "ingredients": [
      { "name": "Steckrübe", "amount": 600, "unit": "g" },
      { "name": "Tofu", "amount": 250, "unit": "g" },
      { "name": "Sojasauce", "amount": 3, "unit": "EL" },
      { "name": "Sesamöl", "amount": 4, "unit": "TL" }
    ],
    "nutrition": {
      "calories": 471,
      "protein": 24,
      "carbs": 20,
      "fat": 29
    },
    "steps": [
      "Steckrübe weich dünsten und stampfen.",
      "Tofu marinieren und anbraten. Mit Römersalatstreifen unter den Stampf heben."
    ]
  },
  {
    "name": "Laucheintopf mit Buletten",
    "ingredients": [
      { "name": "Kartoffeln", "amount": 200, "unit": "g" },
      { "name": "Lauch", "amount": 2, "unit": "Stücke" },
      { "name": "Hühnerbrühe", "amount": 1000, "unit": "ml" },
      { "name": "Schlagsahne", "amount": 200, "unit": "ml" },
      { "name": "Rinderhack", "amount": 500, "unit": "g" },
      { "name": "Meerrettich", "amount": 50, "unit": "g" }
    ],
    "nutrition": {
      "calories": 594,
      "protein": 35,
      "carbs": 14,
      "fat": 42
    },
    "steps": [
      "Gemüse in Brühe und Sahne garen und pürieren.",
      "Buletten aus Hack formen und braten. Mit dem Eintopf und Meerrettich servieren."
    ]
  }
];

// Globale Zustände
let ingredients = [];
let recipeSteps = [];
let allRecipes = [];
let currentShoppingList = [];
const checkedItems = new Set(); // Abgehakte Zutaten werden nicht an Bring! gesendet
let editingRecipeId = null;
let importedRecipe = null; // Quelle, Portionen und Zeit eines per Link importierten Rezepts
let savedImage = null; // Bild des Rezepts, das gerade bearbeitet wird
let editedImage = null; // Bild, das beim Öffnen zum Bearbeiten gespeichert war
let newImage = null; // Neu ausgewähltes Bild als Data-URL, noch nicht hochgeladen
let formSession = 0; // Zählt hoch, sobald das Formular ein anderes Rezept zeigt
let userLists = [];
let recipeLink = null; // Rezept aus der Adresse, das nach dem Laden geöffnet wird
const days = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const dayIds = days.map(day => day.toLowerCase());

// ANMELDUNG
// Rezepte und Wochenplan werden erst geladen, wenn das Konto freigeschaltet ist.
const loginButtons = ["btn-login", "btn-login-retry", "btn-login-switch"].map(id => document.getElementById(id));
let anonymousToken = null; // Frühere anonyme Anmeldung dieses Geräts, deren Einstellungen umziehen

function showLogin(message, buttons = []) {
  stopData();
  switchView("login");
  document.getElementById("menu-btn").classList.add("hidden");
  document.getElementById("login-status").textContent = message;
  loginButtons.forEach(btn => btn.classList.toggle("hidden", !buttons.includes(btn.id)));
}

async function openApp(user) {
  let isOwner;
  showLogin("Anmeldung wird geprüft...");
  try {
    const token = await anonymousToken;
    // Der Eintrag fehlt beim ersten Mal. Dann prüft die Funktion das Konto und legt ihn an.
    const member = await getDoc(doc(db, "members", user.uid)).catch(() => null);
    isOwner = member?.data()?.owner;
    if (token || !member?.exists()) {
      const { data } = await httpsCallable(functions, "claimAccess")({ anonymousToken: token });
      isOwner = data.owner;
    }
    anonymousToken = null;
  } catch (err) {
    console.error(err);
    if (auth.currentUser !== user) return;
    const denied = err.code === "functions/permission-denied";
    if (denied) await writeRecipeCache(null);
    showLogin(denied ? err.message : "Die Anmeldung konnte nicht geprüft werden. Prüfe deine Internetverbindung und versuche es noch einmal.",
      denied ? ["btn-login-switch"] : ["btn-login-retry", "btn-login-switch"]);
    return;
  }
  if (auth.currentUser !== user) return;
  document.getElementById("settings-account").textContent = user.email;
  document.getElementById("menu-btn").classList.remove("hidden");
  switchView("home");
  startData();
  loadSettings();
  document.getElementById("invites-box").classList.toggle("hidden", !isOwner);
  if (isOwner) updateInvites();
}

recipeLink = readRecipeLink();
onAuthStateChanged(auth, (user) => {
  if (user && !user.isAnonymous) openApp(user);
  else showLogin("Melde dich an, um deine Rezepte zu sehen.", ["btn-login"]);
});

document.getElementById("btn-login").onclick = async () => {
  const btn = document.getElementById("btn-login");
  btn.disabled = true;
  // Nicht auf das Token warten, sonst blockiert der Browser das Anmeldefenster
  if (auth.currentUser?.isAnonymous) anonymousToken = auth.currentUser.getIdToken().catch(() => null);
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    await signInWithPopup(auth, provider);
  } catch (err) {
    console.error(err);
    const messages = {
      "auth/popup-closed-by-user": "Die Anmeldung wurde abgebrochen.",
      "auth/cancelled-popup-request": "Die Anmeldung wurde abgebrochen.",
      "auth/popup-blocked": "Dein Browser hat das Anmeldefenster blockiert. Erlaube Pop-ups für diese Seite und versuche es noch einmal.",
      "auth/operation-not-allowed": "Die Google-Anmeldung ist in Firebase noch nicht eingeschaltet."
    };
    showLogin(messages[err.code] || "Die Anmeldung hat nicht geklappt. Bitte versuche es noch einmal.", ["btn-login"]);
  } finally {
    btn.disabled = false;
  }
};

async function logout() {
  stopData();
  await writeRecipeCache(null);
  await signOut(auth);
  location.reload(); // Räumt alles weg, was noch von diesem Konto angezeigt wird
}

document.getElementById("btn-login-retry").onclick = () => openApp(auth.currentUser);
document.getElementById("btn-login-switch").onclick = logout;
document.getElementById("nav-logout").onclick = logout;

// Einmaliger Auto-Import beim Start der App
async function runBulkImport() {
  for (const r of bulkRecipes) {
    try {
      await addDoc(collection(db, "recipes"), {
        name: r.name,
        ingredients: r.ingredients,
        nutrition: r.nutrition,
        steps: r.steps || [],
        authorId: auth.currentUser.uid,
        createdAt: new Date(),
        updatedAt: serverTimestamp()
      });
      console.log("Importiert:", r.name);
    } catch (e) {
      console.error("Fehler bei:", r.name, e);
    }
  }
  console.log("Bulk-Import abgeschlossen!");
}

// Multi-Screen Navigation
const dropdownMenu = document.getElementById("dropdown-menu");
const views = {
  login: document.getElementById("view-login"),
  home: document.getElementById("view-home"),
  create: document.getElementById("view-create"),
  recipes: document.getElementById("view-recipes"),
  plan: document.getElementById("view-weekly-plan"),
  shopping: document.getElementById("view-shopping-list"),
  settings: document.getElementById("view-settings"),
  detail: document.getElementById("view-recipe-detail"),
  assistant: document.getElementById("view-assistant")
};
const planDialog = document.getElementById("plan-dialog");
const cookDialog = document.getElementById("cook-dialog");
const pickerDialog = document.getElementById("picker-dialog");
let detailOrigin = "plan"; // Ansicht, zu der "Zurück" in den Rezept-Details führt

document.getElementById("menu-btn").onclick = () => dropdownMenu.classList.toggle("hidden");

function switchView(activeKey) {
  Object.keys(views).forEach(key => {
    if (key === activeKey) views[key].classList.remove("hidden");
    else views[key].classList.add("hidden");
  });
  dropdownMenu.classList.add("hidden");
  // Ein Direktlink kann die Ansicht wechseln, während eine Auswahl offen ist
  planDialog.close();
  pickerDialog.close();
  cookDialog.close();
  if (activeKey !== "login" && activeKey !== "home") clearRecipeLink();
  if (activeKey === "shopping") {
    renderBringListSelect();
    generateShoppingList();
  }
}

const goHome = () => { if (auth.currentUser && views.login.classList.contains("hidden")) switchView("home"); };
document.getElementById("nav-title").onclick = goHome;
document.getElementById("nav-home").onclick = goHome;
document.getElementById("home-assistant").onclick = () => switchView("assistant");
document.getElementById("home-shopping").onclick = () => { showWeek(thisWeek()); switchView("shopping"); };
document.getElementById("home-plan").onclick = () => { showWeek(thisWeek()); switchView("plan"); };
document.getElementById("nav-create").onclick = () => { resetForm(); switchView("create"); };
document.getElementById("nav-recipes").onclick = () => switchView("recipes");
document.getElementById("nav-plan").onclick = () => switchView("plan");
document.getElementById("nav-shopping").onclick = () => switchView("shopping");
document.getElementById("nav-settings").onclick = () => switchView("settings");
document.getElementById("nav-assistant").onclick = () => switchView("assistant");
document.getElementById("back-to-plan").onclick = () => switchView(detailOrigin);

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

// ZUTATEN VERWALTEN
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
    btn.textContent = "−"; 
    btn.className = "text-red-500 font-bold px-1 hover:text-red-700";
    btn.onclick = () => { ingredients.splice(index, 1); renderIngredients(); };
    li.appendChild(btn);
    listUI.appendChild(li);
  });
}

document.getElementById("add-ing").addEventListener("click", () => {
  const name = document.getElementById("ing-name").value.trim();
  const amount = parseFloat(document.getElementById("amount").value) || 0;
  const unit = document.getElementById("unit").value;
  if (name) {
    ingredients.push({ name, amount, unit });
    renderIngredients();
    document.getElementById("ing-name").value = "";
    document.getElementById("amount").value = "";
    document.getElementById("ing-name").focus();
  }
});

// ARBEITSSCHRITTE VERWALTEN
function renderSteps() {
  const stepsUI = document.getElementById("steps-list");
  stepsUI.innerHTML = "";
  recipeSteps.forEach((step, index) => {
    const li = document.createElement("li");
    li.className = "flex justify-between items-center bg-white border border-amber-100 p-2 rounded-lg text-xs text-gray-700 shadow-sm gap-2";
    const text = document.createElement("span");
    text.className = "flex-1";
    text.textContent = step;
    li.appendChild(text);
    const btn = document.createElement("button");
    btn.textContent = "−";
    btn.className = "text-red-500 font-bold px-1 hover:text-red-700";
    btn.onclick = () => { recipeSteps.splice(index, 1); renderSteps(); };
    li.appendChild(btn);
    stepsUI.appendChild(li);
  });
}

document.getElementById("add-step").addEventListener("click", () => {
  const stepText = document.getElementById("step-text").value.trim();
  if (stepText) {
    recipeSteps.push(stepText);
    renderSteps();
    document.getElementById("step-text").value = "";
    document.getElementById("step-text").focus();
  }
});

// BILD VERWALTEN
const MAX_IMAGE_EDGE = 1200; // Längste Seite in Pixeln, Handyfotos sind viel größer

const safeUrl = (image) => image?.url?.startsWith("https://") ? image.url : "";
const imageUrl = (recipe) => safeUrl(recipe.image);

function renderImage() {
  const src = newImage || imageUrl({ image: savedImage });
  const preview = document.getElementById("image-preview");
  if (src) preview.src = src;
  else preview.removeAttribute("src");
  preview.classList.toggle("hidden", !src);
  document.getElementById("image-remove").classList.toggle("hidden", !src);
}

function setFormImage(image) {
  formSession++;
  savedImage = image || null;
  newImage = null;
  document.getElementById("image-file").value = "";
  document.getElementById("image-status").textContent = "";
  renderImage();
}

// Verkleinert ein Foto auf dem Gerät und gibt es als JPEG-Data-URL zurück
async function shrinkImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // JPEG kennt keine Transparenz
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

document.getElementById("image-file").onchange = async (e) => {
  const input = e.target;
  const file = input.files[0];
  if (!file) return;
  const status = document.getElementById("image-status");
  const saveBtn = document.getElementById("save");
  const session = formSession;
  input.disabled = true;
  saveBtn.disabled = true; // Sonst würde ohne das neue Bild gespeichert
  status.textContent = "Bild wird vorbereitet...";
  try {
    const image = await shrinkImage(file);
    if (session !== formSession) return;
    newImage = image;
    status.textContent = "";
    renderImage();
  } catch (err) {
    console.error(err);
    if (session === formSession) status.textContent = "Dieses Bild kann nicht gelesen werden. Bitte nimm ein JPG oder PNG.";
  } finally {
    input.disabled = false;
    input.value = "";
    saveBtn.disabled = false;
  }
};

document.getElementById("image-remove").onclick = () => {
  if (newImage) newImage = null; // Zuerst nur die neue Auswahl verwerfen
  else savedImage = null;
  document.getElementById("image-status").textContent = "";
  renderImage();
};

// Löscht eine Bilddatei. Scheitert das, bleibt nur eine unbenutzte Datei liegen.
async function deleteImageFile(image) {
  if (!image?.path) return;
  try {
    await httpsCallable(functions, "deleteRecipeImage")({ path: image.path });
  } catch (err) { console.error("Bilddatei nicht gelöscht:", err); }
}

function resetForm() {
  editingRecipeId = null;
  editedImage = null;
  setFormImage(null);
  document.getElementById("form-title").textContent = "Neues Rezept anlegen";
  document.getElementById("save").textContent = "In Cloud speichern";
  document.getElementById("title").value = "";
  document.getElementById("calories").value = "";
  document.getElementById("protein").value = "";
  document.getElementById("carbs").value = "";
  document.getElementById("fat").value = "";
  ingredients = [];
  recipeSteps = [];
  renderIngredients();
  renderSteps();
  setImportedRecipe(null);
  document.getElementById("import-box").classList.remove("hidden");
}

// REZEPT PER LINK IMPORTIEREN
function setImportedRecipe(recipe) {
  importedRecipe = recipe;
  const servings = recipe?.servings;
  document.getElementById("import-servings").value = servings || "";
  document.getElementById("import-servings-row").classList.toggle("hidden", !servings);
  // Ohne Angabe auf der Rezeptseite lässt sich die Zahl bei den Zutaten eintragen
  document.getElementById("servings-row").classList.toggle("hidden", Boolean(servings));
  document.getElementById("servings").value = "";
  const time = document.getElementById("import-time");
  time.textContent = recipe?.time ? `⏱ ${recipe.time}` : "";
  time.classList.toggle("hidden", !recipe?.time);
}

// Bereitet das Foto der Rezeptseite wie ein selbst ausgewähltes vor. Hochgeladen wird es erst beim Speichern.
async function readImportedImage(image) {
  if (!image) return null;
  try {
    const response = await fetch(`data:${image.type};base64,${image.data}`);
    return await shrinkImage(await response.blob());
  } catch (err) {
    console.error("Foto der Rezeptseite nicht lesbar:", err);
    return null;
  }
}

// Manche Seiten geben ihr Foto nur Browsern. Dann zeigt die App es direkt von dort an.
async function checkLinkedImage(url) {
  if (!safeUrl({ url })) return null;
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
    return { url };
  } catch (err) {
    console.error("Foto der Rezeptseite nicht erreichbar:", err);
    return null;
  }
}

document.getElementById("import-form").onsubmit = async (e) => {
  e.preventDefault();
  const input = document.getElementById("import-url");
  const btn = document.getElementById("btn-import");
  // Beim Teilen am Handy steht oft noch Text vor dem Link
  const text = input.value.trim();
  const url = text.match(/https?:\/\/\S+/i)?.[0] || (/^[^\s/]+\.[^\s]+$/.test(text) ? `https://${text}` : "");
  if (!url) return alert("Bitte füge einen Link zu einem Rezept ein!");
  const hasInput = document.getElementById("title").value || ingredients.length > 0 || recipeSteps.length > 0 || newImage || savedImage;
  if (hasInput && !confirm("Der Import ersetzt deine bisherigen Eingaben. Fortfahren?")) return;
  const session = formSession;
  try {
    btn.disabled = true;
    btn.textContent = "Lade...";
    const { data } = await httpsCallable(functions, "importRecipe")({ url });
    const image = await readImportedImage(data.image);
    const linkedImage = image ? null : await checkLinkedImage(data.imageUrl);
    if (session !== formSession) return; // Inzwischen zeigt das Formular ein anderes Rezept
    document.getElementById("title").value = data.name;
    ["calories", "protein", "carbs", "fat"].forEach(field => {
      document.getElementById(field).value = data.nutrition[field] || "";
    });
    ingredients = data.ingredients;
    recipeSteps = data.steps;
    renderIngredients();
    renderSteps();
    setImportedRecipe({ sourceUrl: data.sourceUrl, servings: data.servings, time: data.time });
    setFormImage(linkedImage);
    newImage = image;
    renderImage();
    if (!image) {
      document.getElementById("image-status").textContent = [
        data.imageError,
        linkedImage
          ? "Das Foto wird direkt von der Rezeptseite angezeigt und nicht in deiner App gespeichert."
          : "Kein Foto übernommen. Du kannst selbst eins auswählen."
      ].filter(Boolean).join(" ");
    }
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
  ingredients.forEach(ing => { ing.amount *= servings / importedRecipe.servings; });
  importedRecipe.servings = servings;
  renderIngredients();
};

// REZEPTE AUS EINER DATEI IMPORTIEREN
const IMPORT_BATCH_SIZE = 100; // Firestore erlaubt höchstens 500 Schreibvorgänge auf einmal
const nameKey = (name) => String(name || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const numberOrNull = (value) => Number.isFinite(value) && value >= 0 ? value : null;

// Übernimmt nur die Felder, die die App kennt, null bei unvollständigen Rezepten
function readFileRecipe(r) {
  const name = typeof r?.name === "string" ? r.name.trim() : "";
  const ings = (Array.isArray(r?.ingredients) ? r.ingredients : [])
    .filter(ing => typeof ing?.name === "string" && ing.name.trim())
    .map(ing => ({ name: ing.name.trim(), amount: roundAmount(numberOrNull(ing.amount) || 0), unit: String(ing.unit || "") }));
  if (!nameKey(name) || ings.length === 0) return null;
  const n = r.nutrition || {};
  return {
    name,
    ingredients: ings,
    steps: (Array.isArray(r.steps) ? r.steps : []).filter(step => typeof step === "string" && step.trim()),
    nutrition: { calories: numberOrNull(n.calories), protein: numberOrNull(n.protein), carbs: numberOrNull(n.carbs), fat: numberOrNull(n.fat) },
    ...(r.servings > 0 && { servings: r.servings }),
    ...(typeof r.time === "string" && r.time && { time: r.time }),
    ...(typeof r.source === "string" && r.source && { source: r.source })
  };
}

document.getElementById("import-file").onchange = async (e) => {
  const input = e.target;
  const file = input.files[0];
  if (!file) return;
  const status = document.getElementById("import-file-status");
  let saved = 0;
  input.disabled = true;
  try {
    status.textContent = "Datei wird geprüft...";
    let data;
    try { data = JSON.parse(await file.text()); } catch { data = null; }
    if (!Array.isArray(data)) throw new Error("Das ist keine gültige Rezeptdatei.");

    // Vorhandene Namen überspringen, damit ein zweiter Import nichts verdoppelt
    const existing = existingRecipes();
    const names = new Set(existing.map(r => nameKey(r.name || r.title)));
    const withoutTime = new Map(existing.filter(r => !r.time).map(r => [nameKey(r.name || r.title), doc(db, "recipes", r.id)]));
    const recipes = [];
    const missingTimes = []; // Früher importierte Rezepte, denen nur die Zubereitungszeit fehlt
    let duplicates = 0;
    let invalid = 0;
    data.forEach(entry => {
      const recipe = readFileRecipe(entry);
      if (!recipe) { invalid++; return; }
      if (names.has(nameKey(recipe.name))) {
        duplicates++;
        const ref = withoutTime.get(nameKey(recipe.name));
        if (ref && recipe.time) missingTimes.push({ ref, time: recipe.time });
        return;
      }
      names.add(nameKey(recipe.name));
      recipes.push(recipe);
    });
    const skipped = [
      duplicates && `${duplicates} schon vorhanden`,
      invalid && `${invalid} unvollständig`
    ].filter(Boolean).join(", ");
    const skippedText = skipped ? ` Übersprungen: ${skipped}.` : "";
    if (missingTimes.length > 0 && confirm(`Bei ${missingTimes.length} vorhandenen Rezepten die Zubereitungszeit ergänzen? Sonst ändert sich an ihnen nichts.`)) {
      for (let i = 0; i < missingTimes.length; i += IMPORT_BATCH_SIZE) {
        status.textContent = `Zeiten werden ergänzt, ${i} von ${missingTimes.length}...`;
        const batch = writeBatch(db);
        missingTimes.slice(i, i + IMPORT_BATCH_SIZE).forEach(({ ref, time }) => batch.update(ref, { time, updatedAt: serverTimestamp() }));
        await batch.commit();
      }
      showToast(`${missingTimes.length} Zubereitungszeiten ergänzt!`);
    }
    if (recipes.length === 0) {
      status.textContent = `Keine neuen Rezepte gefunden.${skippedText}`;
      return;
    }
    if (!confirm(`${recipes.length} neue Rezepte in die Datenbank übernehmen?${skippedText}`)) {
      status.textContent = "Import abgebrochen.";
      return;
    }

    const start = Date.now();
    for (let i = 0; i < recipes.length; i += IMPORT_BATCH_SIZE) {
      status.textContent = `${saved} von ${recipes.length} gespeichert...`;
      const batch = writeBatch(db);
      const part = recipes.slice(i, i + IMPORT_BATCH_SIZE);
      part.forEach((recipe, j) => {
        batch.set(doc(collection(db, "recipes")), {
          ...recipe,
          authorId: auth.currentUser.uid,
          // Die Liste zeigt Neues zuerst, so bleibt die Reihenfolge der Datei erhalten
          createdAt: new Date(start - i - j),
          updatedAt: serverTimestamp()
        });
      });
      await batch.commit();
      saved += part.length;
    }
    status.textContent = `${saved} Rezepte importiert.${skippedText}`;
    showToast(`${saved} Rezepte importiert!`);
  } catch (err) {
    console.error(err);
    status.textContent = saved > 0
      ? `Abgebrochen nach ${saved} Rezepten: ${err.message} Wähle die Datei noch einmal aus, um den Rest zu übernehmen.`
      : `Import nicht möglich: ${err.message}`;
  } finally {
    input.disabled = false;
    input.value = "";
  }
};

// BILDER ZU VORHANDENEN REZEPTEN IMPORTIEREN
// Aufbau der Bilderdatei: 8 Zeichen Kennung, Länge des Verzeichnisses (4 Byte,
// Little Endian), Verzeichnis als JSON, danach alle JPEGs hintereinander.
// Verzeichnis: [{ name, image: [Start, Länge], pageImage: [Start, Länge] }]
const IMAGE_FILE_MAGIC = "REZBILD1";
const IMAGE_BATCH_SIZE = 10; // Rezepte, die gemeinsam hochgeladen und gespeichert werden

async function readImageFile(file) {
  const invalid = new Error("Das ist keine gültige Bilderdatei.");
  if (await file.slice(0, 8).text() !== IMAGE_FILE_MAGIC) throw invalid;
  const length = new DataView(await file.slice(8, 12).arrayBuffer()).getUint32(0, true);
  const start = 12 + length;
  let entries;
  try { entries = JSON.parse(await file.slice(12, start).text()); } catch { throw invalid; }
  const isComplete = entries.every(entry => ["image", "pageImage"].every(field =>
    !entry[field] || start + entry[field][0] + entry[field][1] <= file.size));
  if (!isComplete) throw new Error("Die Bilderdatei ist unvollständig. Bitte lade sie noch einmal herunter.");
  return { entries, blob: ([offset, size]) => file.slice(start + offset, start + offset + size) };
}

const toBase64 = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result.split(",")[1]);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

document.getElementById("import-images").onchange = async (e) => {
  const input = e.target;
  const file = input.files[0];
  if (!file) return;
  const status = document.getElementById("import-images-status");
  let saved = 0;
  input.disabled = true;
  try {
    status.textContent = "Datei wird geprüft...";
    const { entries, blob } = await readImageFile(file);
    const byName = new Map(existingRecipes().map(r => [nameKey(r.name || r.title), r]));

    // Nur fehlende Bilder ergänzen. So bleiben eigene Bilder erhalten, und nach
    // einem Abbruch macht ein zweiter Versuch dort weiter, wo der erste aufhörte.
    const jobs = [];
    let missing = 0;
    entries.forEach(entry => {
      const recipe = byName.get(nameKey(entry.name));
      if (!recipe) { missing++; return; }
      const fields = ["image", "pageImage"].filter(field => entry[field] && !recipe[field]);
      if (fields.length > 0) jobs.push({ entry, fields, ref: doc(db, "recipes", recipe.id) });
    });
    const missingText = missing ? ` Übersprungen: ${missing} ohne passendes Rezept.` : "";
    if (jobs.length === 0) {
      status.textContent = `Keine fehlenden Bilder gefunden.${missingText}`;
      return;
    }
    if (!confirm(`Bilder zu ${jobs.length} Rezepten hochladen? Bitte lass die App so lange geöffnet.${missingText}`)) {
      status.textContent = "Import abgebrochen.";
      return;
    }

    const upload = httpsCallable(functions, "uploadRecipeImage");
    for (let i = 0; i < jobs.length; i += IMAGE_BATCH_SIZE) {
      status.textContent = `${saved} von ${jobs.length} Rezepten bebildert...`;
      const part = jobs.slice(i, i + IMAGE_BATCH_SIZE);
      const uploads = await Promise.allSettled(part.flatMap(({ entry, fields, ref }) => fields.map(async field => {
        const { data } = await upload({ image: await toBase64(blob(entry[field])) });
        return { ref, field, data };
      })));
      const done = uploads.filter(u => u.status === "fulfilled").map(u => u.value);
      try {
        const failed = uploads.find(u => u.status === "rejected");
        if (failed) {
          console.error(failed.reason);
          throw new Error("Ein Bild konnte nicht hochgeladen werden.");
        }
        const batch = writeBatch(db);
        done.forEach(({ ref, field, data }) => batch.update(ref, {
          [field]: data,
          authorId: auth.currentUser.uid,
          updatedAt: serverTimestamp()
        }));
        await batch.commit();
      } catch (err) {
        await Promise.all(done.map(({ data }) => deleteImageFile(data)));
        throw err;
      }
      saved += part.length;
    }
    status.textContent = `${saved} Rezepte bebildert.${missingText}`;
    showToast(`${saved} Rezepte bebildert!`);
  } catch (err) {
    console.error(err);
    status.textContent = saved > 0
      ? `Abgebrochen nach ${saved} Rezepten: ${err.message} Wähle die Datei noch einmal aus, um den Rest zu übernehmen.`
      : `Import nicht möglich: ${err.message}`;
  } finally {
    input.disabled = false;
    input.value = "";
  }
};

// Aus "2023-06.pdf, Seite 10" wird "Heft 6/2023, Seite 10 im Scan". Die Seite
// zählt im PDF, die im Heft gedruckte Seitenzahl weicht davon ab.
function readSource(recipe) {
  const [, file, page] = /^(.+)\.pdf, Seite (\d+)$/.exec(recipe.source || "") || [];
  if (!file) return null;
  const [, year, issue] = /^(\d{4})-(\d{2})$/.exec(file) || [];
  return { file, page, isIssue: Boolean(year), label: year ? `Heft ${Number(issue)}/${year}` : `Scan „${file}“` };
}

function sourceText(recipe) {
  const source = readSource(recipe);
  if (!source) return recipe.source ? `Quelle: ${recipe.source}` : "";
  return `Quelle: ${source.label}, Seite ${source.page}${source.isIssue ? " im Scan" : ""}`;
}

// SUCHE UND FILTER
// Durchsucht nur die schon geladenen Rezepte und kostet keine Firestore-Zugriffe.

// Klein, ohne Umlaute und Akzente, wie normalize() in functions/src/recipeSearch.ts
const normalizeText = (text) => String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss");

// Suchwörter, die sonst zu viel oder zu wenig träfen: "Lauch" steckt auch in
// "Knoblauch", "Kuchen" ohne Umlaute auch in "küchenfertig".
const SPECIAL_TERMS = [
  [/^ei(er)?$/, /\bei\b|(\b|wachtel|huhner|senf|spiegel|ruhr)eier\b|\beigelb/],
  [/^lauch$/, /\blauch|fruhlingslauch/],
  [/^nuss(e)?$/, /(\b|wal|hasel|erd|pekan|para|macadamia)nuss/],
  [/^wein$/, /\bwein\b|(rot|weiss|port|reis)wein\b/],
  [/^apfel$/, /\bapfel(?!essig)/],
  [/^reis$/, /\breis(?!essig|wein|sirup)|reis\b/],
  [/^kuchen$/, /kuchen(?!fertig)/],
  [/^kurbis(se)?$/, /kurbis(?!kern)/],
  [/^paprika$/, /paprika(?!pulver)/],
  [/^butter$/, /butter(?!nuss)/]
];

// Macht aus einem Suchwort ein Muster für Text aus normalizeText()
function termPattern(term) {
  const special = SPECIAL_TERMS.find(([word]) => word.test(term));
  if (special) return special[1];
  // Kurze Wörter nur am Wortrand, sonst träfe "Reis" auch "Preiselbeeren"
  if (term.length < 5) return new RegExp(`\\b${term}|${term}\\b`);
  // Einzahl und Mehrzahl gleich behandeln: Tomaten/Tomate
  const stem = term.replace(/(en|n|e|s)$/, "");
  return new RegExp(stem.length < 5 ? `${term}|${stem}(en|n|e|s)?\\b` : stem);
}

// Suchwörter bestehen nur aus Buchstaben, Ziffern und Bindestrichen
const searchPatterns = (text) => normalizeText(text)
  .split(/[^\p{L}\p{N}-]+/u)
  .map(term => term.replace(/^-+|-+$/g, ""))
  .filter(term => term && !["mit", "und"].includes(term))
  .map(termPattern);

// Liest eine Dauer wie "30 Minuten" oder "1:15 Stunden" in Minuten, null ohne lesbare Zeit
function readDuration(text) {
  const match = text.match(/(\d+)(?::(\d+))?\s*([¼½¾])?\s*(mi|st|h\b)/);
  if (!match) return null;
  const fraction = { "¼": 15, "½": 30, "¾": 45 }[match[3]] || 0;
  return match[4] === "mi" ? Number(match[1]) : Number(match[1]) * 60 + Number(match[2] || 0) + fraction;
}

// Liest Angaben wie "30 Minuten plus Kühlzeit" oder "20 Minuten plus 40 Minuten Garzeit",
// wie parseMinutes() in functions/src/recipeSearch.ts. null ohne lesbare Zeit
function readTime(recipe) {
  const text = normalizeText(recipe.time);
  const parts = text.split(/\+|\bpl?us/);
  const durations = parts.map(readDuration);
  const minutes = durations.find(duration => duration !== null);
  if (minutes === undefined) return null;
  const isUnclear = durations.includes(null) || (parts.length === 1 && text.includes("zeit"));
  return {
    minutes, // Ohne zusätzliche Gar-, Kühl- oder Wartezeit
    total: isUnclear ? null : durations.reduce((sum, duration) => sum + duration, 0) // null bei Zusatzzeit unbekannter Länge
  };
}

const issueKey = (recipe) => {
  const source = readSource(recipe);
  if (source) return `pdf:${source.file}`;
  return recipe.sourceUrl ? "link" : "other";
};

// Baut Suchfeld und Filter in "root" ein. "onChange" läuft nach jeder Eingabe.
function createRecipeFilter(root, onChange) {
  root.innerHTML = `
    <input type="search" autocomplete="off" aria-label="Nach Name oder Zutaten suchen" placeholder="🔍 Name oder Zutaten, z. B. Lachs Spinat" class="w-full px-4 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400 text-base sm:text-sm mb-3">
    <div class="grid grid-cols-2 gap-2 text-xs font-semibold text-gray-700">
      <label>Zeit
        <select class="filter-time w-full mt-1 px-2 py-2 border rounded-lg bg-white text-base sm:text-sm font-normal">
          <option value="">Beliebig</option>
          <option value="15">bis 15 Minuten</option>
          <option value="20">bis 20 Minuten</option>
          <option value="30">bis 30 Minuten</option>
          <option value="45">bis 45 Minuten</option>
          <option value="60">bis 1 Stunde</option>
        </select>
      </label>
      <label>Heft
        <select class="filter-issue w-full mt-1 px-2 py-2 border rounded-lg bg-white text-base sm:text-sm font-normal"><option value="">Alle</option></select>
      </label>
    </div>
    <label class="filter-extra-row hidden mt-3 text-xs text-gray-700">
      <input type="checkbox" class="mr-1 align-middle">
      Auch mit zusätzlicher Gar-, Kühl- oder Wartezeit
    </label>
    <div class="flex justify-between items-center gap-2 mt-3 mb-3 min-h-[28px]">
      <p role="status" class="text-xs text-gray-500"></p>
      <button class="hidden flex-shrink-0 text-xs bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1.5 rounded-full font-bold">Zurücksetzen</button>
    </div>`;
  const searchInput = root.querySelector('input[type="search"]');
  const timeFilter = root.querySelector(".filter-time");
  const issueFilter = root.querySelector(".filter-issue");
  const extraRow = root.querySelector(".filter-extra-row");
  const extraFilter = extraRow.querySelector("input");
  const countText = root.querySelector('[role="status"]');
  const resetBtn = root.querySelector("button");

  searchInput.oninput = onChange;
  [timeFilter, extraFilter, issueFilter].forEach(input => { input.onchange = onChange; });
  resetBtn.onclick = () => {
    searchInput.value = "";
    timeFilter.value = "";
    extraFilter.checked = false;
    issueFilter.value = "";
    onChange();
  };

  function findRecipes() {
    const patterns = searchPatterns(searchInput.value);
    const maxMinutes = Number(timeFilter.value);
    const matches = allRecipes.filter(recipe => {
      if (issueFilter.value && issueKey(recipe) !== issueFilter.value) return false;
      if (patterns.length === 0) return true;
      const text = normalizeText([recipe.name || recipe.title, ...(recipe.ingredients || []).map(ing => ing.name)].join(" | "));
      return patterns.every(pattern => pattern.test(text));
    });
    if (!maxMinutes) return { recipes: matches, withoutTime: 0 };
    return {
      recipes: matches.filter(recipe => {
        const time = readTime(recipe);
        if (!time) return false;
        const isReady = time.total !== null && time.total <= maxMinutes;
        return isReady || (extraFilter.checked && time.minutes <= maxMinutes);
      }),
      withoutTime: matches.filter(recipe => !readTime(recipe)).length
    };
  }

  return {
    searchInput,

    // Bietet nur Hefte an, zu denen es Rezepte gibt, das neueste zuerst
    renderIssues() {
      const groups = new Map();
      allRecipes.forEach(recipe => {
        const key = issueKey(recipe);
        if (!groups.has(key)) groups.set(key, { key, source: readSource(recipe) });
      });
      const rank = ({ key, source }) => source ? (source.isIssue ? 0 : 1) : key === "link" ? 2 : 3;
      const selected = issueFilter.value;
      issueFilter.innerHTML = '<option value="">Alle</option>';
      [...groups.values()]
        .sort((a, b) => rank(a) - rank(b) || (a.key < b.key ? 1 : -1))
        .forEach(({ key, source }) => {
          const label = source ? source.label : key === "link" ? "Per Link importiert" : "Ohne Heft";
          issueFilter.add(new Option(label, key));
        });
      issueFilter.value = groups.has(selected) ? selected : "";
    },

    // Liefert die Treffer und zeigt ihre Anzahl an
    apply() {
      const { recipes, withoutTime } = findRecipes();
      const isFiltered = Boolean(searchInput.value.trim() || timeFilter.value || issueFilter.value);
      const total = `${allRecipes.length} ${allRecipes.length === 1 ? "Rezept" : "Rezepte"}`;
      countText.textContent = [
        isFiltered ? `${recipes.length} von ${allRecipes.length} Rezepten` : total,
        withoutTime > 0 && `${withoutTime} ohne Zeitangabe ausgeblendet`
      ].filter(Boolean).join(", ");
      resetBtn.classList.toggle("hidden", !isFiltered);
      extraRow.classList.toggle("hidden", !timeFilter.value);
      return recipes;
    }
  };
}

const listFilter = createRecipeFilter(document.getElementById("recipes-filter"), () => {
  renderRecipesList();
  document.getElementById("recipes-display").scrollTop = 0;
});

// REZEPT-LISTE RENDERN
function renderRecipesList() {
  const displayDiv = document.getElementById("recipes-display");
  displayDiv.innerHTML = "";
  const filtered = listFilter.apply();

  if (filtered.length === 0) {
    displayDiv.innerHTML = `<p class="text-gray-400 text-sm italic">Keine Rezepte gefunden.</p>`;
    return;
  }

  filtered.forEach((recipe) => {
    const card = document.createElement("div");
    card.className = "bg-gray-50 p-4 rounded-xl border border-gray-100 shadow-sm";
    const title = document.createElement("h4");
    title.className = "font-bold text-gray-800 text-sm mb-2";
    title.textContent = recipe.name || recipe.title || "Unbenanntes Rezept";
    card.appendChild(title);
    if (imageUrl(recipe)) {
      const img = document.createElement("img");
      img.loading = "lazy"; // Vor src setzen, sonst laden alle Bilder sofort
      img.src = imageUrl(recipe);
      img.alt = "";
      img.className = "w-full h-40 object-cover rounded-lg mb-2 bg-gray-200";
      card.appendChild(img);
    }
    if (recipe.time) {
      const time = document.createElement("p");
      time.className = "text-[11px] text-gray-500 mb-1";
      time.textContent = `⏱ ${recipe.time}`;
      card.appendChild(time);
    }
    if (recipe.servings) {
      const servings = document.createElement("p");
      servings.className = "text-[11px] text-gray-500 mb-1";
      servings.textContent = `Zutaten für ${portionText(recipe.servings)}`;
      card.appendChild(servings);
    }
    
    // Zutaten-Anzeige
    const ingList = document.createElement("ul");
    ingList.className = "text-[11px] text-gray-600 list-disc list-inside space-y-0.5 mb-2";
    recipe.ingredients?.forEach(ing => {
      const li = document.createElement("li");
      li.textContent = `${ing.amount > 0 ? ing.amount : ""} ${ing.unit} ${ing.name}`;
      ingList.appendChild(li);
    });
    card.appendChild(ingList);

    // Arbeitsschritte-Vorschau oder Button
    if (recipe.steps && recipe.steps.length > 0) {
      const stepToggle = document.createElement("button");
      stepToggle.className = "text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg font-semibold block mb-3 hover:bg-amber-100";
      stepToggle.textContent = `📜 ${recipe.steps.length} Arbeitsschritte anzeigen`;
      stepToggle.onclick = () => showRecipeDetails(recipe);
      card.appendChild(stepToggle);
    }

    if (sourceText(recipe)) {
      const source = document.createElement("p");
      source.className = "text-[11px] text-gray-500 mb-3";
      source.textContent = sourceText(recipe);
      card.appendChild(source);
    }

    if (recipe.sourceUrl?.startsWith("https://")) {
      const link = document.createElement("a");
      link.href = recipe.sourceUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "inline-block mb-3 text-[11px] text-indigo-600 underline";
      link.textContent = "Zum Originalrezept";
      card.appendChild(link);
    }

    const btnContainer = document.createElement("div");
    btnContainer.className = "pt-2 border-t flex flex-wrap gap-2";

    const planBtn = document.createElement("button");
    planBtn.className = "w-full text-sm bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-2 rounded-lg font-semibold";
    planBtn.textContent = "📅 In den Wochenplan";
    planBtn.onclick = () => openPlanDialog(recipe);

    const editBtn = document.createElement("button");
    editBtn.className = "text-xs bg-gray-200 hover:bg-gray-300 text-gray-700 px-2.5 py-1 rounded font-medium";
    editBtn.textContent = "✏ Bearbeiten";
    editBtn.onclick = () => editRecipe(recipe);

    const delBtn = document.createElement("button");
    delBtn.className = "text-xs bg-red-100 hover:bg-red-200 text-red-600 px-2.5 py-1 rounded font-medium";
    delBtn.textContent = "🗑 Löschen";
    delBtn.onclick = () => deleteRecipe(recipe);

    btnContainer.appendChild(planBtn);
    btnContainer.appendChild(editBtn);
    btnContainer.appendChild(delBtn);
    card.appendChild(btnContainer);

    displayDiv.appendChild(card);
  });
}

// Aus dem Wochenplan geöffnet, zeigt die Ansicht die Mengen für die geplanten Portionen
function showRecipeDetails(recipe, { portions = recipe.servings, factor = 1 } = {}) {
  document.getElementById("detail-title").textContent = recipe.name || recipe.title;
  const img = document.getElementById("detail-image");
  img.removeAttribute("src"); // Nie kurz das Bild des vorigen Rezepts zeigen
  if (imageUrl(recipe)) img.src = imageUrl(recipe);
  img.classList.toggle("hidden", !imageUrl(recipe));
  const n = recipe.nutrition || {};
  document.getElementById("detail-nutrition").textContent = `${recipe.time ? '⏱ ' + recipe.time + ' | ' : ''}${n.calories ? n.calories + ' kcal | ' : ''}${n.protein ? 'E: ' + n.protein + 'g | ' : ''}${n.carbs ? 'KH: ' + n.carbs + 'g | ' : ''}${n.fat ? 'F: ' + n.fat + 'g' : ''}`;
  
  document.getElementById("detail-source").textContent = sourceText(recipe);
  const pageUrl = safeUrl(recipe.pageImage);
  const pageImg = document.getElementById("detail-page-image");
  pageImg.removeAttribute("src");
  if (pageUrl) pageImg.src = pageUrl;
  document.getElementById("detail-page-link").href = pageUrl || "#";
  document.getElementById("detail-page").classList.toggle("hidden", !pageUrl);

  document.getElementById("detail-ingredients-title").textContent = portions ? `Zutaten für ${portionText(portions)}:` : "Zutaten:";
  const stepsNote = document.getElementById("detail-steps-note");
  stepsNote.textContent = `Mengen im Text gelten für ${recipe.servings ? portionText(recipe.servings) : "das einfache Rezept"}.`;
  stepsNote.classList.toggle("hidden", factor === 1 || !recipe.steps?.length);
  const ingUI = document.getElementById("detail-ingredients");
  ingUI.innerHTML = "";
  recipe.ingredients?.forEach(ing => {
    const li = document.createElement("li");
    const amount = document.createElement("b");
    amount.textContent = `${ing.amount > 0 ? roundAmount(ing.amount * factor) : ""} ${ing.unit}`;
    li.append(amount, ` ${ing.name}`);
    ingUI.appendChild(li);
  });

  const stepsUI = document.getElementById("detail-steps");
  stepsUI.innerHTML = "";
  if (recipe.steps && recipe.steps.length > 0) {
    recipe.steps.forEach(step => {
      const li = document.createElement("li");
      li.className = "pl-1";
      li.textContent = step;
      stepsUI.appendChild(li);
    });
  } else {
    stepsUI.innerHTML = "<p class='italic text-gray-400'>Keine Arbeitsschritte hinterlegt.</p>";
  }
  cookRecipe = recipe;
  renderCookButton();

  detailOrigin = Object.keys(views).find(key => key !== "detail" && !views[key].classList.contains("hidden")) || detailOrigin;
  switchView("detail");
  window.scrollTo(0, 0);
}

// KOCHMODUS
// Zeigt das Rezept aus der Detailansicht bildschirmfüllend, einen Arbeitsschritt nach dem anderen.
let cookRecipe = null;
const cookSteps = new Map(); // Angefangene Rezepte (ID) und ihr Schritt, auch für mehrere Gerichte nebeneinander
let wakeLock = null;

const cookStep = () => Math.min(cookSteps.get(cookRecipe.id) || 0, cookRecipe.steps.length - 1);

function renderCookButton() {
  const btn = document.getElementById("detail-cook");
  const hasSteps = cookRecipe.steps?.length > 0;
  btn.classList.toggle("hidden", !hasSteps);
  if (hasSteps) btn.textContent = cookStep() > 0 ? `👩‍🍳 Weiterkochen ab Schritt ${cookStep() + 1}` : "👩‍🍳 Kochmodus starten";
}

function renderCookStep() {
  const step = cookStep();
  const count = cookRecipe.steps.length;
  document.getElementById("cook-count").textContent = `Schritt ${step + 1} von ${count}`;
  document.getElementById("cook-text").textContent = cookRecipe.steps[step];
  document.getElementById("cook-progress").replaceChildren(...cookRecipe.steps.map((_, i) => {
    const bar = document.createElement("span");
    bar.className = `h-1.5 flex-1 rounded-full ${i <= step ? "bg-emerald-600" : "bg-gray-200"}`;
    return bar;
  }));
  document.getElementById("cook-prev").disabled = step === 0;
  document.getElementById("cook-next").textContent = step === count - 1 ? "✓ Fertig" : "Weiter →";
  document.getElementById("cook-scroll").scrollTop = 0;
}

function openCookMode() {
  document.getElementById("cook-title").textContent = document.getElementById("detail-title").textContent;
  // Zutaten und Hinweis stehen schon mit den richtigen Mengen in der Detailansicht
  const ingredientItems = document.getElementById("detail-ingredients").cloneNode(true).children;
  document.getElementById("cook-ingredients-box").classList.toggle("hidden", ingredientItems.length === 0);
  document.getElementById("cook-ingredients-box").open = false;
  document.getElementById("cook-ingredients").replaceChildren(...ingredientItems);
  document.getElementById("cook-ingredients-title").textContent = document.getElementById("detail-ingredients-title").textContent.replace(/:$/, "");
  const note = document.getElementById("detail-steps-note");
  document.getElementById("cook-note").textContent = note.textContent;
  document.getElementById("cook-note").classList.toggle("hidden", note.classList.contains("hidden"));
  cookDialog.showModal();
  renderCookStep();
  keepScreenOn();
}

function moveCookStep(offset) {
  const step = cookStep() + offset;
  if (step < 0) return;
  if (step >= cookRecipe.steps.length) {
    cookSteps.delete(cookRecipe.id);
    cookDialog.close();
    return;
  }
  cookSteps.set(cookRecipe.id, step);
  renderCookStep();
}

// Der Bildschirm soll beim Kochen nicht ausgehen. Ältere Browser können das nicht,
// und im Stromsparmodus lehnt das Gerät es ab. Der Kochmodus geht auch ohne.
async function keepScreenOn() {
  try {
    const lock = await navigator.wakeLock?.request("screen");
    if (!lock) return;
    wakeLock?.release();
    wakeLock = lock;
    if (!cookDialog.open) releaseScreen(); // Inzwischen schon geschlossen
  } catch (err) {
    console.warn("Bildschirm bleibt nicht an:", err);
  }
}

function releaseScreen() {
  wakeLock?.release();
  wakeLock = null;
}

document.getElementById("detail-cook").onclick = openCookMode;
document.getElementById("cook-close").onclick = () => cookDialog.close();
document.getElementById("cook-prev").onclick = () => moveCookStep(-1);
document.getElementById("cook-next").onclick = () => moveCookStep(1);
cookDialog.addEventListener("close", () => {
  releaseScreen();
  renderCookButton();
});
// Beim Wechsel in eine andere App gibt der Browser die Sperre selbst frei
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && cookDialog.open) keepScreenOn();
});
document.addEventListener("keydown", (e) => {
  if (!cookDialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "ArrowLeft") moveCookStep(-1);
  // Die Taste soll den Kochmodus am Ende nicht versehentlich beenden
  if (e.key === "ArrowRight" && cookStep() < cookRecipe.steps.length - 1) moveCookStep(1);
});

// WOCHEN
// Jede Woche hat unter "weeklyPlan" ein eigenes Dokument, benannt nach ihrem Montag, etwa "2026-12-21".
// In "current" steht die Personenzahl für alle Wochen. Dort lag früher auch der eine Plan ohne Datum.
const PAST_WEEKS = 8; // So weit lässt sich zurückblättern, ältere Wochen werden nicht geladen
const planSettingsRef = doc(db, "weeklyPlan", "current");
const weekRef = (week) => doc(db, "weeklyPlan", week);
let planSettings = null; // null, solange noch nichts geladen ist
let weekPlans = null; // Pläne nach Montag
let chosenWeek = null; // null zeigt immer die laufende Woche, auch wenn die App über Sonntag offen bleibt

function weekDate(week, dayIndex = 0) {
  const [year, month, day] = week.split("-").map(Number);
  return new Date(year, month - 1, day + dayIndex);
}

function weekOf(date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - (date.getDay() + 6) % 7);
  return [monday.getFullYear(), monday.getMonth() + 1, monday.getDate()].map(n => String(n).padStart(2, "0")).join("-");
}

const thisWeek = () => weekOf(new Date());
const shiftWeek = (week, count) => weekOf(weekDate(week, count * 7));
const shownWeek = () => chosenWeek ?? thisWeek();
const shortDate = (date) => date.toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });
const weekRange = (week) => `${shortDate(weekDate(week))} – ${shortDate(weekDate(week, 6))}${weekDate(week, 6).getFullYear()}`;

function weekName(week) {
  const distance = Math.round((weekDate(week) - weekDate(thisWeek())) / (7 * 24 * 60 * 60 * 1000));
  const names = { "-1": "Letzte Woche", 0: "Diese Woche", 1: "Nächste Woche" };
  return names[distance] || (distance < 0 ? `Vor ${-distance} Wochen` : `In ${distance} Wochen`);
}

function dayItems(week, dayId) {
  const items = weekPlans?.get(week)?.[dayId];
  return Array.isArray(items) ? items : [];
}

const hasUndatedPlan = (settings) => !settings.movedTo && dayIds.some(dayId => settings[dayId]?.length > 0);
// Vorher würde eine Änderung einen Tag überschreiben, der noch gar nicht geladen ist
const planReady = () => Boolean(planSettings && weekPlans && !hasUndatedPlan(planSettings));

// Übernimmt den früheren Plan ohne Datum einmalig in die laufende Woche.
// Das Original bleibt zur Sicherheit stehen, "movedTo" verhindert ein zweites Übernehmen.
async function moveUndatedPlan() {
  await runTransaction(db, async (transaction) => {
    const old = (await transaction.get(planSettingsRef)).data() || {};
    if (!hasUndatedPlan(old)) return;
    const week = thisWeek();
    const plan = (await transaction.get(weekRef(week))).data() || {};
    dayIds.forEach(dayId => {
      if (old[dayId]?.length > 0) plan[dayId] = [...(plan[dayId] || []), ...old[dayId]];
    });
    transaction.set(weekRef(week), plan);
    transaction.update(planSettingsRef, { movedTo: week });
  });
}

function showWeek(week) {
  chosenWeek = week === thisWeek() ? null : week;
  renderPlanViews();
}

// Wochenplan, Einkaufsliste und Tagesauswahl zeigen immer dieselbe Woche
function renderWeekNavs() {
  const week = shownWeek();
  document.querySelectorAll(".week-nav").forEach(nav => {
    nav.querySelector(".week-name").textContent = weekName(week);
    nav.querySelector(".week-range").textContent = weekRange(week);
    nav.querySelector(".week-prev").disabled = week <= shiftWeek(thisWeek(), -PAST_WEEKS);
    nav.querySelector(".week-today").classList.toggle("hidden", week === thisWeek());
  });
}

document.querySelectorAll(".week-nav").forEach(nav => {
  const arrow = "w-11 h-11 flex-shrink-0 rounded-lg bg-white border hover:bg-gray-100 text-gray-700 text-xl font-bold disabled:opacity-40";
  nav.className += " flex items-center justify-between gap-2 mb-4 bg-gray-50 p-2 rounded-xl border border-gray-100";
  nav.innerHTML = `
    <button class="week-prev ${arrow}" aria-label="Vorherige Woche">‹</button>
    <div class="text-center" aria-live="polite">
      <div class="week-name font-bold text-gray-800 text-sm"></div>
      <div class="week-range text-xs text-gray-600"></div>
      <button class="week-today hidden text-xs text-indigo-700 underline py-1">Zu dieser Woche</button>
    </div>
    <button class="week-next ${arrow}" aria-label="Nächste Woche">›</button>`;
  nav.querySelector(".week-prev").onclick = () => showWeek(shiftWeek(shownWeek(), -1));
  nav.querySelector(".week-next").onclick = () => showWeek(shiftWeek(shownWeek(), 1));
  nav.querySelector(".week-today").onclick = () => showWeek(thisWeek());
});

function renderPlanViews() {
  renderHome();
  renderWeekNavs();
  renderWeeklyPlanUI();
  renderPlanDialog();
  if (!views.shopping.classList.contains("hidden")) generateShoppingList();
  openLinkedRecipe();
}

// Nach Mitternacht oder am Montag stimmen "heute" und "Diese Woche" sonst nicht mehr
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && weekPlans) renderPlanViews();
});

// STARTSEITE
// Zeigt immer die laufende Woche, egal welche Woche im Plan ausgewählt ist
const plannedRecipes = (week, dayId) => dayItems(week, dayId)
  .map(item => ({ item, recipe: allRecipes.find(r => r.id === item.rId) }))
  .filter(({ recipe }) => recipe);

function homeRecipe({ item, recipe }, isLarge) {
  const amounts = planAmounts(item, recipe, planSettings?.persons);
  const btn = document.createElement("button");
  btn.className = isLarge
    ? "block w-full text-left bg-gray-50 hover:bg-gray-100 border rounded-xl overflow-hidden"
    : "flex w-full items-center gap-3 text-left rounded-lg p-1 hover:bg-gray-100";
  btn.onclick = () => showRecipeDetails(recipe, amounts);
  const imageClass = isLarge ? "w-full h-44" : "w-12 h-12 rounded-lg flex-shrink-0";
  if (imageUrl(recipe)) {
    const img = document.createElement("img");
    img.src = imageUrl(recipe);
    img.alt = "";
    img.className = `${imageClass} object-cover bg-gray-200`;
    btn.appendChild(img);
  } else if (!isLarge) {
    const placeholder = document.createElement("span");
    placeholder.className = `${imageClass} flex items-center justify-center bg-gray-100 text-xl`;
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.textContent = "🍽";
    btn.appendChild(placeholder);
  }
  const text = document.createElement("span");
  text.className = isLarge ? "block p-3" : "block min-w-0";
  const name = document.createElement("span");
  name.className = `block font-semibold text-gray-800 break-words ${isLarge ? "text-base" : "text-sm"}`;
  name.textContent = recipe.name || recipe.title || "Rezept";
  const facts = document.createElement("span");
  facts.className = "block text-xs text-gray-600";
  facts.textContent = [recipe.time && `⏱ ${recipe.time}`, amounts.portions && portionText(amounts.portions)].filter(Boolean).join(" · ");
  text.append(name, facts);
  btn.appendChild(text);
  return btn;
}

function homeNote(text) {
  const note = document.createElement("p");
  note.className = "text-sm text-gray-600 py-2";
  note.textContent = text;
  return note;
}

function renderHome() {
  const week = thisWeek();
  const now = new Date();
  const todayIndex = (now.getDay() + 6) % 7;
  document.getElementById("home-date").textContent = now.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
  document.getElementById("home-range").textContent = weekRange(week);
  // Ein Rezept im Plan, das noch nicht geladen ist, darf nicht als "nichts geplant" erscheinen
  const isLoaded = planReady() && (recipesComplete || dayIds.every(dayId => plannedRecipes(week, dayId).length === dayItems(week, dayId).length));
  const today = plannedRecipes(week, dayIds[todayIndex]);
  document.getElementById("home-today").replaceChildren(...(
    recipeLink ? [homeNote("Rezept wird geöffnet...")]
      : !isLoaded ? [homeNote("Lade...")]
        : today.length === 0 ? [homeNote("Für heute ist nichts geplant.")]
          : today.map(entry => homeRecipe(entry, true))));

  document.getElementById("home-week").replaceChildren(...days.map((day, dayIndex) => {
    const row = document.createElement("div");
    const isToday = dayIndex === todayIndex;
    row.className = `flex gap-3 py-2 px-2 ${isToday ? "bg-emerald-50 rounded-lg" : ""}`;
    const label = document.createElement("div");
    label.className = `w-12 flex-shrink-0 pt-1 text-sm ${isToday ? "text-emerald-800" : "text-gray-700"}`;
    const name = document.createElement("abbr");
    name.className = "block font-bold no-underline";
    name.title = day;
    name.textContent = day.slice(0, 2);
    const date = document.createElement("span");
    date.className = "text-xs";
    date.textContent = isToday ? "heute" : shortDate(weekDate(week, dayIndex));
    label.append(name, date);
    const list = document.createElement("div");
    list.className = `min-w-0 flex-1 space-y-1 ${dayIndex < todayIndex ? "opacity-60" : ""}`;
    const planned = plannedRecipes(week, dayIds[dayIndex]);
    list.append(...(planned.length > 0 ? planned.map(entry => homeRecipe(entry, false)) : [homeNote(isLoaded ? "Nichts geplant" : "Lade...")]));
    row.append(label, list);
    return row;
  }));
}

// DIREKTLINK ZU EINEM REZEPT
// "#rezept/<ID>/<Tag>" öffnet die Detailansicht, mit Tag in den Mengen aus dem Plan
// der laufenden Woche. Das Widget (widget.js) verlinkt seine Gerichte so.
function readRecipeLink() {
  const [, id, dayId] = /^#rezept\/([^/]+)(?:\/([a-z]+))?$/.exec(location.hash) || [];
  if (!id) return null;
  try {
    return { id: decodeURIComponent(id), dayId };
  } catch {
    return null; // Verstümmelter Link
  }
}

function clearRecipeLink() {
  if (!recipeLink) return;
  recipeLink = null;
  history.replaceState(null, "", location.pathname + location.search);
}

function openLinkedRecipe() {
  if (!recipeLink || !views.login.classList.contains("hidden")) return;
  const { id, dayId } = recipeLink;
  const recipe = allRecipes.find(r => r.id === id);
  if (!recipe) {
    if (!recipesComplete) return; // Kommt vielleicht noch
    clearRecipeLink();
    switchView("home");
    renderHome();
    showToast("Dieses Rezept gibt es nicht mehr.");
    return;
  }
  if (dayId && !planReady()) return;
  const item = dayId && dayItems(thisWeek(), dayId).find(({ rId }) => rId === id);
  switchView("home"); // "Zurück" führt zur Übersicht
  showRecipeDetails(recipe, item ? planAmounts(item, recipe, planSettings?.persons) : undefined);
  renderHome();
}

window.addEventListener("hashchange", () => {
  recipeLink = readRecipeLink();
  openLinkedRecipe();
});

// PORTIONEN IM WOCHENPLAN
// "persons" gilt für alle Gerichte, "portions" an einem Gericht nur für dieses.
// "mult" vervielfacht das ganze Rezept. Das nutzen frühere Einträge und Rezepte ohne Portionsangabe.
const MAX_PERSONS = 12;
const BATCH_SERVINGS = 6; // Darüber zählt "servings" meist Stücke oder Scheiben, nicht Esser
const portionText = (count) => `${String(roundAmount(count)).replace(".", ",")} ${count === 1 ? "Portion" : "Portionen"}`;

const defaultPortions = (recipe, persons) =>
  persons > 0 && recipe.servings <= BATCH_SERVINGS ? persons : recipe.servings;

function planAmounts(item, recipe, persons) {
  const mult = item.mult > 0 ? item.mult : 1;
  if (!(recipe.servings > 0)) return { portions: null, factor: mult };
  const portions = item.portions || (mult === 1 ? defaultPortions(recipe, persons) : recipe.servings * mult);
  return { portions, factor: portions / recipe.servings };
}

// Entspricht die Zahl der Vorgabe, folgt das Gericht wieder der Personenzahl
function withPortions(item, recipe, count, persons) {
  if (!(recipe.servings > 0)) return { rId: item.rId, mult: count };
  return { rId: item.rId, mult: 1, ...(count !== defaultPortions(recipe, persons) && { portions: count }) };
}

const personsSelect = document.getElementById("plan-persons");
for (let count = 1; count <= MAX_PERSONS; count++) {
  personsSelect.add(new Option(`${count} ${count === 1 ? "Person" : "Personen"}`, count));
}
personsSelect.onchange = async () => {
  await savePlan(planSettingsRef, { persons: Number(personsSelect.value) || deleteField() });
};

// WOCHENPLAN RENDERN
const grid = document.getElementById("weeks-grid");
days.forEach((day, dayIndex) => {
  const dayId = dayIds[dayIndex];
  const div = document.createElement("div");
  div.className = "bg-gray-50 p-3 rounded-xl border border-gray-100 flex flex-col justify-between";
  div.innerHTML = `
    <span class="font-bold text-gray-700 text-xs mb-1 block">${day} <span id="plan-date-${dayId}" class="whitespace-nowrap lg:block"></span></span>
    <div id="plan-list-${dayId}" class="space-y-1.5 mb-2"></div>
    <div id="daily-nut-${dayId}" class="text-[9px] text-gray-500 border-t pt-1 mb-2"></div>
    <button id="add-to-${dayId}" aria-label="Rezept für ${day} suchen" class="w-full min-h-[44px] sm:min-h-[32px] bg-indigo-600 hover:bg-indigo-700 text-white px-2 py-1 rounded-lg text-sm sm:text-xs font-bold disabled:opacity-40">+ Rezept</button>
  `;
  grid.appendChild(div);

  document.getElementById(`add-to-${dayId}`).onclick = () => openPicker(shownWeek(), dayIndex);
});

async function savePlan(ref, changes, message = "Wochenplan aktualisiert!") {
  try {
    await setDoc(ref, changes, { merge: true });
    showToast(message);
  } catch (err) {
    console.error(err);
    alert("Der Wochenplan konnte nicht gespeichert werden!");
  }
}

const saveDay = (week, dayId, items, message) => savePlan(weekRef(week), { [dayId]: items }, message);

async function addToPlan(week, dayId, rId, message) {
  if (!planReady()) return alert("Der Wochenplan wird noch geladen. Bitte versuche es gleich noch einmal.");
  await saveDay(week, dayId, [...dayItems(week, dayId), { rId, mult: 1 }], message);
}

// REZEPT AUS DER LISTE EINPLANEN
let recipeToPlan = null;

function openPlanDialog(recipe) {
  recipeToPlan = recipe;
  document.getElementById("plan-dialog-title").textContent = recipe.name || recipe.title || "Rezept";
  planDialog.showModal();
  // Zurückgeblättert wird zum Nachsehen, geplant wird ab der laufenden Woche
  showWeek(shownWeek() < thisWeek() ? thisWeek() : shownWeek());
}

function renderPlanDialog() {
  if (!planDialog.open) return;
  const week = shownWeek();
  const ready = planReady();
  const today = new Date().toDateString();
  document.getElementById("plan-dialog-days").replaceChildren(...days.map((day, dayIndex) => {
    const date = weekDate(week, dayIndex);
    const isToday = date.toDateString() === today;
    const btn = document.createElement("button");
    btn.className = `flex w-full min-h-[44px] items-center gap-3 text-left px-3 py-1.5 border rounded-lg disabled:opacity-40 ${isToday ? "bg-emerald-50 hover:bg-emerald-100" : "bg-white hover:bg-gray-100"}`;
    btn.disabled = !ready;
    const label = document.createElement("span");
    label.className = "w-24 flex-shrink-0 text-sm font-semibold text-gray-800";
    label.textContent = day;
    const dateText = document.createElement("span");
    dateText.className = `block text-xs font-normal ${isToday ? "text-emerald-800" : "text-gray-600"}`;
    dateText.textContent = shortDate(date) + (isToday ? " heute" : "");
    label.appendChild(dateText);
    const planned = document.createElement("span");
    planned.className = "min-w-0 flex-1 text-xs text-gray-600 break-words";
    const recipes = plannedRecipes(week, dayIds[dayIndex]);
    // Ein Rezept im Plan, das noch nicht geladen ist, darf nicht als "Noch frei" erscheinen
    const isLoaded = ready && (recipesComplete || recipes.length === dayItems(week, dayIds[dayIndex]).length);
    planned.textContent = isLoaded ? recipes.map(({ recipe }) => recipe.name || recipe.title || "Rezept").join(", ") || "Noch frei" : "Lade...";
    btn.append(label, planned);
    btn.onclick = async () => {
      planDialog.close();
      await addToPlan(week, dayIds[dayIndex], recipeToPlan.id, `Eingeplant für ${day}, ${shortDate(date)}`);
    };
    return btn;
  }));
}

// REZEPT FÜR EINEN TAG SUCHEN
let pickerDay = null; // Woche und Wochentag, für die gerade gesucht wird
const pickerFilter = createRecipeFilter(document.getElementById("picker-filter"), () => {
  renderPicker();
  document.getElementById("picker-list").scrollTop = 0;
});

function openPicker(week, dayIndex) {
  pickerDay = { week, dayIndex };
  document.getElementById("picker-title").textContent = `${days[dayIndex]}, ${shortDate(weekDate(week, dayIndex))}`;
  // Zeit und Heft bleiben für den nächsten Tag eingestellt, das Stichwort passt meist nur einmal
  pickerFilter.searchInput.value = "";
  pickerDialog.showModal();
  renderPicker();
  document.getElementById("picker-list").scrollTop = 0;
  // Am Handy würde die Tastatur sonst sofort die Liste verdecken
  if (matchMedia("(pointer: fine)").matches) pickerFilter.searchInput.focus();
}

function renderPicker() {
  if (!pickerDialog.open) return;
  const { week, dayIndex } = pickerDay;
  const recipes = pickerFilter.apply();
  const list = document.getElementById("picker-list");
  if (recipes.length === 0) {
    const note = document.createElement("p");
    note.className = "text-gray-600 text-sm";
    note.textContent = allRecipes.length === 0 && !recipesComplete ? "Lade..." : "Keine Rezepte gefunden.";
    list.replaceChildren(note);
    return;
  }
  list.replaceChildren(...recipes.map(recipe => {
    const btn = document.createElement("button");
    btn.className = "flex w-full min-h-[56px] items-center gap-3 text-left p-1.5 border rounded-lg bg-white hover:bg-emerald-50";
    const picture = document.createElement(imageUrl(recipe) ? "img" : "span");
    picture.className = "w-14 h-14 flex-shrink-0 rounded-md object-cover bg-gray-100 flex items-center justify-center text-xl";
    if (imageUrl(recipe)) {
      picture.loading = "lazy"; // Vor src setzen, sonst laden alle Bilder sofort
      picture.src = imageUrl(recipe);
      picture.alt = "";
    } else {
      picture.textContent = "🍽";
      picture.setAttribute("aria-hidden", "true");
    }
    const text = document.createElement("span");
    text.className = "min-w-0 flex-1 break-words";
    const name = document.createElement("span");
    name.className = "block text-sm font-semibold text-gray-800";
    name.textContent = recipe.name || recipe.title || "Unbenanntes Rezept";
    const facts = document.createElement("span");
    facts.className = "block text-xs text-gray-600";
    const calories = Math.round(recipe.nutrition?.calories || 0);
    facts.textContent = [recipe.time && `⏱ ${recipe.time}`, calories > 0 && `${calories} kcal`].filter(Boolean).join(" · ");
    text.append(name, facts);
    btn.append(picture, text);
    btn.onclick = async () => {
      pickerDialog.close();
      await addToPlan(week, dayIds[dayIndex], recipe.id, `Eingeplant für ${days[dayIndex]}, ${shortDate(weekDate(week, dayIndex))}`);
    };
    return btn;
  }));
}

document.getElementById("plan-dialog-close").onclick = () => planDialog.close();
document.getElementById("picker-close").onclick = () => pickerDialog.close();
[planDialog, pickerDialog].forEach(dialog => {
  dialog.onclick = (e) => {
    // Klicks auf den abgedunkelten Hintergrund treffen das Dialog-Element, liegen aber außerhalb seiner Fläche
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom)) dialog.close();
  };
});

const countPlanItems = (week) => dayIds.reduce((sum, dayId) => sum + dayItems(week, dayId).length, 0);

// WOCHE LEEREN (Der Plan ist für alle Nutzer derselbe, Rezepte bleiben erhalten)
document.getElementById("btn-reset-plan").onclick = async () => {
  const week = shownWeek();
  const count = countPlanItems(week);
  if (count === 0) return;
  const entries = count === 1 ? "1 Eintrag wird" : `${count} Einträge werden`;
  if (!confirm(`${weekName(week)} (${weekRange(week)}) wirklich leeren?\n\n${entries} für alle Nutzer entfernt. Deine Rezepte bleiben erhalten.`)) return;
  try {
    await deleteDoc(weekRef(week));
    showToast("Woche geleert!");
  } catch (err) {
    console.error(err);
    alert("Die Woche konnte nicht geleert werden!");
  }
};

function renderWeeklyPlanUI() {
  const week = shownWeek();
  const ready = planReady();
  const persons = planSettings?.persons;
  document.getElementById("btn-reset-plan").disabled = !ready || countPlanItems(week) === 0;
  personsSelect.disabled = !ready;
  personsSelect.value = persons || "";
  let weeklyNut = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  dayIds.forEach((dayId, dayIndex) => {
    const date = weekDate(week, dayIndex);
    const isToday = date.toDateString() === new Date().toDateString();
    const dateUI = document.getElementById(`plan-date-${dayId}`);
    dateUI.textContent = shortDate(date) + (isToday ? " heute" : "");
    dateUI.classList.toggle("text-emerald-700", isToday);
    dateUI.classList.toggle("text-gray-600", !isToday);
    dateUI.classList.toggle("font-normal", !isToday);
    document.getElementById(`add-to-${dayId}`).disabled = !ready;
    const listUI = document.getElementById(`plan-list-${dayId}`);
    const nutUI = document.getElementById(`daily-nut-${dayId}`);
    if (!listUI || !nutUI) return;
    listUI.innerHTML = "";
    let dailyNut = { calories: 0, protein: 0, carbs: 0, fat: 0 };
    const planItems = dayItems(week, dayId);
    
    planItems.forEach((item, idx) => {
      const recipe = allRecipes.find(r => r.id === item.rId);
      if (!recipe) return;
      const rName = recipe.name || recipe.title || "Rezept";
      const li = document.createElement("div");
      li.className = "text-[10px] bg-white border p-1 rounded shadow-sm";
      // Nährwerte gelten pro Portion, die Bilanz also für eine Person
      const n = recipe.nutrition || {};
      const cal = Math.round(n.calories || 0);
      dailyNut.calories += cal;
      dailyNut.protein += n.protein || 0;
      dailyNut.carbs += n.carbs || 0;
      dailyNut.fat += n.fat || 0;

      const amounts = planAmounts(item, recipe, persons);
      const count = amounts.portions ?? amounts.factor;
      const head = document.createElement("div");
      head.className = "flex justify-between items-start gap-1";
      const infoDiv = document.createElement("div");
      infoDiv.className = "flex-1 min-w-0 break-words hyphens-auto cursor-pointer";
      infoDiv.innerHTML = `
        <div class="font-semibold text-gray-700 hover:text-indigo-600"></div>
        <div class="text-[8px] text-gray-500">${cal} kcal pro Portion</div>`;
      infoDiv.firstElementChild.textContent = rName;
      infoDiv.onclick = () => showRecipeDetails(recipe, amounts);
      const removeBtn = document.createElement("button");
      removeBtn.textContent = "✕";
      removeBtn.setAttribute("aria-label", `${rName} aus dem Plan entfernen`);
      removeBtn.className = "text-red-500 font-bold px-1 hover:text-red-700";
      removeBtn.onclick = async () => {
        await saveDay(week, dayId, planItems.filter((_, i) => i !== idx));
      };
      head.append(infoDiv, removeBtn);

      const stepper = document.createElement("div");
      stepper.className = "flex flex-wrap items-center gap-1 mt-1";
      const stepButton = (label, title, next) => {
        const btn = document.createElement("button");
        btn.textContent = label;
        btn.setAttribute("aria-label", `${title}: ${rName}`);
        btn.className = "w-8 h-8 sm:w-6 sm:h-6 rounded bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-bold disabled:opacity-40";
        btn.disabled = next < 1;
        btn.onclick = async () => {
          await saveDay(week, dayId, planItems.map((other, i) => i === idx ? withPortions(item, recipe, next, persons) : other));
        };
        return btn;
      };
      const countText = document.createElement("span");
      countText.className = "font-semibold text-gray-700 text-center";
      countText.textContent = amounts.portions ? portionText(count) : `${count}× Rezept`;
      // Krumme Werte springen auf die nächste ganze Zahl
      stepper.append(stepButton("−", "Weniger", Math.ceil(count) - 1), stepButton("+", "Mehr", Math.floor(count) + 1), countText);
      li.append(head, stepper);

      if (!amounts.portions) {
        const hint = document.createElement("button");
        hint.className = "mt-1 text-left text-indigo-700 underline";
        hint.textContent = "Portionen eintragen";
        hint.onclick = () => editRecipe(recipe);
        li.appendChild(hint);
      }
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

let stopData = () => {};

function onDataError(err) {
  console.error(err);
  showLogin("Deine Rezepte konnten nicht geladen werden.", ["btn-login-retry", "btn-login-switch"]);
}

// REZEPTE SPARSAM LADEN
// Firestore zählt jedes geladene Rezept als Lesezugriff. Deshalb merkt sich der
// Browser alle Rezepte und holt nur, was sich seitdem geändert hat. Das klappt nur,
// wenn jede Änderung an einem Rezept "updatedAt: serverTimestamp()" setzt.
const RECIPE_CACHE_MAX_AGE = 30 * 24 * 60 * 60 * 1000; // Danach zur Sicherheit alles neu laden
// Gelöschte Rezepte tauchen bei den Änderungen nicht auf, darum stehen ihre IDs hier.
// Das Dokument liegt neben dem Wochenplan, weil die Firestore-Regeln das schon erlauben.
const deletedRecipesRef = doc(db, "weeklyPlan", "deletedRecipes");
let knownRecipes = new Map(); // Alle Rezepte nach ID, auch gerade erst gelöschte
let deletedRecipeIds = new Set();
let recipesComplete = false; // Erst wahr, wenn der Stand mit dem Server abgeglichen ist

async function recipeStore(mode, action) {
  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open("rezepte", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("cache");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction("cache", mode);
      const request = action(transaction.objectStore("cache"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

// Ohne Browser-Speicher, etwa im privaten Modus, lädt die App wie früher alles
const readRecipeCache = () => recipeStore("readonly", store => store.get("recipes"))
  .catch(err => { console.warn("Gemerkte Rezepte nicht lesbar:", err); });
const writeRecipeCache = (value) => recipeStore("readwrite", store => value ? store.put(value, "recipes") : store.delete("recipes"))
  .catch(err => { console.warn("Rezepte nicht gemerkt:", err); });

// Zeitpunkte als Mikrosekunden, denn Timestamp-Objekte überstehen den Browser-Speicher nicht
const toMicros = (time) => time instanceof Timestamp ? time.seconds * 1e6 + time.nanoseconds / 1e3 : 0;

function readRecipeDoc(snap) {
  const data = snap.data({ serverTimestamps: "estimate" });
  return {
    ...data,
    id: snap.id,
    ...(data.createdAt !== undefined && { createdAt: toMicros(data.createdAt) }),
    updatedAt: toMicros(data.updatedAt)
  };
}

const remainingRecipes = () => [...knownRecipes.values()].filter(r => !deletedRecipeIds.has(r.id));

// Für die Importe, die Vorhandenes erkennen müssen
function existingRecipes() {
  if (!recipesComplete) throw new Error("Deine Rezepte sind noch nicht vollständig geladen. Prüfe deine Internetverbindung und versuche es gleich noch einmal.");
  return remainingRecipes();
}

function showRecipes() {
  allRecipes = remainingRecipes()
    .filter(r => r.createdAt !== undefined)
    .sort((a, b) => b.createdAt - a.createdAt || (a.id < b.id ? 1 : -1));
  listFilter.renderIssues();
  pickerFilter.renderIssues();
  renderRecipesList();
  renderPicker();
  renderPlanViews();
}

function startData() {
  stopData();
  const uid = auth.currentUser.uid;
  const recipesRef = collection(db, "recipes");
  const stops = [];
  let stopped = false;
  let loadedAt = 0; // Wann zuletzt alle Rezepte geladen wurden
  stopData = () => {
    stopped = true;
    stops.forEach(stop => stop());
  };
  const fail = (err) => { if (!stopped) onDataError(err); };
  // Startet einen Listener und wartet auf den ersten Stand vom Server
  const listen = (target, onData) => new Promise(resolve => {
    stops.push(onSnapshot(target, { includeMetadataChanges: true }, (snapshot) => {
      onData(snapshot);
      if (!snapshot.metadata.fromCache) resolve();
    }, fail));
  });
  const saveCache = () => writeRecipeCache({ uid, loadedAt, recipes: remainingRecipes() });
  // Nur bestätigte und vollständige Stände merken, sonst fehlt beim nächsten Start etwas
  let changesConfirmed = false;
  let unsaved = false;
  const saveChanges = () => {
    if (!unsaved || !changesConfirmed) return;
    unsaved = false;
    saveCache();
  };

  async function loadAll() {
    const snapshot = await getDocsFromServer(recipesRef);
    if (stopped) return;
    knownRecipes = new Map(snapshot.docs.map(snap => [snap.id, readRecipeDoc(snap)]));
    loadedAt = Date.now();
    showRecipes();
    saveCache();
  }

  async function syncRecipes() {
    recipesComplete = false;
    knownRecipes = new Map();
    deletedRecipeIds = new Set();
    const cache = await readRecipeCache();
    if (stopped) return;
    const age = Date.now() - cache?.loadedAt;
    const useCache = cache?.uid === uid && age >= 0 && age < RECIPE_CACHE_MAX_AGE;
    if (useCache) {
      knownRecipes = new Map(cache.recipes.map(r => [r.id, r]));
      loadedAt = cache.loadedAt;
      showRecipes();
    } else {
      await loadAll();
      if (stopped) return;
    }

    // Zeitpunkte in der Zukunft stammen von einer falsch gehenden Uhr und zählen nicht
    const now = Date.now() * 1000;
    const newest = remainingRecipes().reduce((max, r) => r.updatedAt <= now ? Math.max(max, r.updatedAt) : max, 0);
    const since = new Timestamp(Math.floor(newest / 1e6), (newest % 1e6) * 1000);
    await Promise.all([
      listen(query(recipesRef, where("updatedAt", ">", since)), (snapshot) => {
        const changes = snapshot.docChanges();
        changes.forEach(({ type, doc: snap }) => {
          if (type === "removed") knownRecipes.delete(snap.id);
          else knownRecipes.set(snap.id, readRecipeDoc(snap));
        });
        if (changes.length > 0) {
          unsaved = true;
          showRecipes();
        }
        changesConfirmed = !snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites;
        saveChanges();
      }),
      listen(deletedRecipesRef, (snapshot) => {
        const before = remainingRecipes().length;
        deletedRecipeIds = new Set(snapshot.data()?.ids);
        if (remainingRecipes().length === before) return;
        unsaved = true;
        showRecipes();
        saveChanges();
      })
    ]);

    // Findet auch Rezepte, die an der App vorbei gelöscht wurden, etwa in der Firebase-Konsole
    if (useCache && !stopped) {
      const count = (await getCountFromServer(recipesRef)).data().count;
      if (!stopped && count !== remainingRecipes().length) await loadAll();
    }
    if (stopped) return;
    recipesComplete = true;
    renderPlanViews();
  }

  syncRecipes().catch(fail);
  planSettings = null;
  weekPlans = null;
  stops.push(onSnapshot(planSettingsRef, (docSnap) => {
    planSettings = docSnap.data() || {};
    if (hasUndatedPlan(planSettings)) moveUndatedPlan().catch(fail);
    renderPlanViews();
  }, fail));
  // Nur die Wochen, denn "current" und "deletedRecipes" kommen in der Sortierung nach den Ziffern
  const weeks = query(collection(db, "weeklyPlan"), where(documentId(), ">=", shiftWeek(thisWeek(), -PAST_WEEKS)), where(documentId(), "<", "a"));
  stops.push(onSnapshot(weeks, (snapshot) => {
    weekPlans = new Map(snapshot.docs.map(snap => [snap.id, snap.data()]));
    renderPlanViews();
  }, fail));
}

async function deleteRecipe(recipe) {
  if (confirm("Rezept wirklich löschen?")) {
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, "recipes", recipe.id));
      batch.set(deletedRecipesRef, { ids: arrayUnion(recipe.id) }, { merge: true });
      await batch.commit();
      showToast("Rezept gelöscht!");
      await Promise.all([deleteImageFile(recipe.image), deleteImageFile(recipe.pageImage)]);
    } catch (err) { console.error(err); }
  }
}

function editRecipe(recipe) {
  editingRecipeId = recipe.id;
  editedImage = recipe.image || null;
  setFormImage(editedImage);
  setImportedRecipe(null);
  document.getElementById("servings").value = recipe.servings || "";
  document.getElementById("import-box").classList.add("hidden");
  document.getElementById("form-title").textContent = "Rezept bearbeiten";
  document.getElementById("title").value = recipe.name || recipe.title || "";
  document.getElementById("calories").value = recipe.nutrition?.calories || "";
  document.getElementById("protein").value = recipe.nutrition?.protein || "";
  document.getElementById("carbs").value = recipe.nutrition?.carbs || "";
  document.getElementById("fat").value = recipe.nutrition?.fat || "";
  
  ingredients = [...(recipe.ingredients || [])];
  recipeSteps = [...(recipe.steps || [])];
  renderIngredients();
  renderSteps();
  
  document.getElementById("save").textContent = "Rezept aktualisieren";
  switchView("create");
}

// Auswahl der Bring!-Liste, die zuletzt gewählte bleibt im Konto gemerkt
const bringListSelect = document.getElementById("bring-list-select");
let bringListId = "";
bringListSelect.onchange = async () => {
  bringListId = bringListSelect.value;
  try {
    await setDoc(doc(db, "users", auth.currentUser.uid), { bringListId }, { merge: true });
  } catch (err) { console.error(err); }
};

function renderBringListSelect() {
  const lists = userLists.filter(list => list.uuid);
  bringListSelect.innerHTML = "";
  lists.forEach(list => bringListSelect.add(new Option(list.name || list.uuid, list.uuid)));
  if (lists.some(list => list.uuid === bringListId)) bringListSelect.value = bringListId;
  document.getElementById("bring-list-row").classList.toggle("hidden", lists.length === 0);
}

// REZEPT-ASSISTENT
const ASSISTANT_IDEAS = ["Etwas Schnelles für heute Abend", "Vegetarisch und leicht", "Lust auf Asiatisch", "Viel Eiweiß, wenig Kohlenhydrate", "Etwas Süßes"];
const assistantChat = document.getElementById("assistant-chat");
const assistantInput = document.getElementById("assistant-input");
const assistantSend = document.getElementById("assistant-send");
let assistantMessages = [];
let assistantShownIds = [];

ASSISTANT_IDEAS.forEach(idea => {
  const btn = document.createElement("button");
  btn.className = "text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-full font-semibold";
  btn.textContent = idea;
  btn.onclick = () => askAssistant(idea);
  document.getElementById("assistant-ideas").appendChild(btn);
});

function addChatBubble(text, fromUser = false) {
  const bubble = document.createElement("p");
  bubble.className = fromUser
    ? "scroll-mt-20 ml-auto bg-emerald-600 text-white text-sm px-3 py-2 rounded-2xl w-fit max-w-[85%] break-words"
    : "bg-gray-100 text-gray-800 text-sm px-3 py-2 rounded-2xl w-fit max-w-[85%] break-words";
  bubble.textContent = text;
  assistantChat.appendChild(bubble);
  return bubble;
}

function addSuggestionCard(recipe, reason) {
  const n = recipe.nutrition || {};
  const card = document.createElement("div");
  card.className = "bg-gray-50 p-3 rounded-xl border border-gray-100 shadow-sm";
  const title = document.createElement("h4");
  title.className = "font-bold text-gray-800 text-sm";
  title.textContent = recipe.name || recipe.title;
  const facts = document.createElement("p");
  facts.className = "text-[11px] text-gray-500";
  facts.textContent = [recipe.time, n.calories && `${Math.round(n.calories)} kcal`, n.protein && `${Math.round(n.protein)} g Eiweiß`].filter(Boolean).join(" · ");
  const why = document.createElement("p");
  why.className = "text-xs text-gray-700 mt-1";
  why.textContent = reason;

  const actions = document.createElement("div");
  actions.className = "flex gap-2 mt-2";
  const show = document.createElement("button");
  show.className = "text-xs bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 px-2.5 py-1.5 rounded-lg font-semibold";
  show.textContent = "Ansehen";
  show.onclick = () => showRecipeDetails(recipe);
  const day = document.createElement("select");
  day.className = "min-w-0 flex-1 px-2 border rounded-lg text-xs bg-white";
  day.setAttribute("aria-label", "In den Wochenplan übernehmen");
  day.add(new Option("In den Wochenplan...", ""));
  [thisWeek(), shiftWeek(thisWeek(), 1)].forEach(week => {
    const group = document.createElement("optgroup");
    group.label = weekName(week);
    days.forEach((name, i) => group.append(new Option(`${name} ${shortDate(weekDate(week, i))}`, `${week} ${dayIds[i]}`)));
    day.add(group);
  });
  day.onchange = async () => {
    if (!day.value) return;
    const [week, dayId] = day.value.split(" ");
    day.value = "";
    await addToPlan(week, dayId, recipe.id);
  };
  actions.append(show, day);
  card.append(title, facts, why, actions);
  assistantChat.appendChild(card);
}

async function askAssistant(text) {
  if (assistantSend.disabled) return;
  const messages = [...assistantMessages, { role: "user", text }];
  document.getElementById("assistant-intro").classList.add("hidden");
  document.getElementById("assistant-reset").classList.remove("hidden");
  const question = addChatBubble(text, true);
  const waiting = addChatBubble("Ich schaue in deine Rezepte...");
  waiting.scrollIntoView({ block: "nearest" });
  assistantSend.disabled = true;
  try {
    const { data } = await httpsCallable(functions, "askAssistant")({ messages: messages.slice(-6), shownIds: assistantShownIds });
    if (!waiting.isConnected) return; // Inzwischen wurde das Gespräch neu begonnen
    const suggestions = data.recipes
      .map(({ id, reason }) => ({ recipe: allRecipes.find(r => r.id === id), reason }))
      .filter(({ recipe }) => recipe);
    waiting.textContent = data.reply;
    suggestions.forEach(({ recipe, reason }) => addSuggestionCard(recipe, reason));
    // Die Namen gehören zum Verlauf, damit Rückfragen wie "das zweite" verstanden werden
    const names = suggestions.map(({ recipe }) => recipe.name || recipe.title).join(", ");
    assistantMessages = [...messages, { role: "assistant", text: names ? `Vorschläge: ${names}. ${data.reply}` : data.reply }];
    assistantShownIds = [...assistantShownIds, ...suggestions.map(({ recipe }) => recipe.id)].slice(-20);
    question.scrollIntoView({ block: "start", behavior: "smooth" });
  } catch (err) {
    console.error(err);
    if (!waiting.isConnected) return;
    waiting.textContent = err.code === "functions/internal" ? "Das hat nicht geklappt. Prüfe deine Internetverbindung und versuche es noch einmal." : err.message;
    waiting.classList.add("text-red-600");
    if (!assistantInput.value) assistantInput.value = text;
  } finally {
    assistantSend.disabled = false;
  }
}

document.getElementById("assistant-form").onsubmit = (e) => {
  e.preventDefault();
  const text = assistantInput.value.trim();
  if (!text || assistantSend.disabled) return;
  assistantInput.value = "";
  askAssistant(text);
};

document.getElementById("assistant-reset").onclick = () => {
  assistantMessages = [];
  assistantShownIds = [];
  assistantChat.innerHTML = "";
  document.getElementById("assistant-intro").classList.remove("hidden");
  document.getElementById("assistant-reset").classList.add("hidden");
  assistantInput.focus();
};

// EINKAUFSLISTE
// Halbe Eier oder Dosen gibt es nicht zu kaufen. Der kleine Abzug fängt Rechenfehler wie 3,0000001 ab.
const WHOLE_UNITS = new Set(["stücke", "dose", "pck.", "glas", "bund", "kugel", "würfel"]);
const buyAmount = ({ amount, unit }) => WHOLE_UNITS.has(unit.toLowerCase().trim()) ? Math.ceil(amount - 0.001) : amount;

const checkKey = (item) => `${item.week} ${item.key}`; // Abgehaktes gilt nur für die jeweilige Woche

function generateShoppingList() {
  const display = document.getElementById("shopping-display");
  const week = shownWeek();
  const accumulated = {};
  dayIds.forEach(dayId => {
    dayItems(week, dayId).forEach(item => {
      const recipe = allRecipes.find(r => r.id === item.rId);
      if (!recipe) return;
      const { factor } = planAmounts(item, recipe, planSettings?.persons);
      recipe.ingredients?.forEach(ing => {
        const key = `${ing.name.toLowerCase().trim()}_${ing.unit.toLowerCase().trim()}`;
        const amount = (parseFloat(ing.amount) || 0) * factor;
        if (accumulated[key]) {
          accumulated[key].amount += amount;
        } else {
          accumulated[key] = { week, key, name: ing.name, amount, unit: ing.unit };
        }
      });
    });
  });

  // Vor dem Laden ist die Liste leer, damit nichts Unvollständiges an Bring! geht
  currentShoppingList = planReady() ? Object.values(accumulated).map(item => ({ ...item, amount: buyAmount(item) })) : [];
  document.getElementById("btn-bring").classList.toggle("hidden", currentShoppingList.length === 0);
  if (currentShoppingList.length === 0) {
    const message = planReady() ? "Für diese Woche ist noch nichts geplant." : "Lade...";
    display.innerHTML = `<p class='text-gray-500 text-sm italic'>${message}</p>`;
    return;
  }

  display.innerHTML = "";
  currentShoppingList.forEach(item => {
    const row = document.createElement("label");
    row.className = "flex items-center gap-2 p-2 hover:bg-gray-50 rounded-lg text-sm text-gray-700 border-b cursor-pointer";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "w-4 h-4 text-emerald-600 border-gray-300 rounded";
    checkbox.checked = checkedItems.has(checkKey(item));
    const text = document.createElement("span");
    const amount = document.createElement("b");
    amount.textContent = item.amount > 0 ? `${Number(item.amount.toFixed(1))} ${item.unit}` : "";
    text.append(amount, ` ${item.name}`);
    text.classList.toggle("line-through", checkbox.checked);
    checkbox.onchange = () => {
      if (checkbox.checked) checkedItems.add(checkKey(item));
      else checkedItems.delete(checkKey(item));
      text.classList.toggle("line-through", checkbox.checked);
    };
    row.append(checkbox, text);
    display.appendChild(row);
  });
}

document.getElementById("btn-generate").onclick = generateShoppingList;

document.getElementById("btn-bring").onclick = async () => {
  const btn = document.getElementById("btn-bring");
  try {
    if (currentShoppingList.length === 0) return alert("Einkaufsliste ist leer!");
    const toSend = currentShoppingList
      .filter(item => !checkedItems.has(checkKey(item)))
      .map(({ name, amount, unit }) => ({ name, amount, unit }));
    if (toSend.length === 0) return alert("Alle Zutaten sind abgehakt, es gibt nichts zu senden.");
    btn.disabled = true;
    btn.textContent = "Übertrage...";
    const sendToBringFn = httpsCallable(functions, "sendToBring");
    const result = await sendToBringFn({ ingredients: toSend, listId: bringListSelect.value });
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
function showSettingsStatus(message, isError = false) {
  const status = document.getElementById("settings-status");
  status.textContent = message;
  status.classList.toggle("text-red-600", isError);
  status.classList.toggle("text-emerald-700", !isError);
}

let savedBringEmail = "";

function setSavedBringEmail(email) {
  savedBringEmail = email;
  document.getElementById("settings-password").placeholder = email ? "Gespeichert, nur zum Ändern ausfüllen" : "";
}

async function saveSettings() {
  const btn = document.getElementById("btn-save-settings");
  if (btn.disabled) return;
  const passwordInput = document.getElementById("settings-password");
  const bringEmail = document.getElementById("settings-email").value.trim();
  const bringPassword = passwordInput.value;
  // Das gespeicherte Passwort kommt nie in den Browser, leer heißt also unverändert
  const unchanged = bringEmail && bringEmail === savedBringEmail && !bringPassword;
  if (!unchanged && !bringEmail !== !bringPassword) {
    showSettingsStatus("Bitte trag E-Mail und Passwort deines Bring!-Kontos ein.", true);
    return;
  }
  try {
    btn.disabled = true;
    showSettingsStatus("Speichere Zugangsdaten...");
    if (!unchanged) {
      await httpsCallable(functions, "saveBringAccount")({ email: bringEmail, password: bringPassword });
      setSavedBringEmail(bringEmail);
      passwordInput.value = "";
      userLists = [];
      renderSettingsLists();
      renderBringListSelect();
    }
    if (bringEmail) await refreshBringLists();
    else showSettingsStatus("Gespeichert. Es sind keine Bring!-Zugangsdaten hinterlegt.");
  } catch (err) {
    console.error(err);
    showSettingsStatus(`Fehler: ${err.message}`, true);
  } finally {
    btn.disabled = false;
  }
}

document.getElementById("btn-save-settings").onclick = saveSettings;
// Listen auch ohne Klick abrufen, sobald das Passwort eingetragen ist
document.getElementById("settings-password").onchange = () => {
  if (document.getElementById("settings-email").value.trim() && document.getElementById("settings-password").value) saveSettings();
};

// Holt die Einkaufslisten aus dem Bring!-Konto und merkt sie im Profil
async function refreshBringLists() {
  showSettingsStatus("Rufe deine Bring!-Listen ab...");
  const result = await httpsCallable(functions, "getBringLists")();
  userLists = result.data.lists;
  renderSettingsLists();
  renderBringListSelect();
  await setDoc(doc(db, "users", auth.currentUser.uid), { bringLists: userLists }, { merge: true });
  if (userLists.length === 0) showSettingsStatus("Angemeldet, aber in deinem Bring!-Konto gibt es keine Listen.", true);
  else showSettingsStatus(`Gespeichert, ${userLists.length} Bring!-Liste(n) gefunden.`);
}

function renderSettingsLists() {
  const container = document.getElementById("settings-lists-container");
  container.innerHTML = "";
  if (userLists.length === 0) {
    container.innerHTML = "<li class='text-gray-400 italic'>Noch keine Listen abgerufen.</li>";
    return;
  }
  userLists.forEach(list => {
    const li = document.createElement("li");
    li.textContent = list.name || list.uuid;
    container.appendChild(li);
  });
}

async function loadSettings() {
  try {
    const docSnap = await getDoc(doc(db, "users", auth.currentUser.uid));
    if (docSnap.exists()) {
      const data = docSnap.data();
      document.getElementById("settings-email").value = data.bringEmail || "";
      setSavedBringEmail(data.bringEmail || "");
      bringListId = data.bringListId || localStorage.getItem("bringListId") || ""; // Früher nur auf dem Gerät gemerkt
      userLists = data.bringLists || [];
      renderSettingsLists();
      renderBringListSelect();
      if (userLists.length === 0 && data.bringEmail) await refreshBringLists();
    }
  } catch (err) {
    console.error(err);
    showSettingsStatus(`Fehler: ${err.message}`, true);
  }
}

// IPHONE-WIDGET
// Setzt einen neuen Schlüssel in die Vorlage widget.js ein. Der Schlüssel ist nur
// dieses eine Mal lesbar, gespeichert wird in Firestore nur sein Hash.
function showWidgetStatus(message, isError = false) {
  const status = document.getElementById("widget-status");
  status.textContent = message;
  status.className = `mt-1 text-sm ${isError ? "text-red-600" : "text-emerald-700"}`;
}

const widgetCode = document.getElementById("widget-code");
const widgetCodeBox = document.getElementById("widget-code-box");

document.getElementById("btn-widget-create").onclick = async (event) => {
  const btn = event.currentTarget;
  btn.disabled = true;
  showWidgetStatus("Code wird erstellt...");
  try {
    const response = await fetch("widget.js");
    if (!response.ok) throw new Error("Die Vorlage für das Widget wurde nicht gefunden.");
    const template = await response.text();
    const { data } = await httpsCallable(functions, "manageWidgetKey")({ action: "create" });
    widgetCode.value = template.replace("__WIDGET_KEY__", data.key);
    widgetCodeBox.classList.remove("hidden");
    showWidgetStatus("Code erstellt. Jetzt kopieren.");
  } catch (err) {
    console.error(err);
    showWidgetStatus(`Fehler: ${err.message}`, true);
  } finally {
    btn.disabled = false;
  }
};

document.getElementById("btn-widget-copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(widgetCode.value);
    showWidgetStatus("Kopiert. Weiter in Scriptable.");
  } catch (err) {
    console.error(err);
    widgetCode.focus();
    widgetCode.select();
    showWidgetStatus("Bitte kopiere den markierten Code von Hand.", true);
  }
};

document.getElementById("btn-widget-remove").onclick = async (event) => {
  if (!confirm("Widget-Zugang entfernen?\n\nDein Widget zeigt dann keinen Wochenplan mehr, bis du einen neuen Code erstellst.")) return;
  const btn = event.currentTarget;
  btn.disabled = true;
  try {
    await httpsCallable(functions, "manageWidgetKey")({ action: "remove" });
    widgetCode.value = "";
    widgetCodeBox.classList.add("hidden");
    showWidgetStatus("Der Zugang ist entfernt.");
  } catch (err) {
    console.error(err);
    showWidgetStatus(`Fehler: ${err.message}`, true);
  } finally {
    btn.disabled = false;
  }
};

// PERSONEN FREISCHALTEN (nur für den Besitzer sichtbar)
async function updateInvites(change = {}) {
  const btn = document.getElementById("btn-invite");
  const status = document.getElementById("invites-status");
  btn.disabled = true;
  status.textContent = "";
  try {
    const { data } = await httpsCallable(functions, "manageInvites")(change);
    const list = document.getElementById("invites-list");
    list.innerHTML = "";
    data.emails.forEach(email => {
      const li = document.createElement("li");
      li.className = "flex justify-between items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-lg";
      const text = document.createElement("span");
      text.className = "min-w-0 break-words";
      text.textContent = email;
      const remove = document.createElement("button");
      remove.className = "text-xs text-red-600 font-semibold";
      remove.textContent = "Entfernen";
      remove.onclick = () => {
        if (confirm(`${email} den Zugang entziehen?`)) updateInvites({ action: "remove", email });
      };
      li.append(text, remove);
      list.appendChild(li);
    });
    return true;
  } catch (err) {
    console.error(err);
    status.textContent = `Fehler: ${err.message}`;
    return false;
  } finally {
    btn.disabled = false;
  }
}

document.getElementById("invite-form").onsubmit = async (e) => {
  e.preventDefault();
  const input = document.getElementById("invite-email");
  if (await updateInvites({ action: "add", email: input.value })) input.value = "";
};

// REZEPT SPEICHERN / AKTUALISIEREN
document.getElementById("save").addEventListener("click", async () => {
  const title = document.getElementById("title").value.trim();
  if (!title || ingredients.length === 0) return alert("Bitte gib einen Titel und mindestens eine Zutat an!");
  
  const calories = parseFloat(document.getElementById("calories").value) || null;
  const protein = parseFloat(document.getElementById("protein").value) || null;
  const carbs = parseFloat(document.getElementById("carbs").value) || null;
  const fat = parseFloat(document.getElementById("fat").value) || null;
  
  const servings = importedRecipe?.servings || parseFloat(document.getElementById("servings").value);

  const data = {
    name: title,
    ingredients: ingredients.map(ing => ({ ...ing, amount: roundAmount(ing.amount) })),
    steps: recipeSteps,
    nutrition: { calories, protein, carbs, fat },
    ...(importedRecipe && { sourceUrl: importedRecipe.sourceUrl }),
    ...(servings > 0 && { servings }),
    ...(importedRecipe?.time && { time: importedRecipe.time }),
    updatedAt: serverTimestamp()
  };

  // Vor dem Hochladen merken, falls inzwischen ein anderes Rezept geöffnet wird
  const session = formSession;
  const recipeId = editingRecipeId;
  const oldImage = editedImage;
  let image = savedImage;
  let uploaded = null;
  const btn = document.getElementById("save");
  const saveLabel = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Speichere...";
  try {
    if (newImage) {
      try {
        const result = await httpsCallable(functions, "uploadRecipeImage")({ image: newImage.split(",")[1] });
        uploaded = image = result.data;
      } catch (err) {
        console.error(err);
        throw new Error("Das Bild konnte nicht hochgeladen werden. Bitte versuche es noch einmal.");
      }
    }
    if (recipeId) {
      await updateDoc(doc(db, "recipes", recipeId), {
        ...data,
        image: image || deleteField(),
        ...(!(servings > 0) && { servings: deleteField() }),
        authorId: auth.currentUser.uid
      });
      showToast("Rezept aktualisiert!");
    } else {
      await addDoc(collection(db, "recipes"), { 
        ...data, 
        ...(image && { image }),
        authorId: auth.currentUser.uid, 
        createdAt: new Date() 
      });
      showToast(`Rezept "${title}" gespeichert!`);
    }
    if (oldImage && oldImage.path !== image?.path) deleteImageFile(oldImage);

    if (session === formSession) {
      resetForm();
      switchView("recipes");
    }
  } catch (error) {
    console.error(error);
    deleteImageFile(uploaded);
    alert("Fehler beim Speichern: " + error.message);
  } finally {
    btn.disabled = false;
    if (session === formSession) btn.textContent = saveLabel;
  }
});

window.runBulkImport = runBulkImport;