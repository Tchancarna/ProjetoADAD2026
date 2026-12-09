const mongoose = require("mongoose");
// Importa o mongoose.

const { Schema } = mongoose;

const avaliacaoSchema = new Schema({
    item_id:    { type: Number, required: true },
    nota: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
        validate: { validator: Number.isInteger, message: "A nota tem de ser um número inteiro." },
    },
    comentario: { type: String, default: "" },
    data:       { type: Date, default: Date.now },
}, { _id: false });

const usersSchema = new Schema({
    id:            { type: Number, required: true, unique: true },
    nome:          { type: String, required: true, trim: true },
    email:         { type: String, required: true, unique: true, lowercase: true, trim: true },
    idade:         { type: Number, min: 0 },
    cidade:        String,
    distrito:      String,
    pais:          String,
    data_registo:  { type: Date, default: Date.now },
    ativo:         { type: Boolean, default: true },
    password:      { type: String, select: false },
    avaliacoes:    { type: [avaliacaoSchema], default: [] },
}, {
    timestamps: true,
    collection: "users",
    id: false,
});

usersSchema.index({ "avaliacoes.item_id": 1 });
usersSchema.index({ "avaliacoes.data": 1 });

const User = mongoose.model("User", usersSchema);
// Cria o modelo "User". O MongoDB guarda-os na coleção "users".

module.exports = { User };
// Exporta como { User }, porque o controller importa assim: const { User } = require(...)