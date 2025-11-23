const express = require("express");
const cors = require("cors");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Caminho do banco de dados SQLite
const dbPath = path.join(__dirname, "livraria.sqlite");
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("Erro ao abrir o banco SQLite:", err);
  } else {
    console.log("✅ Banco SQLite conectado em", dbPath);
  }
});

// Criação da tabela de livros e carga de dados iniciais
db.serialize(() => {
  db.run(
    `CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT,
      genre TEXT,
      year INTEGER,
      price TEXT,
      type TEXT,
      img TEXT,
      description TEXT,
      location TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )`
  );

  db.get("SELECT COUNT(*) as count FROM books", (err, row) => {
    if (err) {
      console.error("Erro ao contar livros:", err);
      return;
    }
    if (row && row.count === 0) {
      console.log("📚 Banco vazio, inserindo livros iniciais...");
      const seedBooks = [
        {
          title: "Guerra dos Tronos",
          author: "George R. R. Martin",
          genre: "Fantasia",
          year: 1996,
          price: "R$ 45",
          type: "Venda",
          img: "https://covers.openlibrary.org/b/isbn/9780553593716-L.jpg",
          description: "Primeiro livro da saga As Crônicas de Gelo e Fogo.",
          location: "São Paulo, SP",
        },
        {
          title: "O Senhor dos Anéis",
          author: "J. R. R. Tolkien",
          genre: "Fantasia",
          year: 1954,
          price: "Troca",
          type: "Troca",
          img: "https://covers.openlibrary.org/b/isbn/9780618640157-L.jpg",
          description: "Clássico da fantasia épica sobre a jornada do Um Anel.",
          location: "Recife, PE",
        },
        {
          title: "Harry Potter e a Pedra Filosofal",
          author: "J. K. Rowling",
          genre: "Fantasia",
          year: 1997,
          price: "Doação",
          type: "Doação",
          img: "https://covers.openlibrary.org/b/isbn/9780747532699-L.jpg",
          description: "O início da história do jovem bruxo Harry Potter.",
          location: "Buique, PE",
        },
        {
          title: "Dom Quixote",
          author: "Miguel de Cervantes",
          genre: "Romance",
          year: 1605,
          price: "R$ 30",
          type: "Venda",
          img: "https://covers.openlibrary.org/b/isbn/9780060934347-L.jpg",
          description: "As aventuras do cavaleiro Dom Quixote e seu fiel escudeiro.",
          location: "São Paulo, SP",
        },
        {
          title: "1984",
          author: "George Orwell",
          genre: "Ficção Científica",
          year: 1949,
          price: "R$ 35",
          type: "Venda",
          img: "https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg",
          description: "Um clássico distópico sobre vigilância e controle social.",
          location: "Arcoverde, PE",
        },
        {
          title: "A Revolução dos Bichos",
          author: "George Orwell",
          genre: "Fábula política",
          year: 1945,
          price: "Troca",
          type: "Troca",
          img: "https://covers.openlibrary.org/b/isbn/9780451526342-L.jpg",
          description: "Uma sátira política sobre uma fazenda de animais.",
          location: "São Paulo, SP",
        },
        {
          title: "O Código Da Vinci",
          author: "Dan Brown",
          genre: "Suspense",
          year: 2003,
          price: "R$ 40",
          type: "Venda",
          img: "https://covers.openlibrary.org/b/isbn/9780307474278-L.jpg",
          description: "Thriller envolvendo arte, religião e conspirações.",
          location: "Caruaru, PE",
        },
        {
          title: "O Pequeno Príncipe",
          author: "Antoine de Saint-Exupéry",
          genre: "Fábula",
          year: 1943,
          price: "Doação",
          type: "Doação",
          img: "https://covers.openlibrary.org/b/isbn/9780156012195-L.jpg",
          description: "História poética sobre amizade, amor e perdas.",
          location: "Garanhuns, PE",
        }
      ];

      const stmt = db.prepare(
        "INSERT INTO books (title, author, genre, year, price, type, img, description, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
      );

      seedBooks.forEach((b) => {
        stmt.run(
          b.title,
          b.author,
          b.genre,
          b.year,
          b.price,
          b.type,
          b.img,
          b.description,
          b.location
        );
      });

      stmt.finalize();
    }
  });
});

// Listar livros com filtros opcionais (search, type)
app.get("/api/books", (req, res) => {
  const { search, type } = req.query;
  let sql = "SELECT * FROM books";
  const params = [];
  const where = [];

  if (search) {
    const like = `%${search.toLowerCase()}%`;
    where.push("(LOWER(title) LIKE ? OR LOWER(author) LIKE ? OR LOWER(description) LIKE ?)");
    params.push(like, like, like);
  }

  if (type) {
    where.push("LOWER(type) = ?");
    params.push(type.toLowerCase());
  }

  if (where.length > 0) {
    sql += " WHERE " + where.join(" AND ");
  }

  sql += " ORDER BY id ASC";

  db.all(sql, params, (err, rows) => {
    if (err) {
      console.error("Erro ao listar livros:", err);
      return res.status(500).json({ error: "Erro ao buscar livros" });
    }
    res.json(rows);
  });
});

// Buscar um único livro
app.get("/api/books/:id", (req, res) => {
  const { id } = req.params;
  db.get("SELECT * FROM books WHERE id = ?", [id], (err, row) => {
    if (err) {
      console.error("Erro ao buscar livro:", err);
      return res.status(500).json({ error: "Erro ao buscar livro" });
    }
    if (!row) {
      return res.status(404).json({ error: "Livro não encontrado" });
    }
    res.json(row);
  });
});

// Cadastrar novo livro (usado pelo modal de registro)
app.post("/api/books", (req, res) => {
  const {
    title,
    author,
    genre,
    year,
    price,
    type,
    img,
    description,
    location,
  } = req.body || {};

  if (!title) {
    return res.status(400).json({ error: "Título é obrigatório" });
  }

  const finalType = type || "Doação";
  const finalPrice = price || "Doação";

  const sql =
    "INSERT INTO books (title, author, genre, year, price, type, img, description, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";

  db.run(
    sql,
    [
      title,
      author || "",
      genre || "",
      year || null,
      finalPrice,
      finalType,
      img || "",
      description || "",
      location || "",
    ],
    function (err) {
      if (err) {
        console.error("Erro ao inserir livro:", err);
        return res.status(500).json({ error: "Erro ao cadastrar livro" });
      }
      res.status(201).json({
        id: this.lastID,
        title,
        author,
        genre,
        year,
        price: finalPrice,
        type: finalType,
        img,
        description,
        location,
      });
    }
  );
});

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Backend Livraria rodando 🚀" });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor backend rodando em http://localhost:${PORT}`);
});
