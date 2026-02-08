import express from "express";
import cors from "cors";
import fs from "fs";

const app = express();
const PORT = 5000;
const DATA_FILE = "./data.json";

// --- YANGI: ADMIN MA'LUMOTLARI VA MAXFIY TOKEN ---
const ADMIN_USER = "Otabek web site";
const ADMIN_PASS = "otabeksite";
const SECRET_TOKEN = "safiya_admin_2026_token";

app.use(cors());
app.use(express.json());

// --- YORDAMCHI FUNKSIYALAR ---
const readData = () => {
  if (!fs.existsSync(DATA_FILE)) {
    const initialData = { sweets: [], foods: [], drinks: [], snack: [] };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }
  const data = fs.readFileSync(DATA_FILE);
  return JSON.parse(data);
};

const writeData = (data) => {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

// --- YANGI: ADMINLIKNI TEKSHIRISH FILTRI (Middleware) ---
const checkAdmin = (req, res, next) => {
  const token = req.headers.authorization;
  if (token === SECRET_TOKEN) {
    next(); // Agar token to'g'ri bo'lsa, keyingi bosqichga o'tish
  } else {
    res.status(403).json({ message: "Sizda ruxsat yo'q!" });
  }
};

// --- API YO'LLARI ---

// YANGI: Login API
app.post("/login", (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    res.json({ success: true, token: SECRET_TOKEN });
  } else {
    res.status(401).json({ success: false, message: "Login yoki parol xato!" });
  }
});

// 1. Kategoriyalarni olish (Ochiq yo'l)
app.get("/categories", (req, res) => {
  const store = readData();
  res.status(200).json(Object.keys(store));
});

// 2. Kategoriya qo'shish (Faqat admin uchun)
app.post("/add-category", checkAdmin, (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ message: "Nom shart" });
  const store = readData();
  const key = name.toLowerCase().trim();
  if (store[key]) return res.status(400).json({ message: "Mavjud" });
  store[key] = [];
  writeData(store);
  res.status(201).json({ message: "Yaratildi", key });
});

// 3. Mahsulotlarni olish (Ochiq yo'l)
app.get("/products/:category", (req, res) => {
  const store = readData();
  const data = store[req.params.category];
  if (data) res.status(200).json(data);
  else res.status(404).json({ message: "Topilmadi" });
});

// 4. Mahsulot qo'shish (Faqat admin uchun)
app.post("/add-product", checkAdmin, (req, res) => {
  const { category, name, img, price, description } = req.body;
  const store = readData();
  if (store[category]) {
    const newProduct = { id: Date.now(), name, img, price, description };
    store[category].push(newProduct);
    writeData(store);
    res.status(201).json(newProduct);
  } else {
    res.status(400).json({ message: "Kategoriya topilmadi" });
  }
});

// 5. O'chirish (Faqat admin uchun)
app.delete("/delete/:category/:id", checkAdmin, (req, res) => {
  const { category, id } = req.params;
  const store = readData();
  if (store[category]) {
    store[category] = store[category].filter((item) => item.id != id);
    writeData(store);
    res.status(200).json({ message: "O'chirildi" });
  } else {
    res.status(404).json({ message: "Xato" });
  }
});

// 6. Tahrirlash (Faqat admin uchun)
app.put("/update/:category/:id", checkAdmin, (req, res) => {
  const { category, id } = req.params;
  const { name, img, price, description } = req.body;
  const store = readData();
  const index = store[category]?.findIndex((item) => item.id == id);
  if (index !== -1) {
    store[category][index] = {
      ...store[category][index],
      name,
      img,
      price,
      description,
    };
    writeData(store);
    res.status(200).json({ message: "Yangilandi" });
  } else {
    res.status(404).json({ message: "Topilmadi" });
  }
});

app.listen(PORT, () =>
  console.log(`✅ Server va Fayl tizimi tayyor: http://localhost:${PORT}`),
);
