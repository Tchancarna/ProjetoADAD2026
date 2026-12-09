const mongoose = require("mongoose");
// Importa a biblioteca mongoose, que permite falar com o MongoDB.

async function main() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB conectado!");
        // Mostra no terminal que a ligação funcionou.

    } catch (error) {
    // Se a ligação falhar, o erro cai aqui.

        console.log(`Erro: ${error}`);
        // Mostra o erro no terminal. ${error} insere o erro dentro do texto.

        process.exit(1);
        // Termina o programa. Sem base de dados, não vale a pena continuar.
    }
}

module.exports = main;
// Exporta a função para outros ficheiros a poderem usar (o app.js usa-a).