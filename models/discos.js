const mongoose = require("mongoose"); // Importa o mongoose.

const { Schema } = mongoose;
// Tira de dentro do mongoose a ferramenta "Schema" (esquema).
// Equivale a: const Schema = mongoose.Schema;

const discoSchema = new Schema({
// Cria o esquema: a "receita" de como é um disco na base de dados.

    name:        { type: String, required: true },
    // Campo "name": texto (String) e obrigatório (required).

    description: { type: String, required: true },
    // Campo "description": texto obrigatório.

    price:       { type: Number, required: true },
    // Campo "price": número obrigatório.

    image:       { type: String, required: true },
    // Campo "image": texto obrigatório (por exemplo, o link da imagem).

}, { timestamps: true });
// O Mongoose acrescenta sozinho "createdAt" e "updatedAt" (datas).

const discos = mongoose.model("discos", discoSchema);
// Cria o modelo "discos" a partir do esquema.
// É com este modelo que fazemos find, create, delete, etc.

module.exports = {
    discos,
    discoSchema,
};
// Exporta o modelo e o esquema para outros ficheiros.