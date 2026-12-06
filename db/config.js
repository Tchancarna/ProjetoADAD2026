const mongoose = require("mongoose");
// Importa a biblioteca mongoose, que permite falar com o MongoDB.

async function main() {
// Cria uma função assíncrona ("async"), porque ligar à base de dados demora
// e o programa precisa de esperar pela resposta.

    try {
    // "try" tenta executar o código. Se algo falhar, salta para o "catch".

        await mongoose.connect("mongodb+srv://tchangby_db_user:GqQyOuX23yPWyiUy@cluster0.8ku3ivw.mongodb.net/");
        // Liga ao MongoDB. "await" espera que a ligação termine.
        // "process.env.MONGO_URI" lê o valor MONGO_URI do ficheiro .env.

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