
const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();

app.use(express.json());
app.use(cors());

// Disponibiliza os arquivos do frontend
app.use(express.static(path.join(__dirname, "../frontend")));

const DB_FILE = path.join(__dirname, "db.json");

// LER BANCO DE DADOS
function readDB() {
    if (!fs.existsSync(DB_FILE)) {
        return {
            usuarios: [],
            pacientes: [],
            triagens: [],
            consultas: [],
            medicacoes: []
        };
    }

    const db = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));

    db.usuarios = db.usuarios || [];
    db.pacientes = db.pacientes || [];
    db.triagens = db.triagens || [];
    db.consultas = db.consultas || [];
    db.medicacoes = db.medicacoes || [];

    return db;
}

// SALVAR BANCO DE DADOS
function writeDB(db) {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// ===============================
// LOGIN
// ===============================
app.post("/login", (req, res) => {
    const { usuario, senha } = req.body;
    const db = readDB();

    const encontrado = db.usuarios.find(user =>
        user.usuario === usuario && user.senha === senha
    );

    if (!encontrado) {
        return res.status(401).json({
            sucesso: false,
            mensagem: "Usuário ou senha incorretos."
        });
    }

    res.json({
        sucesso: true,
        mensagem: "Login realizado com sucesso!",
        tipo: encontrado.tipo,
        usuario: encontrado.usuario
    });
});

// ===============================
// LISTAR TODOS OS PACIENTES
// ===============================
app.get("/atendimento", (req, res) => {
    const db = readDB();
    res.json(db.pacientes);
});

// ===============================
// LISTAR PACIENTES QUE AGUARDAM TRIAGEM
// ===============================
app.get("/atendimento/pendentes", (req, res) => {
    const db = readDB();

    const pendentes = db.pacientes.filter(paciente =>
        paciente.status === "triagem"
    );

    res.json(pendentes);
});

// ===============================
// CADASTRAR PACIENTE
// ===============================
app.post("/atendimento", (req, res) => {
    const { nome, cpf, tipo } = req.body;

    if (!nome || !cpf || !tipo) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "Preencha todos os campos."
        });
    }

    const db = readDB();

    const paciente = {
        id: Date.now(),
        nome,
        cpf,
        tipo,
        status: "triagem",
        createdAt: new Date().toISOString()
    };

    db.pacientes.push(paciente);
    writeDB(db);

    res.json({
        sucesso: true,
        mensagem: "Paciente cadastrado com sucesso!",
        paciente
    });
});

// ===============================
// SALVAR TRIAGEM
// ===============================
app.post("/triagem", (req, res) => {
    const {
        pacienteId,
        nome,
        sintoma,
        temperatura,
        alergia,
        observacao
    } = req.body;

    if (!pacienteId) {
        return res.status(400).json({
            sucesso: false,
            mensagem: "Selecione um paciente."
        });
    }

    const db = readDB();

    const paciente = db.pacientes.find(p =>
        String(p.id) === String(pacienteId)
    );

    if (!paciente) {
        return res.status(404).json({
            sucesso: false,
            mensagem: "Paciente não encontrado."
        });
    }

    if (paciente.status !== "triagem") {
        return res.status(409).json({
            sucesso: false,
            mensagem: "Este paciente já foi encaminhado."
        });
    }

    const triagem = {
        id: Date.now(),
        pacienteId: paciente.id,
        nome: nome || paciente.nome,
        sintoma: sintoma || "",
        temperatura: temperatura || "",
        alergia: alergia || "",
        observacao: observacao || "",
        createdAt: new Date().toISOString()
    };

    db.triagens.push(triagem);

    // Retira o paciente da fila de triagem
    paciente.status = "aguardando_medico";

    writeDB(db);

    res.json({
        sucesso: true,
        mensagem: "Triagem salva com sucesso!",
        triagem
    });
});

// ===============================
// LISTAR TRIAGENS
// ===============================
app.get("/triagens", (req, res) => {
    const db = readDB();
    res.json(db.triagens);
});

// ===============================
// SALVAR CONSULTA
// ===============================
app.post("/consultas", (req, res) => {
    const db = readDB();

    const consulta = {
        id: Date.now(),
        ...req.body,
        createdAt: new Date().toISOString()
    };

    db.consultas.push(consulta);
    writeDB(db);

    res.json({
        sucesso: true,
        mensagem: "Consulta salva com sucesso!",
        consulta
    });
});

// ===============================
// LISTAR CONSULTAS
// ===============================
app.get("/consultas", (req, res) => {
    const db = readDB();
    res.json(db.consultas);
});

// ===============================
// LISTAR MEDICAÇÕES
// ===============================
app.get("/medicacoes", (req, res) => {
    const db = readDB();
    res.json(db.medicacoes);
});

// ===============================
// INICIAR SERVIDOR
// ===============================
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🏥 Hospital Pro rodando na porta ${PORT}`);
});
        
