import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";

const app = express();
// Render beradigan portni olish yoki 5000-portda ishlash
const PORT = process.env.PORT || 5000;
const DATA_FILE = "./data.json";

// Admin ma'lumotlari
const ADMIN_USER = "Otabek web site";
const ADMIN_PASS = "otabeksite";
const SECRET_TOKEN = "safiya_admin_2026_token";

// CORS - barcha so'rovlarga ruxsat berish
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "DELETE", "PUT", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json());

// Ma'lumotlarni o'qish
const readData = () => {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const initialData = { sweets: [], drinks: [], foods: [], snack: [] };
      fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
      return initialData;
    }
    const content = fs.readFileSync(DATA_FILE, "utf8");
    return JSON.parse(content);
  } catch (e) {
    console.error("Fayl o'qishda xato:", e);
    return { sweets: [], drinks: [], foods: [], snack: [] };
  }
};

// Ma'lumotlarni yozish
const writeData = (data) => {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error("Faylga yozishda xato:", e);
  }
};

// Admin middleware
const checkAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(403).json({ message: "Token topilmadi!" });

  const token = authHeader.replace("Bearer ", "");
  if (token === SECRET_TOKEN) {
    next();
  } else {
    res.status(403).json({ message: "Sizda ruxsat yo'q!" });
  }
};

// --- ROUTES ---

// Login
app.post("/login", (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    res.json({ success: true, token: SECRET_TOKEN });
  } else {
    res.status(401).json({ success: false, message: "Login yoki parol xato!" });
  }
});

// Kategoriyalar ro'yxati
app.get("/categories", (req, res) => {
  const store = readData();
  res.status(200).json(Object.keys(store));
});

// Kategoriya qo'shish
app.post("/add-category", checkAdmin, (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ message: "Nom yozilmagan" });
  const store = readData();
  const key = name.trim();
  if (store[key]) return res.status(400).json({ message: "Kategoriya bor" });
  store[key] = [];
  writeData(store);
  res.status(201).json({ message: "Kategoriya qo'shildi", key });
});

// Kategoriya nomini o'zgartirish
app.put("/update-category", checkAdmin, (req, res) => {
  const { oldName, newName } = req.body;
  const store = readData();
  if (store[oldName]) {
    store[newName.trim()] = store[oldName];
    delete store[oldName];
    writeData(store);
    res.status(200).json({ message: "Nomi yangilandi" });
  } else {
    res.status(404).json({ message: "Topilmadi" });
  }
});

// Mahsulotlarni olish
app.get("/products/:category", (req, res) => {
  const store = readData();
  const data = store[req.params.category];
  if (data) res.status(200).json(data);
  else res.status(404).json({ message: "Kategoriya topilmadi" });
});

// Mahsulot qo'shish
app.post("/add-product", checkAdmin, (req, res) => {
  const { category, name, img, price, description } = req.body;
  const store = readData();
  if (store[category]) {
    const newProduct = {
      id: Date.now(),
      name,
      img: img || "",
      price: Number(price),
      description: description || "",
    };
    store[category].push(newProduct);
    writeData(store);
    res.status(201).json(newProduct);
  } else {
    res.status(400).json({ message: "Kategoriya xato" });
  }
});

// Mahsulotni tahrirlash (MUHIM: PUT)
app.put("/update/:category/:id", checkAdmin, (req, res) => {
  const { category, id } = req.params;
  const { name, img, price, description } = req.body;
  const store = readData();

  if (store[category]) {
    const index = store[category].findIndex((p) => p.id == id);
    if (index !== -1) {
      store[category][index] = {
        ...store[category][index],
        name: name || store[category][index].name,
        img: img || store[category][index].img,
        price: price ? Number(price) : store[category][index].price,
        description: description || store[category][index].description,
      };
      writeData(store);
      res.status(200).json(store[category][index]);
    } else {
      res.status(404).json({ message: "Mahsulot topilmadi" });
    }
  } else {
    res.status(404).json({ message: "Kategoriya topilmadi" });
  }
});

// Mahsulotni o'chirish
app.delete("/delete/:category/:id", checkAdmin, (req, res) => {
  const { category, id } = req.params;
  const store = readData();
  if (store[category]) {
    store[category] = store[category].filter((p) => p.id != id);
    writeData(store);
    res.status(200).json({ message: "O'chirildi" });
  } else {
    res.status(404).json({ message: "Xato" });
  }
});

// Serverni ishga tushirish
app.listen(PORT, () => {
  console.log(`✅ Server ${PORT}-portda ishlamoqda`);
});
