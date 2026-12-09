const mongoose = require("mongoose");

const { Schema } = mongoose;
// Tira de dentro do mongoose a ferramenta "Schema" (esquema).
// Equivale a: const Schema = mongoose.Schema;

const discoSchema = new Schema({
    id:             { type: Number, required: true, unique: true },
    titulo:         { type: String, required: true, trim: true },
    artista:        { type: String, required: true, trim: true },
    formato:        { type: String, required: true, enum: ["Vinil", "CD"] },
    genero:         { type: String, required: true, trim: true },
    ano_lancamento: { type: Number, required: true, min: 1900, max: 2100 },
    numero_faixas:  { type: Number, required: true, min: 1 },
    estado:         { type: String, required: true, enum: ["Novo", "Usado"] },
    preco_eur:      { type: Number, required: true, min: 0 },
}, {
    timestamps: true,
    collection: "discos",
    id: false,
});

discoSchema.index({ genero: 1 });
discoSchema.index({ ano_lancamento: 1 });
discoSchema.index({ artista: 1 });

const discos = mongoose.model("discos", discoSchema);
// Cria o modelo "discos" a partir do esquema.
// É com este modelo que fazemos find, create, delete, etc.

module.exports = {
    discos,
    discoSchema,
};
// Exporta o modelo e o esquema para outros ficheiros.