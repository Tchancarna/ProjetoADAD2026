// Erro "nosso", com código HTTP definido por nós.
// Exemplo: throw new AppError(404, "disco não encontrado!");
class AppError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// Converte um texto de 24 caracteres hexadecimais num ObjectId válido.
// Se o formato estiver errado, devolve logo 400.
const mongoose = require("mongoose");
function parseObjectId(value) {
    if (!/^[0-9a-fA-F]{24}$/.test(String(value))) {
        throw new AppError(400, "ID inválido.");
    }
    return new mongoose.Types.ObjectId(value);
}

// Trata qualquer erro e responde ao cliente com o código certo.
function handleError(res, error) {
    if (error instanceof AppError) {
        return res.status(error.status).json({ msg: error.message });
    }

    console.log(error);

    // 11000 = valor duplicado num campo único (email ou id)
    if (error.code === 11000) {
        return res.status(409).json({ msg: "Valor duplicado: já existe um registo com esse email ou id." });
    }
    if (error.name === "CastError") {
        return res.status(400).json({ msg: "Valor inválido: " + error.message });
    }
    if (error.name === "ValidationError") {
        return res.status(400).json({ msg: error.message });
    }

    res.status(500).json({ msg: "Erro interno do servidor." });
}

module.exports = { AppError, parseObjectId, handleError };
