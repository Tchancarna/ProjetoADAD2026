const mongoose = require("mongoose");
// Importa o mongoose.

const { Schema } = mongoose;
// Tira o Schema do mongoose.

const usersSchema = new Schema({
// Esquema do utilizador.

    name:     { type: String, required: true },
    // Nome: texto obrigatório.

    email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Email: texto obrigatório.
    // unique: não permite dois utilizadores com o mesmo email.
    // lowercase: guarda sempre em minúsculas.
    // trim: remove espaços no início e no fim.

    password: { type: String, required: true },
    // Password: texto obrigatório (vai ser guardada encriptada).

}, { timestamps: true });
// Acrescenta createdAt e updatedAt automaticamente.

const User = mongoose.model("User", usersSchema);
// Cria o modelo "User". O MongoDB guarda-os na coleção "users".

module.exports = { User };
// Exporta como { User }, porque o controller importa assim: const { User } = require(...)