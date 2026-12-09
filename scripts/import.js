// Carrega os ficheiros data/discos.json e data/users.json para o MongoDB.
// ATENÇÃO: apaga primeiro o conteúdo atual das coleções "discos" e "users".
// Uso:  npm run import
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const { discos } = require("../models/discos");
const { User } = require("../models/users");

const read = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", name), "utf8"));

async function run() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB conectado!");

    const discosData = read("discos.json");
    const usersData = read("users.json");

    await discos.deleteMany({});
    await User.deleteMany({});

    // Cria os índices definidos nos schemas (únicos e de pesquisa)
    await discos.syncIndexes();
    await User.syncIndexes();

    const d = await discos.insertMany(discosData);
    const u = await User.insertMany(usersData);
    const reviews = u.reduce((sum, user) => sum + user.avaliacoes.length, 0);

    console.log(`Importados: ${d.length} discos, ${u.length} utilizadores e ${reviews} avaliações.`);
    await mongoose.disconnect();
}

run().catch((err) => {
    console.error("Erro na importação:", err.message);
    process.exit(1);
});
