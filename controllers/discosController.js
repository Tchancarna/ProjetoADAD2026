const { discos: discosModel } = require("../models/discos");
// Importa o modelo "discos" e dá-lhe o nome local "discosModel".
// "../" significa "sobe uma pasta" (de controllers para backend).

const discosController = {
// Cria um objeto com todas as funções (create, getAll, get, delete, update).

    create: async (req, res) => {
    // Função para CRIAR um disco.
    // req = pedido recebido (request). res = resposta que vamos enviar (response).

        try {
            const discos = {
                name: req.body.name,
                description: req.body.description,
                price: req.body.price,
                image: req.body.image,
            };
            // Cria um objeto com os dados enviados no corpo (body) do pedido.
            // Só aceitamos estes 4 campos, ignorando outros que alguém envie.

            const response = await discosModel.create(discos);
            // Guarda o disco na base de dados. "await" espera que termine.

            res.status(201).json({ response, msg: "disco criado com sucesso!" });
            // Responde com código 201 (= "criado") e o disco criado em JSON.

        } catch (error) {
        // Se algo correr mal (por exemplo, falta um campo obrigatório).

            console.log(error);
            // Mostra o erro no terminal para ti o veres.

            const status = error.name === "ValidationError" ? 400 : 500;
            // Se o erro é de validação (dados em falta), o código é 400 (erro do cliente).
            // Caso contrário, 500 (erro do servidor). É um "if" numa linha:
            // condição ? valor_se_verdadeiro : valor_se_falso

            res.status(status).json({ msg: error.message });
            // Responde com o código e a mensagem do erro.
            // Antes não respondias nada e o pedido ficava à espera para sempre.
        }
    },

    getAll: async (req, res) => {
    // Função para LISTAR todos os discos.

        try {
            const discos = await discosModel.find();
            // find() sem filtros devolve todos os discos.

            res.json(discos);
            // Envia a lista em JSON (código 200 por defeito).

        } catch (error) {
            console.log(error);
            // Mostra o erro no terminal.

            res.status(500).json({ msg: "Erro ao obter discos." });
            // Responde com erro 500.
        }
    },

    get: async (req, res) => {
    // Função para obter UM disco pelo id.

        try {
            const disco = await discosModel.findById(req.params.id);
            // req.params.id é o id que vem no endereço: /discos/ABC123.
            // findById procura o disco com esse id.

            if (!disco) {
            // Se não encontrou (disco é null)...

                return res.status(404).json({ msg: "disco não encontrado!" });
                // ...responde 404 ("não encontrado").
                // "return" para a função aqui, para não executar o resto.
            }

            res.json(disco);
            // Se encontrou, envia o disco.

        } catch (error) {
            console.log(error);

            const status = error.name === "CastError" ? 400 : 500;
            // "CastError" acontece quando o id tem formato inválido. Então é 400.

            res.status(status).json({ msg: status === 400 ? "ID inválido." : "Erro ao obter disco." });
            // Escolhe a mensagem conforme o código.
        }
    },

    delete: async (req, res) => {
    // Função para APAGAR um disco.

        try {
            const deletediscos = await discosModel.findByIdAndDelete(req.params.id);
            // Procura e apaga numa só operação. Devolve o disco apagado,
            // ou null se não existia.

            if (!deletediscos) {
                return res.status(404).json({ msg: "disco não encontrado!" });
                // Não existia, logo 404.
            }

            res.status(200).json({ deletediscos, msg: "disco excluido com sucesso!" });
            // Confirma que apagou e mostra o disco que foi apagado.

        } catch (error) {
            console.log(error);

            const status = error.name === "CastError" ? 400 : 500;
            // Id inválido dá 400, qualquer outro erro dá 500.

            res.status(status).json({ msg: status === 400 ? "ID inválido." : "Erro ao excluir disco." });
        }
    },

    update: async (req, res) => {
    // Função para ATUALIZAR um disco.

        try {
            const discos = {
                name: req.body.name,
                description: req.body.description,
                price: req.body.price,
                image: req.body.image,
            };
            // Os novos dados vindos no body.

            const updatediscos = await discosModel.findByIdAndUpdate(
                req.params.id,   // id do disco a atualizar
                discos,          // novos dados
                { new: true, runValidators: true }
                // new: true -> devolve o disco JÁ atualizado (por defeito devolve o antigo).
                // runValidators: true -> aplica as regras do esquema (ex.: required).
            );

            if (!updatediscos) {
                return res.status(404).json({ msg: "disco não encontrado!" });
                // Antes testavas "!discos" (o objeto que tu criaste), que nunca é vazio.
                // Agora testamos o resultado da base de dados.
            }

            res.status(200).json({ updatediscos, msg: "disco atualizado com sucesso!" });
            // Responde com o disco atualizado.

        } catch (error) {
            console.log(error);

            const status = ["CastError", "ValidationError"].includes(error.name) ? 400 : 500;
            // Se o erro é um dos dois tipos da lista, é 400. Senão, 500.

            res.status(status).json({ msg: error.message });
        }
    },
};

module.exports = discosController;
// Exporta o controller para ser usado nas rotas.